#!/usr/bin/env node

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const PRODUCTS_PATH = path.join(DATA_DIR, 'products.json');
const OVERRIDES_PATH = path.join(DATA_DIR, 'phase1-overrides.json');
const CATALOG_PATH = path.join(DATA_DIR, 'garment-catalog.json');
const CURRENT_SKUS_PATH = path.join(DATA_DIR, 'current-skus.json');
const OUTPUT_PATH = path.join(DATA_DIR, 'sku-map.json');

const ART_CODE_RE = /^(CN)\d{4,5}$/;
const TSHIRT_GROUP = new Set(['TEE', 'LTEE', 'LSL', 'YTEE', 'TANK']);
const FLEECE_GROUP = new Set(['HOOD', 'CREW']);

function fail(message) {
  console.error(`[generate] ERROR: ${message}`);
  process.exit(1);
}

function loadJson(filePath, fallback = null) {
  if (!fs.existsSync(filePath)) {
    if (fallback !== null) return fallback;
    fail(`Missing required file: ${path.relative(ROOT, filePath)}`);
  }

  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    fail(`Invalid JSON in ${path.relative(ROOT, filePath)}: ${error.message}`);
  }
}

function toStyleLabel(garmentCode, brandCode) {
  return `${brandCode} ${garmentCode}`;
}

function resolvedStyleLabel(garmentCode, brandCode, actualColor, phase1Color) {
  const baseLabel = toStyleLabel(garmentCode, brandCode);
  if (actualColor && phase1Color && actualColor !== phase1Color) {
    return `${baseLabel} (${actualColor})`;
  }
  return baseLabel;
}

function garmentGroup(garmentCode) {
  if (TSHIRT_GROUP.has(garmentCode)) return 'tshirt';
  if (FLEECE_GROUP.has(garmentCode)) return 'fleece';
  return 'unknown';
}

function applyOverrides(products, overrides) {
  const byArtCode = new Map(products.map((product) => [String(product.art_code || '').toUpperCase(), product]));

  for (const override of overrides) {
    const artCode = String(override.art_code || '').toUpperCase();
    if (!artCode) continue;

    const existing = byArtCode.get(artCode) || {};
    byArtCode.set(artCode, {
      ...existing,
      ...override,
      art_code: artCode,
      product_title: override.product_title || existing.product_title || artCode,
      color_phase1: String(override.color_phase1 || existing.color_phase1 || '').toUpperCase(),
      fallback_color: String(override.fallback_color || existing.fallback_color || '').toUpperCase(),
      active: override.active !== false
    });
  }

  return [...byArtCode.values()];
}

function resolveVariantColor(product, rowColors) {
  const phase1Color = String(product.color_phase1 || '').toUpperCase();
  if (rowColors.has(phase1Color)) {
    return {
      actual_color: phase1Color,
      used_fallback: false
    };
  }

  const fallbackColor = String(product.fallback_color || '').toUpperCase();
  if (fallbackColor && rowColors.has(fallbackColor)) {
    return {
      actual_color: fallbackColor,
      used_fallback: fallbackColor !== phase1Color
    };
  }

  return null;
}

