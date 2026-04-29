#!/usr/bin/env node

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const SKU_MAP_PATH = path.join(DATA_DIR, 'sku-map.json');

function fail(message) {
  console.error(`[push] ERROR: ${message}`);
  process.exit(1);
}

function loadSkuMap() {
  if (!fs.existsSync(SKU_MAP_PATH)) {
    fail('Missing data/sku-map.json. Run npm run generate first.');
  }

  try {
    return JSON.parse(fs.readFileSync(SKU_MAP_PATH, 'utf8'));
  } catch (error) {
    fail(`Invalid data/sku-map.json: ${error.message}`);
  }
}

function writeSnapshot(skuMap) {
  const stamp = new Date().toISOString().replaceAll(':', '-');
  const filePath = path.join(DATA_DIR, `snapshot-${stamp}.json`);
  fs.writeFileSync(
    filePath,
    `${JSON.stringify({ created_at: new Date().toISOString(), sku_map_summary: skuMap.summary, variants: skuMap.variants }, null, 2)}\n`,
    'utf8'
  );
  return filePath;
}

function main() {
  const dryRun = String(process.env.DRY_RUN).toLowerCase() !== 'false';
  const skuMap = loadSkuMap();
  const snapshotPath = writeSnapshot(skuMap);

  console.log(`[push] Snapshot saved: ${path.relative(ROOT, snapshotPath)}`);
  console.log(`[push] Prepared variants: ${skuMap?.variants?.length || 0}`);

  if (dryRun) {
    console.log('[push] DRY_RUN=true -> no Shopify mutations executed.');
    return;
  }

  fail('Live Shopify bulk mutation implementation is pending. Keep DRY_RUN=true until implemented and approved.');
}

main();
