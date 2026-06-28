#!/usr/bin/env node

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const DEFAULT_SKU_MAP_PATH = path.join(DATA_DIR, 'sku-map.json');
const REQUIRED_ENV = ['SHOPIFY_STORE_DOMAIN', 'SHOPIFY_ACCESS_TOKEN', 'DRY_RUN'];
const TAG = String(process.env.STAGED_TAG || 'skyline').trim().toLowerCase();
const OUTPUT_SLUG = TAG.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'tagged';
const STAGED_MAP_PATH = path.join(DATA_DIR, `${OUTPUT_SLUG}-staged-sku-map.json`);
const SHOPIFY_PRODUCTS_PATH = path.join(DATA_DIR, `${OUTPUT_SLUG}-shopify-products.json`);
const REPORT_PATH = path.join(DATA_DIR, `${OUTPUT_SLUG}-staged-run-report.md`);

function fail(message) {
  console.error(`[stage-tag] ERROR: ${message}`);
  process.exit(1);
}

function assertEnv() {
  const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    fail(`Missing environment variables: ${missing.join(', ')}`);
  }

  if (process.env.SHOPIFY_STORE_DOMAIN !== 'cincyshirts.myshopify.com') {
    fail('SHOPIFY_STORE_DOMAIN must be cincyshirts.myshopify.com for Phase 1.');
  }

  if (String(process.env.DRY_RUN).toLowerCase() !== 'true') {
    fail('Tag staging must be prepared with DRY_RUN=true. Live push requires a separate explicit approval step.');
  }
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

