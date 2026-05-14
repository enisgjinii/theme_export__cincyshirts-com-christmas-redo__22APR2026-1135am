# CincyShirts Admin Dashboard

A web-based admin UI for managing products, previewing SKUs, and orchestrating Shopify variant pushes.

## Quick Start

```bash
npm run dashboard
```

Then open: **http://localhost:3000**

## Features

### 1. **Add Products**
- Enter `product_title`, `art_code`, and `color_phase1`
- System auto-associates all valid garment+brand+size combos in that color
- Products appear in the list immediately

### 2. **Preview SKUs**
- Click "👀 Preview SKUs" to see all generated SKUs for active products
- No changes to Shopify yet — just local generation
- Verify quantities and format before pushing

### 3. **Run Dry-Run**
- Click "🧪 Run Dry-Run" to validate catalog and generate SKU map
- Checks for collisions, missing sizes, invalid garment+brand combos
- Reports total variants that would be created

### 4. **Push to Shopify**
- Click "🚀 Push to Shopify"
- Requires approval confirmation (type "APPROVE")
- System generates snapshot before push
- All variants created via bulk API in one atomic operation

## API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/products` | List all products + available colors |
| POST | `/api/products` | Add new product |
| PUT | `/api/products/:artCode` | Update product |
| POST | `/api/preview-skus` | Generate SKU preview |
| POST | `/api/dry-run` | Validate catalog + generate SKUs |
| POST | `/api/push` | Push to Shopify (requires approval token) |
| GET | `/api/status` | Current pipeline status |
| GET | `/api/approval-token` | Generate safety token for push |

## Workflow Example

1. **Add product:**
   - Art Code: `CN1235`
   - Title: "New Design"
   - Color: `NAVY`

2. **Preview SKUs:**
   - System generates all NAVY variants across all active garment+brand rows
   - Output: `CN1235-TEE-CC-NAVY-S`, `CN1235-TEE-CC-NAVY-M`, etc.

3. **Dry-Run:**
   - Validates no collisions with existing SKUs
   - Confirms all sizes available for NAVY in each garment/brand
   - Reports: "1 product, 80 variants ready"

4. **Push:**
   - Confirmation required ("APPROVE")
   - Snapshot stored before push
   - Shopify bulk API call creates all 80 variants
   - Status updated on dashboard

## Environment Variables

The dashboard respects your `.env` file:

```env
SHOPIFY_STORE_DOMAIN=cincyshirts.myshopify.com
SHOPIFY_ACCESS_TOKEN=shpat_...
GOOGLE_SHEETS_API_KEY=...
SPREADSHEET_ID=...
DRY_RUN=true  # (auto-set by dashboard)
DASHBOARD_PORT=3000  # Optional, defaults to 3000
```

## Architecture

### Backend (Express)
- Reads from `data/products.json`, `data/sku-map.json`, `data/garment-catalog.json`
- Orchestrates local scripts (`validate-catalog.js`, `generate-skus.js`, `push-variants.js`)
- Creates snapshots before Shopify pushes
- Logs all operations

### Frontend (Vanilla JS)
- Single-page app, no build step required
- Real-time product list updates
- Status bar showing products/variants/garments
- Approval modal for safety confirmation on pushes

## Safety Features

1. **Dry-run first:** Preview changes before any Shopify API call
2. **Approval required:** Must type "APPROVE" before push
3. **Approval tokens:** Nonce-based safety (expires end of day)
4. **Snapshots:** Full pre-push state saved for rollback
5. **Batch safety:** Max 250 variants per batch to stay within API limits

## Troubleshooting

### Dashboard won't start
```bash
# Check if port 3000 is in use
lsof -i :3000
# Kill if needed
kill -9 <PID>
# Or use different port
DASHBOARD_PORT=3001 npm run dashboard
```

### Preview SKUs is empty
- Ensure you've added products to the "Current Products" list
- Check that `data/products.json` is not empty
- Run `npm run validate` first to ensure catalog is valid

### Push fails with "Invalid or expired approval token"
- Approval tokens are valid for one day
- Refresh the page and try again
- Ensure server time is correct

### Shopify push times out
- Check `SHOPIFY_ACCESS_TOKEN` is valid
- Verify `SHOPIFY_STORE_DOMAIN` matches your store
- Check API rate limits in Shopify admin
- Review error logs in dashboard console

## Next Steps

- **Monitor deployments:** Dashboard logs every step
- **Batch management:** Add UI for batch tagging (staging vs. production)
- **Multi-color:** Phase 2 will extend color picker to support arrays
- **Webhooks:** Real-time sync status from Shopify
