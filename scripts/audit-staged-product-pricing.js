#!/usr/bin/env node

require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const { resolveShopifyProduct } = require('./lib/shopify-product-resolver');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const REPORTS_DIR = path.join(ROOT, 'reports');
const DEFAULT_SKU_MAP_PATH = path.join(DATA_DIR, 'staged-sku-map.json');
const SKU_MAP_PATH = process.env.SKU_MAP_INPUT
  ? path.resolve(ROOT, process.env.SKU_MAP_INPUT)
  : DEFAULT_SKU_MAP_PATH;
const REPORT_PATH = path.join(REPORTS_DIR, `staged-pricing-audit-${new Date().toISOString().slice(0, 10)}.md`);
const SIZE_ORDER = ['2T', '3T', '4T', '5T', '6T', 'XS', 'S', 'M', 'L', 'XL', '2X', '3X', '4X', '5X', '6X'];

function fail(message) {
  console.error(`[audit:pricing] ERROR: ${message}`);
  process.exit(1);
}

function loadSkuMap() {
  if (!fs.existsSync(SKU_MAP_PATH)) {
    fail(`Missing ${path.relative(ROOT, SKU_MAP_PATH)}. Run npm run stage first.`);
  }

  try {
    return JSON.parse(fs.readFileSync(SKU_MAP_PATH, 'utf8'));
  } catch (error) {
    fail(`Invalid ${path.relative(ROOT, SKU_MAP_PATH)}: ${error.message}`);
  }
}

function money(value) {
  const number = Number.parseFloat(String(value ?? 0));
  return Number.isFinite(number) ? number.toFixed(2) : '0.00';
}

