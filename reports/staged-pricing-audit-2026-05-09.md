# Staged Pricing Audit

Generated: 2026-05-09T12:54:25.501Z
SKU map input: data/staged-sku-map.json
Dry run flag in staged file: true

> This audit is read-only. It queries Shopify for current variant prices and compares them against the staged local output. It does not mutate Shopify.

## Summary

| Product | Art Code | Staged | Live | Matching SKU | Price Changes | Would Create | Extra Live |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Bengal Tiger Cincy Unisex | CN10124 | 80 | 24 | 20 | 20 | 60 | 4 |

## Safety Notes

- The current staged Bengal Tiger work remains local + dry-run only.
- A future live push updates variant `price`, `sku`, `Style`, and `Size` option values for staged SKUs, plus product metafields.
- The live push script does not send `compareAtPrice`, inventory, media, theme, or product description updates.
- Extra live variants that are not in the staged file are removed or repurposed during exact-sync live pushes.

## Bengal Tiger Cincy Unisex

- Shopify product lookup result: found
- Resolved live product: Bengal Tiger Cincy Black (bengal-tiger-cincy) via art_code:CN10124
- Staged variants: 80
- Current live variants on product: 24
- Matching staged/live SKUs: 20
- Matching SKUs with price changes: 20
- Matching SKUs with unchanged price: 0
- Staged SKUs that would be created: 60
- Existing live SKUs not in staged file: 4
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

| SKU | Style | Size | Live Price | Staged Price | Delta |
| --- | --- | --- | --- | --- | --- |
| CN10124-CREW-GILDAN-BLACK-2X | GILDAN CREW | 2X | $40.00 | $36.99 | -$3.01 |
| CN10124-CREW-GILDAN-BLACK-3X | GILDAN CREW | 3X | $43.00 | $36.99 | -$6.01 |
| CN10124-CREW-GILDAN-BLACK-L | GILDAN CREW | L | $40.00 | $34.99 | -$5.01 |
| CN10124-CREW-GILDAN-BLACK-M | GILDAN CREW | M | $40.00 | $34.99 | -$5.01 |
| CN10124-CREW-GILDAN-BLACK-S | GILDAN CREW | S | $40.00 | $34.99 | -$5.01 |
| CN10124-CREW-GILDAN-BLACK-XL | GILDAN CREW | XL | $40.00 | $34.99 | -$5.01 |
| CN10124-HOOD-IND-BLACK-2X | IND HOOD | 2X | $45.00 | $45.99 | +$0.99 |
| CN10124-HOOD-IND-BLACK-3X | IND HOOD | 3X | $48.00 | $47.99 | -$0.01 |
| CN10124-HOOD-IND-BLACK-L | IND HOOD | L | $45.00 | $45.99 | +$0.99 |
| CN10124-HOOD-IND-BLACK-M | IND HOOD | M | $45.00 | $45.99 | +$0.99 |
| CN10124-HOOD-IND-BLACK-S | IND HOOD | S | $45.00 | $45.99 | +$0.99 |
| CN10124-HOOD-IND-BLACK-XL | IND HOOD | XL | $45.00 | $45.99 | +$0.99 |
| CN10124-TEE-NEXT-BLACK-2X | NEXT TEE | 2X | $30.00 | $29.99 | -$0.01 |
| CN10124-TEE-NEXT-BLACK-3X | NEXT TEE | 3X | $33.00 | $29.99 | -$3.01 |
| CN10124-TEE-NEXT-BLACK-4X | NEXT TEE | 4X | $34.00 | $31.99 | -$2.01 |
| CN10124-TEE-NEXT-BLACK-5X | NEXT TEE | 5X | $35.00 | $31.99 | -$3.01 |
| CN10124-TEE-NEXT-BLACK-L | NEXT TEE | L | $30.00 | $27.99 | -$2.01 |
| CN10124-TEE-NEXT-BLACK-M | NEXT TEE | M | $30.00 | $27.99 | -$2.01 |
| CN10124-TEE-NEXT-BLACK-S | NEXT TEE | S | $30.00 | $27.99 | -$2.01 |
| CN10124-TEE-NEXT-BLACK-XL | NEXT TEE | XL | $30.00 | $27.99 | -$2.01 |

### New Variants That Would Be Created

