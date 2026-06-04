# Local Workbook Import Report

Generated: 2026-06-04T00:32:20.232171+00:00

## Inputs

- Garment workbook: Cincy Shirts Garment Guide 2026 (1).xlsx
- Design workbook: Gravy Keg Design List.xlsx

## Outputs

- Garment catalog entries: 17
- Products imported: 1944
- Master List CN products found: 6587
- Current SKUs imported: 5647
- Garment rows skipped: 1074
- Product rows skipped: 810
- Products with multiple source colors: 455
- Product review queue items: 5130

## Notes

- Products are imported from CS HIT DETAIL because it includes art file, product name, and source color.
- If an art code has multiple colors, the most common color is selected for color_phase1 and listed for review.
- Current SKUs may be legacy Shopify/POD SKUs; they are kept as collision reference data.
- Products present in Master List but missing usable Phase 1 color are written to data/product-review.json.

## First Products With Multiple Colors

```json
[
  {
    "art_code": "CN10119",
    "selected_color": "BLACK",
    "colors_found": {
      "BLACK": 1,
      "ROYAL": 1
    }
  },
  {
    "art_code": "CN10187",
    "selected_color": "HEATHERGREY",
    "colors_found": {
      "HEATHERGREY": 1,
      "RED": 1,
      "LIGHTBLUE": 1
    }
  },
  {
    "art_code": "CN10577",
    "selected_color": "BLACK",
    "colors_found": {
      "BLACK": 5,
      "ORANGE": 5,
      "GRAPHITEHEATHER": 4,
      "GRANITEHEATHER": 1
    }
  },
  {
    "art_code": "CN10580",
    "selected_color": "GRAPHITEHEATHER",
    "colors_found": {
      "HEATHERGREY": 1,
      "GRAPHITEHEATHER": 2
    }
  },
  {
    "art_code": "CN10631",
    "selected_color": "ROYAL",
    "colors_found": {
      "ROYAL": 1,
      "ORANGE": 1,
      "NAVY": 1
    }
  },
  {
    "art_code": "CN10928",
    "selected_color": "GREENHEATHERKELLYGREEN",
    "colors_found": {
      "GREENHEATHERKELLYGREEN": 1,
      "PINK": 1,
      "OLIVEMILITARYGREEN": 1
    }
  },
  {
    "art_code": "CN11341",
    "selected_color": "ORANGE",
    "colors_found": {
      "ORANGE": 1,
      "WHITE": 1,
      "BLACK": 1
    }
  },
  {
    "art_code": "CN11504",
    "selected_color": "SPORTGREY",
    "colors_found": {
      "SPORTGREY": 2,
      "ATHLETICHEATHER": 1,
      "GREYHEATHER": 1,
      "HEATHERGREY": 1
    }
  },
  {
    "art_code": "CN11678",
    "selected_color": "SAPPHIRE",
    "colors_found": {
      "SAPPHIRE": 1,
      "GOLD": 1
    }
  },
  {
    "art_code": "CN11810",
    "selected_color": "GOLD",
    "colors_found": {
      "YELLOW": 1,
      "GOLD": 2
    }
  },
  {
    "art_code": "CN11811",
    "selected_color": "SPORTGREY",
    "colors_found": {
      "SPORTGREY": 2,
      "HEATHER": 1
    }
  },
  {
    "art_code": "CN11818",
    "selected_color": "SPORTGREY",
    "colors_found": {
      "SPORTGREY": 2,
      "HEATHER": 1
    }
  },
  {
    "art_code": "CN12070",
    "selected_color": "NAVY",
    "colors_found": {
      "NAVY": 4,
      "CHARCOAL": 1
    }
  },
  {
    "art_code": "CN12108",
    "selected_color": "SPORTGREY",
    "colors_found": {
      "SPORTGREY": 6,
      "GREYHEATHER": 2
    }
  },
  {
    "art_code": "CN12274",
    "selected_color": "WHITE",
    "colors_found": {
      "WHITE": 1,
      "NATURAL": 1
    }
  },
  {
    "art_code": "CN12307",
    "selected_color": "HEATHERROYAL",
    "colors_found": {
      "HEATHERROYAL": 1,
      "ROYAL": 1
    }
  },
  {
    "art_code": "CN12308",
    "selected_color": "ROYAL",
    "colors_found": {
      "ROYAL": 1,
      "HEATHERGREY": 1
    }
  },
  {
    "art_code": "CN12407",
    "selected_color": "WHITE/RED",
    "colors_found": {
      "WHITE/RED": 1,
      "WHITE": 1,
      "LIGHTBLUE": 1,
      "RED": 1
    }
  },
  {
    "art_code": "CN12599",
    "selected_color": "HEATHERGREY",
    "colors_found": {
      "HEATHERGREY": 1,
      "WHITE": 1
    }
  },
  {
    "art_code": "CN12643",
    "selected_color": "LIGHTBLUE",
    "colors_found": {
      "LIGHTBLUE": 1,
      "NATURAL": 1
    }
  },
  {
    "art_code": "CN12646",
    "selected_color": "GREEN",
    "colors_found": {
      "ATHLETICGREY": 1,
      "HEATHERGREY": 1,
      "GREEN": 3,
      "ROYAL": 2,
      "RED": 1,
      "NATURAL": 1,
      "PINK": 1,
      "OLIVE": 1,
      "HEATHEGREY": 1
    }
  },
  {
    "art_code": "CN12647",
    "selected_color": "GREEN",
    "colors_found": {
      "BLACK": 2,
      "GREEN": 3,
      "PINK": 2,
      "RED": 1,
      "NAVY": 2,
      "ROYAL": 2,
      "CHARCOAL": 2,
      "OLIVE": 1
    }
  },
  {
    "art_code": "CN12652",
    "selected_color": "BLACK",
    "colors_found": {
      "BLACK": 3,
      "CHARCOAL": 3
    }
  },
  {
    "art_code": "CN12682",
    "selected_color": "ROYAL",
    "colors_found": {
      "BLACK": 1,
      "ROYAL": 3
    }
  },
  {
    "art_code": "CN12683",
    "selected_color": "RED",
    "colors_found": {
      "BLACK": 1,
      "RED": 6
    }
  }
]
```