function escapeMd(text) {
  return String(text ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function mdTable(headers, rows) {
  if (rows.length === 0) return '_None._';

  return [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.map((cell) => escapeMd(cell)).join(' | ')} |`)
  ].join('\n');
}

function sizeSortKey(size) {
  const normalized = String(size || '').toUpperCase();
  const directIndex = SIZE_ORDER.indexOf(normalized);
  if (directIndex >= 0) return directIndex;

  const numericMatch = normalized.match(/^(\d+)(X|XL|T)$/);
  if (numericMatch) {
    const count = Number.parseInt(numericMatch[1], 10);
    const suffix = numericMatch[2];
    if (suffix === 'T') return 100 + count;
    if (suffix === 'X' || suffix === 'XL') return 200 + count;
  }

  return 1000 + normalized.charCodeAt(0);
}

async function shopifyGraphQL(query, variables = {}) {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_ACCESS_TOKEN;

  if (!domain || !token) {
    throw new Error('Missing SHOPIFY_STORE_DOMAIN or SHOPIFY_ACCESS_TOKEN in environment.');
  }

  const url = `https://${domain}/admin/api/2024-01/graphql.json`;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': token,
        },
        body: JSON.stringify({ query, variables }),
      });

      const data = await response.json();
      if (data.errors) {
        const errors = Array.isArray(data.errors) ? data.errors : [data.errors];
        throw new Error(`GraphQL Error: ${JSON.stringify(errors)}`);
      }

      return data.data;
    } catch (error) {
      if (attempt === 3) {
        throw new Error(`Shopify read-only audit failed after 3 attempts: ${error.message}`);
      }
      console.warn(`[audit:pricing] Read-only Shopify query failed (attempt ${attempt}/3): ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }

  return null;
}

function groupByProduct(variants) {
  return variants.reduce((acc, variant) => {
    const key = variant.product_title;
    if (!acc[key]) acc[key] = [];
    acc[key].push(variant);
    return acc;
  }, {});
}

function summarizePlannedStyles(stagedVariants) {
  const byStyle = stagedVariants.reduce((acc, variant) => {
    if (!acc[variant.style]) {
      acc[variant.style] = {
        style: variant.style,
        prices: {},
      };
    }

    const priceKey = money(variant.retail_price);
    if (!acc[variant.style].prices[priceKey]) acc[variant.style].prices[priceKey] = [];
    acc[variant.style].prices[priceKey].push(variant.size);
    return acc;
  }, {});

  return Object.values(byStyle)
    .sort((a, b) => a.style.localeCompare(b.style))
    .map((entry) => {
      const summary = Object.entries(entry.prices)
        .sort((a, b) => Number.parseFloat(a[0]) - Number.parseFloat(b[0]))
        .map(([price, sizes]) => `${sizes.sort((a, b) => sizeSortKey(a) - sizeSortKey(b)).join(', ')} → $${price}`)
        .join('; ');
      return [entry.style, summary];
    });
}

function analyzeProduct(title, stagedVariants, shopifyProduct, shopifyError = null, resolution = null) {
  const stagedBySku = Object.fromEntries(stagedVariants.map((variant) => [variant.sku, variant]));
  const liveVariants = shopifyProduct
    ? (shopifyProduct.variants?.edges || []).map((edge) => edge.node)
    : [];
  const liveBySku = Object.fromEntries(liveVariants.filter((variant) => variant.sku).map((variant) => [variant.sku, variant]));

  const matchingSkus = Object.keys(stagedBySku).filter((sku) => liveBySku[sku]);
  const priceChanges = matchingSkus
    .map((sku) => {
      const staged = stagedBySku[sku];
      const live = liveBySku[sku];
      const stagedPrice = money(staged.retail_price);
      const livePrice = money(live.price);
      return {
        sku,
        style: staged.style,
        size: staged.size,
        livePrice,
        stagedPrice,
        delta: (Number.parseFloat(stagedPrice) - Number.parseFloat(livePrice)).toFixed(2),
      };
    })
    .filter((row) => row.livePrice !== row.stagedPrice)
    .sort((a, b) => a.sku.localeCompare(b.sku));

  const unchangedPriceCount = matchingSkus.length - priceChanges.length;
  const newVariants = stagedVariants
    .filter((variant) => !liveBySku[variant.sku])
    .sort((a, b) => a.sku.localeCompare(b.sku));
  const extraLiveVariants = liveVariants
    .filter((variant) => variant.sku && !stagedBySku[variant.sku])
    .sort((a, b) => String(a.sku).localeCompare(String(b.sku)));

  return {
    title,
    artCode: stagedVariants[0]?.art_code || '',
    stagedVariantCount: stagedVariants.length,
    liveVariantCount: liveVariants.length,
    matchingSkuCount: matchingSkus.length,
    priceChangeCount: priceChanges.length,
    unchangedPriceCount,
    newVariantCount: newVariants.length,
    extraLiveVariantCount: extraLiveVariants.length,
    liveCompareAtCount: liveVariants.filter((variant) => variant.compareAtPrice !== null).length,
    plannedStyles: summarizePlannedStyles(stagedVariants),
    priceChanges,
    newVariants,
    extraLiveVariants,
    foundInShopify: Boolean(shopifyProduct),
    shopifyError,
    resolvedTitle: shopifyProduct?.title || null,
    resolvedHandle: shopifyProduct?.handle || null,
    resolvedBy: resolution,
  };
}

function buildReport(audits, skuMap) {
  const lines = [
    '# Staged Pricing Audit',
    '',
    `Generated: ${new Date().toISOString()}`,
    `SKU map input: ${path.relative(ROOT, SKU_MAP_PATH)}`,
    `Dry run flag in staged file: ${skuMap.dry_run}`,
    '',
    '> This audit is read-only. It queries Shopify for current variant prices and compares them against the staged local output. It does not mutate Shopify.',
    '',
    '## Summary',
    '',
    mdTable(
      ['Product', 'Art Code', 'Staged', 'Live', 'Matching SKU', 'Price Changes', 'Would Create', 'Extra Live'],
      audits.map((audit) => [
        audit.title,
        audit.artCode,
        audit.stagedVariantCount,
        audit.foundInShopify ? audit.liveVariantCount : (audit.shopifyError ? 'Blocked' : 'Not found'),
        audit.matchingSkuCount,
        audit.priceChangeCount,
        audit.newVariantCount,
        audit.extraLiveVariantCount,
      ])
    ),
    '',
    '## Safety Notes',
    '',
    '- The current staged Bengal Tiger work remains local + dry-run only.',
    '- A future live push updates variant `price`, `sku`, `Style`, and `Size` option values for staged SKUs, plus product metafields.',
    '- The live push script does not send `compareAtPrice`, inventory, media, theme, or product description updates.',
    '- Extra live variants that are not in the staged file are removed or repurposed during exact-sync live pushes.',
    ''
  ];

  for (const audit of audits) {
    lines.push(`## ${audit.title}`);
    lines.push('');

    if (audit.shopifyError) {
      lines.push(`- Shopify product lookup result: blocked`);
      lines.push(`- Reason: ${audit.shopifyError}`);
      lines.push(`- Staged variants prepared: ${audit.stagedVariantCount}`);
      lines.push('');
      lines.push('### Planned Variant Pricing');
      lines.push('');
      lines.push(mdTable(['Style', 'Planned Prices By Size'], audit.plannedStyles));
      lines.push('');
      lines.push('> Live price comparison could not be completed until the Shopify access token is fixed. The planned staged prices below are still accurate for review.');
      lines.push('');
      continue;
    }

    if (!audit.foundInShopify) {
      lines.push(`- Shopify product lookup result: not found`);
      lines.push(`- Staged variants prepared: ${audit.stagedVariantCount}`);
      lines.push('');
      lines.push('### Planned Variant Pricing');
      lines.push('');
      lines.push(mdTable(['Style', 'Planned Prices By Size'], audit.plannedStyles));
      lines.push('');
      continue;
    }

    lines.push(`- Shopify product lookup result: found`);
    lines.push(`- Resolved live product: ${audit.resolvedTitle} (${audit.resolvedHandle || 'no-handle'}) via ${audit.resolvedBy}`);
    lines.push(`- Staged variants: ${audit.stagedVariantCount}`);
    lines.push(`- Current live variants on product: ${audit.liveVariantCount}`);
    lines.push(`- Matching staged/live SKUs: ${audit.matchingSkuCount}`);
    lines.push(`- Matching SKUs with price changes: ${audit.priceChangeCount}`);
    lines.push(`- Matching SKUs with unchanged price: ${audit.unchangedPriceCount}`);
    lines.push(`- Staged SKUs that would be created: ${audit.newVariantCount}`);
    lines.push(`- Existing live SKUs not in staged file: ${audit.extraLiveVariantCount}`);
    lines.push(`- Live variants with compare-at price currently set: ${audit.liveCompareAtCount}`);
    lines.push('');

    lines.push('### Planned Variant Pricing');
    lines.push('');
    lines.push(mdTable(['Style', 'Planned Prices By Size'], audit.plannedStyles));
    lines.push('');

    lines.push('### Price Changes If Pushed Live');
    lines.push('');
    lines.push(mdTable(
      ['SKU', 'Style', 'Size', 'Live Price', 'Staged Price', 'Delta'],
      audit.priceChanges.map((row) => [row.sku, row.style, row.size, `$${row.livePrice}`, `$${row.stagedPrice}`, Number.parseFloat(row.delta) >= 0 ? `+$${row.delta}` : `-$${money(Math.abs(Number.parseFloat(row.delta)))}`])
    ));
    lines.push('');

    lines.push('### New Variants That Would Be Created');
    lines.push('');
    lines.push(mdTable(
      ['SKU', 'Style', 'Size', 'Planned Price'],
      audit.newVariants.slice(0, 40).map((variant) => [variant.sku, variant.style, variant.size, `$${money(variant.retail_price)}`])
    ));
    if (audit.newVariants.length > 40) {
      lines.push('');
      lines.push(`_Showing first 40 of ${audit.newVariants.length} new variants._`);
    }
    lines.push('');

    lines.push('### Existing Live Variants Not In Staged File');
    lines.push('');
    lines.push(mdTable(
      ['SKU', 'Live Price', 'Compare At Price'],
      audit.extraLiveVariants.slice(0, 40).map((variant) => [variant.sku || '(blank sku)', `$${money(variant.price)}`, variant.compareAtPrice === null ? '' : `$${money(variant.compareAtPrice)}`])
    ));
    if (audit.extraLiveVariants.length > 40) {
      lines.push('');
      lines.push(`_Showing first 40 of ${audit.extraLiveVariants.length} extra live variants._`);
    }
    lines.push('');
  }

  return `${lines.join('\n')}\n`;
}

