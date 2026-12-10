# BHU-NEXA Technical Architecture

## 1. High-Level System Layers

```
[ React 19 + Vite PWA Client ]
  ├── Public Transparency Portal (Zero-PII endpoints)
  ├── Role-Scoped Workspace (10 Stakeholder Roles)
  ├── Leaflet + Turf.js Spatial Command Centre
  └── IndexedDB Offline Field Inspection Queue (idb)
          │  HTTPS + Firebase ID Bearer Token
          ▼
[ Express API Server (server.ts) ]
  ├── Auth Middleware (firebase-admin token verification + DB role lookup)
  ├── Rate Limiter + Zod Schema Validation
  ├── Domain Routers (/api/projects, /api/parcels, /api/compensation, /api/field, ...)
  ├── NEXA Intelligence Router (/api/ai/* -> @google/genai server-side only)
  └── Append-Only Audit Logger
          │  Drizzle ORM + pg.Pool (Parameterized SQL)
          ▼
[ PostgreSQL Database (22 Normalized Tables) ]
  └── Cloud SQL (Active Runtime) / Supabase PostGIS + RLS Migration Parity
```

## 2. Database Schema Highlights (22 Tables)

- **Governance & Master**: `states`, `districts`, `organizations`, `users`, `compensation_rules`, `integration_adapters`, `audit_logs`, `notifications`.
- **Core Acquisition**: `projects`, `workflow_stages` (14 configurable stages per project), `land_parcels` (GeoJSON polygon + overlap/duplicate flags), `landowners`, `parcel_ownership`.
- **Legal, Finance & Social**: `acquisition_notices`, `objections`, `awards`, `compensation_assessments`, `affected_families`.
- **Operations & AI**: `documents` (SHA-256 verification hash + version), `field_inspections` (unique `idempotency_key`), `grievances`, `ai_analyses`.

## 3. Offline-First Field PWA Sync Architecture

1. Field officers capture GPS coordinates (`navigator.geolocation` with India WGS84 bounds validation) and parcel observations.
2. When offline—or when saving drafts explicitly—records are written to local browser IndexedDB (`bhu-nexa-field-offline`) with a deterministic `idempotencyKey`.
3. On sync, `POST /api/field/inspections/sync` checks for an existing `idempotencyKey` in PostgreSQL before inserting, guaranteeing safe retries without duplicate inspection entries.

## 4. Spatial & GIS Pipeline

- Leaflet renders switchable **OpenStreetMap**, **Esri World Imagery Satellite**, and **OpenTopoMap** layers.
- `@turf/turf` performs live client-side polygon area calculation (in Hectares), linear distance measurement, and corridor-to-parcel polygon intersection/overlap checks on both interactive draws and uploaded GeoJSON/CSV files.
