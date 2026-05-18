#!/usr/bin/env node

/**
 * CincyShirts Admin Dashboard Server
 * 
 * Local web UI for managing products, previewing SKUs, and orchestrating Shopify pushes.
 * Runs on http://localhost:3010
 * 
 * Routes:
 *   GET /                          → Dashboard HTML
 *   GET /api/products              → List all products from data/products.json
 *   POST /api/products             → Add new product
 *   PUT /api/products/:artCode     → Update product
 *   POST /api/preview-skus         → Generate SKU preview for product(s)
 *   POST /api/dry-run              → Run dry-run validation
 *   POST /api/push                 → Push variants to Shopify (requires confirmation)
 *   GET /api/status                → Current pipeline status
 */

require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const app = express();
const PORT = process.env.PORT || 3010;

app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// Data paths
const PRODUCTS_FILE = path.join(__dirname, '../data/products.json');
const SKU_MAP_FILE = path.join(__dirname, '../data/sku-map.json');
const GARMENT_CATALOG_FILE = path.join(__dirname, '../data/garment-catalog.json');
const SNAPSHOT_DIR = path.join(__dirname, '../data');

const ROOT_DIST_DIR = path.join(__dirname, '../dist');
const CLIENT_DIST_DIR = path.join(__dirname, '../client/dist');
const PUBLIC_DIR = fs.existsSync(ROOT_DIST_DIR) ? ROOT_DIST_DIR : CLIENT_DIST_DIR;

// Serve static files from whichever dist directory exists for the current deployment mode
app.use(express.static(PUBLIC_DIR));

// ============================================
// HELPERS
// ============================================

function loadJSON(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch (e) {
    console.error(`Error loading ${filePath}:`, e.message);
    return null;
  }
}

function saveJSON(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function runScript(scriptName, env = {}) {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(__dirname, `${scriptName}.js`);
    const child = spawn('node', [scriptPath], {
      cwd: path.join(__dirname, '..'),
      env: { ...process.env, ...env },
      stdio: 'pipe'
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve({ success: true, output: stdout, code });
      } else {
        reject({ success: false, output: stdout, error: stderr, code });
      }
    });

    child.on('error', (err) => {
      reject({ success: false, error: err.message });
    });
  });
}

// ============================================
// API ENDPOINTS
// ============================================

/**
 * GET / → Serve React application
 */
app.get('/', (req, res) => {
  const indexPath = path.join(PUBLIC_DIR, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(404).json({ error: 'React app not built. Run: npm run build' });
  }
});

/**
 * GET /api/products → List all products
 */
