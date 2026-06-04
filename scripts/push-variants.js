#!/usr/bin/env node

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { resolveShopifyProduct } = require('./lib/shopify-product-resolver');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const DEFAULT_SKU_MAP_PATH = path.join(DATA_DIR, 'sku-map.json');
const SKU_MAP_PATH = process.env.SKU_MAP_INPUT
  ? path.resolve(ROOT, process.env.SKU_MAP_INPUT)
  : DEFAULT_SKU_MAP_PATH;
const PHASE1_OPTION_NAMES = ['Style', 'Size'];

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

  const BATCH_SIZE = 250;
  for (let i = 0; i < variantIds.length; i += BATCH_SIZE) {
    const batch = variantIds.slice(i, i + BATCH_SIZE);
    console.log(`[push] Deleting ${batch.length} legacy variants for product ${productId}...`);

    const data = await shopifyGraphQL(query, {
      productId,
      variantsIds: batch,
    });

    const errors = data.productVariantsBulkDelete?.userErrors;
    if (errors && errors.length > 0) {
      fail(`Failed to delete legacy variants for ${productId}: ${JSON.stringify(errors)}`);
    }
  }
}

function groupVariantsByArtCode(variants) {
  return variants.reduce((acc, variant) => {
    const key = variant.art_code || variant.product_title;
    if (!acc[key]) acc[key] = [];
    acc[key].push(variant);
    return acc;
  }, {});
}

function getExistingOptionNames(product) {
  const selectedOptions = product?.variants?.edges?.[0]?.node?.selectedOptions || [];
  const names = selectedOptions.map((option) => option.name).filter(Boolean);
  return names.length > 0 ? names : PHASE1_OPTION_NAMES;
}

function buildVariantOptionValues(variant, optionNames) {
  const normalized = optionNames.map((name) => String(name || '').toLowerCase());
  const styleValue = variant.style;
  const colorValue = variant.actual_color || variant.phase1_color;
  const sizeValue = variant.size;

  if (optionNames.length === 3) {
    const first = optionNames[0];
    const second = optionNames[1];
    const third = optionNames[2];
    return [
      { optionName: first, name: styleValue },
      { optionName: second, name: normalized[1].includes('color') ? colorValue : sizeValue },
      { optionName: third, name: normalized[1].includes('color') ? sizeValue : colorValue },
    ];
  }

  if (optionNames.length === 2) {
    return [
      { optionName: optionNames[0], name: styleValue },
      { optionName: optionNames[1], name: sizeValue },
    ];
  }

  return [
    { optionName: optionNames[0] || 'Style', name: styleValue },
  ];
}

function buildPhase1VariantInput(variant, optionNames, existingId = null) {
  const input = {
    price: String(variant.retail_price),
    inventoryPolicy: 'CONTINUE',
    taxable: true,
    inventoryItem: {
      tracked: false,
      requiresShipping: true,
      sku: variant.sku,
    },
    optionValues: buildVariantOptionValues(variant, optionNames),
  };

  if (existingId) input.id = existingId;
  return input;
}

function buildLiveSnapshotRecord(sampleVariant, resolution, product) {
  const variants = (product.variants?.edges || []).map((edge) => ({
    id: edge.node.id,
    sku: edge.node.sku || '',
    price: edge.node.price === null || edge.node.price === undefined ? null : Number(edge.node.price),
    compareAtPrice: edge.node.compareAtPrice === null || edge.node.compareAtPrice === undefined ? null : Number(edge.node.compareAtPrice),
    inventoryPolicy: edge.node.inventoryPolicy || null,
    taxable: edge.node.taxable === undefined ? null : edge.node.taxable,
    inventoryItem: edge.node.inventoryItem
      ? {
          tracked: edge.node.inventoryItem.tracked,
          requiresShipping: edge.node.inventoryItem.requiresShipping,
          sku: edge.node.inventoryItem.sku || edge.node.sku || '',
        }
      : null,
    selectedOptions: edge.node.selectedOptions || [],
  }));

  return {
    art_code: sampleVariant.art_code,
    requested_product_title: sampleVariant.product_title,
    resolved_by: resolution,
    product: {
      id: product.id,
      title: product.title,
      handle: product.handle,
      option_names: variants[0]?.selectedOptions?.map((option) => option.name).filter(Boolean) || [],
      variants,
    },
  };
}

function writeSnapshot(skuMap, liveProductSnapshots = []) {
  const stamp = new Date().toISOString().replaceAll(':', '-');
  const filePath = path.join(DATA_DIR, `snapshot-${stamp}.json`);
  fs.writeFileSync(
    filePath,
    `${JSON.stringify({
      created_at: new Date().toISOString(),
      sku_map_summary: skuMap.summary,
      variants: skuMap.variants,
      live_product_snapshots: liveProductSnapshots,
    }, null, 2)}\n`,
    'utf8'
  );
  return filePath;
}

