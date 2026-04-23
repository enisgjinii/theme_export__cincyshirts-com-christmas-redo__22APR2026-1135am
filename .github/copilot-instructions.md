# Copilot Instructions — CincyShirts Shopify Variant System

## Project Overview

A centralized, automated variant and SKU system built across three Shopify storefronts powered by print-on-demand fulfillment. The system must be scalable enough to handle 9,000+ products without manual intervention.

| Store | Domain | Est. Products |
|-------|--------|---------------|
| Cincy Shirts | cincyshirts.myshopify.com | ~5,000 |
| Old School Shirts | oldschoolshirts.com | ~3,000 |
| In The Clutch | intheclutch.com | ~1,000 |

**Phase 1 scope:** Cincy Shirts only. Validate system, then roll out to remaining stores.

---

## Architecture Principles

- **Centralized data model.** All garment types, brands, sizes, and color availability are defined once and referenced everywhere. No duplicated configuration.
- **System-generated SKUs.** No manually crafted SKU strings. All SKUs are derived deterministically from structured data at build time.
- **Color is design-scoped.** Not every design ships in every color. Color availability is tracked per design, not per garment template.
- **Phase-gated rollout.** New features (multi-color logic, mockup generation) are explicitly sequenced. Phase 1 establishes the foundation without scope creep.
- **Non-destructive deployment.** All changes are staged locally, validated, and confirmed before touching any live storefront.

---

## SKU Architecture

### Format

```
{ART_CODE}-{GARMENT}-{BRAND}-{COLOR}-{SIZE}
```

### Field Definitions

| Field | Description | Example |
|-------|-------------|---------|
| `ART_CODE` | Design file identifier. Prefixed per store (`CN` = Cincy, `OS` = Old School, `ITC` = In The Clutch), followed by zero-padded 4-digit number. | `CN1023` |
| `GARMENT` | Short garment type code. Standardized across all stores. | `TEE`, `HOOD`, `CREW`, `LTEE`, `LSL`, `YTEE` |
| `BRAND` | Short brand code. Maps to a brand record in the garment catalog. | `CC`, `BELLA`, `GILDAN`, `NEXT` |
| `COLOR` | Standardized color slug. Must match a valid color in the garment+brand combination. | `BLACK`, `WHITE`, `NAVY`, `RED` |
| `SIZE` | Size code. | `XS`, `S`, `M`, `L`, `XL`, `2XL`, `3XL` |

### Example SKUs

```
CN1023-TEE-CC-BLACK-L
CN1023-HOOD-BELLA-NAVY-XL
OS0471-CREW-GILDAN-WHITE-M
ITC0089-LTEE-NEXT-RED-S
```

### SKU Generation Rules

- All fields are UPPERCASE.
- Fields are separated by hyphens (`-`), never underscores or spaces.
- `ART_CODE` is always 6 characters: 2-letter prefix + 4-digit zero-padded number.
- If a garment type is not available in a given brand, no SKU is generated for that combination — it is silently skipped, not errored.
- SKUs must be globally unique across all three stores. Use the store-specific art code prefix to guarantee this.

---

## Garment Catalog

### Garment Type Codes

| Code | Full Name | Notes |
|------|-----------|-------|
| `TEE` | Unisex T-Shirt | Core offering across all brands |
| `HOOD` | Hooded Sweatshirt | Fleece category |
| `CREW` | Crewneck Sweatshirt | Fleece category |
| `LTEE` | Ladies T-Shirt | Cut/fit differs from unisex |
| `LSL` | Long Sleeve T-Shirt | |
| `YTEE` | Youth T-Shirt | Size range differs — use youth size codes |
| `TANK` | Tank Top | Where available per brand |

### Fleece vs T-Shirt Separation

The garment catalog is split into two logical groups for color-pairing purposes:

- **T-Shirt group:** `TEE`, `LTEE`, `LSL`, `YTEE`, `TANK`
- **Fleece group:** `HOOD`, `CREW`

When a design ships in a given color, both garment groups must be checked against that color's availability within each group. A color available in the T-Shirt group is **not** assumed to be available in the Fleece group.

### Brand Codes

| Code | Brand | Price Tier | Notes |
|------|-------|------------|-------|
| `CC` | Comfort Colors | Premium | Pigment-dyed; not all colors available in fleece |
| `BELLA` | Bella+Canvas | Mid | Strong ladies and unisex range |
| `GILDAN` | Gildan | Budget | Widest size and color range |
| `NEXT` | Next Level | Mid-Premium | Soft ring-spun options |

> Brand list is subject to expansion. All brand additions must follow this table format before being added to production.

---

## Color Logic

### Phase 1 — Single Color Per Design

For the initial rollout, each design ships in one standardized color. This simplifies variant generation and avoids the complexity of per-design color matrices.

- Color is selected during data entry in the master spreadsheet.
- The system generates all garment+brand+size combinations for that single color.
- No UI color selector is surfaced on the product page in Phase 1.

### Phase 2 — Multi-Color (Future)

Multi-color support will be added after Phase 1 is validated. Design for it but do not build it yet.

