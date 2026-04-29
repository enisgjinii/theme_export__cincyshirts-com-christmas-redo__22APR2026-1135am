#!/usr/bin/env node

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');

function fail(message) {
  console.error(`[rollback] ERROR: ${message}`);
  process.exit(1);
}

function getLatestSnapshotPath() {
  const snapshotFiles = fs
    .readdirSync(DATA_DIR)
    .filter((name) => name.startsWith('snapshot-') && name.endsWith('.json'))
    .sort();

  if (snapshotFiles.length === 0) {
    fail('No snapshot files found under data/. Nothing to rollback.');
  }

  return path.join(DATA_DIR, snapshotFiles[snapshotFiles.length - 1]);
}

function main() {
  const dryRun = String(process.env.DRY_RUN).toLowerCase() !== 'false';
  const latestSnapshot = getLatestSnapshotPath();
  const payload = JSON.parse(fs.readFileSync(latestSnapshot, 'utf8'));

  console.log(`[rollback] Loaded snapshot: ${path.relative(ROOT, latestSnapshot)}`);
  console.log(`[rollback] Snapshot variants: ${(payload.variants || []).length}`);

  if (dryRun) {
    console.log('[rollback] DRY_RUN=true -> rollback is a simulation only.');
    return;
  }

  fail('Live Shopify rollback implementation is pending. Keep DRY_RUN=true until implemented and approved.');
}

main();
