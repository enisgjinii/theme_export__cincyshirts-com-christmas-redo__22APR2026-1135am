# AGENTS.md — CincyShirts Shopify Variant System

This is the canonical shared agent guide for this repository.

## Source of truth

The operational rules for this project are maintained in:

- `/agents.md` (root)
- `/.github/copilot-instructions.md`

If guidance conflicts, prefer the stricter rule and keep work within Phase 1 boundaries.

## Scope gate

- Current active scope: **Phase 1 (Cincy Shirts only)**
- Do not implement multi-color matrices, other stores (`OS`, `ITC`), mockup generation, or POD integration changes unless explicitly requested.

## Required safety checks before mutation code

- Validate sheet inputs first
- Run dry-run first (`DRY_RUN=true`)
- Check SKU collisions against current map
- Snapshot before push
- Halt on failing SKU in batch operations

## SKU invariants (must not drift)

`{ART_CODE}-{GARMENT}-{BRAND}-{COLOR}-{SIZE}`

- Uppercase only
- Hyphen-delimited only
- `ART_CODE` must be prefixed and zero-padded

## Working style

- Prefer deterministic transforms over ad-hoc string construction
- Keep edits small and scoped
- Add structured logs for validation, generation, staging, push, rollback
- Preserve rollback viability for every production-facing path
