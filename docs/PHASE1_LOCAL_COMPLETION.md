# Phase 1 Local Completion

This document explains what is complete locally for the Cincy Shirts Phase 1 variant/SKU system.

## Plain-English Summary

The local system now takes the provided Excel files, turns them into structured data, generates Shopify-ready variants and SKUs, creates review reports, and shows everything in a local admin preview.

Nothing has been pushed to Shopify.

## Scope Completed Locally

- Store scope: Cincy Shirts only.
- Product source: `Gravy Keg Design List.xlsx`.
- Garment source: `Cincy Shirts Garment Guide 2026 (1).xlsx`.
- SKU format: `{ART_CODE}-{GARMENT}-{BRAND}-{COLOR}-{SIZE}`.
- Approved art codes: `CN` plus 4 or 5 digits.
- Phase 1 color rule: one `color_phase1` per imported product.
- Local dry-run push and rollback simulation.
- Local admin preview for product and variant review.

## Current Local Results

- Master List CN products found: `6,587`.
- Phase 1 products imported with usable color: `1,944`.
- Ready products with generated variants: `1,655`.
- Generated variants: `105,993`.
- Current SKU references imported: `5,647`.
- Product review queue items: `5,130`.
- Imported products with no generated variants: `289`.
- Shopify live mutations: `0`.

## Why Some Products Are Not Ready

Some products are in the Master List but do not have a usable Phase 1 color in `CS HIT DETAIL`.

Example:

```text
CN18494 - Embrace Change
```

This product appears in the local admin review queue because it exists in the Master List, but the current source workbook does not provide a usable Phase 1 color row for it.

Other products have colors like `SPORTGREY`, `GRAPHITEHEATHER`, `AZALEA`, or `TIEDYE` that do not currently match the garment catalog color names exactly. Those products are imported, but can generate zero variants until the color naming is normalized or mapped.

## Main Local Files

- `data/products.json` - imported Phase 1 products.
- `data/current-skus.json` - existing SKU reference list.
- `data/garment-catalog.json` - normalized garment, color, size, and price catalog.
- `data/sku-map.json` - generated Shopify-ready variant/SKU output.
- `data/product-review.json` - products needing review before production.
- `data/local-workbook-import-report.md` - import report.
- `data/local-run-report.md` - dry-run generation report.

## Commands

Rebuild everything locally:

```bash
npm run refresh
```

Start local admin preview:

```bash
npm run preview
```

Open:

```text
http://127.0.0.1:3000
```

## Definition Of Done For Local Phase 1

Local Phase 1 is complete when:

- The workbooks import without script errors.
- Validation passes.
- SKU generation completes.
- Dry-run push creates a snapshot but does not touch Shopify.
- Rollback simulation reads the latest snapshot.
- The admin preview shows ready products, generated variants, and review items.
- The client can review the local output before approving any Shopify test push.

That local state has been reached.

