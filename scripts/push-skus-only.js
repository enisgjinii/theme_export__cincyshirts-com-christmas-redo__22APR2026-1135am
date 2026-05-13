#!/usr/bin/env node

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { resolveShopifyProduct } = require('./lib/shopify-product-resolver');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const STAGED_SKU_MAP_PATH = path.join(DATA_DIR, 'staged-sku-map.json');
const DEFAULT_SKU_MAP_PATH = fs.existsSync(STAGED_SKU_MAP_PATH)
  ? STAGED_SKU_MAP_PATH
  : path.join(DATA_DIR, 'sku-map.json');
const SKU_MAP_PATH = process.env.SKU_MAP_INPUT
  ? path.resolve(ROOT, process.env.SKU_MAP_INPUT)
  : DEFAULT_SKU_MAP_PATH;

function fail(message) {
  console.error(`[push:sku-only] ERROR: ${message}`);
  process.exit(1);
}

function assertLiveApproved() {
  if (process.env.LIVE_SHOPIFY_APPROVED !== 'true') {
    fail('Refusing live Shopify mutation. Keep DRY_RUN=true for local work, or set LIVE_SHOPIFY_APPROVED=true only after explicit production approval.');
  }
}

function loadSkuMap() {
  if (!fs.existsSync(SKU_MAP_PATH)) {
    fail(`Missing ${path.relative(ROOT, SKU_MAP_PATH)}. Run npm run generate first, or npm run stage for a staged subset.`);
  }

  try {
    return JSON.parse(fs.readFileSync(SKU_MAP_PATH, 'utf8'));
  } catch (error) {
    fail(`Invalid ${path.relative(ROOT, SKU_MAP_PATH)}: ${error.message}`);
  }
}

function keyForStyleSize(style, size) {
  return `${String(style || '').trim()}||${String(size || '').trim()}`;
}

function keyForGarmentSize(garmentCode, size) {
  return `${String(garmentCode || '').trim()}||${String(size || '').trim().toUpperCase()}`;
}

function extractStyleAndSize(selectedOptions = []) {
  const options = Array.isArray(selectedOptions) ? selectedOptions : [];
  const normalized = options.map((option) => ({
    name: String(option?.name || ''),
    value: String(option?.value || ''),
    down: String(option?.name || '').toLowerCase(),
  }));

  const styleOption = normalized.find((option) => option.down.includes('style') || option.down.includes('garment'));
  const sizeOption = normalized.find((option) => option.down.includes('size'));

  const style = styleOption?.value || normalized[0]?.value || '';
  const size = sizeOption?.value || normalized[normalized.length - 1]?.value || '';

  return { style, size };
}

function normalizeLiveGarmentCode(styleLabel) {
  const value = String(styleLabel || '').toLowerCase();

  if (value.includes('hood')) return 'HOOD';
  if (value.includes('crew')) return 'CREW';
  if (value.includes('youth')) return 'YTEE';
  if (value.includes('long sleeve')) return 'LSL';
  if (value.includes('ladies')) return 'LTEE';
  if (value.includes('tank')) return 'TANK';
  if (value.includes('t-shirt') || value.includes('tee')) return 'TEE';

  return '';
}

function parseNumber(value) {
  const number = Number.parseFloat(String(value ?? ''));
  return Number.isFinite(number) ? number : null;
}

function chooseBestBrandForGarment(liveRows, stagedRowsForGarment) {
  const byBrand = new Map();

  for (const row of stagedRowsForGarment) {
    const brand = String(row.brand_code || '').trim();
    if (!brand) continue;
    if (!byBrand.has(brand)) byBrand.set(brand, []);
    byBrand.get(brand).push(row);
  }

  let best = null;

  for (const [brand, rows] of byBrand.entries()) {
    const stagedBySize = new Map(rows.map((row) => [String(row.size || '').toUpperCase(), row]));
    let coverage = 0;
    let missing = 0;
    let totalDelta = 0;

    for (const liveRow of liveRows) {
      const size = String(liveRow.size || '').toUpperCase();
      const staged = stagedBySize.get(size);

      if (!staged) {
        missing += 1;
        continue;
      }

      coverage += 1;
      const livePrice = parseNumber(liveRow.price);
      const stagedPrice = parseNumber(staged.retail_price);
      if (livePrice !== null && stagedPrice !== null) {
        totalDelta += Math.abs(livePrice - stagedPrice);
      }
    }

    const candidate = { brand, coverage, missing, totalDelta };

    if (
      !best ||
      candidate.coverage > best.coverage ||
      (candidate.coverage === best.coverage && candidate.missing < best.missing) ||
      (candidate.coverage === best.coverage && candidate.missing === best.missing && candidate.totalDelta < best.totalDelta)
    ) {
      best = candidate;
    }
  }

  return best;
}

