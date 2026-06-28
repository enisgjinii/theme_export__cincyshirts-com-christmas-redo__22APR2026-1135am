# Cincy Shirts Phase 1 Skyline Rollout Completion Report

Generated: June 9, 2026  
Store: `cincyshirts.myshopify.com`  
Scope: Phase 1 Cincy Shirts only, single-color per design, products tagged `skyline`

## Current Understanding

The client approved using products tagged `skyline` as the first live-test group. I prepared the repository so this can be handled as a controlled, auditable staged rollout rather than a full-catalog mutation.

No live Shopify mutation was executed. The work completed here validates the source data, generates deterministic SKUs, fetches Shopify products tagged `skyline`, stages only matched products, snapshots the current Shopify state, and performs a dry-run against the staged Skyline SKU map.

## What Changed

### Files Added

- `scripts/stage-tagged-products.js`
  - Fetches Shopify products by tag using Admin GraphQL.
  - Requires `DRY_RUN=true` for preparation.
  - Enforces Phase 1 store scope: `cincyshirts.myshopify.com`.
  - Writes a tag-scoped staged SKU map.
  - Writes a before/current Shopify product export.
  - Writes a Markdown rollout report with unmatched products and required commands.

- `deliverables/skyline-rollout-2026-06-09/`
  - Contains this report, logs, dry-run evidence, generated JSON references, and final PDF output.

### Files Updated

- `package.json`
  - Added `stage:tag`.
  - Added `stage:skyline`.
  - Added `stage:skyline:dry-run`.

## How It Was Before

The repository already supported:

- Full local validation.
- Full SKU map generation.
- Staging by explicit art codes.
- Dry-run Shopify push simulation.
- Snapshot creation before mutation.
- Live mutation guard through `LIVE_SHOPIFY_APPROVED=true`.

The missing piece was tag-based staging. The client asked for all products tagged `skyline`, but the existing staging workflow could not directly discover Shopify products by tag and produce a tag-scoped evidence package.

## How It Is Now

The workflow now supports a repeatable Skyline rollout:

```bash
npm run validate
npm run generate
npm run stage:skyline
SKU_MAP_INPUT=data/skyline-staged-sku-map.json DRY_RUN=true node scripts/push-variants.js
```

The staged output is isolated to:

- `data/skyline-staged-sku-map.json`
- `data/skyline-shopify-products.json`
- `data/skyline-staged-run-report.md`
- `data/snapshot-2026-06-09T08-56-45.612Z.json`

This prevents accidental full-catalog use when the client only approved the Skyline sample.

## Validation Results

Command:

```bash
npm run validate
```

Result:

- Catalog validation passed: 17 entries.
- Product validation passed: 1,944 entries.
- Phase 1 overrides passed: 1 entry.
- Current SKU reference passed: 5,647 entries.

## SKU Generation Results

Command:

```bash
npm run generate
```

Result:

- Products active: 1,945.
- Variants generated: 104,757.
- Duplicate SKUs in run: 0.
- Collisions with current SKU reference: 0.
- Phase 1 overrides applied: 1.
- Products with no variants: 289.

Products with no variants were not force-included. Those are source-data/catalog coverage gaps where the product color does not resolve to an allowed Phase 1 garment catalog row.

## Skyline Tag Discovery Results

Command:

```bash
npm run stage:skyline
```

Result:

- Shopify products tagged `skyline`: 95.
- Products matched to generated Phase 1 SKU data: 14.
- Staged variants prepared: 829.
- Tagged Shopify products not matched to local Phase 1 SKU data: 81.

The 81 unmatched products were intentionally excluded. Most are non-apparel products, archived/draft products, specialty products, title mismatches, or products not present in the Phase 1 source data by exact Shopify title.

## Proposed After State For Matched Skyline Products

| Art Code | Product | Phase 1 Color | Generated Variants |
|---|---|---:|---:|
| CN11071 | Skyline Chili Hat Trick | ORANGE | 43 |
| CN15620 | Skyline Retro Sign Cin Cin Nati | WHITE | 85 |
| CN15645 | Inaugural Cincinnati Chili Week 2024 Skyline | LIGHTBLUE | 18 |
| CN15798 | The Way Of The Irish - Skyline Chili | BLACK | 80 |
| CN15932 | Today's Lineup - Skyline Chili | RED | 76 |
| CN16485 | 75 Years of Skyline Chili | NAVY | 64 |
| CN17045 | It's Alive - Skyline Chili Halloween 3-Way | BLACK | 80 |
| CN17046 | Skyline Chili Halloween Jingle | ORANGE | 43 |
| CN17084 | Don't Forget The Milk And Coneys | WHITE | 85 |
| CN17086 | We Wish You A Coney Christmas Snow Globe | IRISHGREEN | 8 |
| CN17860 | cheese coney club | BLACK | 80 |
| CN18058 | skyline bear | NATURAL | 53 |
| CN18099 | Baby It's Chili Outside \| Skyline | ROYAL | 57 |
| CN18101 | Skyline Sweater \| Skyline | ROYAL | 57 |

## Dry-Run Results

Command:

```bash
SKU_MAP_INPUT=data/skyline-staged-sku-map.json DRY_RUN=true node scripts/push-variants.js
```

Result:

