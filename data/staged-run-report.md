# Staged Shopify Test Report

Generated: 2026-05-09T08:39:35.571Z
Source variants: 104757
Staged products: 1
Staged variants: 80
Filter mode: STAGED_ART_CODES

## Selected Products

| Art Code | Product | Phase 1 Color | Variants |
|---|---|---:|---:|
| CN10124 | Bengal Tiger Cincy Unisex | BLACK | 80 |

## Dry-Run Command

```bash
SKU_MAP_INPUT=data/staged-sku-map.json node scripts/push-variants.js
```

Keep `DRY_RUN=true` until the client explicitly approves a real staged Shopify test.
