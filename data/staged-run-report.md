# Staged Shopify Test Report

Generated: 2026-06-04T00:32:22.729Z
Source variants: 104757
Staged products: 1
Staged variants: 64
Filter mode: STAGED_ART_CODES

## Selected Products

| Art Code | Product | Phase 1 Color | Variants |
|---|---|---:|---:|
| CN18494 | Embrace Change | SAPPHIRE | 64 |

## Dry-Run Command

```bash
SKU_MAP_INPUT=data/staged-sku-map.json node scripts/push-variants.js
```

Keep `DRY_RUN=true` until the client explicitly approves a real staged Shopify test.
