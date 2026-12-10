-- =============================================================================
-- BHU-NEXA — Standalone Supabase SIH 2026 Demonstration Seed Script
-- Synthetic non-sensitive demonstration data only (no real Aadhaar/bank PII)
-- =============================================================================

INSERT INTO public.states (code, name, region, centroid_lat, centroid_lng) VALUES
  ('GJ', 'Gujarat', 'West', 22.258700, 71.192400),
  ('MH', 'Maharashtra', 'West', 19.751500, 75.713900),
  ('UP', 'Uttar Pradesh', 'North', 26.846700, 80.946200),
  ('RJ', 'Rajasthan', 'North-West', 27.023800, 74.217900),
  ('KA', 'Karnataka', 'South', 15.317300, 75.713900),
  ('TN', 'Tamil Nadu', 'South', 11.127100, 78.656900),
  ('MP', 'Madhya Pradesh', 'Central', 22.973400, 78.656900),
  ('OD', 'Odisha', 'East', 20.951700, 85.098500),
  ('AS', 'Assam', 'North-East', 26.200600, 92.937600),
  ('DL', 'NCT of Delhi', 'North', 28.704100, 77.102500)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.organizations (code, name, org_type, state_code) VALUES
  ('NHAI', 'National Highways Authority of India', 'Implementing Agency', NULL),
  ('DFCCIL', 'Dedicated Freight Corridor Corporation of India', 'Implementing Agency', NULL),
  ('MOEFCC', 'Ministry of Environment, Forest and Climate Change', 'Central Ministry', NULL),
  ('MORTH', 'Ministry of Road Transport & Highways', 'Central Ministry', NULL),
  ('MOR', 'Ministry of Railways', 'Central Ministry', NULL),
  ('MNRE', 'Ministry of New and Renewable Energy', 'Central Ministry', NULL)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.projects (
  project_code, name, category, ministry, implementing_agency,
  state_code, state_name, district_name, taluka, village, description,
  proposed_area_ha, notified_area_ha, acquired_area_ha, possession_area_ha,
  estimated_cost_cr, total_budget_cr, start_date, target_completion_date,
  responsible_officer, priority, current_stage, status, is_delayed, delay_days,
  risk_score, risk_category, centroid_lat, centroid_lng, boundary_geojson, is_demo
) VALUES
  (
    'BNX-2026-GJ-001', 'Bharatmala Express Highway Package-IV (Vadodara–Bharuch)',
    'National Highway', 'Ministry of Road Transport & Highways', 'NHAI',
    'GJ', 'Gujarat', 'Vadodara', 'Karjan', 'Miyagam',
    'Six-lane access-controlled expressway corridor connecting industrial clusters across Vadodara and Bharuch.',
    420.50, 412.00, 345.20, 290.00, 1480.00, 1620.00, '2025-04-10', '2026-12-31',
    'Rajesh Patel, IAS (District Collector)', 'critical', 'compensation_disbursement', 'active',
    FALSE, 0, 24, 'low', 22.152000, 73.124000,
    '{"type":"Polygon","coordinates":[[[73.06,22.10],[73.18,22.10],[73.18,22.20],[73.06,22.20],[73.06,22.10]]]}'::jsonb,
    TRUE
  ),
  (
    'BNX-2026-MH-002', 'Western Dedicated Freight & Multimodal Logistics Corridor',
    'Railway & Freight', 'Ministry of Railways', 'DFCCIL',
    'MH', 'Maharashtra', 'Pune', 'Khed', 'Chakan',
    'High-capacity dedicated freight feeder line and multimodal logistics terminal serving Pune automotive belt.',
    315.80, 298.40, 192.60, 140.00, 1190.00, 1340.00, '2025-02-01', '2026-09-30',
    'Dr. Sneha Deshmukh, IAS (LAO)', 'critical', 'objection_hearing', 'delayed',
    TRUE, 54, 72, 'high', 18.760600, 73.863600,
    '{"type":"Polygon","coordinates":[[[73.80,18.71],[73.92,18.71],[73.92,18.81],[73.80,18.81],[73.80,18.71]]]}'::jsonb,
    TRUE
  ),
  (
    'BNX-2026-UP-003', 'Ganga Expressway Industrial Node & Logistics Park',
    'Industrial Corridor', 'Ministry of Commerce & Industry', 'UPEIDA',
    'UP', 'Uttar Pradesh', 'Lucknow', 'Mohanlalganj', 'Gosainganj',
    'Integrated manufacturing and warehousing corridor adjacent to the Ganga Expressway alignment.',
    540.00, 510.00, 388.40, 310.00, 1820.00, 1950.00, '2025-03-15', '2027-01-31',
    'Alok Verma, IAS (Additional Collector)', 'high', 'award_declaration', 'active',
    FALSE, 12, 34, 'moderate', 26.720000, 81.020000,
    '{"type":"Polygon","coordinates":[[[80.96,26.67],[81.08,26.67],[81.08,26.77],[80.96,26.77],[80.96,26.67]]]}'::jsonb,
    TRUE
  )
ON CONFLICT (project_code) DO NOTHING;
