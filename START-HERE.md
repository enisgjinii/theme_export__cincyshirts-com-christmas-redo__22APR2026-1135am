# Start Here: What You Need To Do

This checklist is for **Phase 1 (Cincy Shirts only)**.

## 1) Fill your environment variables

Open `.env` and set real values for:

- `SHOPIFY_ACCESS_TOKEN`
- `GOOGLE_SHEETS_API_KEY`
- `SPREADSHEET_ID`

Keep this as-is for now:

- `SHOPIFY_STORE_DOMAIN=cincyshirts.myshopify.com`
- `DRY_RUN=true`

## 2) Install dependencies (one time)

- [ ] Run `npm install`

## 3) Replace sample data with real sheet exports

Update these files with your real data:

- [ ] `data/products.json` (Sheet 1: Products)
- [ ] `data/current-skus.json` (Sheet 2: Current SKUs)
- [ ] `data/garment-catalog.json` (Sheet 3: Garment Catalog)

## 4) Run validation + SKU generation

- [ ] `npm run validate`
- [ ] `npm run generate`

Then review:

- [ ] `data/sku-map.json`
- [ ] Summary counts (`variants_generated`, `collision_with_current`, etc.)

## 5) Resolve issues before any push

- [ ] Fix any malformed data
- [ ] Fix any unexpected SKU collisions
- [ ] Re-run `npm run validate && npm run generate` until clean

## 6) Stage-test safely

- [ ] Create a small tagged set in Shopify (e.g., `staging-test`)
- [ ] Keep `DRY_RUN=true`
- [ ] Run `npm run push` to create snapshot + verify flow
- [ ] Run `npm run rollback` to verify rollback simulation

## 7) Production readiness gate (do not skip)

Only proceed if all are true:

- [ ] Dry-run outputs look correct
- [ ] Collision checks reviewed
- [ ] Staging sample approved
- [ ] Rollback snapshot path confirmed

## 8) Important current limitation

`npm run push` and `npm run rollback` are currently **dry-run-safe placeholders** for live Shopify mutations.

That means:

- They create/read snapshots and validate flow
- They do **not** yet execute real live mutation/restore calls when `DRY_RUN=false`

If you want, next step is implementing real Shopify bulk mutation logic (batch <= 250, halt on first API error, report failing SKU).
