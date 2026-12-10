-- =============================================================================
-- BHU-NEXA — National Land Acquisition & Management System (SIH 2026: SIH26016)
-- Standalone Supabase / PostgreSQL + PostGIS Schema & Row Level Security (RLS)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 1. Stakeholder Role Enum
DO $$ BEGIN
  CREATE TYPE public.stakeholder_role AS ENUM (
    'national_super_admin',
    'central_ministry_officer',
    'state_admin',
    'district_collector',
    'implementing_agency',
    'field_officer',
    'finance_officer',
    'rr_officer',
    'citizen',
    'auditor'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2. Master Geography & Organizations
CREATE TABLE IF NOT EXISTS public.states (
  id SERIAL PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  region VARCHAR(40) NOT NULL,
  centroid_lat NUMERIC(9,6) NOT NULL,
  centroid_lng NUMERIC(9,6) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.districts (
  id SERIAL PRIMARY KEY,
  state_code VARCHAR(10) NOT NULL REFERENCES public.states(code),
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.organizations (
  id SERIAL PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  org_type VARCHAR(50) NOT NULL,
  state_code VARCHAR(10)
);

-- 3. User Profiles (Least Privilege: Default citizen)
CREATE TABLE IF NOT EXISTS public.users (
  id SERIAL PRIMARY KEY,
  uid UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(200) NOT NULL UNIQUE,
  full_name VARCHAR(160) NOT NULL,
  role public.stakeholder_role NOT NULL DEFAULT 'citizen',
  designation VARCHAR(160),
  state_scope VARCHAR(10),
  district_scope VARCHAR(100),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Land Acquisition Projects (Corridors)
CREATE TABLE IF NOT EXISTS public.projects (
  id SERIAL PRIMARY KEY,
  project_code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(220) NOT NULL,
  category VARCHAR(80) NOT NULL,
  ministry VARCHAR(160) NOT NULL,
  implementing_agency VARCHAR(160) NOT NULL,
  state_code VARCHAR(10) NOT NULL,
  state_name VARCHAR(120) NOT NULL,
  district_name VARCHAR(120) NOT NULL,
  taluka VARCHAR(120) NOT NULL,
  village VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  proposed_area_ha NUMERIC(12,2) NOT NULL,
  notified_area_ha NUMERIC(12,2) NOT NULL DEFAULT 0,
  acquired_area_ha NUMERIC(12,2) NOT NULL DEFAULT 0,
  possession_area_ha NUMERIC(12,2) NOT NULL DEFAULT 0,
  estimated_cost_cr NUMERIC(12,2) NOT NULL,
  total_budget_cr NUMERIC(12,2) NOT NULL,
  start_date VARCHAR(20) NOT NULL,
  target_completion_date VARCHAR(20) NOT NULL,
  responsible_officer VARCHAR(160) NOT NULL,
  priority VARCHAR(20) NOT NULL DEFAULT 'high',
  current_stage VARCHAR(60) NOT NULL DEFAULT 'draft_proposal',
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  is_delayed BOOLEAN NOT NULL DEFAULT FALSE,
  delay_days INTEGER NOT NULL DEFAULT 0,
  risk_score INTEGER NOT NULL DEFAULT 15,
  risk_category VARCHAR(20) NOT NULL DEFAULT 'low',
  centroid_lat NUMERIC(9,6) NOT NULL,
  centroid_lng NUMERIC(9,6) NOT NULL,
  boundary_geojson JSONB NOT NULL,
  boundary_geom geometry(Polygon, 4326),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_uid UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_state ON public.projects(state_code);
CREATE INDEX IF NOT EXISTS idx_projects_geom ON public.projects USING GIST (boundary_geom);

-- 5. 14-Stage Configurable Workflow Instances
CREATE TABLE IF NOT EXISTS public.workflow_stages (
  id SERIAL PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  stage_order INTEGER NOT NULL,
  stage_key VARCHAR(60) NOT NULL,
  stage_label VARCHAR(160) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  assigned_officer VARCHAR(160) NOT NULL,
  deadline_date VARCHAR(20) NOT NULL,
  completed_date VARCHAR(20),
  remarks TEXT,
  updated_by VARCHAR(160),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Geo-Tagged Land Parcels
CREATE TABLE IF NOT EXISTS public.land_parcels (
  id SERIAL PRIMARY KEY,
  parcel_code VARCHAR(50) NOT NULL UNIQUE,
  project_id INTEGER NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  state_name VARCHAR(120) NOT NULL,
  district_name VARCHAR(120) NOT NULL,
  taluka_name VARCHAR(120) NOT NULL,
  village_name VARCHAR(120) NOT NULL,
  survey_number VARCHAR(60) NOT NULL,
  khasra_number VARCHAR(60) NOT NULL,
  land_category VARCHAR(40) NOT NULL,
  ownership_type VARCHAR(40) NOT NULL,
  proposed_area_ha NUMERIC(10,3) NOT NULL,
  acquired_area_ha NUMERIC(10,3) NOT NULL DEFAULT 0,
  market_value_per_ha_inr NUMERIC(14,2) NOT NULL,
  acquisition_status VARCHAR(40) NOT NULL DEFAULT 'proposed',
  compensation_status VARCHAR(40) NOT NULL DEFAULT 'pending',
  possession_status VARCHAR(40) NOT NULL DEFAULT 'pending',
  has_overlap_flag BOOLEAN NOT NULL DEFAULT FALSE,
  duplicate_flag BOOLEAN NOT NULL DEFAULT FALSE,
  centroid_lat NUMERIC(9,6) NOT NULL,
  centroid_lng NUMERIC(9,6) NOT NULL,
  geometry_geojson JSONB NOT NULL,
  geom geometry(Polygon, 4326),
  verified_by VARCHAR(160),
  verified_at VARCHAR(30),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_parcels_project ON public.land_parcels(project_id);
CREATE INDEX IF NOT EXISTS idx_parcels_geom ON public.land_parcels USING GIST (geom);

-- 7. Landowners & Ownership Shares (Protected PII — Restricted RLS)
CREATE TABLE IF NOT EXISTS public.landowners (
  id SERIAL PRIMARY KEY,
  owner_code VARCHAR(40) NOT NULL UNIQUE,
  full_name VARCHAR(160) NOT NULL,
  masked_phone VARCHAR(40) NOT NULL,
  masked_bank_account VARCHAR(40) NOT NULL,
  ifsc_code VARCHAR(20) NOT NULL,
  village_name VARCHAR(120) NOT NULL,
  district_name VARCHAR(120) NOT NULL,
  state_name VARCHAR(120) NOT NULL,
  kyc_verified BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.parcel_ownership (
  id SERIAL PRIMARY KEY,
  parcel_id INTEGER NOT NULL REFERENCES public.land_parcels(id) ON DELETE CASCADE,
  landowner_id INTEGER NOT NULL REFERENCES public.landowners(id) ON DELETE CASCADE,
  share_percent NUMERIC(5,2) NOT NULL DEFAULT 100.00
);

-- 8. Notices, Objections, Awards, Compensation, R&R, Documents, Field, Grievances, Audit
CREATE TABLE IF NOT EXISTS public.acquisition_notices (
  id SERIAL PRIMARY KEY,
  notice_ref VARCHAR(60) NOT NULL UNIQUE,
  project_id INTEGER NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  notice_type VARCHAR(60) NOT NULL,
  title VARCHAR(220) NOT NULL,
  issue_date VARCHAR(20) NOT NULL,
  response_deadline VARCHAR(20) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'published',
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  summary TEXT NOT NULL,
  issued_by VARCHAR(160) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.objections (
  id SERIAL PRIMARY KEY,
  objection_ref VARCHAR(60) NOT NULL UNIQUE,
  project_id INTEGER NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  notice_id INTEGER REFERENCES public.acquisition_notices(id) ON DELETE SET NULL,
  parcel_id INTEGER REFERENCES public.land_parcels(id) ON DELETE SET NULL,
  objector_name VARCHAR(160) NOT NULL,
  submitted_by_uid UUID,
  summary TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'filed',
  hearing_date VARCHAR(20),
  resolution_order TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.awards (
  id SERIAL PRIMARY KEY,
  award_ref VARCHAR(60) NOT NULL UNIQUE,
  project_id INTEGER NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title VARCHAR(220) NOT NULL,
  declared_date VARCHAR(20) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'declared',
  total_awarded_inr NUMERIC(16,2) NOT NULL,
  parcel_count INTEGER NOT NULL DEFAULT 1,
  approved_by VARCHAR(160) NOT NULL,
  rule_version VARCHAR(40) NOT NULL DEFAULT 'RFCTLARR-2013-V2.1',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.compensation_assessments (
  id SERIAL PRIMARY KEY,
  assessment_ref VARCHAR(60) NOT NULL UNIQUE,
  project_id INTEGER NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  parcel_id INTEGER NOT NULL REFERENCES public.land_parcels(id) ON DELETE CASCADE,
  rule_version VARCHAR(40) NOT NULL DEFAULT 'RFCTLARR-2013-V2.1',
  beneficiary_name VARCHAR(160) NOT NULL,
  ownership_share_pct NUMERIC(5,2) NOT NULL DEFAULT 100.00,
  market_value_inr NUMERIC(16,2) NOT NULL,
  multiplier NUMERIC(4,2) NOT NULL DEFAULT 2.00,
  asset_value_inr NUMERIC(16,2) NOT NULL DEFAULT 0,
  solatium_inr NUMERIC(16,2) NOT NULL,
  total_assessed_inr NUMERIC(16,2) NOT NULL,
  disbursed_inr NUMERIC(16,2) NOT NULL DEFAULT 0,
  payment_status VARCHAR(30) NOT NULL DEFAULT 'assessed',
  payment_ref VARCHAR(80),
  payment_date VARCHAR(20),
  reconciliation_status VARCHAR(30) NOT NULL DEFAULT 'unreconciled',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.affected_families (
  id SERIAL PRIMARY KEY,
  family_code VARCHAR(50) NOT NULL UNIQUE,
  project_id INTEGER NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  head_name VARCHAR(160) NOT NULL,
  district_name VARCHAR(120) NOT NULL,
  state_name VARCHAR(120) NOT NULL,
  members_count INTEGER NOT NULL DEFAULT 4,
  is_displaced BOOLEAN NOT NULL DEFAULT TRUE,
  resettlement_site VARCHAR(180) NOT NULL,
  housing_assistance_status VARCHAR(30) NOT NULL DEFAULT 'allotted',
  livelihood_assistance_status VARCHAR(30) NOT NULL DEFAULT 'in_progress',
  employment_support_status VARCHAR(30) NOT NULL DEFAULT 'eligible',
  total_benefit_inr NUMERIC(14,2) NOT NULL,
  disbursed_benefit_inr NUMERIC(14,2) NOT NULL DEFAULT 0,
  completion_percent INTEGER NOT NULL DEFAULT 0,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.documents (
  id SERIAL PRIMARY KEY,
  doc_code VARCHAR(50) NOT NULL UNIQUE,
  project_id INTEGER REFERENCES public.projects(id) ON DELETE SET NULL,
  parcel_id INTEGER REFERENCES public.land_parcels(id) ON DELETE SET NULL,
  title VARCHAR(220) NOT NULL,
  category VARCHAR(80) NOT NULL,
  file_name VARCHAR(220) NOT NULL,
  mime_type VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
  file_size_bytes INTEGER NOT NULL DEFAULT 120000,
  version INTEGER NOT NULL DEFAULT 1,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  approval_status VARCHAR(30) NOT NULL DEFAULT 'approved',
  verification_hash VARCHAR(120) NOT NULL,
  uploaded_by VARCHAR(160) NOT NULL,
  content_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.field_inspections (
  id SERIAL PRIMARY KEY,
  idempotency_key VARCHAR(120) NOT NULL UNIQUE,
  project_id INTEGER NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  parcel_id INTEGER REFERENCES public.land_parcels(id) ON DELETE SET NULL,
  officer_name VARCHAR(160) NOT NULL,
  officer_uid UUID NOT NULL,
  gps_lat NUMERIC(9,6) NOT NULL,
  gps_lng NUMERIC(9,6) NOT NULL,
  accuracy_meters NUMERIC(6,2) NOT NULL DEFAULT 5.00,
  boundary_verified BOOLEAN NOT NULL DEFAULT TRUE,
  encroachment_observed BOOLEAN NOT NULL DEFAULT FALSE,
  crop_structure_notes TEXT NOT NULL,
  verification_status VARCHAR(30) NOT NULL DEFAULT 'verified',
  evidence_count INTEGER NOT NULL DEFAULT 1,
  synced_from_offline BOOLEAN NOT NULL DEFAULT FALSE,
  inspected_at VARCHAR(30) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.grievances (
  id SERIAL PRIMARY KEY,
  ticket_ref VARCHAR(50) NOT NULL UNIQUE,
  project_id INTEGER REFERENCES public.projects(id) ON DELETE SET NULL,
  parcel_id INTEGER REFERENCES public.land_parcels(id) ON DELETE SET NULL,
  complainant_name VARCHAR(160) NOT NULL,
  complainant_uid UUID,
  category VARCHAR(80) NOT NULL,
  priority VARCHAR(20) NOT NULL DEFAULT 'medium',
  subject VARCHAR(220) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'open',
  resolution_deadline VARCHAR(20) NOT NULL,
  resolution_notes TEXT,
  escalated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id SERIAL PRIMARY KEY,
  actor_uid UUID,
  actor_email VARCHAR(200) NOT NULL,
  actor_role VARCHAR(50) NOT NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(80) NOT NULL,
  summary TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES — STRICT LEAST PRIVILEGE
-- =============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.land_parcels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.landowners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compensation_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affected_families ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grievances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.stakeholder_role LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT role FROM public.users WHERE uid = auth.uid() LIMIT 1;
$$;

-- Users can view own profile; only national_super_admin can manage roles
CREATE POLICY "users_self_read" ON public.users
  FOR SELECT USING (uid = auth.uid() OR public.current_user_role() IN ('national_super_admin', 'state_admin'));

CREATE POLICY "users_super_admin_update" ON public.users
  FOR UPDATE USING (public.current_user_role() = 'national_super_admin');

-- Authenticated users can read scoped projects; authorized officials can mutate
CREATE POLICY "projects_authenticated_read" ON public.projects
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "projects_official_write" ON public.projects
  FOR ALL USING (
    public.current_user_role() IN ('national_super_admin', 'central_ministry_officer', 'state_admin', 'district_collector', 'implementing_agency')
  );

-- Landowner PII restricted strictly to authorized officials
CREATE POLICY "landowners_officials_only" ON public.landowners
  FOR SELECT USING (
    public.current_user_role() IN ('national_super_admin', 'state_admin', 'district_collector', 'finance_officer', 'rr_officer', 'auditor')
  );

-- Public documents readable for QR verification only if approved and marked is_public
CREATE POLICY "documents_public_qr_read" ON public.documents
  FOR SELECT USING (
    (is_public = TRUE AND approval_status = 'approved')
    OR auth.role() = 'authenticated'
  );

-- Grievances: citizens see their own; officials see all
CREATE POLICY "grievances_owner_or_official" ON public.grievances
  FOR SELECT USING (
    complainant_uid = auth.uid()
    OR public.current_user_role() IN ('national_super_admin', 'central_ministry_officer', 'state_admin', 'district_collector', 'finance_officer', 'rr_officer', 'auditor')
  );

-- Audit logs: append-only, read by oversight roles only (no UPDATE/DELETE policy)
CREATE POLICY "audit_logs_read_oversight" ON public.audit_logs
  FOR SELECT USING (
    public.current_user_role() IN ('national_super_admin', 'central_ministry_officer', 'state_admin', 'auditor')
  );

-- Public Non-PII Aggregated National View
CREATE OR REPLACE VIEW public.v_public_national_overview AS
SELECT
  state_code,
  state_name,
  COUNT(*) AS total_projects,
  COUNT(*) FILTER (WHERE is_delayed) AS delayed_projects,
  ROUND(SUM(proposed_area_ha), 2) AS proposed_area_ha,
  ROUND(SUM(acquired_area_ha), 2) AS acquired_area_ha,
  ROUND(SUM(possession_area_ha), 2) AS possession_area_ha
FROM public.projects
GROUP BY state_code, state_name;