function escapeQueryValue(value) {
  return String(value || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

async function shopifyGraphQL(query, variables = {}) {
  const url = `https://${process.env.SHOPIFY_STORE_DOMAIN}/admin/api/2024-01/graphql.json`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': process.env.SHOPIFY_ACCESS_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  const payload = await response.json();
  if (!response.ok || payload.errors) {
    fail(`Shopify GraphQL request failed: ${JSON.stringify(payload.errors || payload)}`);
  }

  return payload.data;
}

async function fetchProductsByTag(tag) {
  const query = `
    query taggedProducts($query: String!, $cursor: String) {
      products(first: 100, after: $cursor, query: $query) {
        pageInfo {
          hasNextPage
          endCursor
        }
        edges {
          node {
            id
            title
            handle
            tags
            status
            variants(first: 250) {
              edges {
                node {
                  id
                  sku
                  price
                  compareAtPrice
                  inventoryPolicy
                  taxable
                  selectedOptions {
                    name
                    value
                  }
                  inventoryItem {
                    tracked
                    requiresShipping
                    sku
                  }
                }
              }
            }
          }
        }
      }
    }
  `;

  const products = [];
  let cursor = null;
  const productQuery = `tag:${escapeQueryValue(tag)}`;

  do {
    const data = await shopifyGraphQL(query, { query: productQuery, cursor });
    const connection = data.products;
    products.push(...(connection.edges || []).map((edge) => edge.node));
    cursor = connection.pageInfo.hasNextPage ? connection.pageInfo.endCursor : null;
  } while (cursor);

  return products;
}

function normalizeTitle(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function summarizeProducts(variants) {
  const products = new Map();

  for (const variant of variants) {
    const current = products.get(variant.art_code) || {
      art_code: variant.art_code,
      product_title: variant.product_title,
      phase1_color: variant.phase1_color,
      variant_count: 0,
    };

    current.variant_count += 1;
    products.set(variant.art_code, current);
  }

  return [...products.values()].sort((a, b) => a.art_code.localeCompare(b.art_code));
}

function writeReport({ tag, shopifyProducts, stagedProducts, stagedVariants, unmatchedProducts, source, output }) {
  const lines = [
    `# ${tag.toUpperCase()} Tagged Product Staged Rollout Report`,
    '',
    `Generated: ${output.generated_at}`,
    `Shopify store: ${process.env.SHOPIFY_STORE_DOMAIN}`,
    `Tag filter: \`${tag}\``,
    `Mode: dry-run preparation only`,
    '',
    '## Current Understanding',
    '',
    `Shopify currently has ${shopifyProducts.length} product(s) tagged \`${tag}\`. The local Phase 1 generator produced ${source.variants.length} candidate SKU variants before tag filtering. This staged file narrows the rollout to matched tagged products only.`,
    '',
    '## Before State',
    '',
    '| Product | Handle | Status | Current Variants | Current SKUs Present |',
    '|---|---|---:|---:|---:|',
  ];

  for (const product of shopifyProducts) {
    const variants = product.variants?.edges || [];
    const skuCount = variants.filter((edge) => edge.node.sku || edge.node.inventoryItem?.sku).length;
    lines.push(`| ${product.title.replaceAll('|', '\\|')} | ${product.handle} | ${product.status || ''} | ${variants.length} | ${skuCount} |`);
  }

  lines.push(
    '',
    '## Proposed After State',
    '',
    '| Art Code | Product | Phase 1 Color | Generated Variants |',
    '|---|---|---:|---:|'
  );

  for (const product of stagedProducts) {
    lines.push(`| ${product.art_code} | ${product.product_title.replaceAll('|', '\\|')} | ${product.phase1_color} | ${product.variant_count} |`);
  }

  lines.push(
    '',
    '## Validation Summary',
    '',
    `- Staged products matched to generated SKU data: ${stagedProducts.length}`,
    `- Staged variants prepared: ${stagedVariants.length}`,
    `- Tagged Shopify products without local Phase 1 SKU data: ${unmatchedProducts.length}`,
    `- Source collision count from generator: ${source.summary?.collision_with_current ?? 'unknown'}`,
    `- Source duplicate-in-run count from generator: ${source.summary?.duplicate_in_run ?? 'unknown'}`,
    ''
  );

  if (unmatchedProducts.length > 0) {
    lines.push('## Unmatched Products', '', '| Product | Handle | Reason |', '|---|---|---|');
    for (const product of unmatchedProducts) {
      lines.push(`| ${product.title.replaceAll('|', '\\|')} | ${product.handle} | No exact title match in generated Phase 1 SKU map |`);
    }
    lines.push('');
  }

  lines.push(
    '## Required Commands',
    '',
    'Dry-run only:',
    '',
    '```bash',
    `SKU_MAP_INPUT=data/${OUTPUT_SLUG}-staged-sku-map.json DRY_RUN=true node scripts/push-variants.js`,
    '```',
    '',
    'Live staged push after explicit approval:',
    '',
    '```bash',
    `SKU_MAP_INPUT=data/${OUTPUT_SLUG}-staged-sku-map.json DRY_RUN=false LIVE_SHOPIFY_APPROVED=true node scripts/push-variants.js`,
    '```',
    '',
    '## Risks And Mitigations',
    '',
    '- Live mutation remains blocked unless `LIVE_SHOPIFY_APPROVED=true` is explicitly provided.',
    '- The first run should remain scoped to the staged tag file; do not use full `data/sku-map.json` for this client-approved sample.',
    '- Any unmatched tagged product must be corrected in the source workbook or local override file before it can be included safely.',
    ''
  );

  fs.writeFileSync(REPORT_PATH, `${lines.join('\n')}\n`, 'utf8');
}

async function main() {
  if (!TAG) fail('STAGED_TAG cannot be blank.');
  assertEnv();

  const source = loadJson(DEFAULT_SKU_MAP_PATH);
  const sourceVariants = Array.isArray(source.variants) ? source.variants : [];
  if (sourceVariants.length === 0) {
    fail('data/sku-map.json has no generated variants. Run npm run generate first.');
  }

  console.log(`[stage-tag] Fetching Shopify products tagged '${TAG}'...`);
  const shopifyProducts = await fetchProductsByTag(TAG);
  const taggedTitles = new Set(shopifyProducts.map((product) => normalizeTitle(product.title)));
  const stagedVariants = sourceVariants.filter((variant) => taggedTitles.has(normalizeTitle(variant.product_title)));
  const stagedProducts = summarizeProducts(stagedVariants);
  const matchedTitles = new Set(stagedProducts.map((product) => normalizeTitle(product.product_title)));
  const unmatchedProducts = shopifyProducts.filter((product) => !matchedTitles.has(normalizeTitle(product.title)));

  if (shopifyProducts.length === 0) {
    fail(`No Shopify products found with tag '${TAG}'.`);
  }

  if (stagedVariants.length === 0) {
    fail(`Products were found for tag '${TAG}', but none matched generated Phase 1 SKU data by exact title.`);
  }

  const output = {
    generated_at: new Date().toISOString(),
    source_generated_at: source.generated_at || null,
    dry_run: true,
    staged: true,
    stage_filter: {
      mode: 'SHOPIFY_TAG',
      tag: TAG,
      matched_art_codes: stagedProducts.map((product) => product.art_code),
      unmatched_shopify_products: unmatchedProducts.map((product) => ({
        title: product.title,
        handle: product.handle,
      })),
    },
    summary: {
      ...(source.summary || {}),
      source_variants: sourceVariants.length,
      tagged_shopify_products: shopifyProducts.length,
      staged_products: stagedProducts.length,
      variants_generated: stagedVariants.length,
      unmatched_shopify_products: unmatchedProducts.length,
    },
    variants: stagedVariants,
  };

  fs.writeFileSync(STAGED_MAP_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  fs.writeFileSync(SHOPIFY_PRODUCTS_PATH, `${JSON.stringify({
    generated_at: output.generated_at,
    tag: TAG,
    products: shopifyProducts,
  }, null, 2)}\n`, 'utf8');
  writeReport({ tag: TAG, shopifyProducts, stagedProducts, stagedVariants, unmatchedProducts, source, output });

  console.log(`[stage-tag] Shopify tagged products: ${shopifyProducts.length}`);
  console.log(`[stage-tag] Staged products: ${stagedProducts.length}`);
  console.log(`[stage-tag] Staged variants: ${stagedVariants.length}`);
  console.log(`[stage-tag] Unmatched tagged products: ${unmatchedProducts.length}`);
  console.log(`[stage-tag] Wrote ${path.relative(ROOT, STAGED_MAP_PATH)}`);
  console.log(`[stage-tag] Wrote ${path.relative(ROOT, SHOPIFY_PRODUCTS_PATH)}`);
  console.log(`[stage-tag] Wrote ${path.relative(ROOT, REPORT_PATH)}`);
}

main().catch((error) => fail(`Unexpected staging failure: ${error.message}`));
