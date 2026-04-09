# Kirby GeoHub

Enterprise map-based platform for visualizing and managing plant facilities and sales offices across Asia, the Middle East, and Africa.

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment variables
```bash
cp .env.local.example .env.local
```

Fill in your Turso credentials:
```
TURSO_DATABASE_URL=libsql://your-db.turso.io
TURSO_AUTH_TOKEN=your-auth-token
AUTH_SECRET=your-32-char-secret
```

### 3. Initialize the database
```bash
npm run dev
# Then visit: http://localhost:3000/api/init  (POST request)
# Or use curl: curl -X POST http://localhost:3000/api/init
```

### 4. Start the app
```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

## 🔐 Demo Accounts

| Role   | Email              | Password     |
|--------|--------------------|--------------|
| Admin  | admin@kirby.com    | Admin1234!   |
| Viewer | viewer@kirby.com   | Viewer1234!  |

## 🗄️ Turso Database Setup

1. Install Turso CLI: `curl -sSfL https://get.tur.so/install.sh | bash`
2. Create a database: `turso db create kirby-geohub`
3. Get credentials: `turso db show kirby-geohub` and `turso db tokens create kirby-geohub`

## 📁 Project Structure

```
/app                    # Next.js App Router pages
  /api                  # API routes (plants, offices, auth, import, geocode)
  /dashboard            # Main map view
  /admin                # Admin panel (plants, offices, import, regions)
  /login                # Authentication
/components
  /Map                  # Leaflet map components
  /Sidebar              # Search, filters, location list
  /DetailDrawer         # Location detail panel
  /AdminForms           # Plant/Office CRUD forms
  /Tables               # Data tables with sorting
  /Import               # CSV import wizard
  /UI                   # Shared UI components
/lib
  tursoClient.ts        # Turso/libSQL database client
  indexedDb.ts          # IndexedDB cache layer
  auth.ts               # JWT authentication
  geocode.ts            # Nominatim geocoding
  apiClient.ts          # Frontend API client
  schemas.ts            # Zod validation schemas
  utils.ts              # Utility functions
/services               # Business logic layer
/hooks                  # React hooks
/context                # Auth and Theme contexts
/types                  # TypeScript types
```

## 🗺️ Features

- **Interactive Map** — Leaflet map with plant (diamond) and office (square) markers
- **Real-time Filtering** — Filter by region, country, status, capacity
- **Detail Drawer** — Click any location to view full details
- **Admin Panel** — Full CRUD for plants and offices
- **CSV Import** — Bulk import with validation preview
- **CSV Export** — Export filtered results
- **Geocoding** — Auto-fill coordinates via Nominatim
- **Dark/Light Mode** — System-aware theme toggle
- **IndexedDB Cache** — Offline-capable data caching
- **Role-based Auth** — Admin vs Viewer roles

## 🔧 Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Database**: Turso (libSQL/SQLite)
- **Cache**: IndexedDB (via idb)
- **Map**: Leaflet + react-leaflet
- **Styling**: Tailwind CSS
- **Validation**: Zod
- **Auth**: jose (JWT) + bcryptjs
- **CSV**: PapaParse
- **Charts**: Recharts
- **Toast**: react-hot-toast
