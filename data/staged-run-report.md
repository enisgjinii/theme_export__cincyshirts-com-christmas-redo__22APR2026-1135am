# Staged Shopify Test Report

Generated: 2026-04-29T13:55:04.110Z
Source variants: 106006
Staged products: 1
Staged variants: 13
Filter mode: STAGED_ART_CODES

## Selected Products

| Art Code | Product | Phase 1 Color | Variants |
|---|---|---:|---:|
| CN18494 | Embrace Change | SAPPHIRE | 13 |

## Dry-Run Command

```bash
SKU_MAP_INPUT=data/staged-sku-map.json node scripts/push-variants.js
```

Keep `DRY_RUN=true` until the client explicitly approves a real staged Shopify test.
