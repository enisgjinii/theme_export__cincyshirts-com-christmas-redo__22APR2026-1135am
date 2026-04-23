---
applyTo: "scripts/**/*.js,data/**/*.json"
description: "Use when working on SKU generation, catalog validation, dry-runs, variant pushes, rollback, Sheets ingestion, and Shopify bulk mutation logic for Cincy Shirts Phase 1."
---

# Shopify Variant Pipeline — Phase 1 Instructions

## Hard scope

- Only Cincy Shirts (`cincyshirts.myshopify.com`) is in active scope.
- Phase 1 is **single-color per design** (`color_phase1`).
- Do not implement Phase 2 behavior (multi-color arrays/matrices) unless explicitly requested.

## SKU contract

- Format: `{ART_CODE}-{GARMENT}-{BRAND}-{COLOR}-{SIZE}`
- Uppercase all fields.
- Hyphen separators only.
- `ART_CODE` must be 2-letter prefix + 4-digit number.
- Invalid garment+brand combos are skipped silently (no hard failure).

## Catalog and color logic

- T-Shirt group: `TEE`, `LTEE`, `LSL`, `YTEE`, `TANK`
- Fleece group: `HOOD`, `CREW`
- Color availability is group-sensitive; do not infer fleece availability from t-shirt availability.

## Shopify mutation safety

- Prefer bulk workflow with `productUpdate` + `productVariantsBulkUpdate`.
- Batch up to 250 variants.
- Log every mutation response.
- Halt on first API error and report failing SKU.

## Deployment discipline

- Always validate locally first.
- Respect `DRY_RUN=true` by default.
- Snapshot pre-push state for rollback.
- Stage against tagged sample products before full run.
