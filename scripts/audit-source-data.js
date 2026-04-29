#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const REPORT_PATH = path.join(DATA_DIR, 'source-audit-report.md');
const PRODUCT_WORKBOOK_ID = '1FOTlS_EjSgcrJcy12DT_36kcwG4-r98tQkiWiyn12I8';
const GARMENT_WORKBOOK_ID = '1Nh3yAfVGSQOHAEJM_8dCIym-rk5bCZGb6XYVibwn3GE';
const GARMENT_CATALOG_GID = '1787795859';

function fail(message) {
  console.error(`[audit] ERROR: ${message}`);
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

    if (char === '"') quoted = true;
    else if (char === ',') {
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

function fetchText(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode < 200 || res.statusCode >= 300) {
        reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        return;
      }

      let data = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

function countBy(items, keyFn) {
  return items.reduce((acc, item) => {
    const key = keyFn(item);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

function table(rows) {
  if (rows.length === 0) return '_No rows._';
  return ['| Key | Count |', '| --- | ---: |', ...rows.map(([key, count]) => `| ${key} | ${count} |`)].join('\n');
}

function artPrefix(artCode) {
  const match = String(artCode || '').trim().match(/^([A-Z]+)/i);
  return match ? match[1].toUpperCase() : 'blank_or_unknown';
}

async function main() {
  const masterCsv = await fetchText(`https://docs.google.com/spreadsheets/d/${PRODUCT_WORKBOOK_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent('Master List')}`);
  const csHitCsv = await fetchText(`https://docs.google.com/spreadsheets/d/${PRODUCT_WORKBOOK_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent('CS HIT DETAIL')}`);
  const garmentCsv = await fetchText(`https://docs.google.com/spreadsheets/d/${GARMENT_WORKBOOK_ID}/gviz/tq?tqx=out:csv&gid=${GARMENT_CATALOG_GID}`);

  const masterRows = parseCsv(masterCsv).filter(row => row.some(value => String(value).trim()));
  const csRows = parseCsv(csHitCsv).filter(row => row.some(value => String(value).trim()));
  const garmentRows = parseCsv(garmentCsv).filter(row => row.some(value => String(value).trim()));

  const masterDataRows = masterRows.filter(row => /^[A-Z]+\d+/i.test(String(row[0] || '').trim()));
  const cnMasterRows = masterDataRows.filter(row => /^CN\d+/i.test(String(row[0] || '').trim()));
  const cnFourDigitRows = cnMasterRows.filter(row => /^CN\d{4}$/i.test(String(row[0] || '').trim()));
  const cnFiveDigitRows = cnMasterRows.filter(row => /^CN\d{5}$/i.test(String(row[0] || '').trim()));
  const csDataRows = csRows.slice(1).filter(row => row.some(value => String(value).trim()));
  const csArtRows = csDataRows.filter(row => /^CN\d+/i.test(String(row[0] || '').trim()));
  const csSkuRows = csDataRows.filter(row => String(row[1] || '').trim());

  const prefixCounts = Object.entries(countBy(masterDataRows, row => artPrefix(row[0]))).sort((a, b) => a[0].localeCompare(b[0]));

  const lines = [
    '# Source Data Audit',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    '## Product Workbook',
    '',
    `- Workbook: ${PRODUCT_WORKBOOK_ID}`,
    `- Master List rows with art-like code: ${masterDataRows.length}`,
    `- Master List CN rows: ${cnMasterRows.length}`,
    `- Master List CN 4-digit rows: ${cnFourDigitRows.length}`,
    `- Master List CN 5-digit rows: ${cnFiveDigitRows.length}`,
    `- CS HIT DETAIL data rows: ${csDataRows.length}`,
    `- CS HIT DETAIL CN art rows: ${csArtRows.length}`,
    `- CS HIT DETAIL rows with current SKU: ${csSkuRows.length}`,
    '',
    '## Master List Prefix Counts',
    '',
    table(prefixCounts),
    '',
    '## Garment Workbook',
    '',
    `- Workbook: ${GARMENT_WORKBOOK_ID}`,
    `- Garment catalog rows including header: ${garmentRows.length}`,
    '',
    '## Phase 1 Decisions Needed',
    '',
    '- Approved Phase 1 rule: Cincy art codes may be CN + 4 or 5 digits.',
    '- Source data contains both CN0000 and CN00000 art codes.',
    '- Production push still requires clean single-color product rows and reviewed collision output.',
    '- Confirm whether youth/cropped fleece rows remain out of Phase 1 or get new approved garment codes.',
    ''
  ];

  fs.writeFileSync(REPORT_PATH, `${lines.join('\n')}\n`, 'utf8');
  console.log(`[audit] Wrote ${path.relative(ROOT, REPORT_PATH)}`);
  console.log(`[audit] Master CN rows: ${cnMasterRows.length}; 4-digit=${cnFourDigitRows.length}; 5-digit=${cnFiveDigitRows.length}`);
}

main().catch((error) => fail(error.message));
