#!/usr/bin/env node

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const SKU_MAP_PATH = path.join(DATA_DIR, 'sku-map.json');
const REPORT_PATH = path.join(DATA_DIR, 'local-run-report.md');

function fail(message) {
  console.error(`[report] ERROR: ${message}`);
  process.exit(1);
}

function loadJson(filePath) {
  if (!fs.existsSync(filePath)) {
    fail(`Missing required file: ${path.relative(ROOT, filePath)}`);
  }

  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    fail(`Invalid JSON in ${path.relative(ROOT, filePath)}: ${error.message}`);
  }
}

function latestSnapshotName() {
  const snapshots = fs
    .readdirSync(DATA_DIR)
    .filter((name) => name.startsWith('snapshot-') && name.endsWith('.json'))
    .sort();

  return snapshots[snapshots.length - 1] || 'none';
}

function countBy(items, key) {
  return items.reduce((acc, item) => {
    const value = item[key] || 'unknown';
    acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {});
}

function formatTable(rows) {
  if (rows.length === 0) return '_No rows._';

  return [
    '| Key | Count |',
    '| --- | ---: |',
    ...rows.map(([key, count]) => `| ${key} | ${count} |`)
  ].join('\n');
}

function main() {
  const skuMap = loadJson(SKU_MAP_PATH);
  const variants = Array.isArray(skuMap.variants) ? skuMap.variants : [];
  const byGarment = Object.entries(countBy(variants, 'garment_code')).sort();
  const byProduct = Object.entries(countBy(variants, 'product_title')).sort();
  const dryRun = String(process.env.DRY_RUN).toLowerCase() !== 'false';

  const lines = [
    '# Local Phase 1 Run Report',
    '',
    `Generated: ${new Date().toISOString()}`,
    `Dry run: ${dryRun ? 'true' : 'false'}`,
    `Latest snapshot: ${latestSnapshotName()}`,
    '',
    '## Summary',
    '',
    `- Products total: ${skuMap.summary?.products_total ?? 0}`,
    `- Products active: ${skuMap.summary?.products_active ?? 0}`,
    `- Variants generated: ${skuMap.summary?.variants_generated ?? 0}`,
    `- Fallback variants generated: ${skuMap.summary?.fallback_variants_generated ?? 0}`,
    `- Current SKU collisions skipped: ${skuMap.summary?.collision_with_current ?? 0}`,
    `- Duplicate SKUs skipped in run: ${skuMap.summary?.duplicate_in_run ?? 0}`,
    `- Invalid products skipped: ${skuMap.summary?.products_skipped_invalid ?? 0}`,
    `- Products with no variants: ${skuMap.summary?.products_with_no_variants ?? 0}`,
    '',
    '## Variants By Product',
    '',
    formatTable(byProduct),
    '',
    '## Variants By Garment',
    '',
    formatTable(byGarment),
    '',
    '## Local Safety Status',
    '',
    '- Shopify live mutation: not executed when DRY_RUN=true',
    '- Phase gate: Cincy Shirts only, single color_phase1 per design',
    '- Review output before approval: data/sku-map.json',
    '- Review snapshot before rollback planning: data/' + latestSnapshotName(),
    ''
  ];

  fs.writeFileSync(REPORT_PATH, `${lines.join('\n')}\n`, 'utf8');
  console.log(`[report] Wrote ${path.relative(ROOT, REPORT_PATH)}`);
}

main();
