# Staged Shopify Test

Staged testing means testing a tiny approved product group before touching the full catalog.

It is the bridge between local proof and production rollout.

## What We Stage

Use only products that are already ready in the local admin preview.

Do not stage products in the review queue, because they are missing required Phase 1 data such as `color_phase1`.

## Safe Local Staged Dry Run

Create a staged file with the first 3 ready products:

```bash
npm run stage
```

Or choose exact products:

```bash
STAGED_ART_CODES=CN12586,CN12345 npm run stage
```

Then dry-run only that staged file:

```bash
SKU_MAP_INPUT=data/staged-sku-map.json node scripts/push-variants.js
```

Shortcut:

```bash
npm run stage:dry-run
```

This creates:

- `data/staged-sku-map.json`
- `data/staged-run-report.md`
- a `data/snapshot-*.json` file

With `DRY_RUN=true`, this does not update Shopify.

## Real Shopify Staged Test Gate

Only after the client approves the staged product list, run a real staged test with a tiny set.

Required environment:

```text
DRY_RUN=false
LIVE_SHOPIFY_APPROVED=true
SKU_MAP_INPUT=data/staged-sku-map.json
```

Command:

```bash
SKU_MAP_INPUT=data/staged-sku-map.json node scripts/push-variants.js
```

The push script refuses larger live pushes unless:

```text
ALLOW_LARGE_PUSH=true
```

Do not use `ALLOW_LARGE_PUSH=true` for the first staged test.

## Client-Friendly Explanation

We will not publish the full catalog first. We will select a few approved products, generate their Phase 1 variants locally, dry-run the Shopify update, then push only that small staged group after approval. Once the staged products are verified in Shopify admin and storefront, the same system can be expanded safely.
