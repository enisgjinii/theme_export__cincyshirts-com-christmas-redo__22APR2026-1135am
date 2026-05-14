# CincyShirts Admin Dashboard - React Edition

A clean, modern React dashboard for managing SKUs and variants. Built with Material-UI and React Router.

## Quick Start

### Development

**Option 1: React Only (with API proxy)**
```bash
npm run dev
```
Starts React dev server at `http://localhost:5173`
- Requires Express API running separately: `node scripts/dashboard-server.js`

**Option 2: Full Stack (Both services)**

Terminal 1:
```bash
node scripts/dashboard-server.js
```
Starts Express API at `http://localhost:3000`

Terminal 2:
```bash
cd client && npm run dev
```
Starts React dev server at `http://localhost:5173`

### Production

**Build:**
```bash
npm run build
```

**Run:**
```bash
npm start
```

Express serves:
- React app at `http://localhost:3000`
- API at `http://localhost:3000/api/*`

## Architecture

```
┌─────────────────────────────────────┐
│     React App (Material-UI)         │
│  http://localhost:5173 (dev)        │
│  http://localhost:3000 (prod)       │
│                                     │
│  ├─ Dashboard (status cards)        │
│  ├─ Products (add/view)             │
│  ├─ Actions (preview/dry-run/push)  │
│  ├─ History (activity log)          │
│  └─ Settings                        │
└─────────────────────────────────────┘
           ↓ (API calls via /api)
┌─────────────────────────────────────┐
│     Express API Server              │
│  http://localhost:3000              │
│                                     │
│  ├─ GET  /api/status                │
│  ├─ GET  /api/products              │
│  ├─ POST /api/products              │
│  ├─ POST /api/preview-skus          │
│  ├─ POST /api/dry-run               │
│  ├─ POST /api/push                  │
│  └─ GET  /api/approval-token        │
└─────────────────────────────────────┘
           ↓ (Runs backend scripts)
┌─────────────────────────────────────┐
│  Backend Scripts (Node.js)          │
│  - validate-catalog.js              │
│  - generate-skus.js                 │
│  - push-variants.js                 │
│  - rollback.js                      │
└─────────────────────────────────────┘
```

## Development Workflow

### 1. Make code changes
React dev server automatically hot-reloads as you edit components.

### 2. Test locally
- Navigate to different pages
- Add products
- Preview SKUs
- Run dry-runs
- Test approval flow

### 3. Build for production
```bash
npm run build
```
Creates optimized React bundle in `public/` directory

### 4. Deploy
Express serves the built React app + API endpoints

## Environment Variables

Create `.env` in the root directory:

```env
SHOPIFY_STORE_DOMAIN=cincyshirts.myshopify.com
SHOPIFY_ACCESS_TOKEN=shpat_...
GOOGLE_SHEETS_API_KEY=...
SPREADSHEET_ID=...
PORT=3000
```

## Features

### Dashboard
- Real-time status metrics
- Active products count
- Total variants mapped
- Recent products list

### Products Page
- Add new products via form
- View all products in table
- See product status (active/inactive)
- Edit/delete actions (UI ready)

### Actions Page  
- **Preview SKUs** - Generate and review all variants
- **Dry-Run** - Validate catalog without pushing
- **Push to Shopify** - Deploy with approval confirmation

### History Page
- Activity log with timestamps
- Action types and details
- Status indicators
- Variant counts

### Settings Page
- Shopify configuration
- General preferences
- Notification settings
- Danger zone actions

## Component Structure

```
src/
├── App.jsx              (Main router)
├── main.jsx             (Entry point)
├── components/
│   ├── Layout.jsx       (Sidebar + AppBar)
│   ├── Header.jsx       (Old - not used)
│   ├── ProductPanel.jsx (Old - not used)
│   └── ...
├── pages/
│   ├── DashboardPage.jsx
│   ├── ProductsPage.jsx
│   ├── ActionsPage.jsx
│   ├── HistoryPage.jsx
│   └── SettingsPage.jsx
└── index.css            (Global styles)
```

## Styling

- **MUI Components** - Pre-built Material Design components
- **Inline sx prop** - Most styling via MUI's sx prop
- **No CSS-in-JS** - Just CSS files for global styles
- **Responsive** - Mobile-first breakpoints

## API Integration

All pages use the same REST API endpoints. Fetching is done with standard `fetch()` in `useEffect` hooks.

**Example - Loading products:**
```jsx
useEffect(() => {
  const loadData = async () => {
    const res = await fetch('/api/products')
    const data = await res.json()
    setProducts(data.products)
  }
  loadData()
}, [])
```

## Troubleshooting

### "Cannot GET /api/products"
- Make sure Express is running: `node scripts/dashboard-server.js`
- Check port 3000 is not in use: `lsof -i :3000`

### React won't start
- Run `npm install` in both root and `client/` directories
- Delete `node_modules` and `.vite` cache: `rm -rf node_modules client/node_modules`
- Reinstall: `npm install && cd client && npm install`

### Build fails
```bash
cd client
npm run build
```
Check error output for missing dependencies or syntax errors

### Port already in use
```bash
# Kill React dev server on 5173
lsof -i :5173 | grep node | awk '{print $2}' | xargs kill -9

# Kill Express on 3000
lsof -i :3000 | grep node | awk '{print $2}' | xargs kill -9
```

## Next Steps

- Add product edit/delete functionality
- Implement history logging to database
- Add user authentication
- Real-time sync status with Shopify webhooks
- Dark mode toggle
- Export reports

## Commands Reference

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start React dev server (port 5173) |
| `npm run build` | Build React app for production |
| `npm start` | Run Express + serve React |
| `node scripts/dashboard-server.js` | Run Express API only |
| `npm run validate` | Validate catalog |
| `npm run generate` | Generate SKU map |
| `npm run push` | Push variants to Shopify (requires DRY_RUN=false) |

---

**Ready to manage some SKUs!** 🚀
