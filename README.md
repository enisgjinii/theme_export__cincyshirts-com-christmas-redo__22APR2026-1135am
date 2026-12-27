# Cincy Shirts Phase 1 Variant Pipeline

This workspace includes a local-first pipeline for Cincy Shirts Phase 1 (single-color per design).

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
- `data/staged-sku-map.json` - staged subset for a small Shopify test
- `data/staged-run-report.md` - readable staged subset report
- `data/local-run-report.md` - local dry-run summary after `npm run local`
- `data/snapshot-*.json` - dry-run/live snapshot artifacts for rollback planning

## Commands

- `npm run local` - full local workflow: validate, generate, dry-run push, dry-run rollback, report
- `npm run refresh` - import the local Excel workbooks, then run the full local workflow
- `npm run preview` - starts the local admin preview at `http://127.0.0.1:3000`
- `npm run import:local` - imports `Cincy Shirts Garment Guide 2026 (1).xlsx` and `Gravy Keg Design List.xlsx`
- `npm run ingest` - imports the garment catalog from Google Sheet `gid=1787795859`
- `npm run validate` - validates environment, products, current SKUs, and garment catalog
- `npm run generate` - generates `data/sku-map.json` using Phase 1 single-color rules
- `npm run stage` - creates `data/staged-sku-map.json` from a tiny product subset
- `npm run stage:dry-run` - creates the staged subset and dry-runs only that subset
- `npm run report` - writes `data/local-run-report.md`
- `npm run push` - creates a snapshot and simulates Shopify mutations when `DRY_RUN=true`
- `npm run rollback` - simulates rollback from the latest snapshot when `DRY_RUN=true`

## Safe execution order

1. Keep `DRY_RUN=true`.
2. Run `npm run refresh` when you want to rebuild the full local proof from the Excel workbooks.
3. Run `npm run local` when you only want to reuse the existing local JSON files.
4. Run `npm run preview` and open `http://127.0.0.1:3000`.
5. Review `data/sku-map.json`, `data/local-run-report.md`, `data/product-review.json`, and the latest `data/snapshot-*.json`.
6. Fix sheet/data issues and rerun until validation and dry-run output are clean.
7. Run `npm run stage:dry-run` to verify a tiny staged subset before any production push.

## Handoff Docs

- `docs/PHASE1_LOCAL_COMPLETION.md` - exactly what has been completed locally.
- `docs/LOCAL_ADMIN_PREVIEW.md` - how to use the local admin preview.
- `docs/CLIENT_HANDOFF.md` - client-facing summary you can send.
- `docs/SHOPIFY_PUSH_SAFETY.md` - production push rules and risks.
- `docs/STAGED_SHOPIFY_TEST.md` - small-batch Shopify staging workflow.

## Live Shopify guard

The local workflow does not mutate Shopify when `DRY_RUN=true`.

Even if `DRY_RUN=false`, live push and rollback refuse to run unless `LIVE_SHOPIFY_APPROVED=true` is also set. Do not set that flag until dry-run output, collision checks, staging tests, and rollback path are approved.

---

## Author & maintainer

**Enis Gjini** — Full-Stack Engineer & founder of [ANEN Builds](https://anenbuilds.com)  
Kosovo · Available worldwide

I build software for products that don't fit into templates — real-time 3D configurators, custom commerce platforms, business software and AI-powered tools — from the first interface to the infrastructure behind it.

**Cincy Shirts — Christmas Theme Export & Variant Pipeline** is part of my project portfolio. It is built with Express. See [AUTHOR.md](AUTHOR.md) for my full profile.

[GitHub](https://github.com/enisgjinii) · [Portfolio](https://enis-gjini.framer.website/) · [ANEN Builds](https://anenbuilds.com) · [LinkedIn](https://linkedin.com/in/enisgjinii) · [hello@enis.dev](mailto:hello@enis.dev)
