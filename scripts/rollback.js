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

function assertLiveApproved() {
  if (process.env.LIVE_SHOPIFY_APPROVED !== 'true') {
    fail('Refusing live Shopify rollback. Keep DRY_RUN=true for local work, or set LIVE_SHOPIFY_APPROVED=true only after explicit production approval.');
  }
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
        // Handle Shopify Cost-Based Rate Limit (Throttled)
        const isThrottled = data.errors.some(e => e.extensions?.code === 'THROTTLED');
        if (isThrottled) {
          console.warn('[rollback] API Throttled! Sleeping for 3 seconds to recover points...');
          await new Promise(r => setTimeout(r, 3000));
          throw new Error('THROTTLED');
        }
        fail(`GraphQL Error: ${JSON.stringify(data.errors)}`);
      }
      
      // Scalability enhancement: Proactive rate-limiting based on GraphQL cost response
      const throttleStatus = data.extensions?.cost?.throttleStatus;
      if (throttleStatus && throttleStatus.currentlyAvailable < 300) {
        const pointsNeeded = 300 - throttleStatus.currentlyAvailable;
        const sleepMs = Math.ceil(pointsNeeded / throttleStatus.restoreRate) * 1000;
        console.log(`[rollback] Proactive rate limit pause. Regaining points... sleeping ${sleepMs}ms`);
        await new Promise(r => setTimeout(r, sleepMs));
      }

      return data.data;
    } catch (error) {
      retries++;
      console.warn(`[rollback] API request failed (attempt ${retries}/3): ${error.message}`);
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

async function bulkDeleteVariants(productId, variantIds) {
  if (variantIds.length === 0) return;

  const query = `
    mutation productVariantsBulkDelete($productId: ID!, $variantsIds: [ID!]!) {
      productVariantsBulkDelete(productId: $productId, variantsIds: $variantsIds) {
        userErrors {
          field
          message
        }
      }
    }
  `;

  // Process in batches of 250 max
  const BATCH_SIZE = 250;
  for (let i = 0; i < variantIds.length; i += BATCH_SIZE) {
    const batch = variantIds.slice(i, i + BATCH_SIZE);
    console.log(`[rollback] Deleting ${batch.length} variants for product ${productId}...`);
    
    const data = await shopifyGraphQL(query, {
      productId,
      variantsIds: batch
    });

    const errors = data.productVariantsBulkDelete?.userErrors;
    if (errors && errors.length > 0) {
      fail(`Failed to delete variants for ${productId}: ${JSON.stringify(errors)}`);
    }
  }
}

function main() {
  const dryRun = String(process.env.DRY_RUN).toLowerCase() !== 'false';
  const latestSnapshot = getLatestSnapshotPath();
  const payload = JSON.parse(fs.readFileSync(latestSnapshot, 'utf8'));

  console.log(`[rollback] Loaded snapshot: ${path.relative(ROOT, latestSnapshot)}`);
  console.log(`[rollback] Snapshot variants: ${(payload.variants || []).length}`);

  if (dryRun) {
    console.log('[rollback] DRY_RUN=true -> rollback is a simulation only.');
    console.log('[rollback] Dry run simulation: would group variants by product_title, fetch Product IDs, and delete the created variants based on the snapshot SKUs.');
    return;
  }

  assertLiveApproved();

  // Live execution logic
  (async () => {
    try {
      // Group variants by product title
      const variantsByProduct = {};
      for (const variant of payload.variants || []) {
        if (!variantsByProduct[variant.product_title]) {
          variantsByProduct[variant.product_title] = [];
        }
        variantsByProduct[variant.product_title].push(variant);
      }

      for (const [title, variants] of Object.entries(variantsByProduct)) {
        console.log(`[rollback] Processing product: ${title}`);
        
        const shopifyProduct = await getProductByTitle(title);
        if (!shopifyProduct) {
          console.warn(`[rollback] Warning: Product "${title}" not found in Shopify. Skipping.`);
          continue;
        }

        const productId = shopifyProduct.id;
        const skusToRollback = new Set(variants.map(v => v.sku));
        
        const existingVariantIdsToDelete = [];
        for (const edge of shopifyProduct.variants.edges) {
          if (edge.node.sku && skusToRollback.has(edge.node.sku)) {
            existingVariantIdsToDelete.push(edge.node.id);
          }
        }

        if (existingVariantIdsToDelete.length > 0) {
          await bulkDeleteVariants(productId, existingVariantIdsToDelete);
        } else {
          console.log(`[rollback] No matching variants found to delete for product ${title}.`);
        }
      }

      console.log('[rollback] Successfully completed live rollback.');
    } catch (err) {
      fail(`Unexpected error during rollback: ${err.message}`);
    }
  })();
}

main();
