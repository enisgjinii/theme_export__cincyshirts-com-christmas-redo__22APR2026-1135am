# Cincy Shirts Phase 1 Variant Pipeline

This workspace now includes a local pipeline foundation for Cincy Shirts Phase 1 (single-color per design).

## Scope

- Store: `cincyshirts.myshopify.com` only
- Phase: 1 only (single `color_phase1`)
- SKU format: `{ART_CODE}-{GARMENT}-{BRAND}-{COLOR}-{SIZE}`

## Setup

1. Install dependencies.
2. Copy `.env.example` values into `.env`.
3. Fill in credentials and keep `DRY_RUN=true` until explicitly approved.

## Data files

- `data/products.json` - source products from Sheet 1 export
- `data/current-skus.json` - reference SKU list from Sheet 2 export
- `data/garment-catalog.json` - normalized catalog from Sheet 3 export
- `data/sku-map.json` - generated output

## Commands

- `npm run validate` - validates environment + catalog structure
- `npm run generate` - generates SKU map (dry-run aware)
- `npm run push` - placeholder bulk push flow with safety checks
- `npm run rollback` - placeholder rollback flow from latest snapshot

## Safe execution order

1. `npm run validate`
2. `npm run generate`
3. Verify `data/sku-map.json` and summary logs
4. Use staging-tag subset before any production push
