#!/usr/bin/env node

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const SOURCE_PATH = path.join(DATA_DIR, 'sku-map.json');
const OUTPUT_PATH = path.join(DATA_DIR, 'staged-sku-map.json');
const REPORT_PATH = path.join(DATA_DIR, 'staged-run-report.md');

function fail(message) {
  console.error(`[stage] ERROR: ${message}`);
  process.exit(1);
}

function loadJson(filePath) {
  if (!fs.existsSync(filePath)) {
    fail(`Missing ${path.relative(ROOT, filePath)}. Run npm run generate first.`);
  }

  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    fail(`Invalid ${path.relative(ROOT, filePath)}: ${error.message}`);
  }
}

function parseArtCodes() {
  return String(process.env.STAGED_ART_CODES || '')
    .split(',')
    .map((value) => value.trim().toUpperCase())
    .filter(Boolean);
}

function selectByLimit(variants, limit) {
  const selectedArtCodes = [];
  const seen = new Set();

  for (const variant of variants) {
    if (!variant.art_code || seen.has(variant.art_code)) continue;
    seen.add(variant.art_code);
    selectedArtCodes.push(variant.art_code);
    if (selectedArtCodes.length >= limit) break;
  }

  return selectedArtCodes;
}

function summarizeProducts(variants) {
  const products = new Map();

  for (const variant of variants) {
    const key = variant.art_code || variant.product_title;
    const current = products.get(key) || {
      art_code: variant.art_code || '',
      product_title: variant.product_title || '',
      phase1_color: variant.phase1_color || '',
      variant_count: 0
    };

    current.variant_count += 1;
    products.set(key, current);
  }

  return [...products.values()].sort((a, b) => a.art_code.localeCompare(b.art_code));
}

function writeReport(output, selectedProducts) {
  const lines = [
    '# Staged Shopify Test Report',
    '',
    `Generated: ${output.generated_at}`,
    `Source variants: ${output.summary.source_variants}`,
    `Staged products: ${output.summary.staged_products}`,
    `Staged variants: ${output.summary.variants_generated}`,
    `Filter mode: ${output.stage_filter.mode}`,
    '',
    '## Selected Products',
    '',
    '| Art Code | Product | Phase 1 Color | Variants |',
    '|---|---|---:|---:|'
  ];

  for (const product of selectedProducts) {
    lines.push(`| ${product.art_code} | ${product.product_title.replaceAll('|', '\\|')} | ${product.phase1_color} | ${product.variant_count} |`);
  }

  lines.push(
    '',
    '## Dry-Run Command',
    '',
    '```bash',
    'SKU_MAP_INPUT=data/staged-sku-map.json node scripts/push-variants.js',
    '```',
    '',
    'Keep `DRY_RUN=true` until the client explicitly approves a real staged Shopify test.'
  );

  fs.writeFileSync(REPORT_PATH, `${lines.join('\n')}\n`, 'utf8');
}

function main() {
  const source = loadJson(SOURCE_PATH);
  const sourceVariants = Array.isArray(source.variants) ? source.variants : [];

  if (sourceVariants.length === 0) {
    fail('data/sku-map.json has no variants to stage.');
  }

  const requestedArtCodes = parseArtCodes();
  const limit = Number.parseInt(process.env.STAGED_LIMIT || '3', 10);
  const safeLimit = Number.isFinite(limit) && limit > 0 ? limit : 3;

  const selectedArtCodes = requestedArtCodes.length > 0
    ? requestedArtCodes
    : selectByLimit(sourceVariants, safeLimit);

  const selectedSet = new Set(selectedArtCodes);
  const stagedVariants = sourceVariants.filter((variant) => selectedSet.has(String(variant.art_code || '').toUpperCase()));
  const selectedProducts = summarizeProducts(stagedVariants);
  const missingArtCodes = selectedArtCodes.filter((artCode) => !selectedProducts.some((product) => product.art_code === artCode));

  if (stagedVariants.length === 0) {
    fail(`No variants matched staged art codes: ${selectedArtCodes.join(', ')}`);
  }

  if (missingArtCodes.length > 0) {
    console.warn(`[stage] Warning: no generated variants found for ${missingArtCodes.join(', ')}`);
  }

  const output = {
    generated_at: new Date().toISOString(),
    source_generated_at: source.generated_at || null,
    dry_run: String(process.env.DRY_RUN).toLowerCase() !== 'false',
    staged: true,
    stage_filter: {
      mode: requestedArtCodes.length > 0 ? 'STAGED_ART_CODES' : 'STAGED_LIMIT',
      requested_art_codes: requestedArtCodes,
      selected_art_codes: selectedProducts.map((product) => product.art_code),
      missing_art_codes: missingArtCodes,
      limit: requestedArtCodes.length > 0 ? null : safeLimit
    },
    summary: {
      ...(source.summary || {}),
      source_variants: sourceVariants.length,
      staged_products: selectedProducts.length,
      variants_generated: stagedVariants.length
    },
    variants: stagedVariants
  };

  fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  writeReport(output, selectedProducts);

  console.log(`[stage] Wrote ${stagedVariants.length} variants for ${selectedProducts.length} products -> ${path.relative(ROOT, OUTPUT_PATH)}`);
  console.log(`[stage] Report -> ${path.relative(ROOT, REPORT_PATH)}`);
  console.log(`[stage] Selected: ${selectedProducts.map((product) => product.art_code).join(', ')}`);
}

main();
