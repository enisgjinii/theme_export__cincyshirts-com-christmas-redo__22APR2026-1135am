# Bengal Tiger Before / After Proof

Date: 2026-05-09
Product: `Bengal Tiger Cincy Unisex`
Art code: `CN10124`

## What this proof shows

This report shows the **before** state from the local source/reference files and the **now** state after the approved Phase 1 rollout was staged, pushed live, and storefront-cleanup changes were deployed.

## Before

### Source input row

| Field | Value |
|---|---|
| Product title | `Bengal Tiger Cincy Unisex` |
| Art code | `CN10124` |
| Phase 1 color | `BLACK` |
| Active | `True` |

### Legacy/reference evidence

| Check | Result |
|---|---|
| Matches for `10124` in `data/current-skus.json` | 0 |
| Deterministic staged SKU matrix for `CN10124` in current reference | `not present` |
| Black garment coverage proof | `not yet generated in legacy reference` |

## Now

### Post-live proof output

| Check | Result |
|---|---|
| Approved product | `Bengal Tiger Cincy Unisex` |
| Variants in approved staged map | 80 |
| Style / garment rows generated | 12 |
| Black-capable catalog rows covered by staged map | 12/12 |
| Missing black rows | 0 |
| Current SKU collisions skipped | 0 |
| Duplicate staged SKUs skipped | 0 |
| Staged file dry-run flag | `True` |
| Live Shopify sync executed | `yes` |
| Live/staged SKU match (pricing audit) | `80/80` |
| Storefront cleanup deployed | `yes (variant-picker + option-value snippets)` |

### Before vs now summary

| Area | Before | Now |
|---|---|---|
| Product data | 1 source row only | live product resolved and synced (`Bengal Tiger Cincy Black`) |
| SKU system | no `CN10124-*` staged matrix in current reference | 80 deterministic `CN10124-*` SKUs generated and live |
| Color route | black was only the source product color | black expanded across every black-capable garment row |
| Style coverage | no staged style matrix | 12 style rows across tees, fleece, ladies, tank, long sleeve, youth |
| Storefront UX | cluttered option display after sync | single-value color hidden + unavailable options suppressed |
| Safety | no rollback-ready live change | live push completed with pre-push snapshot and post-push verification |

### Generated style matrix

| Style | Garment | Brand | Sizes | Planned Prices | Variants |
|---|---|---|---|---|---:|
| BELLA CREW | CREW | BELLA | XS, S, M, L, XL, 2X | XS, S, M, L, XL, 2X → $49.99 | 6 |
| BELLA HOOD | HOOD | BELLA | S, M, L, XL, 2X, 3X | S, M, L, XL, 2X, 3X → $55.99 | 6 |
| BELLA LTEE | LTEE | BELLA | XS, S, M, L, XL, 2X, 3X | XS, S, M, L, XL → $27.99; 2X, 3X → $29.99 | 7 |
| BELLA TANK | TANK | BELLA | XS, S, M, L, XL, 2X | XS, S, M, L, XL, 2X → $29.99 | 6 |
| CC TEE | TEE | CC | S, M, L, XL, 2X, 3X, 4X | S, M, L, XL → $32.99; 2X → $34.99; 3X, 4X → $35.99 | 7 |
| GILDAN CREW | CREW | GILDAN | S, M, L, XL, 2X, 3X, 4X, 5X | S, M, L, XL → $34.99; 2X, 3X → $36.99; 4X, 5X → $37.99 | 8 |
| GILDAN TEE | TEE | GILDAN | S, M, L, XL, 2X, 3X, 4X, 5X | S, M, L, XL → $24.99; 2X → $26.99; 3X, 4X, 5X → $27.99 | 8 |
| IND HOOD | HOOD | IND | S, M, L, XL, 2X, 3X, 4X, 5X | S, M, L, XL, 2X → $45.99; 3X → $47.99; 4X, 5X → $48.99 | 8 |
| NEXT LSL | LSL | NEXT | S, M, L, XL, 2X, 3X | S, M, L, XL → $32.99; 2X, 3X → $34.99 | 6 |
| NEXT LTEE | LTEE | NEXT | XS, S, M, L, XL, 2X, 3X | XS, S, M, L, XL → $27.99; 2X, 3X → $29.99 | 7 |
| NEXT TEE | TEE | NEXT | S, M, L, XL, 2X, 3X, 4X, 5X | S, M, L, XL → $27.99; 2X, 3X → $29.99; 4X, 5X → $31.99 | 8 |
| RS YTEE | YTEE | RS | 2T, 3T, 4T | 2T, 3T, 4T → $24.99 | 3 |

### Sample generated SKUs

- `CN10124-CREW-BELLA-BLACK-XS`
- `CN10124-CREW-BELLA-BLACK-S`
- `CN10124-CREW-BELLA-BLACK-M`
- `CN10124-CREW-BELLA-BLACK-L`
- `CN10124-CREW-BELLA-BLACK-XL`
- `CN10124-CREW-BELLA-BLACK-2X`
- `CN10124-CREW-GILDAN-BLACK-S`
- `CN10124-CREW-GILDAN-BLACK-M`
- `CN10124-CREW-GILDAN-BLACK-L`
- `CN10124-CREW-GILDAN-BLACK-XL`
- `CN10124-CREW-GILDAN-BLACK-2X`
- `CN10124-CREW-GILDAN-BLACK-3X`
- `CN10124-CREW-GILDAN-BLACK-4X`
- `CN10124-CREW-GILDAN-BLACK-5X`
- `CN10124-HOOD-BELLA-BLACK-S`
- `CN10124-HOOD-BELLA-BLACK-M`
- `CN10124-HOOD-BELLA-BLACK-L`
- `CN10124-HOOD-BELLA-BLACK-XL`
- `CN10124-HOOD-BELLA-BLACK-2X`
- `CN10124-HOOD-BELLA-BLACK-3X`

## Proof files used

- `data/products.json`
- `data/current-skus.json`
- `data/staged-sku-map.json`
- `data/staged-run-report.md`
- `reports/staged-pricing-audit-2026-05-09.md`
- `snippets/variant-picker.liquid`
- `snippets/option-value.liquid`

## Important note

- This proof is based on source files, staged output, post-push verification, and the live storefront check.
- The read-only live Shopify comparison completed successfully.
- Final storefront polish (hiding one-value color option and unavailable pills) is deployed on the live theme.