| SKU | Style | Size | Planned Price |
| --- | --- | --- | --- |
| CN10124-CREW-BELLA-BLACK-2X | BELLA CREW | 2X | $49.99 |
| CN10124-CREW-BELLA-BLACK-L | BELLA CREW | L | $49.99 |
| CN10124-CREW-BELLA-BLACK-M | BELLA CREW | M | $49.99 |
| CN10124-CREW-BELLA-BLACK-S | BELLA CREW | S | $49.99 |
| CN10124-CREW-BELLA-BLACK-XL | BELLA CREW | XL | $49.99 |
| CN10124-CREW-BELLA-BLACK-XS | BELLA CREW | XS | $49.99 |
| CN10124-CREW-GILDAN-BLACK-4X | GILDAN CREW | 4X | $37.99 |
| CN10124-CREW-GILDAN-BLACK-5X | GILDAN CREW | 5X | $37.99 |
| CN10124-HOOD-BELLA-BLACK-2X | BELLA HOOD | 2X | $55.99 |
| CN10124-HOOD-BELLA-BLACK-3X | BELLA HOOD | 3X | $55.99 |
| CN10124-HOOD-BELLA-BLACK-L | BELLA HOOD | L | $55.99 |
| CN10124-HOOD-BELLA-BLACK-M | BELLA HOOD | M | $55.99 |
| CN10124-HOOD-BELLA-BLACK-S | BELLA HOOD | S | $55.99 |
| CN10124-HOOD-BELLA-BLACK-XL | BELLA HOOD | XL | $55.99 |
| CN10124-HOOD-IND-BLACK-4X | IND HOOD | 4X | $48.99 |
| CN10124-HOOD-IND-BLACK-5X | IND HOOD | 5X | $48.99 |
| CN10124-LSL-NEXT-BLACK-2X | NEXT LSL | 2X | $34.99 |
| CN10124-LSL-NEXT-BLACK-3X | NEXT LSL | 3X | $34.99 |
| CN10124-LSL-NEXT-BLACK-L | NEXT LSL | L | $32.99 |
| CN10124-LSL-NEXT-BLACK-M | NEXT LSL | M | $32.99 |
| CN10124-LSL-NEXT-BLACK-S | NEXT LSL | S | $32.99 |
| CN10124-LSL-NEXT-BLACK-XL | NEXT LSL | XL | $32.99 |
| CN10124-LTEE-BELLA-BLACK-2X | BELLA LTEE | 2X | $29.99 |
| CN10124-LTEE-BELLA-BLACK-3X | BELLA LTEE | 3X | $29.99 |
| CN10124-LTEE-BELLA-BLACK-L | BELLA LTEE | L | $27.99 |
| CN10124-LTEE-BELLA-BLACK-M | BELLA LTEE | M | $27.99 |
| CN10124-LTEE-BELLA-BLACK-S | BELLA LTEE | S | $27.99 |
| CN10124-LTEE-BELLA-BLACK-XL | BELLA LTEE | XL | $27.99 |
| CN10124-LTEE-BELLA-BLACK-XS | BELLA LTEE | XS | $27.99 |
| CN10124-LTEE-NEXT-BLACK-2X | NEXT LTEE | 2X | $29.99 |
| CN10124-LTEE-NEXT-BLACK-3X | NEXT LTEE | 3X | $29.99 |
| CN10124-LTEE-NEXT-BLACK-L | NEXT LTEE | L | $27.99 |
| CN10124-LTEE-NEXT-BLACK-M | NEXT LTEE | M | $27.99 |
| CN10124-LTEE-NEXT-BLACK-S | NEXT LTEE | S | $27.99 |
| CN10124-LTEE-NEXT-BLACK-XL | NEXT LTEE | XL | $27.99 |
| CN10124-LTEE-NEXT-BLACK-XS | NEXT LTEE | XS | $27.99 |
| CN10124-TANK-BELLA-BLACK-2X | BELLA TANK | 2X | $29.99 |
| CN10124-TANK-BELLA-BLACK-L | BELLA TANK | L | $29.99 |
| CN10124-TANK-BELLA-BLACK-M | BELLA TANK | M | $29.99 |
| CN10124-TANK-BELLA-BLACK-S | BELLA TANK | S | $29.99 |

_Showing first 40 of 60 new variants._

### Existing Live Variants Not In Staged File

| SKU | Live Price | Compare At Price |
| --- | --- | --- |
| CINC-19010-L | $25.00 |  |
| CINC-19010-M | $25.00 |  |
| CINC-19010-S | $25.00 |  |
| CINC-19010-XL | $25.00 |  |