app.get('/api/products', (req, res) => {
  try {
    const products = loadJSON(PRODUCTS_FILE) || [];
    const catalog = loadJSON(GARMENT_CATALOG_FILE);
    
    res.json({
      success: true,
      products,
      colors: catalog ? [...new Set(catalog.flatMap(g => g.colors_available))] : []
    });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

/**
 * POST /api/products → Add new product
 */
app.post('/api/products', (req, res) => {
  try {
    const { product_title, art_code, color_phase1 } = req.body;

    if (!product_title || !art_code || !color_phase1) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: product_title, art_code, color_phase1'
      });
    }

    let products = loadJSON(PRODUCTS_FILE) || [];
    
    // Check for duplicate art_code
    if (products.some(p => p.art_code === art_code)) {
      return res.status(400).json({
        success: false,
        error: `Product with art_code "${art_code}" already exists`
      });
    }

    const newProduct = {
      product_title,
      art_code,
      color_phase1,
      active: true,
      created_at: new Date().toISOString()
    };

    products.push(newProduct);
    saveJSON(PRODUCTS_FILE, products);

    res.json({
      success: true,
      message: `Product "${product_title}" added successfully`,
      product: newProduct
    });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

/**
 * PUT /api/products/:artCode → Update product
 */
app.put('/api/products/:artCode', (req, res) => {
  try {
    const { artCode } = req.params;
    const updates = req.body;

    let products = loadJSON(PRODUCTS_FILE) || [];
    const idx = products.findIndex(p => p.art_code === artCode);

    if (idx === -1) {
      return res.status(404).json({
        success: false,
        error: `Product with art_code "${artCode}" not found`
      });
    }

    products[idx] = { ...products[idx], ...updates, art_code: artCode };
    saveJSON(PRODUCTS_FILE, products);

    res.json({
      success: true,
      message: `Product "${artCode}" updated`,
      product: products[idx]
    });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

/**
 * POST /api/preview-skus → Generate SKU preview for product(s)
 */
app.post('/api/preview-skus', async (req, res) => {
  try {
    const { art_codes } = req.body;

    if (!art_codes || !Array.isArray(art_codes) || art_codes.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'art_codes array required (e.g., ["CN1234", "CN5678"])'
      });
    }

    // Run generate-skus to refresh the SKU map
    await runScript('generate-skus', { DRY_RUN: 'true' });

    const skuMap = loadJSON(SKU_MAP_FILE);
    if (!skuMap) {
      return res.status(500).json({
        success: false,
        error: 'Failed to generate SKU map'
      });
    }

    // Filter SKUs by art_codes
    const preview = {};
    art_codes.forEach(code => {
      preview[code] = skuMap[code] || [];
    });

    res.json({
      success: true,
      preview,
      summary: {
        total_products: art_codes.length,
        total_variants: Object.values(preview).reduce((sum, skus) => sum + skus.length, 0)
      }
    });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

/**
 * POST /api/dry-run → Run full validation + dry-run
 */
app.post('/api/dry-run', async (req, res) => {
  try {
    console.log('[Dashboard] Running dry-run validation...');

    // Run validation
    const validateResult = await runScript('validate-catalog', { DRY_RUN: 'true' });
    console.log('[Dashboard] Validation passed:', validateResult.output);

    // Run generate-skus
    const generateResult = await runScript('generate-skus', { DRY_RUN: 'true' });
    console.log('[Dashboard] SKU generation completed:', generateResult.output);

    const skuMap = loadJSON(SKU_MAP_FILE);
    const products = loadJSON(PRODUCTS_FILE);

    res.json({
      success: true,
      message: 'Dry-run completed successfully',
      summary: {
        total_products: products ? products.length : 0,
        total_variants: Object.values(skuMap || {}).reduce((sum, skus) => sum + skus.length, 0)
      },
      validation: {
        catalog_valid: validateResult.success,
        skus_generated: generateResult.success
      }
    });
  } catch (e) {
    res.status(500).json({
      success: false,
      error: e.error || e.message,
      output: e.output
    });
  }
});

/**
 * POST /api/push → Push variants to Shopify
 * Requires: confirmation=true and approval_token (simple nonce)
 */
app.post('/api/push', async (req, res) => {
  try {
    const { confirmation, approval_token } = req.body;

    if (!confirmation || !approval_token) {
      return res.status(400).json({
        success: false,
        error: 'Confirmation and approval_token required for safety'
      });
    }

    // Simple nonce check (in production, use JWT or session tokens)
    if (approval_token !== 'APPROVED_' + new Date().toISOString().split('T')[0]) {
      return res.status(403).json({
        success: false,
        error: 'Invalid or expired approval token'
      });
    }

    console.log('[Dashboard] Pushing variants to Shopify...');

    // Snapshot before push
    const skuMap = loadJSON(SKU_MAP_FILE);
    const timestamp = new Date().toISOString();
    const snapshotPath = path.join(SNAPSHOT_DIR, `snapshot-${timestamp.replace(/[:.]/g, '-')}.json`);
    saveJSON(snapshotPath, skuMap);

    // Run push with DRY_RUN=false
    const pushResult = await runScript('push-variants', { DRY_RUN: 'false' });

    res.json({
      success: true,
      message: 'Variants pushed to Shopify successfully',
      snapshot: snapshotPath,
      output: pushResult.output
    });
  } catch (e) {
    res.status(500).json({
      success: false,
      error: e.error || e.message,
      output: e.output
    });
  }
});

/**
 * GET /api/status → Pipeline status
 */
app.get('/api/status', (req, res) => {
  try {
    const products = loadJSON(PRODUCTS_FILE) || [];
    const skuMap = loadJSON(SKU_MAP_FILE);
    const catalog = loadJSON(GARMENT_CATALOG_FILE);

    const activeProducts = products.filter(p => p.active).length;
    const totalVariants = skuMap ? Object.values(skuMap).reduce((sum, skus) => sum + skus.length, 0) : 0;

    res.json({
      success: true,
      status: {
        products_loaded: products.length,
        active_products: activeProducts,
        total_variants_mapped: totalVariants,
        garment_rows: catalog ? catalog.length : 0
      }
    });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

/**
 * GET /api/approval-token → Generate approval token for push confirmation
 */
app.get('/api/approval-token', (req, res) => {
  const token = 'APPROVED_' + new Date().toISOString().split('T')[0];
  res.json({ token, expires_at: 'end of day' });
});

// ============================================
// SPA FALLBACK (for React Router)
// ============================================

// Serve index.html for any non-API routes (React Router)
app.get('*', (req, res) => {
  const indexPath = path.join(PUBLIC_DIR, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(404).json({ error: 'React app not built. Run: npm run build' });
  }
});

// ============================================
// START SERVER
// ============================================

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\nCincyShirts Admin Dashboard running at http://localhost:${PORT}\n`);
    console.log('   - Manage products');
    console.log('   - Preview SKUs');
    console.log('   - Push to Shopify\n');
  });
}

module.exports = app;
