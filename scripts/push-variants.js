#!/usr/bin/env node

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const DEFAULT_SKU_MAP_PATH = path.join(DATA_DIR, 'sku-map.json');
const SKU_MAP_PATH = process.env.SKU_MAP_INPUT
  ? path.resolve(ROOT, process.env.SKU_MAP_INPUT)
  : DEFAULT_SKU_MAP_PATH;

function fail(message) {
  console.error(`[push] ERROR: ${message}`);
  process.exit(1);
}

function assertLiveApproved() {
  if (process.env.LIVE_SHOPIFY_APPROVED !== 'true') {
    fail('Refusing live Shopify mutation. Keep DRY_RUN=true for local work, or set LIVE_SHOPIFY_APPROVED=true only after explicit production approval.');
  }
}

function loadSkuMap() {
  if (!fs.existsSync(SKU_MAP_PATH)) {
    fail(`Missing ${path.relative(ROOT, SKU_MAP_PATH)}. Run npm run generate first, or npm run stage for a staged subset.`);
  }

  try {
    return JSON.parse(fs.readFileSync(SKU_MAP_PATH, 'utf8'));
  } catch (error) {
    fail(`Invalid ${path.relative(ROOT, SKU_MAP_PATH)}: ${error.message}`);
  }
}

async function shopifyGraphQL(query, variables = {}) {
  const SHOPIFY_DOMAIN = process.env.SHOPIFY_STORE_DOMAIN;
  const SHOPIFY_TOKEN = process.env.SHOPIFY_ACCESS_TOKEN;
  
  if (!SHOPIFY_DOMAIN || !SHOPIFY_TOKEN) {
    fail('Missing SHOPIFY_STORE_DOMAIN or SHOPIFY_ACCESS_TOKEN in environment.');
  }

  const url = `https://${SHOPIFY_DOMAIN}/admin/api/2024-01/graphql.json`;
  
  let retries = 0;
  while (retries < 3) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': SHOPIFY_TOKEN,
        },
        body: JSON.stringify({ query, variables }),
      });

      const data = await response.json();
      
      if (data.errors) {
        const errors = Array.isArray(data.errors) ? data.errors : [data.errors];
        // Handle Shopify Cost-Based Rate Limit (Throttled)
        const isThrottled = errors.some(e => e.extensions?.code === 'THROTTLED');
        if (isThrottled) {
          console.warn('[push] API Throttled! Sleeping for 3 seconds to recover points...');
          await new Promise(r => setTimeout(r, 3000));
          throw new Error('THROTTLED');
        }
        fail(`GraphQL Error: ${JSON.stringify(errors)}`);
      }

      // Scalability enhancement: Proactive rate-limiting based on GraphQL cost response
      const throttleStatus = data.extensions?.cost?.throttleStatus;
      if (throttleStatus && throttleStatus.currentlyAvailable < 300) {
        // Sleep to regain points based on the restore rate (points per second)
        const pointsNeeded = 300 - throttleStatus.currentlyAvailable;
        const sleepMs = Math.ceil(pointsNeeded / throttleStatus.restoreRate) * 1000;
        console.log(`[push] Proactive rate limit pause. Regaining points... sleeping ${sleepMs}ms`);
        await new Promise(r => setTimeout(r, sleepMs));
      }
      
      return data.data;
    } catch (error) {
      retries++;
      console.warn(`[push] API request failed (attempt ${retries}/3): ${error.message}`);
      if (retries >= 3) {
        fail(`Shopify API request failed after 3 retries: ${error.message}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 1000 * Math.pow(2, retries)));
    }
  }
}

async function getProductByTitle(title) {
  const query = `
    query getProduct($query: String!) {
      products(first: 1, query: $query) {
        edges {
          node {
            id
            title
            variants(first: 250) {
              edges {
                node {
                  id
                  sku
                }
              }
            }
          }
        }
      }
    }
  `;
  const data = await shopifyGraphQL(query, { query: `title:"${title.replace(/"/g, '\\"')}"` });
  const nodes = data.products?.edges || [];
  if (nodes.length === 0) return null;
  return nodes[0].node;
}

async function updateProductOptions(productId) {
  const query = `
    mutation productUpdate($input: ProductInput!) {
      productUpdate(input: $input) {
        product {
          id
        }
        userErrors {
          field
          message
        }
      }
    }
  `;
  
  const input = {
    id: productId,
    productOptions: [
      { name: "Style", position: 1 },
      { name: "Size", position: 2 }
    ]
  };

  const data = await shopifyGraphQL(query, { input });
  const errors = data.productUpdate?.userErrors;
  if (errors && errors.length > 0) {
    fail(`Failed to update product options for ${productId}: ${JSON.stringify(errors)}`);
  }
}

async function updateProductMetafields(productId, artCode, garmentGroup, phase1Color) {
  const query = `
    mutation productUpdate($input: ProductInput!) {
      productUpdate(input: $input) {
        product {
          id
        }
        userErrors {
          field
          message
        }
      }
    }
  `;
  
  const input = {
    id: productId,
    metafields: [
      { namespace: "custom", key: "art_code", type: "single_line_text_field", value: artCode },
      { namespace: "custom", key: "garment_group", type: "single_line_text_field", value: garmentGroup },
      { namespace: "custom", key: "phase1_color", type: "single_line_text_field", value: phase1Color }
    ]
  };

  const data = await shopifyGraphQL(query, { input });
  const errors = data.productUpdate?.userErrors;
  if (errors && errors.length > 0) {
    fail(`Failed to update product metafields for ${productId}: ${JSON.stringify(errors)}`);
  }
}

