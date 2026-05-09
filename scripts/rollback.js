#!/usr/bin/env node

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { resolveShopifyProduct } = require('./lib/shopify-product-resolver');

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

  const BATCH_SIZE = 250;
  for (let i = 0; i < variantInputs.length; i += BATCH_SIZE) {
    const batch = variantInputs.slice(i, i + BATCH_SIZE);
    console.log(`[rollback] Updating ${batch.length} variants for product ${productId}...`);

    const data = await shopifyGraphQL(query, {
      productId,
      variants: batch,
    });

    const errors = data.productVariantsBulkUpdate?.userErrors;
    if (errors && errors.length > 0) {
      fail(`Failed to update variants for ${productId}: ${JSON.stringify(errors)}`);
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
    console.log(`[rollback] Creating ${batch.length} variants for product ${productId}...`);

    const data = await shopifyGraphQL(query, {
      productId,
      variants: batch,
    });

    const errors = data.productVariantsBulkCreate?.userErrors;
    if (errors && errors.length > 0) {
      fail(`Failed to create variants for ${productId}: ${JSON.stringify(errors)}`);
    }
  }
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
    console.log('[rollback] Dry run simulation: would restore the pre-push live variants captured in the snapshot and remove variants that are not part of that snapshot.');
    return;
  }

  assertLiveApproved();

  // Live execution logic
  (async () => {
    try {
      if (Array.isArray(payload.live_product_snapshots) && payload.live_product_snapshots.length > 0) {
        for (const snapshot of payload.live_product_snapshots) {
          const targetProduct = snapshot.product || {};
          const targetVariants = Array.isArray(targetProduct.variants) ? targetProduct.variants : [];
          const optionNames = Array.isArray(targetProduct.option_names) && targetProduct.option_names.length > 0
            ? targetProduct.option_names
            : (targetVariants[0]?.selectedOptions || []).map((option) => option.name).filter(Boolean);

          const resolved = await resolveShopifyProduct({
            shopifyGraphQL,
            handle: targetProduct.handle,
            title: targetProduct.title || snapshot.requested_product_title,
            artCode: snapshot.art_code,
            logPrefix: '[rollback]',
          });

          if (!resolved.product) {
            console.warn(`[rollback] Warning: Product ${snapshot.requested_product_title || snapshot.art_code} not found in Shopify. Skipping.`);
            continue;
          }

          console.log(`[rollback] Restoring product: ${resolved.product.title} (${resolved.resolution})`);
          const productId = resolved.product.id;
          const currentVariants = (resolved.product.variants?.edges || []).map((edge) => edge.node);
          const currentVariantsBySku = Object.fromEntries(currentVariants.map((variant) => [variant.sku || '', variant]));
          const targetSkuSet = new Set(targetVariants.map((variant) => variant.sku || ''));

          const updateInputs = [];
          const createInputs = [];

          for (const variant of targetVariants) {
            const input = {
              optionValues: (variant.selectedOptions || []).map((option) => ({ optionName: option.name, name: option.value })),
            };

            if (variant.price !== null && variant.price !== undefined) input.price = String(variant.price);
            if (variant.compareAtPrice !== null && variant.compareAtPrice !== undefined) input.compareAtPrice = String(variant.compareAtPrice);
            if (variant.inventoryPolicy) input.inventoryPolicy = variant.inventoryPolicy;
            if (variant.taxable !== null && variant.taxable !== undefined) input.taxable = variant.taxable;
            if (variant.inventoryItem) {
              input.inventoryItem = {
                tracked: variant.inventoryItem.tracked,
                requiresShipping: variant.inventoryItem.requiresShipping,
                sku: variant.inventoryItem.sku || variant.sku,
              };
            }

            const existingVariant = currentVariantsBySku[variant.sku || ''];
            if (existingVariant) {
              input.id = existingVariant.id;
              updateInputs.push(input);
            } else {
              createInputs.push(input);
            }
          }

          let extraCurrentVariants = currentVariants.filter((variant) => !targetSkuSet.has(variant.sku || ''));
          while (createInputs.length > 0 && extraCurrentVariants.length > 0) {
            const reusableVariant = extraCurrentVariants.shift();
            const reusableInput = createInputs.shift();
            reusableInput.id = reusableVariant.id;
            updateInputs.push(reusableInput);
            console.log(`[rollback] Reusing current variant ${reusableVariant.id} for ${reusableInput.sku}.`);
          }

          if (extraCurrentVariants.length > 0) {
            await bulkDeleteVariants(productId, extraCurrentVariants.map((variant) => variant.id));
          }

          await bulkUpdateVariants(productId, updateInputs);
          await bulkCreateVariants(productId, createInputs);
        }

        console.log('[rollback] Successfully completed live rollback.');
        return;
      }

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
        
        const shopifyProductResult = await resolveShopifyProduct({
          shopifyGraphQL,
          title,
          artCode: variants[0]?.art_code,
          logPrefix: '[rollback]',
        });
        const shopifyProduct = shopifyProductResult.product;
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
