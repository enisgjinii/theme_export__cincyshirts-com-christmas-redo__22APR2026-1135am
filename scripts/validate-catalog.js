#!/usr/bin/env node

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const CATALOG_PATH = path.join(DATA_DIR, 'garment-catalog.json');
const PRODUCTS_PATH = path.join(DATA_DIR, 'products.json');
const CURRENT_SKUS_PATH = path.join(DATA_DIR, 'current-skus.json');
const OVERRIDES_PATH = path.join(DATA_DIR, 'phase1-overrides.json');

const REQUIRED_ENV = [
  'SHOPIFY_STORE_DOMAIN',
  'SHOPIFY_ACCESS_TOKEN',
  'GOOGLE_SHEETS_API_KEY',
  'SPREADSHEET_ID',
  'DRY_RUN'
];

const ALLOWED_GARMENTS = new Set(['TEE', 'HOOD', 'CREW', 'LTEE', 'LSL', 'YTEE', 'TANK']);
const ALLOWED_BRANDS = new Set(['CC', 'BELLA', 'GILDAN', 'NEXT', 'RS', 'IND']);
const UPPER_TOKEN = /^[A-Z0-9/]+$/;
const SIZE_TOKEN_RE = /^(XS|S|M|L|XL|[2-9]X|[2-9]XL|[2-6]T)$/;
const ART_CODE_RE = /^CN\d{4,5}$/;

function fail(message) {
  console.error(`[validate] ERROR: ${message}`);
  process.exit(1);
}

function loadJson(filePath, fallback = null) {
  if (!fs.existsSync(filePath)) {
    if (fallback !== null) return fallback;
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

    if (row.price_by_size && typeof row.price_by_size !== 'object') {
      console.error(`[validate] ${label}: price_by_size must be an object when present`);
      errors += 1;
    }

    for (const color of row.colors_available || []) {
      if (!UPPER_TOKEN.test(color)) {
        console.error(`[validate] ${label}: color '${color}' must be uppercase alphanumeric`);
        errors += 1;
      }
    }

    for (const size of row.sizes_available || []) {
      if (!SIZE_TOKEN_RE.test(size)) {
        console.error(`[validate] ${label}: size '${size}' is not a supported apparel size token`);
        errors += 1;
      }

      if (row.price_by_size && row.price_by_size[size] !== undefined && Number.isNaN(Number(row.price_by_size[size]))) {
        console.error(`[validate] ${label}: price_by_size.${size} must be numeric`);
        errors += 1;
      }
    }
  }

  if (errors > 0) {
    fail(`Catalog validation failed with ${errors} issue(s)`);
  }

  console.log(`[validate] Catalog looks good (${catalog.length} entries).`);
}

function validateProducts(products) {
  if (!Array.isArray(products)) {
    fail('products.json must contain a top-level array');
  }

  if (products.length === 0) {
    fail('products.json cannot be empty');
  }

  let errors = 0;
  const artCodes = new Set();

  for (let i = 0; i < products.length; i += 1) {
    const row = products[i];
    const label = `product row ${i + 1}`;

    if (!row.product_title || typeof row.product_title !== 'string') {
      console.error(`[validate] ${label}: product_title is required`);
      errors += 1;
    }

    const artCode = String(row.art_code || '').toUpperCase();
    if (!ART_CODE_RE.test(artCode)) {
      console.error(`[validate] ${label}: art_code must match CN0000 or CN00000 Phase 1 format`);
      errors += 1;
    } else if (artCodes.has(artCode)) {
      console.error(`[validate] ${label}: duplicate art_code '${artCode}'`);
      errors += 1;
    } else {
      artCodes.add(artCode);
    }

    if (Array.isArray(row.colors) && row.colors.length > 0) {
      console.error(`[validate] ${label}: colors array is Phase 2+ behavior; use exactly one color_phase1`);
      errors += 1;
    }

    const color = String(row.color_phase1 || '').toUpperCase();
    if (!UPPER_TOKEN.test(color)) {
      console.error(`[validate] ${label}: color_phase1 is required and must be uppercase alphanumeric`);
      errors += 1;
    }

    if (typeof row.active !== 'boolean') {
      console.error(`[validate] ${label}: active must be true or false`);
      errors += 1;
    }
  }

  if (errors > 0) {
    fail(`Product validation failed with ${errors} issue(s)`);
  }

  console.log(`[validate] Products look good (${products.length} entries).`);
}