async function bulkUpdateVariants(productId, variantInputs) {
  if (variantInputs.length === 0) return;

  const query = `
    mutation productVariantsBulkUpdate($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
      productVariantsBulkUpdate(productId: $productId, variants: $variants) {
        userErrors {
          field
          message
        }
      }
    }
  `;

  // Process in batches of 250 max
  const BATCH_SIZE = 250;
  for (let i = 0; i < variantInputs.length; i += BATCH_SIZE) {
    const batch = variantInputs.slice(i, i + BATCH_SIZE);
    console.log(`[push] Mutating ${batch.length} variants for product ${productId}...`);
    
    const data = await shopifyGraphQL(query, {
      productId,
      variants: batch
    });

    const errors = data.productVariantsBulkUpdate?.userErrors;
    if (errors && errors.length > 0) {
      fail(`Failed to update variants for ${productId}: ${JSON.stringify(errors)}\nFailing SKUs may include: ${batch.map(v => v.sku).join(', ')}`);
    }
  }
}

async function bulkCreateVariants(productId, variantInputs) {
  if (variantInputs.length === 0) return;

  const query = `
    mutation productVariantsBulkCreate($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
      productVariantsBulkCreate(productId: $productId, variants: $variants) {
        userErrors {
          field
          message
        }
      }
    }
  `;

  const BATCH_SIZE = 250;
  for (let i = 0; i < variantInputs.length; i += BATCH_SIZE) {
    const batch = variantInputs.slice(i, i + BATCH_SIZE);
    console.log(`[push] Creating ${batch.length} variants for product ${productId}...`);
    
    const data = await shopifyGraphQL(query, {
      productId,
      variants: batch
    });

    const errors = data.productVariantsBulkCreate?.userErrors;
    if (errors && errors.length > 0) {
      fail(`Failed to create variants for ${productId}: ${JSON.stringify(errors)}\nFailing SKUs may include: ${batch.map(v => v.sku).join(', ')}`);
    }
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
  const preparedVariants = skuMap?.variants?.length || 0;
  const uniqueProducts = new Set((skuMap.variants || []).map((variant) => variant.art_code || variant.product_title)).size;

  console.log(`[push] SKU map input: ${path.relative(ROOT, SKU_MAP_PATH)}`);
  console.log(`[push] Snapshot saved: ${path.relative(ROOT, snapshotPath)}`);
  console.log(`[push] Prepared products: ${uniqueProducts}`);
  console.log(`[push] Prepared variants: ${preparedVariants}`);

  if (dryRun) {
    console.log('[push] DRY_RUN=true -> no Shopify mutations executed.');
    console.log('[push] Dry run simulation: would group variants by product_title, fetch Product IDs, run productUpdate for options (Style, Size), and execute productVariantsBulkUpdate/Create batches <= 250.');
    return;
  }

  assertLiveApproved();

  if (preparedVariants > 250 && process.env.ALLOW_LARGE_PUSH !== 'true') {
    fail(`Refusing live mutation for ${preparedVariants} variants without ALLOW_LARGE_PUSH=true. Use npm run stage for a small Shopify test first.`);
  }

  // Live execution logic
  (async () => {
    try {
      // Group variants by product title
      const variantsByProduct = {};
      for (const variant of skuMap.variants) {
        if (!variantsByProduct[variant.product_title]) {
          variantsByProduct[variant.product_title] = [];
        }
        variantsByProduct[variant.product_title].push(variant);
      }

      for (const [title, variants] of Object.entries(variantsByProduct)) {
        console.log(`[push] Processing product: ${title}`);
        
        const shopifyProduct = await getProductByTitle(title);
        if (!shopifyProduct) {
          console.warn(`[push] Warning: Product "${title}" not found in Shopify. Skipping.`);
          continue;
        }

        const productId = shopifyProduct.id;
        
        // Ensure options are standardized
        await updateProductOptions(productId);

        // Update metafields
        const sampleVariant = variants[0];
        await updateProductMetafields(
          productId,
          sampleVariant.art_code,
          sampleVariant.garment_group,
          sampleVariant.phase1_color
        );

        // Map existing variants to match by SKU
        const existingVariantsBySku = {};
        for (const edge of shopifyProduct.variants.edges) {
          if (edge.node.sku) {
            existingVariantsBySku[edge.node.sku] = edge.node.id;
          }
        }

        const updateInputs = [];
        const createInputs = [];

        for (const v of variants) {
          const inputData = {
            sku: v.sku,
            price: v.retail_price.toString(),
            optionValues: [
              { name: "Style", value: v.style },
              { name: "Size", value: v.size }
            ]
          };

          if (existingVariantsBySku[v.sku]) {
            inputData.id = existingVariantsBySku[v.sku];
            updateInputs.push(inputData);
          } else {
            createInputs.push(inputData);
          }
        }

        await bulkUpdateVariants(productId, updateInputs);
        await bulkCreateVariants(productId, createInputs);
      }

      console.log('[push] Successfully completed live push.');
    } catch (err) {
      fail(`Unexpected error during push: ${err.message}`);
    }
  })();
}

main();