- Prepared products: 14.
- Prepared variants: 829.
- Exact sync mode: true.
- Shopify mutations executed: 0.
- Snapshot saved: `data/snapshot-2026-06-09T08-56-45.612Z.json`.

Dry-run resolution summary:

| Art Code | Current Product | Existing Variants | Matching SKUs | Repurpose | Create | Delete Legacy |
|---|---|---:|---:|---:|---:|---:|
| CN11071 | Skyline Chili Hat Trick | 24 | 0 | 24 | 19 | 0 |
| CN15620 | Skyline Retro Sign Cin Cin Nati | 18 | 0 | 18 | 67 | 0 |
| CN15645 | Inaugural Cincinnati Chili Week 2024 Skyline | 7 | 0 | 7 | 11 | 0 |
| CN15798 | The Way Of The Irish - Skyline Chili | 20 | 0 | 20 | 60 | 0 |
| CN15932 | Today's Lineup - Skyline Chili | 12 | 0 | 12 | 64 | 0 |
| CN16485 | 75 Years of Skyline Chili | 17 | 0 | 17 | 47 | 0 |
| CN17045 | It's Alive - Skyline Chili Halloween 3-Way | 18 | 0 | 18 | 62 | 0 |
| CN17046 | Skyline Chili Halloween Jingle | 18 | 0 | 18 | 25 | 0 |
| CN17084 | Don't Forget The Milk And Coneys | 28 | 0 | 28 | 57 | 0 |
| CN17086 | We Wish You A Coney Christmas Snow Globe | 28 | 0 | 8 | 0 | 20 |
| CN17860 | Cheese Coney Club | 12 | 0 | 12 | 68 | 0 |
| CN18058 | Skyline Bear | 32 | 0 | 32 | 21 | 0 |
| CN18099 | Baby It's Chili Outside \| Skyline | 8 | 0 | 8 | 49 | 0 |
| CN18101 | Skyline Sweater \| Skyline | 8 | 0 | 8 | 49 | 0 |

## Production Deployment Gate

The generated Skyline staged set contains 829 variants. The existing push script intentionally refuses live pushes larger than 250 variants unless this environment variable is explicitly set:

```text
ALLOW_LARGE_PUSH=true
```

For the first client-approved live test, the safer recommendation is to stage a smaller subset from the matched Skyline list, such as 2-3 products, validate in Shopify admin and storefront, then expand the remaining matched Skyline products.

If the client explicitly approves all 14 matched Skyline products at once, the live command would be:

```bash
SKU_MAP_INPUT=data/skyline-staged-sku-map.json DRY_RUN=false LIVE_SHOPIFY_APPROVED=true ALLOW_LARGE_PUSH=true node scripts/push-variants.js
```

Do not run this without written approval and rollback readiness.

## Rollback And Evidence

The dry-run created a current-state snapshot:

- `data/snapshot-2026-06-09T08-56-45.612Z.json`

Additional evidence files:

- `data/skyline-shopify-products.json`
- `data/skyline-staged-sku-map.json`
- `data/skyline-staged-run-report.md`
- `deliverables/skyline-rollout-2026-06-09/logs/01-validate.txt`
- `deliverables/skyline-rollout-2026-06-09/logs/02-generate.txt`
- `deliverables/skyline-rollout-2026-06-09/logs/03-stage-skyline.txt`
- `deliverables/skyline-rollout-2026-06-09/logs/04-skyline-dry-run.txt`
- `deliverables/skyline-rollout-2026-06-09/logs/code-diff.patch`

## Risks And Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| 81 tagged products are unmatched | Running all 95 tagged products is not safe yet | Include only matched products; clean workbook/title mappings before broadening scope |
| 829 variants exceed default live safety gate | Larger blast radius for first push | Start with 2-3 products or require explicit `ALLOW_LARGE_PUSH=true` approval |
| One matched product dry-run plans 20 legacy deletions | Product `CN17086` would shrink from 28 existing variants to 8 generated variants | Review this product before live push or run with `SYNC_EXACT_VARIANTS=false` if legacy deletion is not desired |
| npm audit reports vulnerable dev/runtime dependencies | Security and maintenance exposure | Schedule dependency remediation separately; do not force breaking Vite upgrade during SKU rollout |

## Testing And Edge Case Coverage

Completed:

- Environment presence check.
- Phase 1 store guard.
- Catalog validation.
- Product validation.
- Current SKU uniqueness validation.
- Deterministic SKU generation.
- Collision check.
- Shopify tag discovery.
- Staged SKU map generation.
- Shopify dry-run resolution.
- Snapshot creation.
- Live mutation guard confirmed by code path.

Not completed:

- No production mutation was executed.
- No storefront visual QA was performed after live push because no live push occurred.

## Recommended Client Response

Yes, we can use products tagged `skyline` as the first test group. I prepared the Skyline-specific staged rollout and ran the dry-run safely.

Important finding: Shopify has 95 products tagged `skyline`, but only 14 currently match the Phase 1 SKU source data cleanly. Those 14 products generate 829 variants and passed validation with zero SKU collisions. I recommend we either approve a smaller first live subset from those 14 products, or explicitly approve the full 14-product Skyline staged push with the larger-push safety flag enabled.

I would not push all 95 tagged products yet. The 81 unmatched products need source-data cleanup or should be intentionally excluded from Phase 1.