async function shopifyGraphQL(query, variables = {}) {
  const shopifyDomain = process.env.SHOPIFY_STORE_DOMAIN;
  const shopifyToken = process.env.SHOPIFY_ACCESS_TOKEN;

  if (!shopifyDomain || !shopifyToken) {
    fail('Missing SHOPIFY_STORE_DOMAIN or SHOPIFY_ACCESS_TOKEN in environment.');
  }

  const url = `https://${shopifyDomain}/admin/api/2024-01/graphql.json`;

  let retries = 0;
  while (retries < 3) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': shopifyToken,
        },
        body: JSON.stringify({ query, variables }),
      });

      const data = await response.json();

      if (data.errors) {
        const errors = Array.isArray(data.errors) ? data.errors : [data.errors];
        const isThrottled = errors.some((error) => error.extensions?.code === 'THROTTLED');

        if (isThrottled) {
          console.warn('[push:sku-only] API throttled. Sleeping for 3 seconds...');
          await new Promise((resolve) => setTimeout(resolve, 3000));
          throw new Error('THROTTLED');
        }

        fail(`GraphQL Error: ${JSON.stringify(errors)}`);
      }

      return data.data;
    } catch (error) {
      retries += 1;
      console.warn(`[push:sku-only] API request failed (attempt ${retries}/3): ${error.message}`);

      if (retries >= 3) {
        fail(`Shopify API request failed after 3 retries: ${error.message}`);
      }

      await new Promise((resolve) => setTimeout(resolve, 1000 * Math.pow(2, retries)));
    }
  }

  return null;
}

async function bulkUpdateVariantSkus(productId, inputs) {
  if (inputs.length === 0) return;

  const query = `
    mutation productVariantsBulkUpdate($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
      productVariantsBulkUpdate(productId: $productId, variants: $variants) {
        userErrors {
          field
          message
        }
      }
    }
  `;

  const BATCH_SIZE = 250;

  for (let index = 0; index < inputs.length; index += BATCH_SIZE) {
    const batch = inputs.slice(index, index + BATCH_SIZE);
    console.log(`[push:sku-only] Updating ${batch.length} SKUs for product ${productId}...`);

    const data = await shopifyGraphQL(query, {
      productId,
      variants: batch,
    });

    const errors = data.productVariantsBulkUpdate?.userErrors;
    if (errors && errors.length > 0) {
      fail(`Failed SKU-only update for ${productId}: ${JSON.stringify(errors)}`);
    }
  }
}

function groupVariantsByProduct(variants) {
  return variants.reduce((acc, variant) => {
    const key = variant.art_code || variant.product_title;
    if (!acc[key]) acc[key] = [];
    acc[key].push(variant);
    return acc;
  }, {});
}

