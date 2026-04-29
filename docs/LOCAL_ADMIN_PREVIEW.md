# Local Admin Preview

The local admin preview is the correct place to inspect generated variants before Shopify is changed.

It is separate from the Shopify theme preview.

## Start It

```bash
npm run preview
```

Open:

```text
http://127.0.0.1:3000
```

## What It Shows

- Total products found/imported.
- Ready products.
- Review queue products.
- Generated variant counts.
- Generated SKUs.
- Variant style, color, size, price, and garment group.
- Garment catalog summary.

## How To Use It

Search by product name:

```text
513 Retro
Embrace Change
```

Search by art code:

```text
CN12586
CN18494
```

Use filters:

- `All` - every product known locally.
- `Ready` - products with generated variants.
- `Review` - products needing data cleanup or color approval.

## Examples

`CN12586` / `513 Retro` is ready and has generated variants.

`CN18494` / `Embrace Change` is visible in the review queue because it exists in Master List but does not have a usable Phase 1 color in `CS HIT DETAIL`.

## Important Limitation

This Shopify theme URL:

```text
http://127.0.0.1:9292/products/embrace-change
```

does not show generated local variants because it still reads product data from Shopify.

The admin preview URL:

```text
http://127.0.0.1:3000
```

does show generated local variants because it reads the local dry-run files.

## Nothing Publishes From This UI

The admin preview is read-only.

It does not push to Shopify.