function validateCurrentSkus(currentSkus) {
  if (!Array.isArray(currentSkus)) {
    fail('current-skus.json must contain a top-level array');
  }

  let errors = 0;
  const seen = new Set();

  for (let i = 0; i < currentSkus.length; i += 1) {
    const sku = String(currentSkus[i] || '').toUpperCase();
    const label = `current SKU row ${i + 1}`;

    if (!sku) {
      console.error(`[validate] ${label}: current SKU cannot be blank`);
      errors += 1;
    }

    if (seen.has(sku)) {
      console.error(`[validate] ${label}: duplicate current SKU '${sku}'`);
      errors += 1;
    }

    seen.add(sku);
  }

  if (errors > 0) {
    fail(`Current SKU validation failed with ${errors} issue(s)`);
  }

  console.log(`[validate] Current SKU reference looks good (${currentSkus.length} entries).`);
}

function validateOverrides(overrides, catalog) {
  if (!Array.isArray(overrides)) {
    fail('phase1-overrides.json must contain a top-level array');
  }

  let errors = 0;
  const seenArtCodes = new Set();
  const catalogColors = new Set(
    catalog.flatMap((row) => (row.colors_available || []).map((color) => String(color).toUpperCase()))
  );

  for (let i = 0; i < overrides.length; i += 1) {
    const row = overrides[i];
    const label = `override row ${i + 1}`;
    const artCode = String(row.art_code || '').toUpperCase();

    if (!ART_CODE_RE.test(artCode)) {
      console.error(`[validate] ${label}: art_code must match CN0000 or CN00000 Phase 1 format`);
      errors += 1;
    } else if (seenArtCodes.has(artCode)) {
      console.error(`[validate] ${label}: duplicate override art_code '${artCode}'`);
      errors += 1;
    } else {
      seenArtCodes.add(artCode);
    }

    if (row.product_title !== undefined && typeof row.product_title !== 'string') {
      console.error(`[validate] ${label}: product_title must be a string when present`);
      errors += 1;
    }

    if (row.color_phase1 !== undefined) {
      const color = String(row.color_phase1 || '').toUpperCase();
      if (!UPPER_TOKEN.test(color)) {
        console.error(`[validate] ${label}: color_phase1 must be uppercase alphanumeric when present`);
        errors += 1;
      }
    }

    if (row.fallback_color !== undefined) {
      const fallbackColor = String(row.fallback_color || '').toUpperCase();
      if (!UPPER_TOKEN.test(fallbackColor)) {
        console.error(`[validate] ${label}: fallback_color must be uppercase alphanumeric when present`);
        errors += 1;
      } else if (!catalogColors.has(fallbackColor)) {
        console.error(`[validate] ${label}: fallback_color '${fallbackColor}' does not exist in the garment catalog`);
        errors += 1;
      }
    }

    if (row.active !== undefined && typeof row.active !== 'boolean') {
      console.error(`[validate] ${label}: active must be true or false when present`);
      errors += 1;
    }
  }

  if (errors > 0) {
    fail(`Override validation failed with ${errors} issue(s)`);
  }

  console.log(`[validate] Phase 1 overrides look good (${overrides.length} entries).`);
}

function main() {
  console.log('[validate] Starting Phase 1 catalog validation...');
  validateEnv();
  const catalog = loadJson(CATALOG_PATH);
  const products = loadJson(PRODUCTS_PATH);
  const currentSkus = loadJson(CURRENT_SKUS_PATH);
  const overrides = loadJson(OVERRIDES_PATH, []);
  validateCatalog(catalog);
  validateProducts(products);
  validateOverrides(overrides, catalog);
  validateCurrentSkus(currentSkus);
  console.log('[validate] Completed successfully.');
}

main();
