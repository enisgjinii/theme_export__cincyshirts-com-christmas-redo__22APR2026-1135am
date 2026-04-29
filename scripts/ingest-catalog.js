const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');

require('dotenv').config();

function envOrDefault(key, fallback) {
  const value = process.env[key];
  if (!value || value === 'replace_me' || value.startsWith('your_')) return fallback;
  return value;
}

const SHEET_ID = envOrDefault('SPREADSHEET_ID', '1Nh3yAfVGSQOHAEJM_8dCIym-rk5bCZGb6XYVibwn3GE');
const GARMENT_CATALOG_GID = envOrDefault('GARMENT_CATALOG_GID', '1787795859');
const URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&gid=${GARMENT_CATALOG_GID}`;

const ROOT = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.join(ROOT, 'data', 'garment-catalog.json');

function fail(message) {
  console.error(`[ingest] ERROR: ${message}`);
  process.exit(1);
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = '';
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (quoted) {
      if (char === '"' && next === '"') {
        value += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        value += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(value);
      value = '';
    } else if (char === '\n') {
      row.push(value);
      rows.push(row);
      row = [];
      value = '';
    } else if (char !== '\r') {
      value += char;
    }
  }

  if (value || row.length) {
    row.push(value);
    rows.push(row);
  }

  return rows;
}

// Mapping helpers
function mapGarmentAndBrand(garmentName, brandName) {
  const g = garmentName.toUpperCase();
  const b = brandName.toUpperCase();
  
  let garment_code = 'UNKNOWN';
  let brand_code = 'UNKNOWN';

  if (g.includes('YOUTH') || g.includes('TODDLER') || g.includes('CROPPED')) {
    garment_code = 'UNKNOWN';
  } else if (g.includes('HOODED SWEATSHIRT') || g.includes('HOODIE')) {
    garment_code = 'HOOD';
  } else if (g.includes('CREWNECK SWEATSHIRT') || g.includes('CREWNECK')) {
    garment_code = 'CREW';
  } else if (g.includes('UNISEX T SHIRT') || g.includes('PREMIUM POLY BLEND')) {
    garment_code = 'TEE';
  } else if (g.includes('LONG SLEEVE')) {
    garment_code = 'LSL';
  } else if (g.includes("WOMEN'S")) {
    garment_code = 'LTEE';
  } else if (g.includes('YOUTH') || g.includes('TODDLER')) {
    garment_code = 'YTEE';
  } else if (g.includes('TANK')) {
    garment_code = 'TANK';
  } else if (g.includes('COMFORT COLORS')) {
    garment_code = 'TEE';
  }

  if (b.includes('GILDAN') || b.includes('GL18000') || b.includes('185000B') || b.includes('18000B')) brand_code = 'GILDAN';
  else if (b.includes('NEXT LEVEL')) brand_code = 'NEXT';
  else if (b.includes('BELLA') || b.includes('BC')) brand_code = 'BELLA';
  else if (b.includes('COMFORT COLORS')) brand_code = 'CC';
  else if (b.includes('INDEPENDENT')) brand_code = 'IND';
  else if (b.includes('RABBIT SKINS')) brand_code = 'RS'; // New brand for toddler

  return { garment_code, brand_code };
}

https.get(URL, (res) => {
  if (res.statusCode < 200 || res.statusCode >= 300) {
    fail(`Failed to fetch Google Sheet CSV. HTTP ${res.statusCode}`);
  }

  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const rows = parseCsv(data).filter(row => row.some(value => String(value).trim()));
    const [header, ...records] = rows;

    if (!header || records.length === 0) {
      fail('No garment catalog rows found in Google Sheet CSV.');
    }

    const catalogMap = new Map();
    const skippedRows = [];

    for (let i = 0; i < records.length; i += 1) {
      const row = records[i].map(value => String(value || '').trim());
      if (row.length < 6) {
        skippedRows.push({ row: i + 2, reason: 'missing_columns' });
        continue;
      }
      const [garmentName, brandName, rawColor, colorVariantName, size, price] = row;
      
      const { garment_code, brand_code } = mapGarmentAndBrand(garmentName, brandName);

      if (garment_code === 'UNKNOWN' || brand_code === 'UNKNOWN') {
        skippedRows.push({
          row: i + 2,
          reason: 'unmapped_garment_or_brand',
          garment: garmentName,
          brand: brandName
        });
        continue;
      }
      
      // Clean up color
      let color = colorVariantName.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!color) color = rawColor.toUpperCase().replace(/[^A-Z0-9]/g, '');

      // Clean up size
      const cleanSize = size.toUpperCase().replace(/\s+/g, '');
      const retailPrice = Number.parseFloat(price);

      if (!color || !cleanSize || Number.isNaN(retailPrice)) {
        skippedRows.push({ row: i + 2, reason: 'missing_color_size_or_price' });
        continue;
      }
      
      const key = `${garment_code}-${brand_code}`;
      if (!catalogMap.has(key)) {
        catalogMap.set(key, {
          garment_code,
          brand_code,
          colors_available: new Set(),
          sizes_available: new Set(),
          price_by_size: {},
          base_price: 15.00, // default
          retail_price: retailPrice
        });
      }
      
      const entry = catalogMap.get(key);
      entry.colors_available.add(color);
      entry.sizes_available.add(cleanSize);
      entry.price_by_size[cleanSize] = retailPrice;
      entry.retail_price = Math.min(entry.retail_price, retailPrice);
    }

    const result = Array.from(catalogMap.values()).map(entry => ({
      garment_code: entry.garment_code,
      brand_code: entry.brand_code,
      colors_available: Array.from(entry.colors_available).sort(),
      sizes_available: Array.from(entry.sizes_available).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
      price_by_size: Object.fromEntries(Object.entries(entry.price_by_size).sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }))),
      base_price: entry.base_price,
      retail_price: entry.retail_price
    })).sort((a, b) => `${a.garment_code}-${a.brand_code}`.localeCompare(`${b.garment_code}-${b.brand_code}`));

    fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
    console.log(`[ingest] Fetched garment catalog gid=${GARMENT_CATALOG_GID}`);
    console.log(`[ingest] Saved ${result.length} garment/brand groupings to data/garment-catalog.json`);
    console.log(`[ingest] Skipped rows: ${skippedRows.length}`);
    if (skippedRows.length > 0) {
      console.log(`[ingest] First skipped rows: ${JSON.stringify(skippedRows.slice(0, 10))}`);
    }
  });
}).on('error', (err) => {
  fail(`Request failed: ${err.message}`);
});
