#!/usr/bin/env node

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const CATALOG_PATH = path.join(DATA_DIR, 'garment-catalog.json');

const REQUIRED_ENV = [
  'SHOPIFY_STORE_DOMAIN',
  'SHOPIFY_ACCESS_TOKEN',
  'GOOGLE_SHEETS_API_KEY',
  'SPREADSHEET_ID',
  'DRY_RUN'
];

const ALLOWED_GARMENTS = new Set(['TEE', 'HOOD', 'CREW', 'LTEE', 'LSL', 'YTEE', 'TANK']);
const ALLOWED_BRANDS = new Set(['CC', 'BELLA', 'GILDAN', 'NEXT']);
const UPPER_TOKEN = /^[A-Z0-9]+$/;

function fail(message) {
  console.error(`[validate] ERROR: ${message}`);
  process.exit(1);
}

function loadJson(filePath) {
  if (!fs.existsSync(filePath)) {
    fail(`Missing required file: ${path.relative(ROOT, filePath)}`);
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (error) {
    fail(`Invalid JSON in ${path.relative(ROOT, filePath)}: ${error.message}`);
  }
}

function validateEnv() {
  const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
  if (missing.length) {
    fail(`Missing environment variables: ${missing.join(', ')}`);
  }

  if (process.env.SHOPIFY_STORE_DOMAIN !== 'cincyshirts.myshopify.com') {
    fail('SHOPIFY_STORE_DOMAIN must be cincyshirts.myshopify.com in Phase 1');
  }

  if (!['true', 'false'].includes(String(process.env.DRY_RUN).toLowerCase())) {
    fail('DRY_RUN must be true or false');
  }
}

function validateCatalog(catalog) {
  if (!Array.isArray(catalog)) {
    fail('garment-catalog.json must contain a top-level array');
  }

  if (catalog.length === 0) {
    fail('garment-catalog.json cannot be empty');
  }

  let errors = 0;

  for (let i = 0; i < catalog.length; i += 1) {
    const row = catalog[i];
    const label = `row ${i + 1}`;

    if (!ALLOWED_GARMENTS.has(row.garment_code)) {
      console.error(`[validate] ${label}: unsupported garment_code '${row.garment_code}'`);
      errors += 1;
    }

    if (!ALLOWED_BRANDS.has(row.brand_code)) {
      console.error(`[validate] ${label}: unsupported brand_code '${row.brand_code}'`);
      errors += 1;
    }

    if (!Array.isArray(row.colors_available) || row.colors_available.length === 0) {
      console.error(`[validate] ${label}: colors_available must be a non-empty array`);
      errors += 1;
    }

    if (!Array.isArray(row.sizes_available) || row.sizes_available.length === 0) {
      console.error(`[validate] ${label}: sizes_available must be a non-empty array`);
      errors += 1;
    }

    for (const color of row.colors_available || []) {
      if (!UPPER_TOKEN.test(color)) {
        console.error(`[validate] ${label}: color '${color}' must be uppercase alphanumeric`);
        errors += 1;
      }
    }

    for (const size of row.sizes_available || []) {
      if (!UPPER_TOKEN.test(size)) {
        console.error(`[validate] ${label}: size '${size}' must be uppercase`);
        errors += 1;
      }
    }
  }

  if (errors > 0) {
    fail(`Catalog validation failed with ${errors} issue(s)`);
  }

  console.log(`[validate] Catalog looks good (${catalog.length} entries).`);
}

function main() {
  console.log('[validate] Starting Phase 1 catalog validation...');
  validateEnv();
  const catalog = loadJson(CATALOG_PATH);
  validateCatalog(catalog);
  console.log('[validate] Completed successfully.');
}

main();
