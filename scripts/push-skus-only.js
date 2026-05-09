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
    const liveByStyleSize = new Map();

    for (const liveVariant of liveVariants) {
      const { style, size } = extractStyleAndSize(liveVariant.selectedOptions);
      liveByStyleSize.set(keyForStyleSize(style, size), liveVariant);
    }

    const updates = [];
    let missingMatches = 0;

    for (const staged of stagedVariants) {
      const key = keyForStyleSize(staged.style, staged.size);
      const liveVariant = liveByStyleSize.get(key);

      if (!liveVariant) {
        missingMatches += 1;
        continue;
      }

      const currentSku = String(liveVariant.sku || '').trim();
      const desiredSku = String(staged.sku || '').trim();

      if (currentSku !== desiredSku) {
        updates.push({
          id: liveVariant.id,
          sku: desiredSku,
          inventoryItem: {
            sku: desiredSku,
          },
        });
      }
    }

    totalWouldUpdate += updates.length;
    totalMissingMatches += missingMatches;

    console.log(`[push:sku-only] ${sample.art_code} -> ${resolved.product.title} (${resolved.resolution}) | staged=${stagedVariants.length}, live=${liveVariants.length}, sku_updates=${updates.length}, unmatched_style_size=${missingMatches}`);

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
