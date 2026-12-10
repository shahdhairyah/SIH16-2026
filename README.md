# BHU-NEXA — National Land Acquisition & Management System

> *"Connecting Land, Governance and Progress."*
> Smart India Hackathon 2026 · Problem Statement **SIH26016**

BHU-NEXA is a full-stack, AI-assisted, GIS-enabled digital governance platform designed to digitize India's complete 14-stage land acquisition lifecycle—from project proposal submission and joint measurement surveys to statutory notifications, Section 15 objection hearings, RFCTLARR Act 2013 compensation calculations, Rehabilitation & Resettlement (R&R) tracking, offline-capable mobile field verification, and executive MIS exports.

> **Demonstration Disclaimer:** All corridor metrics, land parcel geometries, landowner names, and government API adapter sync records in this application are synthetic **SIH 2026 demonstration data** and do not represent official Government of India records or live PFMS/Aadhaar/Bhulekh integrations.

## Core Capabilities

- **Public Transparency Portal (`/`, `/public-dashboard`, `/public-map`, `/track`, `/notices`, `/verify/:code`)**: Open aggregated national KPIs, interactive India corridor map, non-PII case tracking, public gazette notices, and QR document verification.
- **National Command Centre (`/app/dashboard`)**: Role-scoped KPIs, state-wise comparison charts, 14-stage lifecycle funnel, category mix, and SLA deadline alerts.
- **14-Stage Acquisition Workflow Engine (`/app/projects`, `/app/workflows`)**: Structured stage transitions with mandatory remarks, audit logging, and delay escalation.
- **GIS Command Centre (`/app/gis`, `/app/parcels`)**: Interactive Leaflet spatial workspace with OpenStreetMap, Satellite, and Topographic layers, Turf.js polygon drawing, area/distance measurement, GeoJSON/CSV import, and overlap/duplicate parcel anomaly detection.
- **Legal, Compensation & R&R (`/app/notices`, `/app/compensation`, `/app/rehabilitation`)**: Notices, objections, hearings, awards, RFCTLARR 2013 multiplier + solatium calculator with duplicate/over-disbursement protection, and affected/displaced family R&R milestone tracking.
- **Field Verification Mobile PWA (`/app/field`)**: Offline-first IndexedDB draft queue, WGS84 GPS coordinate capture, boundary/encroachment checklist, installable PWA support, and idempotent retry-safe server synchronization.
- **NEXA Intelligence (`/app/ai`)**: Server-side Gemini (`gemini-4-hydrogen`) decision-support suite with Multilingual Q&A (English, Hindi, Gujarati), Document Intelligence structured extraction, Transparent Deterministic Risk Explainability, and Editable MIS Report Drafting.
- **Secure Document Vault & MIS Exports (`/app/documents`, `/app/reports`)**: SHA-256 document digests, QR verification seals, and standardized CSV, Excel (`.xlsx`), and Print-PDF exports.
- **Citizen Portal & Governance Admin (`/citizen/*`, `/admin/*`)**: Landowner transparency desk, 10-role RBAC governance, immutable audit logs, and sandbox government interoperability adapters.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, Recharts, Leaflet + Turf.js, i18next (EN/HI/GU), `vite-plugin-pwa`, `idb`, `xlsx`, `qrcode`.
- **Backend**: Node.js, Express (`server.ts`), Drizzle ORM, Zod validation, Firebase Admin SDK token verification, `@google/genai` server-side proxy.
- **Database**: PostgreSQL (provisioned on Cloud SQL in AI Studio; standalone Supabase PostgreSQL + PostGIS + RLS migration included in `/supabase/migrations/001_bhu_nexa_schema_and_rls.sql`).

## Local & Cloud Setup

1. **Environment Variables**: Copy `.env.example` and configure `GEMINI_API_KEY` plus PostgreSQL connection variables (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`) in your deployment environment.
2. **Install Dependencies**:
   ```bash
   npm install
   ```
3. **Run Development Server** (port 3000):
   ```bash
   npm run dev
   ```
4. **Production Build**:
   ```bash
   npm run build
   npm start
   ```
5. **Standalone Supabase Deployment (Optional)**:
   Run `/supabase/migrations/001_bhu_nexa_schema_and_rls.sql` followed by `/supabase/seed.sql` in your Supabase SQL editor.

## Further Documentation

- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — System architecture, data model, GIS pipeline, and offline PWA sync design.
- [`docs/SECURITY.md`](./docs/SECURITY.md) — Authentication, 10-role RBAC, PII protection, AI guardrails, and audit governance.
