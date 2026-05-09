# Staged Pricing Audit

Generated: 2026-05-09T10:25:43.774Z
SKU map input: data/staged-sku-map.json
Dry run flag in staged file: true

> This audit is read-only. It queries Shopify for current variant prices and compares them against the staged local output. It does not mutate Shopify.

## Summary

| Product | Art Code | Staged | Live | Matching SKU | Price Changes | Would Create | Extra Live |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Bengal Tiger Cincy Unisex | CN10124 | 80 | 80 | 80 | 0 | 0 | 0 |

## Safety Notes

- The current staged Bengal Tiger work remains local + dry-run only.
- A future live push updates variant `price`, `sku`, `Style`, and `Size` option values for staged SKUs, plus product metafields.
- The live push script does not send `compareAtPrice`, inventory, media, theme, or product description updates.
- Extra live variants that are not in the staged file are removed or repurposed during exact-sync live pushes.

## Bengal Tiger Cincy Unisex

- Shopify product lookup result: found
- Resolved live product: Bengal Tiger Cincy Black (bengal-tiger-cincy) via art_code:CN10124
- Staged variants: 80
- Current live variants on product: 80
- Matching staged/live SKUs: 80
- Matching SKUs with price changes: 0
- Matching SKUs with unchanged price: 80
- Staged SKUs that would be created: 0
- Existing live SKUs not in staged file: 0
- Live variants with compare-at price currently set: 0

### Planned Variant Pricing

| Style | Planned Prices By Size |
| --- | --- |
| BELLA CREW | XS, S, M, L, XL, 2X → $49.99 |
| BELLA HOOD | S, M, L, XL, 2X, 3X → $55.99 |
| BELLA LTEE | XS, S, M, L, XL → $27.99; 2X, 3X → $29.99 |
| BELLA TANK | XS, S, M, L, XL, 2X → $29.99 |
| CC TEE | S, M, L, XL → $32.99; 2X → $34.99; 3X, 4X → $35.99 |
| GILDAN CREW | S, M, L, XL → $34.99; 2X, 3X → $36.99; 4X, 5X → $37.99 |
| GILDAN TEE | S, M, L, XL → $24.99; 2X → $26.99; 3X, 4X, 5X → $27.99 |
| IND HOOD | S, M, L, XL, 2X → $45.99; 3X → $47.99; 4X, 5X → $48.99 |
| NEXT LSL | S, M, L, XL → $32.99; 2X, 3X → $34.99 |
| NEXT LTEE | XS, S, M, L, XL → $27.99; 2X, 3X → $29.99 |
| NEXT TEE | S, M, L, XL → $27.99; 2X, 3X → $29.99; 4X, 5X → $31.99 |
| RS YTEE | 2T, 3T, 4T → $24.99 |

### Price Changes If Pushed Live

_None._

### New Variants That Would Be Created

_None._

### Existing Live Variants Not In Staged File

_None._

