#!/usr/bin/env node

function escapeQueryValue(value) {
  return String(value || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

async function searchProducts(shopifyGraphQL, query) {
  const data = await shopifyGraphQL(
    `
      query searchProducts($query: String!) {
        products(first: 10, query: $query) {
          edges {
            node {
              id
              title
              handle
              variants(first: 250) {
                edges {
                  node {
                    id
                    sku
                    price
                    compareAtPrice
                    inventoryPolicy
                    taxable
                    inventoryItem {
                      tracked
                      requiresShipping
                      sku
                    }
                    selectedOptions {
                      name
                      value
                    }
                  }
                }
              }
            }
          }
        }
      }
    `,
    { query }
  );

  return (data.products?.edges || []).map((edge) => edge.node);
}

function pickExactHandle(products, handle) {
  return products.filter((product) => product.handle === handle);
}

function pickExactTitle(products, title) {
  return products.filter((product) => product.title === title);
}

async function resolveShopifyProduct({ shopifyGraphQL, title, artCode, handle, logPrefix = '[shopify]' }) {
  const attempts = [];

  if (handle) {
    const handleQuery = `handle:${escapeQueryValue(handle)}`;
    const handleMatches = pickExactHandle(await searchProducts(shopifyGraphQL, handleQuery), handle);
    attempts.push({ type: 'handle', query: handleQuery, matches: handleMatches.length });

    if (handleMatches.length === 1) {
      return { product: handleMatches[0], resolution: `handle:${handle}`, attempts };
    }

    if (handleMatches.length > 1) {
      throw new Error(`${logPrefix} Ambiguous Shopify handle match for ${handle}`);
    }
  }

  if (title) {
    const titleQuery = `title:"${escapeQueryValue(title)}"`;
    const titleMatches = pickExactTitle(await searchProducts(shopifyGraphQL, titleQuery), title);
    attempts.push({ type: 'title', query: titleQuery, matches: titleMatches.length });

    if (titleMatches.length === 1) {
      return { product: titleMatches[0], resolution: `title:${title}`, attempts };
    }

    if (titleMatches.length > 1) {
      throw new Error(`${logPrefix} Ambiguous Shopify title match for ${title}`);
    }
  }

  if (artCode) {
    const artMatches = await searchProducts(shopifyGraphQL, escapeQueryValue(artCode));
    attempts.push({ type: 'art_code', query: artCode, matches: artMatches.length });

    if (artMatches.length === 1) {
      return { product: artMatches[0], resolution: `art_code:${artCode}`, attempts };
    }

    if (artMatches.length > 1) {
      throw new Error(`${logPrefix} Ambiguous Shopify art code match for ${artCode}. Matches: ${artMatches.map((product) => `${product.title} (${product.handle})`).join(', ')}`);
    }
  }

  return { product: null, resolution: 'not-found', attempts };
}

module.exports = {
  resolveShopifyProduct,
};
