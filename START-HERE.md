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
- `LIVE_SHOPIFY_APPROVED=false`

## 2) Install dependencies (one time)

- [ ] Run `npm install`

## 3) Replace sample data with real sheet exports

Update these files with your real data:

- [ ] `data/products.json` (Sheet 1: Products)
- [ ] `data/current-skus.json` (Sheet 2: Current SKUs)
- [ ] `data/garment-catalog.json` (Sheet 3: Garment Catalog)

## 4) Import sheet data and run the full local workflow

- [ ] `npm run refresh`
- [ ] `npm run preview`
- [ ] Open `http://127.0.0.1:3000`

Then review:

- [ ] `data/sku-map.json`
- [ ] `data/local-run-report.md`
- [ ] `data/local-workbook-import-report.md`
- [ ] `data/product-review.json`
- [ ] Latest `data/snapshot-*.json`
- [ ] Summary counts (`variants_generated`, `collision_with_current`, etc.)

## 5) Resolve issues before any push

- [ ] Fix any malformed data
- [ ] Review products missing Phase 1 color
- [ ] Review products where the selected color is not in the garment catalog
- [ ] Fix any unexpected SKU collisions
- [ ] Re-run `npm run validate && npm run generate` until clean

## 6) Stage-test safely

- [ ] Pick 1-3 ready products from the local admin preview
- [ ] Keep `DRY_RUN=true`
- [ ] Run `npm run stage:dry-run` to create `data/staged-sku-map.json` and dry-run only that small subset
- [ ] Review `data/staged-run-report.md`
- [ ] Run `npm run rollback` to verify rollback simulation

## 7) Production readiness gate (do not skip)

Only proceed if all are true:

- [ ] Dry-run outputs look correct
- [ ] Collision checks reviewed
- [ ] Staging sample approved
- [ ] Rollback snapshot path confirmed

## 8) Important current limitation

`npm run push` and `npm run rollback` are safe for local review while `DRY_RUN=true`.

That means:

- They create/read snapshots and validate flow
- They do **not** execute Shopify mutations during local dry-run
- They refuse live execution unless `LIVE_SHOPIFY_APPROVED=true` is explicitly set

Do not set `DRY_RUN=false` or `LIVE_SHOPIFY_APPROVED=true` until dry-run output, staging tests, collision review, and rollback path are approved.
