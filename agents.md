# AGENTS.md — CincyShirts Shopify Variant System

This file defines how coding agents should operate in this repository.

## Mission

Build and maintain a centralized, automated SKU + variant pipeline for Shopify with:

- Deterministic SKU generation
- Non-destructive rollout
- Phase-gated scope control
- No manual, one-off catalog edits at scale

## Current Scope (Hard Gate)

Phase 1 is **Cincy Shirts only** (`cincyshirts.myshopify.com`) with **single-color per design**.

Do not implement Phase 2+ behavior (multi-color matrix, other stores, mockup generation) unless explicitly requested and approved.

## Source of Truth

Primary data source is the Google Sheet workbook:

- Sheet 1: `Products`
- Sheet 2: `Current SKUs` (read-only reference)
- Sheet 3: `Garment Catalog`

If code and sheet data disagree, treat sheet validation as the gating step before any push.

## SKU Rules (Must Never Drift)

SKU format:

`{ART_CODE}-{GARMENT}-{BRAND}-{COLOR}-{SIZE}`

Constraints:

1. All fields uppercase.
2. Hyphen-delimited only.
3. `ART_CODE` = 2-letter store prefix + 4-digit zero-padded number.
4. Skip invalid garment/brand combinations silently (do not crash batch).
5. Preserve global uniqueness across stores using prefixes (`CN`, `OS`, `ITC`).

## Garment + Color Logic

Garment groups:

- T-Shirt group: `TEE`, `LTEE`, `LSL`, `YTEE`, `TANK`
- Fleece group: `HOOD`, `CREW`

Color availability is design-scoped and group-sensitive:

- A color valid for T-Shirt group is **not** implicitly valid for Fleece group.
- In Phase 1, exactly one `color_phase1` is used per design.

## Shopify Integration Requirements

- Use bulk API workflow for large changes.
- Prefer `productUpdate` and `productVariantsBulkUpdate`.
- Batch up to 250 variants.
- Log every mutation response.
- Halt batch on error and report failing SKU.

Variant option axes in Phase 1:

- `Style` = garment type + brand label
- `Size`

Color is not a Shopify option in Phase 1.

## Safety / Deployment Policy

1. Validate locally first.
2. Run dry-run first (`DRY_RUN=true`).
3. Snapshot state before push.
4. Test representative staged set (`staging-test` tagged products).
5. Require explicit approval before production-scale push.

No destructive production changes without:

- successful dry-run output,
- collision check against current SKUs,
- and a rollback path.

## Environment Variables

Expected variables:

- `SHOPIFY_STORE_DOMAIN`
- `SHOPIFY_ACCESS_TOKEN`
- `GOOGLE_SHEETS_API_KEY`
- `SPREADSHEET_ID`
- `DRY_RUN`

If a script depends on missing env vars, fail early with a clear message.

## Agent Working Conventions

When making changes:

1. Keep edits minimal and scoped.
2. Preserve existing naming and style conventions.
3. Add or update validation checks before adding new mutation behavior.
4. Prefer deterministic transforms over ad-hoc string building.
5. Include structured logs for every major step (validate, generate, stage, push, rollback).

When reviewing PRs/changes, verify:

- SKU determinism
- collision handling
- phase boundaries
- dry-run behavior
- rollback viability

## Out of Scope (Unless Explicitly Requested)

- Theme/UI redesign work
- Mockup generation
- Multi-color matrix rollout
- Old School Shirts / In The Clutch production rollout
- Changes to POD fulfillment integration

## Definition of Done

A change is complete only if:

1. It respects Phase 1 scope.
2. It passes local validation/dry-run.
3. It does not introduce SKU format or uniqueness regressions.
4. It includes actionable logs for failures.
5. It is safe to rollback.
