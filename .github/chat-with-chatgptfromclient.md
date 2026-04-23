# Client AI Plan (Cleaned Summary)

This document is a cleaned, de-duplicated version of the client-shared ChatGPT plan.

## Core idea

The objective is **not** to blindly add more variants. The objective is to build a rules-driven system that:

- defines which designs can be printed on which garments,
- standardizes garment/color naming,
- generates allowed combinations only,
- scales safely across a large catalog.

## Important context

- Shopify now supports up to **2,048 variants per product**.
- Higher limits do not remove the need for structure.
- Metafields + rules + controlled rollout are still required.

## Proposed multi-phase workflow

### Phase 1: Single source of truth

Create core tables:

1. **Design master**
   - Example fields: `design_id`, `design_name`, `status`, `license_type`, `allowed_garments`, `default_art_colorway`, `primary_gender_fit`, `priority_score`.
2. **Garment master**
   - Example fields: `garment_id`, `vendor`, `style_name`, `fit_type`, `category`, `price_tier`, `size_range`, `available_colors`, `is_active`.
3. **Color master**
   - Example fields: `garment_id`, `color_name_raw`, `color_name_standardized`, `light_or_dark`, `heather_or_solid`, `allowed_for_storefront`.
4. **Rules table**
   - Example constraints for art style, youth/ladies eligibility, licensing restrictions, and contrast/print compatibility.

### Phase 2: AI cleanup + normalization

Use AI for:

- title parsing,
- canonical design grouping,
- color normalization,
- duplicate detection,
- tagging/metafield suggestions.

Do **not** use AI to auto-create every possible combination.

### Phase 3: Shopify product architecture

Prefer one of:

- **Option A:** Separate products by garment family (safest operationally).
- **Option B:** Grouped/combined listings while keeping clean underlying product records.

### Phase 4: Expansion matrix generation

Generate an approval matrix per design:

- garment,
- allowed yes/no,
- approved colors,
- rationale.

Human review required before publish.

### Phase 5: Content automation

After matrix approval, AI can help generate:

- titles,
- descriptions,
- tags,
- SEO metadata,
- merchandising suggestions.

### Phase 6: Mockup automation (future)

Potentially automate asset placement/rendering once variant rules are stable.

### Phase 7: Human review queues

Use buckets such as:

- auto-approve,
- merch review,
- legal/licensing review.

### Phase 8: Wave-based rollout

Publish in waves (top sellers first), then expand.

## Data requested from merchant

1. Shopify product export
2. Sales history by SKU/variant (12–24 months)
3. Garment master list
4. Design master list
5. Business rules
6. Optional mockup assets

## Suggested workbook tabs

- `shopify_export_raw`
- `sales_history`
- `design_master`
- `garment_master`
- `color_master`
- `rules`
- `licensing_notes`

## Recommended pilot

Start with:

- top 50–100 designs,
- 4–6 garment families,
- 3–5 approved colors per garment,
- only approved combinations.

## Alignment to this repository

For this repo, apply the above ideas within existing project constraints:

- **Phase 1 scope:** Cincy Shirts only.
- **Color model:** single color per design for v1.
- **SKU contract:** `{ART_CODE}-{GARMENT}-{BRAND}-{COLOR}-{SIZE}`.
- **Safety:** dry-run, collision checks, snapshots, staged verification before production.

---

If needed, keep the original unedited transcript in a separate archive file and use this file as the operational summary.