## First Skipped Product Rows

```json
[
  {
    "row": 29,
    "art_file": "CN12625FB",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 44,
    "art_file": "CORRECTIONS",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 67,
    "art_file": "FRONT & BACKS",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 68,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 69,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 70,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 71,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 72,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 73,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 74,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 75,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 76,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 77,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 78,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 79,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 80,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 81,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 82,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 83,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 84,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 85,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 86,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 87,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 88,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  },
  {
    "row": 89,
    "art_file": "",
    "reason": "not_phase1_cn_art_code"
  }
]
```

## First Skipped Garment Rows

```json
[
  {
    "sheet": "T SHIRTS",
    "row": 884,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 888,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 892,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 896,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 900,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 904,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 908,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 912,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 916,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 920,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 924,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 928,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 932,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 936,
    "garment": "TODDLER T SHIRT",
    "brand": "RABBIT SKINS 3321",
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 1027,
    "garment": null,
    "brand": null,
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 1028,
    "garment": null,
    "brand": null,
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 1029,
    "garment": null,
    "brand": null,
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 1030,
    "garment": null,
    "brand": null,
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 1031,
    "garment": null,
    "brand": null,
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 1032,
    "garment": null,
    "brand": null,
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 1033,
    "garment": null,
    "brand": null,
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 1034,
    "garment": null,
    "brand": null,
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 1035,
    "garment": null,
    "brand": null,
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 1036,
    "garment": null,
    "brand": null,
    "reason": "unmapped_or_incomplete"
  },
  {
    "sheet": "T SHIRTS",
    "row": 1037,
    "garment": null,
    "brand": null,
    "reason": "unmapped_or_incomplete"
  }
]
```

