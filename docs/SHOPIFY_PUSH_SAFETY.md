# Shopify Push Safety

This project must stay local until the dry-run output is approved.

## Current Safety State

The `.env` file should stay:

```text
DRY_RUN=true
LIVE_SHOPIFY_APPROVED=false
```

With this state, `npm run push` creates a snapshot and simulates the push only.

It does not update Shopify.

## What Could Go Wrong If Pushed Too Early

Pushing before cleanup can:

- Add incorrect variants to live products.
- Add wrong SKUs.
- Add wrong prices.
- Show bad size/color/style options to customers.
- Confuse print-on-demand or production workflows.
- Create a large manual cleanup problem.

## Required Before Live Push

Do not push live until all of these are true:

- Client reviewed local admin preview.
- Product review queue has been approved or intentionally scoped.
- Color mapping issues are resolved or explicitly accepted.
- Dry-run reports are reviewed.
- A rollback snapshot exists.
- A small staged Shopify test batch is approved.

## Live Push Gate

Live push requires both:

```text
DRY_RUN=false
LIVE_SHOPIFY_APPROVED=true
```

Do not set those values until the client explicitly approves production testing.

## Recommended Production Rollout

1. Keep everything dry-run.
2. Pick a small representative product set.
3. Confirm the generated variants in local admin.
4. Push only that staged product set.
5. Review Shopify storefront and admin.
6. Verify rollback.
7. Expand only after approval.