async function main() {
  const dryRun = String(process.env.DRY_RUN).toLowerCase() !== 'false';
  const exactSync = String(process.env.SYNC_EXACT_VARIANTS).toLowerCase() !== 'false';
  const skuMap = loadSkuMap();
  const preparedVariants = skuMap?.variants?.length || 0;
  const uniqueProducts = new Set((skuMap.variants || []).map((variant) => variant.art_code || variant.product_title)).size;
  const variantsByProduct = groupVariantsByArtCode(skuMap.variants || []);
  const productPlans = [];
  const liveSnapshots = [];

  for (const variants of Object.values(variantsByProduct)) {
    const sampleVariant = variants[0];
    let resolved;

    try {
      resolved = await resolveShopifyProduct({
        shopifyGraphQL,
        title: sampleVariant.product_title,
        artCode: sampleVariant.art_code,
        logPrefix: '[push]',
      });
    } catch (error) {
      if (!dryRun) {
        throw error;
      }

      resolved = {
        product: null,
        resolution: 'resolution-error',
        error: error.message,
      };
    }

    if (resolved.product) {
      liveSnapshots.push(buildLiveSnapshotRecord(sampleVariant, resolved.resolution, resolved.product));
    }

    productPlans.push({
      sampleVariant,
      variants,
      resolved,
    });
  }

  const snapshotPath = writeSnapshot(skuMap, liveSnapshots);

  console.log(`[push] SKU map input: ${path.relative(ROOT, SKU_MAP_PATH)}`);
  console.log(`[push] Snapshot saved: ${path.relative(ROOT, snapshotPath)}`);
  console.log(`[push] Prepared products: ${uniqueProducts}`);
  console.log(`[push] Prepared variants: ${preparedVariants}`);
  console.log(`[push] Exact sync mode: ${exactSync}`);

  if (dryRun) {
    console.log('[push] DRY_RUN=true -> no Shopify mutations executed.');
    for (const plan of productPlans) {
      if (!plan.resolved.product) {
        const reason = plan.resolved.error ? `resolution blocked: ${plan.resolved.error}` : 'not found in Shopify';
        console.log(`[push] Dry run resolution: ${plan.sampleVariant.art_code} (${plan.sampleVariant.product_title}) -> ${reason}.`);
        continue;
      }

      const existingVariants = (plan.resolved.product.variants?.edges || []).map((edge) => edge.node);
      const stagedSkuSet = new Set(plan.variants.map((variant) => variant.sku));
      const matching = existingVariants.filter((variant) => stagedSkuSet.has(variant.sku || '')).length;
      const extras = exactSync
        ? existingVariants.filter((variant) => !stagedSkuSet.has(variant.sku || '')).length
        : 0;
      const creates = plan.variants.length - matching;
      const repurposed = exactSync ? Math.min(creates, extras) : 0;
      const residualCreates = creates - repurposed;
      const deletes = exactSync ? Math.max(extras - repurposed, 0) : 0;

      console.log(`[push] Dry run resolution: ${plan.sampleVariant.art_code} -> ${plan.resolved.product.title} (${plan.resolved.resolution}) | existing=${existingVariants.length}, matching=${matching}, repurpose=${repurposed}, create=${residualCreates}, delete_legacy=${deletes}`);
    }
    return;
  }

  assertLiveApproved();

  if (preparedVariants > 250 && process.env.ALLOW_LARGE_PUSH !== 'true') {
    fail(`Refusing live mutation for ${preparedVariants} variants without ALLOW_LARGE_PUSH=true. Use npm run stage for a small Shopify test first.`);
  }

  try {
    for (const plan of productPlans) {
      const { sampleVariant, variants, resolved } = plan;
      console.log(`[push] Processing product: ${sampleVariant.product_title} (${sampleVariant.art_code})`);

      const shopifyProduct = resolved.product;
      if (!shopifyProduct) {
        console.warn(`[push] Warning: Product "${sampleVariant.product_title}" (${sampleVariant.art_code}) not found in Shopify. Skipping.`);
        continue;
      }

      console.log(`[push] Resolved live product: ${shopifyProduct.title} (${resolved.resolution})`);

      const productId = shopifyProduct.id;
      const optionNames = getExistingOptionNames(shopifyProduct);
      const existingVariants = (shopifyProduct.variants?.edges || []).map((edge) => edge.node);
      const existingVariantsBySku = Object.fromEntries(existingVariants.map((variant) => [variant.sku || '', variant]));
      const stagedSkuSet = new Set(variants.map((variant) => variant.sku));

      const updateInputs = [];
      const createInputs = [];

      for (const variant of variants) {
        const existingVariant = existingVariantsBySku[variant.sku];
        if (existingVariant) updateInputs.push(buildPhase1VariantInput(variant, optionNames, existingVariant.id));
        else createInputs.push(buildPhase1VariantInput(variant, optionNames));
      }

      let extraLiveVariants = exactSync
        ? existingVariants.filter((variant) => !stagedSkuSet.has(variant.sku || ''))
        : [];

      while (exactSync && createInputs.length > 0 && extraLiveVariants.length > 0) {
        const reusableVariant = extraLiveVariants.shift();
        const reusableInput = createInputs.shift();
        reusableInput.id = reusableVariant.id;
        updateInputs.push(reusableInput);
        console.log(`[push] Reusing legacy variant ${reusableVariant.id} for ${reusableInput.sku}.`);
      }

      console.log(`[push] Sync plan -> update ${updateInputs.length}, create ${createInputs.length}, delete legacy ${extraLiveVariants.length}`);

      if (exactSync && extraLiveVariants.length > 0) {
        await bulkDeleteVariants(productId, extraLiveVariants.map((variant) => variant.id));
      }

      await updateProductMetafields(
        productId,
        sampleVariant.art_code,
        sampleVariant.garment_group,
        sampleVariant.phase1_color
      );

      await bulkUpdateVariants(productId, updateInputs);
      await bulkCreateVariants(productId, createInputs);
    }

    console.log('[push] Successfully completed live push.');
  } catch (err) {
    fail(`Unexpected error during push: ${err.message}`);
  }
}

main().catch((error) => fail(`Unexpected error during push setup: ${error.message}`));
