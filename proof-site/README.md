# Cincy Shirts Client Proof Site

Static React proof page for the Phase 1 Cincy Shirts progress report.

## What This Contains

- Public client-facing proof page
- Screenshots from local admin and Shopify theme preview
- PDF progress report
- Sanitized proof JSON

## What This Does Not Contain

- Shopify API token
- `.env`
- source Excel workbooks
- full SKU map
- full product-review queue
- Shopify theme source

## Local Preview

```bash
cd proof-site
python3 -m http.server 4173
```

Open:

```text
http://127.0.0.1:4173
```

## Deploy To Vercel

From this folder only:

```bash
cd proof-site
vercel
```

For production:

```bash
vercel --prod
```

Do not deploy the repository root because it contains private project files.