function main() {
  console.log('[generate] Starting SKU generation...');
  const sourceProducts = loadJson(PRODUCTS_PATH, []);
  const overrides = loadJson(OVERRIDES_PATH, []);
  const products = applyOverrides(sourceProducts, overrides);
  const catalog = loadJson(CATALOG_PATH, []);
  const currentSkus = new Set(loadJson(CURRENT_SKUS_PATH, []));

  const sortedCatalog = [...catalog].sort((a, b) => {
    const ga = `${a.garment_code}-${a.brand_code}`;
    const gb = `${b.garment_code}-${b.brand_code}`;
    return ga.localeCompare(gb);
  });

  const summary = {
    products_total: products.length,
    products_active: 0,
    products_skipped_invalid: 0,
    variants_generated: 0,
    fallback_rows_used: 0,
    fallback_variants_generated: 0,
    skipped_combinations: 0,
    duplicate_in_run: 0,
    collision_with_current: 0,
    products_with_no_variants: 0
  };

  if (overrides.length > 0) {
    summary.phase1_overrides = overrides.length;
  }

  const seenInRun = new Set();
  const variants = [];
  const skipped = {
    invalid_products: [],
    collisions: [],
    duplicate_in_run: [],
    fallback_substitutions: []
  };

  for (const product of products) {
    if (!product.active) continue;
    summary.products_active += 1;

    const artCode = String(product.art_code || '').toUpperCase();
    const color = String(product.color_phase1 || '').toUpperCase();

    if (!ART_CODE_RE.test(artCode)) {
      console.warn(`[generate] Skip product '${product.product_title}': invalid art_code '${artCode}'`);
      summary.products_skipped_invalid += 1;
      skipped.invalid_products.push({
        product_title: product.product_title,
        art_code: product.art_code,
        reason: 'invalid_art_code'
      });
      continue;
    }

    if (!color) {
      console.warn(`[generate] Skip product '${product.product_title}': missing color_phase1`);
      summary.products_skipped_invalid += 1;
      skipped.invalid_products.push({
        product_title: product.product_title,
        art_code: product.art_code,
        reason: 'missing_color_phase1'
      });
      continue;
    }

    let productVariantCount = 0;

    for (const row of sortedCatalog) {
      const rowColors = new Set((row.colors_available || []).map((x) => String(x).toUpperCase()));
      const colorResolution = resolveVariantColor(product, rowColors);
      if (!colorResolution) {
        summary.skipped_combinations += 1;
        continue;
      }

      const actualColor = colorResolution.actual_color;
      const sizes = (row.sizes_available || []).map((x) => String(x).toUpperCase());

      if (colorResolution.used_fallback) {
        summary.fallback_rows_used += 1;
        skipped.fallback_substitutions.push({
          product_title: product.product_title,
          art_code: artCode,
          garment_code: row.garment_code,
          brand_code: row.brand_code,
          phase1_color: color,
          fallback_color: actualColor,
          sizes_available: sizes.length
        });
        console.log(
          `[generate] Fallback color applied for '${product.product_title}' (${artCode}) -> ${row.brand_code} ${row.garment_code}: ${color} => ${actualColor}`
        );
      }

      for (const size of sizes) {
        const sku = `${artCode}-${row.garment_code}-${row.brand_code}-${actualColor}-${size}`.toUpperCase();

        if (seenInRun.has(sku)) {
          summary.duplicate_in_run += 1;
          skipped.duplicate_in_run.push(sku);
          continue;
        }

        if (currentSkus.has(sku)) {
          summary.collision_with_current += 1;
          skipped.collisions.push(sku);
          continue;
        }

        seenInRun.add(sku);
        productVariantCount += 1;
        if (colorResolution.used_fallback) {
          summary.fallback_variants_generated += 1;
        }
        variants.push({
          product_title: product.product_title,
          art_code: artCode,
          phase1_color: color,
          actual_color: actualColor,
          garment_code: row.garment_code,
          brand_code: row.brand_code,
          style: resolvedStyleLabel(row.garment_code, row.brand_code, actualColor, color),
          garment_group: garmentGroup(row.garment_code),
          size,
          sku,
          base_price: row.base_price,
          retail_price: row.price_by_size?.[size] ?? row.retail_price
        });
      }
    }

    if (productVariantCount === 0) {
      summary.products_with_no_variants += 1;
      console.warn(`[generate] Product '${product.product_title}' generated 0 variants for color '${color}'`);
    }
  }

  summary.variants_generated = variants.length;

  const output = {
    generated_at: new Date().toISOString(),
    dry_run: String(process.env.DRY_RUN).toLowerCase() !== 'false',
    summary,
    skipped,
    variants
  };

  fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');

  console.log(`[generate] Wrote ${variants.length} variants -> ${path.relative(ROOT, OUTPUT_PATH)}`);
  console.log(`[generate] Summary: ${JSON.stringify(summary)}`);
}

main();
