---
applyTo: "layout/**/*.liquid,sections/**/*.liquid,snippets/**/*.liquid,blocks/**/*.liquid,templates/**/*.liquid,assets/**/*.js,assets/**/*.css,assets/**/*.liquid"
description: "Use when editing Shopify theme Liquid/CSS/JS files to keep storefront changes safe, minimal, and production-friendly."
---

# Shopify Theme Editing Safety Instructions

## Change scope

- Keep edits minimal and reversible.
- Avoid unrelated refactors or wholesale formatting changes.
- Preserve existing section/snippet APIs and schema keys unless the task explicitly requires changes.

## Liquid safety

- Guard null/blank objects before dereferencing.
- Prefer explicit defaults for user-configurable settings.
- Avoid introducing blocking logic in global layout paths.

## JS/CSS safety

- Prefer additive behavior over replacing core handlers.
- Avoid global side effects and namespace collisions.
- Keep CSS selectors as specific as needed to avoid cross-template regressions.

## Performance and UX

- Do not add heavy client-side logic where simple Liquid output is sufficient.
- Preserve accessibility attributes and semantic HTML where present.
- Maintain responsive behavior across existing breakpoints.

## Validation expectations

- Verify edited templates still render without syntax issues.
- Sanity-check key affected surfaces (header/footer/cart/product when relevant).
- Document any assumptions if upstream data/settings are required.
