# Staged Shopify Test Report

Generated: 2026-06-04T00:10:00.377Z
Source variants: 104757
Staged products: 3
Staged variants: 245
Filter mode: STAGED_LIMIT

## Selected Products

| Art Code | Product | Phase 1 Color | Variants |
|---|---|---:|---:|
| CN10048 | Apparently I'm an NKU fan - Keep Cincinnati | WHITE | 85 |
| CN10119 | GL64000 | BLACK | 80 |
| CN10124 | Bengal Tiger Cincy Unisex | BLACK | 80 |

## Dry-Run Command

```bash
SKU_MAP_INPUT=data/staged-sku-map.json node scripts/push-variants.js
```

Keep `DRY_RUN=true` until the client explicitly approves a real staged Shopify test.