async function main() {
  const dryRun = String(process.env.DRY_RUN).toLowerCase() !== 'false';
  const skuMap = loadSkuMap();
  const variants = Array.isArray(skuMap.variants) ? skuMap.variants : [];

  if (variants.length === 0) {
    fail(`No variants found in ${path.relative(ROOT, SKU_MAP_PATH)}.`);
  }

  const grouped = groupVariantsByProduct(variants);
  let totalWouldUpdate = 0;
  let totalMissingMatches = 0;

  console.log(`[push:sku-only] SKU map input: ${path.relative(ROOT, SKU_MAP_PATH)}`);
  console.log(`[push:sku-only] DRY_RUN=${dryRun}`);

  for (const stagedVariants of Object.values(grouped)) {
    const sample = stagedVariants[0];

    const resolved = await resolveShopifyProduct({
      shopifyGraphQL,
      title: sample.product_title,
      artCode: sample.art_code,
      logPrefix: '[push:sku-only]',
    });

    if (!resolved.product) {
      console.warn(`[push:sku-only] Product not found: ${sample.product_title} (${sample.art_code}). Skipping.`);
      continue;
    }

    const liveVariants = (resolved.product.variants?.edges || []).map((edge) => edge.node);
    const stagedByStyleSize = new Map();
    for (const staged of stagedVariants) {
      stagedByStyleSize.set(keyForStyleSize(staged.style, staged.size), staged);
    }

    const stagedByGarment = new Map();
    for (const staged of stagedVariants) {
      const garment = String(staged.garment_code || '').trim();
      if (!garment) continue;
      if (!stagedByGarment.has(garment)) stagedByGarment.set(garment, []);
      stagedByGarment.get(garment).push(staged);
    }

    const liveRows = liveVariants.map((liveVariant) => {
      const { style, size } = extractStyleAndSize(liveVariant.selectedOptions);
      return {
        liveVariant,
        style,
        size,
        garmentCode: normalizeLiveGarmentCode(style),
        price: liveVariant.price,
      };
    });

    const brandChoiceByGarment = new Map();
    const liveByGarment = new Map();
    for (const row of liveRows) {
      if (!row.garmentCode) continue;
      if (!liveByGarment.has(row.garmentCode)) liveByGarment.set(row.garmentCode, []);
      liveByGarment.get(row.garmentCode).push(row);
    }

    for (const [garmentCode, rows] of liveByGarment.entries()) {
      const stagedRowsForGarment = stagedByGarment.get(garmentCode) || [];
      if (stagedRowsForGarment.length === 0) continue;

      const best = chooseBestBrandForGarment(rows, stagedRowsForGarment);
      if (best) {
        brandChoiceByGarment.set(garmentCode, best.brand);
      }
    }

    const stagedByGarmentBrandSize = new Map();
    for (const staged of stagedVariants) {
      const garment = String(staged.garment_code || '').trim();
      const brand = String(staged.brand_code || '').trim();
      const size = String(staged.size || '').toUpperCase();
      stagedByGarmentBrandSize.set(`${garment}||${brand}||${size}`, staged);
    }

    const updates = [];
    let missingMatches = 0;

    for (const row of liveRows) {
      let staged = stagedByStyleSize.get(keyForStyleSize(row.style, row.size));

      if (!staged && row.garmentCode) {
        const chosenBrand = brandChoiceByGarment.get(row.garmentCode);
        if (chosenBrand) {
          const fallbackKey = `${row.garmentCode}||${chosenBrand}||${String(row.size || '').toUpperCase()}`;
          staged = stagedByGarmentBrandSize.get(fallbackKey);
        }
      }

      if (!staged) {
        missingMatches += 1;
        continue;
      }

      const currentSku = String(row.liveVariant.sku || '').trim();
      const desiredSku = String(staged.sku || '').trim();

      if (currentSku !== desiredSku) {
        updates.push({
          id: row.liveVariant.id,
          inventoryItem: {
            sku: desiredSku,
          },
        });
      }
    }

    totalWouldUpdate += updates.length;
    totalMissingMatches += missingMatches;

    console.log(`[push:sku-only] ${sample.art_code} -> ${resolved.product.title} (${resolved.resolution}) | staged=${stagedVariants.length}, live=${liveVariants.length}, sku_updates=${updates.length}, unmatched_live_variants=${missingMatches}`);

    if (!dryRun && updates.length > 0) {
      assertLiveApproved();
      await bulkUpdateVariantSkus(resolved.product.id, updates);
    }
  }

  if (dryRun) {
    console.log(`[push:sku-only] Dry run complete. SKU updates that would run: ${totalWouldUpdate}`);
    console.log(`[push:sku-only] Unmatched style/size rows (no mutation): ${totalMissingMatches}`);
  } else {
    console.log(`[push:sku-only] Live SKU-only correction completed. SKU updates applied: ${totalWouldUpdate}`);
    console.log(`[push:sku-only] Unmatched style/size rows: ${totalMissingMatches}`);
  }
}

main().catch((error) => fail(`Unexpected error during SKU-only push: ${error.message}`));
