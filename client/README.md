# CincyShirts React Admin Dashboard

A modern React-based admin UI for managing products, previewing SKUs, and orchestrating Shopify variant pushes.

## Tech Stack

- **Frontend:** React 18 + Vite (for fast development)
- **Backend:** Express.js (REST API)
- **Proxy:** Vite development server proxies `/api` calls to Express

## Project Structure

```
├── client/                    # React app (Vite + React 18)
│   ├── src/
│   │   ├── components/        # Reusable React components
│   │   │   ├── Header.jsx     # Status bar + title
│   │   │   ├── ProductPanel.jsx
│   │   │   ├── ActionsPanel.jsx
│   │   │   ├── ProductList.jsx
│   │   │   ├── Alert.jsx
│   │   │   └── ApprovalModal.jsx
│   │   ├── App.jsx            # Main app component
│   │   ├── main.jsx           # React entry point
│   │   └── index.css          # Global styles
│   ├── index.html             # HTML template
│   ├── vite.config.js         # Vite configuration with API proxy
│   └── package.json
│
├── scripts/
│   └── dashboard-server.js    # Express REST API
│
└── package.json               # Root package.json with dev script

```

## Installation

### 1. Install Root Dependencies

```bash
npm install
```

### 2. Install Client Dependencies

```bash
cd client
npm install
```

## Development

### Start Both Server + Client

```bash
npm run dev
```

This will run:
- **Express API Server** on `http://localhost:3000`
- **React Dev Server** on `http://localhost:5173` (with API proxy)

Open **http://localhost:5173** in your browser.

### Run Only Server

```bash
npm run dashboard
```

API available at `http://localhost:3000`

### Run Only Client Dev Server

```bash
cd client
npm run dev
```

(requires Express running separately)

## Building for Production

```bash
npm run build:client
```

This creates:
- `public/` directory with optimized React build
- Built assets are served by Express at `http://localhost:3000`

## Component Architecture

### Header.jsx
- Displays app title and status bar
- Shows: Active products, Total variants, Garment rows
- Real-time updates when data changes

### ProductPanel.jsx
- Form to add new products (title, art code, color)
- Lists all current products
- Auto-loads available colors from API

### ProductList.jsx
- Displays products in a card-style list
- Shows art code, title, and assigned color
- Hover effects for interactivity

### ActionsPanel.jsx
- Three main action buttons:
  - **Preview SKUs:** Generate and review all variants before push
  - **Dry-Run:** Validate catalog and check for collisions
  - **Push to Shopify:** Execute variants to live store
- Shows SKU preview output in collapsible section

### ApprovalModal.jsx
- Safety confirmation modal for Shopify push
- Requires typing "APPROVE" to confirm
- Uses nonce-based approval tokens (valid 1 day)

### Alert.jsx
- Reusable alert component
- Supports: success, error, info, warning
- Auto-closes after 5 seconds (configurable)

## API Integration

All components use the same REST API:

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/status` | GET | Get pipeline status |
| `/api/products` | GET | List products + colors |
| `/api/products` | POST | Add new product |
| `/api/preview-skus` | POST | Generate SKU preview |
| `/api/dry-run` | POST | Validate catalog |
| `/api/push` | POST | Push to Shopify |
| `/api/approval-token` | GET | Get safety token |

## Styling

All components use **scoped CSS** files:
- No CSS-in-JS or preprocessors (keep it simple)
- BEM-inspired naming conventions
- Mobile-responsive with flexbox/grid
- Consistent color scheme:
  - Primary: `#667eea` (purple)
  - Success: `#27ae60` (green)
  - Danger: `#e74c3c` (red)
  - Info: `#2980b9` (blue)

## Environment Variables

Both server and client use the same `.env`:

```env
SHOPIFY_STORE_DOMAIN=cincyshirts.myshopify.com
SHOPIFY_ACCESS_TOKEN=shpat_...
GOOGLE_SHEETS_API_KEY=...
SPREADSHEET_ID=...
DRY_RUN=true
DASHBOARD_PORT=3000
```

## Development Workflow

1. **Edit React component** → Vite hot-reloads automatically
2. **Component fetches data** → Proxy sends to Express on `:3000`
3. **Express orchestrates scripts** → Returns JSON response
4. **Component re-renders** → User sees updates

## Hot Module Replacement (HMR)

Vite provides automatic hot reloading:
- Edit JSX file → Browser updates instantly
- Edit CSS file → Styles update without full reload
- Preserves component state during reloads

## Production Build

```bash
npm run build:client
```

Creates optimized bundle in `public/`:
- JavaScript minified
- CSS bundled and minified
- Images optimized
- Tree-shaking removes unused code

Express serves the built app at `/` route, API at `/api/*`.

## Troubleshooting

### Port Already in Use

```bash
# Kill process on port 5173 (React)
lsof -i :5173
kill -9 <PID>

# Or use different port
cd client && VITE_PORT=5174 npm run dev
```

### API Proxy Not Working

- Ensure Express is running on port 3000
- Check `vite.config.js` proxy configuration
- Verify `/api` routes in `dashboard-server.js`

### React Components Not Updating

- Check browser console for errors
- Ensure component state is being updated
- Check API response in Network tab

### Build Fails

```bash
cd client
npm run build

# Check for errors in output
```

## Next Steps

- Add product editing/deletion
- Real-time sync status updates
- Batch management (staging vs. production)
- Webhook integration for Shopify events
- Dark mode toggle
- Multi-user authentication
