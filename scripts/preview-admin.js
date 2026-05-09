#!/usr/bin/env node

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const url = require('node:url');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const PORT = Number(process.env.PREVIEW_PORT || 3000);

function readJson(name, fallback) {
  const filePath = path.join(DATA_DIR, name);
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readText(name) {
  const filePath = path.join(DATA_DIR, name);
  if (!fs.existsSync(filePath)) return '';
  return fs.readFileSync(filePath, 'utf8');
}

function latestSnapshotName() {
  if (!fs.existsSync(DATA_DIR)) return 'none';
  const snapshots = fs.readdirSync(DATA_DIR).filter(name => name.startsWith('snapshot-') && name.endsWith('.json')).sort();
  return snapshots.at(-1) || 'none';
}

function buildState() {
  const skuMap = readJson('sku-map.json', { summary: {}, variants: [], skipped: {} });
  const products = readJson('products.json', []);
  const catalog = readJson('garment-catalog.json', []);
  const currentSkus = readJson('current-skus.json', []);
  const review = readJson('product-review.json', { summary: {}, items: [], skipped_rows: [] });
  const stagedSkuMap = readJson('staged-sku-map.json', { summary: {}, variants: [], stage_filter: {} });

  const variantsByArt = new Map();
  const variantsByProduct = new Map();
  for (const variant of skuMap.variants || []) {
    const artCode = variant.art_code || 'UNKNOWN';
    const productTitle = variant.product_title || 'Untitled';
    if (!variantsByArt.has(artCode)) variantsByArt.set(artCode, []);
    if (!variantsByProduct.has(productTitle)) variantsByProduct.set(productTitle, []);
    variantsByArt.get(artCode).push(variant);
    variantsByProduct.get(productTitle).push(variant);
  }

  const reviewByArt = new Map();
  for (const item of review.items || []) {
    if (!reviewByArt.has(item.art_code)) reviewByArt.set(item.art_code, []);
    reviewByArt.get(item.art_code).push(item);
  }

  const productsIndex = new Map();
  for (const product of products) {
    const artCode = product.art_code;
    const variantCount = (variantsByArt.get(artCode) || []).length;
    const reviewItems = reviewByArt.get(artCode) || [];
    productsIndex.set(artCode, {
      art_code: artCode,
      product_title: product.product_title,
      color_phase1: product.color_phase1,
      active: product.active,
      variant_count: variantCount,
      status: variantCount > 0 ? 'ready' : 'no_variants',
      review_count: reviewItems.length,
    });
  }

  for (const item of review.items || []) {
    if (!productsIndex.has(item.art_code)) {
      const itemVariants = variantsByArt.get(item.art_code) || [];
      const sampleVariant = itemVariants[0] || {};
      productsIndex.set(item.art_code, {
        art_code: item.art_code,
        product_title: item.product_title,
        color_phase1: sampleVariant.phase1_color || item.selected_color || '',
        active: false,
        variant_count: itemVariants.length,
        status: itemVariants.length > 0 ? 'ready' : (item.status || 'review'),
        review_count: 1,
      });
    }
  }

  const productList = Array.from(productsIndex.values()).sort((a, b) => a.art_code.localeCompare(b.art_code));
  const statusCounts = productList.reduce((acc, product) => {
    acc[product.status] = (acc[product.status] || 0) + 1;
    return acc;
  }, {});

  return {
    skuMap,
    stagedSkuMap,
    products,
    catalog,
    currentSkus,
    review,
    variantsByArt,
    variantsByProduct,
    reviewByArt,
    productList,
    statusCounts,
  };
}

function sendJson(res, payload) {
  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function sendHtml(res, html) {
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(html);
}

function renderApp() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Cincy Shirts Variant Admin Preview</title>
  <style>
    :root {
      --bg: #f6f7f9;
      --panel: #ffffff;
      --line: #d9dee7;
      --text: #17202e;
      --muted: #5d6979;
      --accent: #c92332;
      --accent-2: #0f766e;
      --warn: #b45309;
      --bad: #b91c1c;
      --nav: #0f172a;
      --shadow: 0 1px 2px rgba(15, 23, 42, .06), 0 8px 24px rgba(15, 23, 42, .07);
    }
    * { box-sizing: border-box; }
    html { overflow-x: hidden; scroll-behavior: smooth; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font: 14px/1.45 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      overflow-x: hidden;
    }
    header {
      position: sticky;
      top: 0;
      z-index: 10;
      background: #111827;
      color: white;
      border-bottom: 1px solid #0b1220;
    }
    .topbar {
      max-width: 1500px;
      margin: 0 auto;
      padding: 14px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand { font-weight: 750; font-size: 16px; }
    .subtle { color: #b7c1d1; font-size: 12px; }
    main {
      max-width: 1500px;
      margin: 0 auto;
      padding: 18px;
      display: grid;
      grid-template-columns: 220px 350px minmax(0, 1fr);
      gap: 18px;
    }
    .sidebar {
      position: sticky;
      top: 74px;
      align-self: start;
      background: var(--nav);
      color: white;
      border-radius: 8px;
      padding: 10px;
      box-shadow: var(--shadow);
    }
    .nav-link {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      padding: 10px 11px;
      border: 0;
      border-radius: 7px;
      background: transparent;
      color: #dbe4f0;
      text-align: left;
      text-decoration: none;
      font-weight: 700;
    }
    .nav-link:hover, .nav-link.active { background: rgba(255,255,255,.11); color: white; }
    .nav-help {
      color: #a8b3c5;
      font-size: 12px;
      padding: 8px 10px 11px;
      border-bottom: 1px solid rgba(255,255,255,.12);
      margin-bottom: 8px;
    }
    .panel {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      box-shadow: var(--shadow);
      scroll-margin-top: 88px;
    }
    .panel-header {
      padding: 14px;
      border-bottom: 1px solid var(--line);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .panel-title { font-weight: 700; }
    .panel-body { padding: 14px; }
    .cards {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 18px;
    }
    .card {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 13px;
      box-shadow: var(--shadow);
      min-height: 86px;
    }
    .metric { font-size: 24px; font-weight: 800; margin-top: 5px; }
    .label { color: var(--muted); font-size: 12px; }
    .help {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #e9eef6;
      color: #39475a;
      font-size: 12px;
      font-weight: 800;
      position: relative;
      cursor: help;
      flex: 0 0 auto;
    }
    .help:hover::after {
      content: attr(data-tip);
      position: absolute;
      z-index: 20;
      top: 24px;
      right: 0;
      width: 260px;
      padding: 9px 10px;
      border-radius: 7px;
      background: #111827;
      color: white;
      font-size: 12px;
      line-height: 1.35;
      box-shadow: var(--shadow);
    }
    .explain-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .explain {
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 12px;
      background: #fbfcfe;
    }
    .explain h3 { margin: 0 0 8px; font-size: 14px; }
    .steps { display: grid; gap: 8px; }
    .step {
      display: grid;
      grid-template-columns: 28px 1fr;
      gap: 9px;
      align-items: start;
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 10px;
      background: white;
    }
    .step-num {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: #17202e;
      color: white;
      font-size: 12px;
      font-weight: 800;
    }
    .controls { display: grid; gap: 10px; }
    input, select, button {
      font: inherit;
      border: 1px solid var(--line);
      border-radius: 7px;
      background: white;
      color: var(--text);
    }
    input, select { width: 100%; padding: 10px 11px; }
    button {
      padding: 9px 11px;
      cursor: pointer;
      font-weight: 650;
    }
    button.primary {
      background: var(--accent);
      color: white;
      border-color: var(--accent);
    }
    .segmented { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; }
    .segmented button.active { background: #17202e; color: white; border-color: #17202e; }
    .product-list {
      display: grid;
      gap: 8px;
      max-height: calc(100vh - 330px);
      overflow: auto;
      padding-right: 3px;
    }
    .product-row {
      display: block;
      width: 100%;
      min-height: 68px;
      text-align: left;
      border: 1px solid var(--line);
      background: white;
      border-radius: 8px;
      padding: 10px;
      overflow: hidden;
    }
    .product-row.active { border-color: var(--accent); box-shadow: 0 0 0 2px rgba(201,35,50,.12); }
    .row-title { font-weight: 750; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .row-meta {
      color: var(--muted);
      font-size: 12px;
      margin-top: 4px;
      display: flex;
      gap: 7px;
      flex-wrap: wrap;
      min-width: 0;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 7px;
      border-radius: 999px;
      background: #eef2f7;
      color: #334155;
      font-size: 12px;
      font-weight: 650;
      white-space: nowrap;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .badge.ready { background: #dff7ef; color: #0f6b4f; }
    .badge.warn, .badge.no_variants, .badge.missing_phase1_color, .badge.multiple_source_colors { background: #fff3d9; color: #8a4b05; }
    .badge.bad { background: #ffe4e6; color: var(--bad); }
    .detail-grid {
      display: grid;
      grid-template-columns: 1fr 320px;
      gap: 18px;
    }
    .kv {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
    }
    .kv div {
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 10px;
      background: #fbfcfe;
      min-height: 62px;
    }
    .table-wrap { overflow: auto; border: 1px solid var(--line); border-radius: 8px; }
    table { width: 100%; border-collapse: collapse; min-width: 780px; }
    th, td { padding: 9px 10px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
    th { background: #f1f4f8; font-size: 12px; color: #475569; position: sticky; top: 0; z-index: 1; }
    tr:last-child td { border-bottom: 0; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
    .stack { display: grid; gap: 18px; }
    .empty { color: var(--muted); padding: 22px; text-align: center; border: 1px dashed var(--line); border-radius: 8px; }
    .review-list { display: grid; gap: 8px; max-height: 360px; overflow: auto; }
    .review-item { border: 1px solid var(--line); border-radius: 8px; padding: 10px; background: #fff; }
    .toolbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 12px 0; }
    .report-box {
      white-space: pre-wrap;
      max-height: 360px;
      overflow: auto;
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 12px;
      background: #fbfcfe;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
    }
    @media (max-width: 1100px) {
      main { grid-template-columns: 1fr; }
      .sidebar { position: static; }
      .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .detail-grid { grid-template-columns: 1fr; }
      .kv { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .product-list { max-height: 460px; }
    }
  </style>
</head>
<body>
  <header>
    <div class="topbar">
      <div>
        <div class="brand">Cincy Shirts Variant Admin Preview</div>
        <div class="subtle">Local dry-run data only. Nothing here publishes to Shopify.</div>
      </div>
      <button class="primary" onclick="reloadData()">Reload Data</button>
    </div>
  </header>
  <main>
    <nav class="sidebar" aria-label="Admin sections">
      <div class="nav-help">Use this from top to bottom when explaining the project.</div>
      <a class="nav-link active" href="#overview">Overview <span>1</span></a>
      <a class="nav-link" href="#products">Products <span>2</span></a>
      <a class="nav-link" href="#details">Variants <span>3</span></a>
      <a class="nav-link" href="#review">Review <span>4</span></a>
      <a class="nav-link" href="#staged">Staged Test <span>5</span></a>
      <a class="nav-link" href="#reports">Reports <span>6</span></a>
    </nav>
    <aside id="products" class="panel">
      <div class="panel-header">
        <div class="panel-title">Products <span class="help" data-tip="Ready products have enough Phase 1 data to generate variants. Review products need missing color/data decisions before they can be pushed.">?</span></div>
        <span id="resultCount" class="badge">0</span>
      </div>
      <div class="panel-body controls">
        <input id="search" placeholder="Search title, art code, color..." autocomplete="off" />
        <div class="segmented">
          <button data-status="all">All</button>
          <button data-status="ready" class="active">Ready</button>
          <button data-status="review">Review</button>
        </div>
        <select id="sort">
          <option value="art">Sort by art code</option>
          <option value="title">Sort by title</option>
          <option value="variants">Sort by variants</option>
        </select>
        <div id="productList" class="product-list"></div>
      </div>
    </aside>
    <section>
      <section id="overview" class="stack" style="margin-bottom:18px">
        <div id="cards" class="cards"></div>
        <section class="panel">
          <div class="panel-header">
            <div class="panel-title">Before vs Now <span class="help" data-tip="This explains what changed. The live store still looks old because this preview is local only.">?</span></div>
            <span class="badge warn">Local only</span>
          </div>
          <div class="panel-body">
            <div class="explain-grid">
              <div class="explain">
                <h3>Before</h3>
                <div class="label">Products had limited/inconsistent garment options, old SKU patterns, and no automated way to create the same garment system across the catalog.</div>
              </div>
              <div class="explain">
                <h3>Now</h3>
                <div class="label">The local system imports spreadsheets, generates standardized variants, creates new SKUs, validates errors, and prepares a staged Shopify test.</div>
              </div>
            </div>
          </div>
        </section>
        <section class="panel">
          <div class="panel-header">
            <div class="panel-title">Workflow <span class="help" data-tip="This is the safe order: local proof first, then staged Shopify test, then wider rollout only after approval.">?</span></div>
          </div>
          <div class="panel-body steps">
            <div class="step"><span class="step-num">1</span><div><strong>Import spreadsheet data</strong><div class="label">Garments, products, art codes, current SKUs.</div></div></div>
            <div class="step"><span class="step-num">2</span><div><strong>Generate variants locally</strong><div class="label">No Shopify changes. Creates the SKU/variant output.</div></div></div>
            <div class="step"><span class="step-num">3</span><div><strong>Review missing data</strong><div class="label">Products without a usable Phase 1 color stay out of the push.</div></div></div>
            <div class="step"><span class="step-num">4</span><div><strong>Dry-run staged Shopify test</strong><div class="label">Only a few selected products are prepared for testing.</div></div></div>
            <div class="step"><span class="step-num">5</span><div><strong>Push only after approval</strong><div class="label">Live mutation is locked unless approval flags are explicitly enabled.</div></div></div>
          </div>
        </section>
      </section>
      <div class="detail-grid">
        <div class="stack">
          <section id="details" class="panel">
            <div class="panel-header">
              <div class="panel-title">Product Detail <span class="help" data-tip="This shows what the local system knows about one product and whether it can generate variants.">?</span></div>
              <span id="detailStatus" class="badge">Select product</span>
            </div>
            <div class="panel-body">
              <div id="detail"></div>
            </div>
          </section>
          <section class="panel">
            <div class="panel-header">
              <div class="panel-title">Generated Variants <span class="help" data-tip="These are the Shopify-ready variants for the selected product. They are local data until pushed.">?</span></div>
              <span id="variantCount" class="badge">0</span>
            </div>
            <div class="panel-body">
              <div class="toolbar">
                <input id="variantSearch" placeholder="Filter variants by SKU, style, size..." />
                <button onclick="copySkus()">Copy SKUs</button>
              </div>
              <div id="variants"></div>
            </div>
          </section>
          <section id="staged" class="panel">
            <div class="panel-header">
              <div class="panel-title">Staged Shopify Test <span class="help" data-tip="Staged means a tiny approved test group, not the full catalog. This is the next safe step before live rollout.">?</span></div>
              <span id="stagedCount" class="badge ready">0</span>
            </div>
            <div class="panel-body" id="stagedPanel"></div>
          </section>
          <section id="reports" class="panel">
            <div class="panel-header">
              <div class="panel-title">Reports <span class="help" data-tip="Use this text to understand what was generated locally and what is ready for the client.">?</span></div>
              <button onclick="loadReports()">Load Reports</button>
            </div>
            <div class="panel-body">
              <div id="reportsBox" class="report-box">Click Load Reports.</div>
            </div>
          </section>
        </div>
        <div class="stack">
          <section id="review" class="panel">
            <div class="panel-header">
              <div class="panel-title">Review Queue <span class="help" data-tip="These products are blocked from automatic variant generation until the missing source data is fixed or approved.">?</span></div>
              <span id="reviewCount" class="badge warn">0</span>
            </div>
            <div class="panel-body">
              <div id="reviewList" class="review-list"></div>
            </div>
          </section>
          <section class="panel">
            <div class="panel-header">
              <div class="panel-title">Garment Catalog</div>
              <span id="catalogCount" class="badge">0</span>
            </div>
            <div class="panel-body">
              <div id="catalog"></div>
            </div>
          </section>
        </div>
      </div>
    </section>
  </main>
  <script>
    let state = null;
    let selectedArt = null;
    let statusFilter = 'ready';

    const $ = (id) => document.getElementById(id);
    const fmt = (n) => Number(n || 0).toLocaleString();
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const money = (n) => '$' + Number(n || 0).toFixed(2);

    async function fetchJson(path) {
      const res = await fetch(path, { cache: 'no-store' });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    }

    async function reloadData() {
      state = await fetchJson('/api/state');
      const readyProduct = state.products.find(p => p.status === 'ready');
      selectedArt = selectedArt && state.products.find(p => p.art_code === selectedArt) ? selectedArt : (readyProduct?.art_code || state.products[0]?.art_code);
      render();
    }

    function renderCards() {
      const s = state.summary;
      const cards = [
        ['Products', s.products_total, 'All products found locally from the imported data.'],
        ['Ready Products', s.ready_products, 'Products with generated variants and usable Phase 1 data.'],
        ['Review Items', s.review_items, 'Products blocked by missing/incomplete source data.'],
        ['Generated Variants', s.variants_generated, 'Total local Shopify-ready variants. Not live yet.'],
        ['Staged Variants', s.staged_variants, 'Small subset prepared for safe Shopify testing.'],
      ];
      $('cards').innerHTML = cards.map(([label, value, tip]) => '<div class="card"><div class="label">' + esc(label) + ' <span class="help" data-tip="' + esc(tip) + '">?</span></div><div class="metric">' + fmt(value) + '</div></div>').join('');
    }

    function productMatches(product, query) {
      if (!query) return true;
      const haystack = [product.art_code, product.product_title, product.color_phase1, product.status].join(' ').toLowerCase();
      return haystack.includes(query.toLowerCase());
    }

    function productStatusVisible(product) {
      if (statusFilter === 'all') return true;
      if (statusFilter === 'ready') return product.status === 'ready';
      return product.status !== 'ready';
    }

    function filteredProducts() {
      const query = $('search').value.trim();
      const sort = $('sort').value;
      const products = state.products.filter(p => productMatches(p, query) && productStatusVisible(p));
      products.sort((a, b) => {
        if (sort === 'title') return a.product_title.localeCompare(b.product_title);
        if (sort === 'variants') return b.variant_count - a.variant_count || a.art_code.localeCompare(b.art_code);
        return a.art_code.localeCompare(b.art_code);
      });
      return products;
    }

    function renderProducts() {
      const products = filteredProducts();
      $('resultCount').textContent = fmt(products.length);
      $('productList').innerHTML = products.slice(0, 500).map(product => {
        const active = product.art_code === selectedArt ? ' active' : '';
        return '<button class="product-row' + active + '" onclick="selectProduct(\\'' + esc(product.art_code) + '\\')">' +
          '<div class="row-title">' + esc(product.product_title) + '</div>' +
          '<div class="row-meta">' +
          '<span class="badge">' + esc(product.art_code) + '</span>' +
          '<span class="badge ' + esc(product.status) + '">' + esc(product.status) + '</span>' +
          '<span class="badge">' + fmt(product.variant_count) + ' variants</span>' +
          (product.color_phase1 ? '<span class="badge">' + esc(product.color_phase1) + '</span>' : '') +
          '</div></button>';
      }).join('') || '<div class="empty">No products match the current filters.</div>';
    }

    function selectProduct(artCode) {
      selectedArt = artCode;
      render();
    }

    async function copySkus() {
      const detail = await fetchJson('/api/product?art=' + encodeURIComponent(selectedArt || ''));
      const skus = detail.variants.map(v => v.sku).join('\\n');
      await navigator.clipboard.writeText(skus);
    }

    async function renderDetail() {
      if (!selectedArt) {
        $('detail').innerHTML = '<div class="empty">Select a product.</div>';
        $('variants').innerHTML = '';
        return;
      }
      const detail = await fetchJson('/api/product?art=' + encodeURIComponent(selectedArt));
      const product = detail.product;
      const reviews = detail.review_items || [];
      $('detailStatus').textContent = product.status;
      $('detailStatus').className = 'badge ' + product.status;
      $('variantCount').textContent = fmt(detail.variants.length);
      $('detail').innerHTML = '<div class="kv">' +
        '<div><div class="label">Title</div><strong>' + esc(product.product_title) + '</strong></div>' +
        '<div><div class="label">Art Code <span class="help" data-tip="The client design/art file ID. This becomes the first part of every new SKU.">?</span></div><strong>' + esc(product.art_code) + '</strong></div>' +
        '<div><div class="label">Phase 1 Color <span class="help" data-tip="For Phase 1, each design uses one approved color. Multi-color logic is later scope.">?</span></div><strong>' + esc(product.color_phase1 || 'Needs review') + '</strong></div>' +
        '<div><div class="label">Generated Variants <span class="help" data-tip="How many local variants were generated for this product.">?</span></div><strong>' + fmt(product.variant_count) + '</strong></div>' +
      '</div>' +
      (reviews.length ? '<h3>Review Notes</h3>' + reviews.map(r => '<div class="review-item"><span class="badge warn">' + esc(r.status) + '</span><p>' + esc(r.reason || '') + '</p></div>').join('') : '');
      renderVariants(detail.variants);
    }

    function renderVariants(variants) {
      const query = $('variantSearch').value.trim().toLowerCase();
      const filtered = variants.filter(v => !query || [v.sku, v.style, v.size, v.garment_code, v.brand_code, v.actual_color, v.phase1_color].join(' ').toLowerCase().includes(query));
      if (!filtered.length) {
        $('variants').innerHTML = '<div class="empty">No generated variants for this product/filter.</div>';
        return;
      }
      $('variants').innerHTML = '<div class="table-wrap"><table><thead><tr><th>SKU</th><th>Style</th><th>Resolved Color</th><th>Size</th><th>Price</th><th>Group</th></tr></thead><tbody>' +
        filtered.map(v => {
          const actualColor = v.actual_color || v.phase1_color || '';
          const colorLabel = actualColor && v.phase1_color && actualColor !== v.phase1_color
            ? actualColor + ' (fallback)'
            : actualColor;
          return '<tr><td><code>' + esc(v.sku) + '</code></td><td>' + esc(v.style) + '</td><td>' + esc(colorLabel) + '</td><td>' + esc(v.size) + '</td><td>' + money(v.retail_price) + '</td><td>' + esc(v.garment_group) + '</td></tr>';
        }).join('') +
        '</tbody></table></div>';
    }

    function renderReview() {
      $('reviewCount').textContent = fmt(state.review_items.length);
      $('reviewList').innerHTML = state.review_items.slice(0, 150).map(item =>
        '<button class="product-row" onclick="selectProduct(\\'' + esc(item.art_code) + '\\')">' +
        '<div class="row-title">' + esc(item.product_title || item.art_code) + '</div>' +
        '<div class="row-meta"><span class="badge">' + esc(item.art_code) + '</span><span class="badge warn">' + esc(item.status) + '</span></div>' +
        '</button>'
      ).join('') || '<div class="empty">No review items.</div>';
    }

    function renderCatalog() {
      $('catalogCount').textContent = fmt(state.catalog.length);
      $('catalog').innerHTML = '<div class="review-list">' + state.catalog.map(row =>
        '<div class="review-item"><strong>' + esc(row.brand_code + ' ' + row.garment_code) + '</strong><div class="row-meta"><span class="badge">' + fmt(row.colors_available.length) + ' colors</span><span class="badge">' + fmt(row.sizes_available.length) + ' sizes</span><span class="badge">' + money(row.retail_price) + '+</span></div></div>'
      ).join('') + '</div>';
    }

    function renderStaged() {
      const staged = state.staged || {};
      $('stagedCount').textContent = fmt(staged.variants || 0);
      const selected = staged.selected_art_codes || [];
      $('stagedPanel').innerHTML = '<div class="kv">' +
        '<div><div class="label">Products</div><strong>' + fmt(staged.products || 0) + '</strong></div>' +
        '<div><div class="label">Variants</div><strong>' + fmt(staged.variants || 0) + '</strong></div>' +
        '<div><div class="label">Mode</div><strong>' + esc(staged.mode || 'none') + '</strong></div>' +
        '<div><div class="label">Live Push</div><strong>Locked</strong></div>' +
      '</div>' +
      '<div class="toolbar"><code>npm run stage:dry-run</code><button onclick="copyStageCommand()">Copy Command</button></div>' +
      '<div class="review-list">' + (selected.length ? selected.map(code => '<button class="product-row" onclick="selectProduct(\\'' + esc(code) + '\\')"><div class="row-title">' + esc(code) + '</div><div class="row-meta"><span class="badge ready">staged</span></div></button>').join('') : '<div class="empty">No staged file yet. Run npm run stage:dry-run.</div>') + '</div>';
    }

    async function copyStageCommand() {
      await navigator.clipboard.writeText('npm run stage:dry-run');
    }

    async function loadReports() {
      const reports = await fetchJson('/api/reports');
      const text = [
        reports.staged_run_report ? '## Staged Report\\n' + reports.staged_run_report : '',
        reports.local_run_report ? '## Local Run Report\\n' + reports.local_run_report : '',
        reports.local_workbook_import_report ? '## Workbook Import Report\\n' + reports.local_workbook_import_report : '',
        reports.source_audit_report ? '## Source Audit Report\\n' + reports.source_audit_report : ''
      ].filter(Boolean).join('\\n\\n');
      $('reportsBox').textContent = text || 'No report files found yet.';
    }

    function render() {
      renderCards();
      renderProducts();
      renderReview();
      renderCatalog();
      renderStaged();
      renderDetail();
    }

    document.addEventListener('click', (event) => {
      const button = event.target.closest('[data-status]');
      if (!button) return;
      statusFilter = button.dataset.status;
      document.querySelectorAll('[data-status]').forEach(el => el.classList.toggle('active', el === button));
      renderProducts();
    });
    $('search').addEventListener('input', renderProducts);
    $('sort').addEventListener('change', renderProducts);
    $('variantSearch').addEventListener('input', renderDetail);
    reloadData().catch(error => {
      document.body.innerHTML = '<pre>' + esc(error.stack || error.message) + '</pre>';
    });
  </script>
</body>
</html>`;
}

function handleApi(req, res, parsedUrl) {
  const state = buildState();

  if (parsedUrl.pathname === '/api/state') {
    sendJson(res, {
      summary: {
        ...state.skuMap.summary,
        products_total: state.productList.length,
        ready_products: state.statusCounts.ready || 0,
        review_items: (state.review.items || []).length,
        current_skus: state.currentSkus.length,
        catalog_entries: state.catalog.length,
        latest_snapshot: latestSnapshotName(),
        staged_variants: state.stagedSkuMap.summary?.variants_generated || 0,
      },
      products: state.productList,
      review_items: state.review.items || [],
      catalog: state.catalog,
      staged: {
        products: state.stagedSkuMap.summary?.staged_products || 0,
        variants: state.stagedSkuMap.summary?.variants_generated || 0,
        mode: state.stagedSkuMap.stage_filter?.mode || 'none',
        selected_art_codes: state.stagedSkuMap.stage_filter?.selected_art_codes || [],
      },
    });
    return true;
  }

  if (parsedUrl.pathname === '/api/product') {
    const art = String(parsedUrl.query.art || '').toUpperCase();
    const product = state.productList.find(item => item.art_code === art);
    if (!product) {
      sendJson(res, { product: null, variants: [], review_items: [] });
      return true;
    }
    sendJson(res, {
      product,
      variants: state.variantsByArt.get(art) || [],
      review_items: state.reviewByArt.get(art) || [],
    });
    return true;
  }

  if (parsedUrl.pathname === '/api/reports') {
    sendJson(res, {
      local_run_report: readText('local-run-report.md'),
      local_workbook_import_report: readText('local-workbook-import-report.md'),
      source_audit_report: readText('source-audit-report.md'),
      staged_run_report: readText('staged-run-report.md'),
    });
    return true;
  }

  return false;
}

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  try {
    if (parsedUrl.pathname.startsWith('/api/')) {
      if (!handleApi(req, res, parsedUrl)) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
      }
      return;
    }
    sendHtml(res, renderApp());
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(error.stack || error.message);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[preview] Local admin preview: http://127.0.0.1:${PORT}`);
  console.log('[preview] This is local dry-run data only. It does not publish to Shopify.');
});