- Color availability will be stored as a per-design array: `["BLACK", "WHITE", "NAVY"]`
- The system will generate a full variant matrix per available color.
- Designs with a single entry in that array remain single-color without code changes.

---

## Data Model

### Master Spreadsheet Structure

The source of truth is a Google Sheets workbook with the following sheets:

#### Sheet 1 — Products

| Column | Field | Description |
|--------|-------|-------------|
| A | `product_title` | Human-readable product name |
| B | `art_code` | e.g., `CN1023` |
| C | `color_phase1` | Single color slug for Phase 1 |
| D | `active` | `TRUE` / `FALSE` |

#### Sheet 2 — Current SKUs (reference only)

Existing SKU mapping. Used during migration to avoid duplicate SKU collisions. Read-only — do not modify.

#### Sheet 3 — Garment Catalog

| Column | Field |
|--------|-------|
| A | `garment_code` |
| B | `brand_code` |
| C | `colors_available` (comma-separated slugs) |
| D | `sizes_available` (comma-separated codes) |
| E | `base_price` |
| F | `retail_price` |

---

## Shopify Implementation

### Variant Structure

Each Shopify product will use the following option axes:

| Option | Values |
|--------|--------|
| Style | Garment type + Brand label, e.g., `Comfort Colors Tee` |
| Size | `S`, `M`, `L`, `XL`, `2XL`, `3XL` |

> Color is not a Shopify option in Phase 1. It is embedded in the SKU and the product title/description only.

### Metafield Usage

| Namespace | Key | Type | Purpose |
|-----------|-----|------|---------|
| `custom` | `art_code` | `single_line_text_field` | Links product back to design file |
| `custom` | `garment_group` | `single_line_text_field` | `tshirt` or `fleece` |
| `custom` | `phase1_color` | `single_line_text_field` | Active color slug |

### Bulk Operations

All product and variant updates are executed via the Shopify Admin API using bulk mutation operations. No manual admin UI changes. This is required at 5,000+ product scale.

- Use `productUpdate` and `productVariantsBulkUpdate` mutations.
- Batch requests in groups of 250 variants maximum to stay within API rate limits.
- Log every mutation response. On error, halt the batch and surface the failing SKU.

---

## Rollout Plan

### Phase 1 — Cincy Shirts

1. Import garment catalog into Sheet 3 (client provides; Enis validates format).
2. Run SKU generation script against Sheet 1 + Sheet 3 locally. Output CSV.
3. Review generated SKU list with client — confirm no collisions with Sheet 2.
4. Stage all variant changes in a development environment.
5. Client reviews on staging. Approval required before production push.
6. Execute bulk push to `cincyshirts.myshopify.com`.
7. Smoke test: verify 10 sampled products across garment types.

### Phase 2 — Old School Shirts & In The Clutch

Repeated after Phase 1 sign-off. Art code prefix changes to `OS` and `ITC` respectively.

### Phase 3 — Multi-Color & Mockups (Future)

Requires Phase 1 and 2 completion. Scoped separately.

---

## Development Environment

### Local Testing

All scripts run locally against a copy of the spreadsheet data before any Shopify API calls are made. Output is a dry-run report showing:

- Total products to be updated
- Total variants to be created / modified / removed
- Any SKU collisions detected
- Any garment+brand+color combinations that have no valid size range

### Staging

Shopify does not provide a native staging environment. The staging approach is:

1. Create a small representative product set (~20 products) in the live store tagged `staging-test`.
2. Run the full variant generation pipeline against only those products.
3. Manually verify on storefront before executing the full catalog run.
4. Remove `staging-test` tag and proceed with full run.

---

## Code Conventions

### File Naming

```
/scripts
  generate-skus.js         # SKU generation from spreadsheet data
  push-variants.js         # Shopify API bulk push
  validate-catalog.js      # Pre-run validation checks
  rollback.js              # Reverts last batch push using stored snapshot

/data
  garment-catalog.json     # Parsed garment catalog (generated from sheet)
  sku-map.json             # Output of generate-skus.js
  snapshot-{timestamp}.json  # Pre-push state snapshot for rollback
```

### Environment Variables

```env
SHOPIFY_STORE_DOMAIN=cincyshirts.myshopify.com
SHOPIFY_ACCESS_TOKEN=...
GOOGLE_SHEETS_API_KEY=...
SPREADSHEET_ID=...
DRY_RUN=true   # Set to false only for confirmed production pushes
```

### Error Handling

- All Shopify API calls are wrapped in retry logic with exponential backoff (max 3 retries).
- If `DRY_RUN=true`, no mutations are executed. Logs show what *would* happen.
- Every batch push writes a snapshot before execution. Rollback restores from snapshot.

---

## Communication Protocol

- All scope changes must be confirmed in writing via Fiverr messages before implementation begins.
- Staging approval from client is required before any production deployment.
- The client provides spreadsheet data; Enis validates format and flags issues before processing.
- Phase boundaries are hard gates — Phase 2 does not start until Phase 1 is signed off.

---

## Out of Scope (Phase 1)

- Mockup generation
- Multi-color variant logic
- Storefront theme changes
- Old School Shirts or In The Clutch stores
- Any changes to the print-on-demand fulfillment integration