async function main() {
  const skuMap = loadSkuMap();
  const variants = skuMap.variants || [];
  if (variants.length === 0) {
    fail(`No variants found in ${path.relative(ROOT, SKU_MAP_PATH)}. Run npm run stage first.`);
  }

  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const grouped = groupByProduct(variants);
  const audits = [];

  for (const [title, stagedVariants] of Object.entries(grouped)) {
    console.log(`[audit:pricing] Reading Shopify prices for ${title}...`);
    let product = null;
    let shopifyError = null;
    let resolution = null;

    try {
      const resolved = await resolveShopifyProduct({
        shopifyGraphQL,
        title,
        artCode: stagedVariants[0]?.art_code,
        logPrefix: '[audit:pricing]',
      });
      product = resolved.product;
      resolution = resolved.resolution;
    } catch (error) {
      shopifyError = error.message;
      console.warn(`[audit:pricing] Shopify read-only comparison blocked for ${title}: ${shopifyError}`);
    }

    audits.push(analyzeProduct(title, stagedVariants, product, shopifyError, resolution));
  }

  const report = buildReport(audits.sort((a, b) => a.title.localeCompare(b.title)), skuMap);
  fs.writeFileSync(REPORT_PATH, report, 'utf8');

  console.log(`[audit:pricing] Wrote ${path.relative(ROOT, REPORT_PATH)}`);
  for (const audit of audits) {
    console.log(`[audit:pricing] ${audit.title}: staged=${audit.stagedVariantCount}, live=${audit.foundInShopify ? audit.liveVariantCount : (audit.shopifyError ? 'blocked' : 'not-found')}, changes=${audit.priceChangeCount}, creates=${audit.newVariantCount}, extraLive=${audit.extraLiveVariantCount}`);
  }
}

main().catch((error) => fail(error.message));