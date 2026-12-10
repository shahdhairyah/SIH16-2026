import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const organizations = pgTable('organizations', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  orgType: text('org_type').notNull(), // central_ministry | state_dept | district_authority | implementing_agency
  stateCode: text('state_code'),
  ministryName: text('ministry_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  fullName: text('full_name').notNull(),
  role: text('role').notNull().default('citizen'),
  // Roles: national_super_admin | central_ministry_officer | state_admin | district_collector | implementing_agency | field_officer | finance_officer | rr_officer | citizen | auditor
  designation: text('designation').default('Registered User'),
  organizationId: integer('organization_id').references(() => organizations.id),
  stateScope: text('state_scope'), // null = national
  districtScope: text('district_scope'),
  isActive: boolean('is_active').notNull().default(true),
  isVerified: boolean('is_verified').notNull().default(false),
  preferredLanguage: text('preferred_language').notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const states = pgTable('states', {
  code: text('code').primaryKey(),
  name: text('name').notNull().unique(),
  region: text('region').notNull(),
  capital: text('capital').notNull(),
  centroidLat: numeric('centroid_lat', { precision: 9, scale: 6 }).notNull(),
  centroidLng: numeric('centroid_lng', { precision: 9, scale: 6 }).notNull(),
});

export const districts = pgTable('districts', {
  code: text('code').primaryKey(),
  stateCode: text('state_code')
    .notNull()
    .references(() => states.code),
  name: text('name').notNull(),
  centroidLat: numeric('centroid_lat', { precision: 9, scale: 6 }).notNull(),
  centroidLng: numeric('centroid_lng', { precision: 9, scale: 6 }).notNull(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  projectCode: text('project_code').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(), // Highways | Railways | Industrial Corridors | Irrigation | Urban Development | Renewable Energy | Public Infrastructure
  ministry: text('ministry').notNull(),
  implementingAgency: text('implementing_agency').notNull(),
  stateCode: text('state_code')
    .notNull()
    .references(() => states.code),
  stateName: text('state_name').notNull(),
  districtName: text('district_name').notNull(),
  taluka: text('taluka').notNull(),
  village: text('village').notNull(),
  description: text('description').notNull(),
  financialYear: text('financial_year').notNull().default('2026-27'),
  proposedAreaHa: numeric('proposed_area_ha', { precision: 12, scale: 2 }).notNull(),
  notifiedAreaHa: numeric('notified_area_ha', { precision: 12, scale: 2 }).notNull().default('0'),
  acquiredAreaHa: numeric('acquired_area_ha', { precision: 12, scale: 2 }).notNull().default('0'),
  possessionAreaHa: numeric('possession_area_ha', { precision: 12, scale: 2 }).notNull().default('0'),
  estimatedCostCr: numeric('estimated_cost_cr', { precision: 14, scale: 2 }).notNull(),
  totalBudgetCr: numeric('total_budget_cr', { precision: 14, scale: 2 }).notNull(),
  startDate: text('start_date').notNull(),
  targetCompletionDate: text('target_completion_date').notNull(),
  responsibleOfficer: text('responsible_officer').notNull(),
  currentStage: text('current_stage').notNull().default('draft_proposal'),
  status: text('status').notNull().default('active'), // draft | active | delayed | completed | closed
  priority: text('priority').notNull().default('high'), // critical | high | medium | low
  riskCategory: text('risk_category').notNull().default('moderate'), // low | moderate | high | critical
  riskScore: integer('risk_score').notNull().default(25),
  isDelayed: boolean('is_delayed').notNull().default(false),
  delayDays: integer('delay_days').notNull().default(0),
  centroidLat: numeric('centroid_lat', { precision: 9, scale: 6 }).notNull(),
  centroidLng: numeric('centroid_lng', { precision: 9, scale: 6 }).notNull(),
  boundaryGeoJson: jsonb('boundary_geo_json'),
  isDemo: boolean('is_demo').notNull().default(true),
  createdByUid: text('created_by_uid'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const workflowStages = pgTable('workflow_stages', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  stageOrder: integer('stage_order').notNull(),
  stageKey: text('stage_key').notNull(),
  stageLabel: text('stage_label').notNull(),
  status: text('status').notNull().default('pending'), // pending | in_progress | clarification_needed | completed | rejected
  assignedOfficer: text('assigned_officer').notNull(),
  assignedRole: text('assigned_role').notNull(),
  startedAt: text('started_at'),
  completedAt: text('completed_at'),
  deadlineDate: text('deadline_date').notNull(),
  remarks: text('remarks'),
  clarificationNote: text('clarification_note'),
  approvedBy: text('approved_by'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const landParcels = pgTable('land_parcels', {
  id: serial('id').primaryKey(),
  parcelCode: text('parcel_code').notNull().unique(),
  projectId: integer('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  stateName: text('state_name').notNull(),
  districtName: text('district_name').notNull(),
  villageName: text('village_name').notNull(),
  surveyNumber: text('survey_number').notNull(),
  subdivisionNumber: text('subdivision_number').notNull().default('A'),
  recordedAreaHa: numeric('recorded_area_ha', { precision: 10, scale: 4 }).notNull(),
  proposedAreaHa: numeric('proposed_area_ha', { precision: 10, scale: 4 }).notNull(),
  verifiedAreaHa: numeric('verified_area_ha', { precision: 10, scale: 4 }).notNull(),
  landClassification: text('land_classification').notNull(), // Agricultural | Non-Agricultural | Government | Forest-Buffer | Industrial
  acquisitionStatus: text('acquisition_status').notNull().default('proposed'), // proposed | notified | surveyed | awarded | acquired | possession_taken
  compensationStatus: text('compensation_status').notNull().default('pending'), // pending | assessed | partially_paid | disbursed
  possessionStatus: text('possession_status').notNull().default('not_taken'), // not_taken | notice_issued | taken | handed_over
  centroidLat: numeric('centroid_lat', { precision: 9, scale: 6 }).notNull(),
  centroidLng: numeric('centroid_lng', { precision: 9, scale: 6 }).notNull(),
  geometryGeoJson: jsonb('geometry_geo_json'),
  hasOverlapFlag: boolean('has_overlap_flag').notNull().default(false),
  duplicateFlag: boolean('duplicate_flag').notNull().default(false),
  verifiedBy: text('verified_by'),
  verifiedAt: text('verified_at'),
  isDemo: boolean('is_demo').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const landowners = pgTable('landowners', {
  id: serial('id').primaryKey(),
  ownerCode: text('owner_code').notNull().unique(),
  fullName: text('full_name').notNull(),
  relationName: text('relation_name').notNull(),
  villageName: text('village_name').notNull(),
  districtName: text('district_name').notNull(),
  stateName: text('state_name').notNull(),
  contactMasked: text('contact_masked').notNull(),
  idRefMasked: text('id_ref_masked').notNull(),
  linkedUserUid: text('linked_user_uid'),
  isDemo: boolean('is_demo').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const parcelOwnership = pgTable('parcel_ownership', {
  id: serial('id').primaryKey(),
  parcelId: integer('parcel_id')
    .notNull()
    .references(() => landParcels.id, { onDelete: 'cascade' }),
  landownerId: integer('landowner_id')
    .notNull()
    .references(() => landowners.id, { onDelete: 'cascade' }),
  sharePercent: numeric('share_percent', { precision: 5, scale: 2 }).notNull(),
  claimType: text('claim_type').notNull().default('primary_holder'), // primary_holder | co_sharer | tenant_claim
  verificationStatus: text('verification_status').notNull().default('verified'), // pending | verified | disputed
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const acquisitionNotices = pgTable('acquisition_notices', {
  id: serial('id').primaryKey(),
  noticeRef: text('notice_ref').notNull().unique(),
  projectId: integer('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  noticeType: text('notice_type').notNull(), // Section 11 Preliminary | Section 19 Declaration | Section 21 Public Hearing | Possession Notice
  title: text('title').notNull(),
  sectionRef: text('section_ref').notNull(),
  issueDate: text('issue_date').notNull(),
  responseDeadline: text('response_deadline').notNull(),
  publicationChannel: text('publication_channel').notNull().default('Official Gazette & Portal'),
  status: text('status').notNull().default('published'), // draft | under_review | published | expired
  summary: text('summary').notNull(),
  affectedParcelCount: integer('affected_parcel_count').notNull().default(0),
  isPublic: boolean('is_public').notNull().default(true),
  approvedBy: text('approved_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const objections = pgTable('objections', {
  id: serial('id').primaryKey(),
  objectionRef: text('objection_ref').notNull().unique(),
  projectId: integer('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  parcelId: integer('parcel_id').references(() => landParcels.id),
  noticeId: integer('notice_id').references(() => acquisitionNotices.id),
  citizenName: text('citizen_name').notNull(),
  citizenUid: text('citizen_uid'),
  category: text('category').notNull(), // Boundary Dispute | Valuation Objection | Public Purpose Query | R&R Eligibility
  summary: text('summary').notNull(),
  status: text('status').notNull().default('submitted'), // submitted | hearing_scheduled | heard | resolved | rejected
  hearingDate: text('hearing_date'),
  hearingOfficer: text('hearing_officer'),
  decisionSummary: text('decision_summary'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const awards = pgTable('awards', {
  id: serial('id').primaryKey(),
  awardRef: text('award_ref').notNull().unique(),
  projectId: integer('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  declaredDate: text('declared_date').notNull(),
  status: text('status').notNull().default('declared'), // draft | pending_approval | declared | disbursed
  totalAwardedInr: numeric('total_awarded_inr', { precision: 16, scale: 2 }).notNull(),
  parcelCount: integer('parcel_count').notNull().default(0),
  approvedBy: text('approved_by'),
  ruleVersion: text('rule_version').notNull().default('RFCTLARR-2013-V2.1'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const compensationRules = pgTable('compensation_rules', {
  id: serial('id').primaryKey(),
  versionCode: text('version_code').notNull().unique(),
  title: text('title').notNull(),
  ruralMultiplier: numeric('rural_multiplier', { precision: 5, scale: 2 }).notNull(),
  urbanMultiplier: numeric('urban_multiplier', { precision: 5, scale: 2 }).notNull(),
  solatiumPercent: numeric('solatium_percent', { precision: 5, scale: 2 }).notNull(),
  additionalInterestPercent: numeric('additional_interest_percent', { precision: 5, scale: 2 }).notNull(),
  effectiveFrom: text('effective_from').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdBy: text('created_by').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const compensationAssessments = pgTable('compensation_assessments', {
  id: serial('id').primaryKey(),
  assessmentRef: text('assessment_ref').notNull().unique(),
  projectId: integer('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  parcelId: integer('parcel_id')
    .notNull()
    .references(() => landParcels.id, { onDelete: 'cascade' }),
  awardId: integer('award_id').references(() => awards.id),
  ruleVersion: text('rule_version').notNull().default('RFCTLARR-2013-V2.1'),
  beneficiaryName: text('beneficiary_name').notNull(),
  ownershipSharePct: numeric('ownership_share_pct', { precision: 5, scale: 2 }).notNull().default('100.00'),
  marketValueInr: numeric('market_value_inr', { precision: 16, scale: 2 }).notNull(),
  multiplier: numeric('multiplier', { precision: 5, scale: 2 }).notNull(),
  assetValueInr: numeric('asset_value_inr', { precision: 16, scale: 2 }).notNull().default('0'),
  solatiumInr: numeric('solatium_inr', { precision: 16, scale: 2 }).notNull(),
  totalAssessedInr: numeric('total_assessed_inr', { precision: 16, scale: 2 }).notNull(),
  disbursedInr: numeric('disbursed_inr', { precision: 16, scale: 2 }).notNull().default('0'),
  paymentStatus: text('payment_status').notNull().default('pending'), // pending | approved | partially_disbursed | disbursed | reconciled
  paymentRef: text('payment_ref'),
  paymentDate: text('payment_date'),
  reconciliationStatus: text('reconciliation_status').notNull().default('unreconciled'), // unreconciled | matched | flagged
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const affectedFamilies = pgTable('affected_families', {
  id: serial('id').primaryKey(),
  familyCode: text('family_code').notNull().unique(),
  projectId: integer('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  parcelId: integer('parcel_id').references(() => landParcels.id),
  headName: text('head_name').notNull(),
  districtName: text('district_name').notNull(),
  stateName: text('state_name').notNull(),
  membersCount: integer('members_count').notNull().default(4),
  isDisplaced: boolean('is_displaced').notNull().default(false),
  eligibilityStatus: text('eligibility_status').notNull().default('verified'), // pending_review | verified | benefits_assigned | completed
  resettlementSite: text('resettlement_site').notNull(),
  housingAssistanceStatus: text('housing_assistance_status').notNull().default('in_progress'), // not_applicable | sanctioned | in_progress | delivered
  livelihoodAssistanceStatus: text('livelihood_assistance_status').notNull().default('sanctioned'),
  employmentSupportStatus: text('employment_support_status').notNull().default('enrolled'),
  totalBenefitInr: numeric('total_benefit_inr', { precision: 14, scale: 2 }).notNull(),
  disbursedBenefitInr: numeric('disbursed_benefit_inr', { precision: 14, scale: 2 }).notNull().default('0'),
  completionPercent: integer('completion_percent').notNull().default(40),
  linkedUserUid: text('linked_user_uid'),
  isDemo: boolean('is_demo').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const documents = pgTable('documents', {
  id: serial('id').primaryKey(),
  docCode: text('doc_code').notNull().unique(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  parcelId: integer('parcel_id').references(() => landParcels.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  category: text('category').notNull(), // Project Proposal | Government Approval | Cadastral Map | Survey Record | Legal Notice | Award | Compensation Record | Field Evidence | R&R Record
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull().default('application/pdf'),
  fileSizeBytes: integer('file_size_bytes').notNull().default(245760),
  version: integer('version').notNull().default(1),
  approvalStatus: text('approval_status').notNull().default('approved'), // draft | pending_review | approved | archived
  isPublic: boolean('is_public').notNull().default(false),
  verificationHash: text('verification_hash').notNull(),
  uploadedBy: text('uploaded_by').notNull(),
  retentionYears: integer('retention_years').notNull().default(15),
  contentSummary: text('content_summary'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const fieldInspections = pgTable('field_inspections', {
  id: serial('id').primaryKey(),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  projectId: integer('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  parcelId: integer('parcel_id').references(() => landParcels.id, { onDelete: 'set null' }),
  officerName: text('officer_name').notNull(),
  officerUid: text('officer_uid'),
  gpsLat: numeric('gps_lat', { precision: 9, scale: 6 }).notNull(),
  gpsLng: numeric('gps_lng', { precision: 9, scale: 6 }).notNull(),
  accuracyMeters: numeric('accuracy_meters', { precision: 6, scale: 2 }).notNull().default('4.20'),
  boundaryVerified: boolean('boundary_verified').notNull().default(true),
  encroachmentObserved: boolean('encroachment_observed').notNull().default(false),
  cropStructureNotes: text('crop_structure_notes').notNull(),
  verificationStatus: text('verification_status').notNull().default('submitted'), // draft | submitted | verified | flagged
  evidenceCount: integer('evidence_count').notNull().default(2),
  syncedFromOffline: boolean('synced_from_offline').notNull().default(false),
  inspectedAt: text('inspected_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const grievances = pgTable('grievances', {
  id: serial('id').primaryKey(),
  ticketRef: text('ticket_ref').notNull().unique(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  parcelId: integer('parcel_id').references(() => landParcels.id, { onDelete: 'set null' }),
  complainantName: text('complainant_name').notNull(),
  complainantUid: text('complainant_uid'),
  category: text('category').notNull(), // Ownership Dispute | Compensation Delay | Incorrect Land Records | Survey Concerns | Document Correction | Rehabilitation Concerns | Notification Issues | Other
  priority: text('priority').notNull().default('medium'), // critical | high | medium | low
  status: text('status').notNull().default('open'), // open | assigned | under_review | awaiting_information | resolved | reopened | closed
  assignedOfficer: text('assigned_officer').notNull().default('District Grievance Cell'),
  subject: text('subject').notNull(),
  description: text('description').notNull(),
  resolutionDeadline: text('resolution_deadline').notNull(),
  resolutionNotes: text('resolution_notes'),
  escalated: boolean('escalated').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid'),
  roleScope: text('role_scope').notNull().default('all'),
  title: text('title').notNull(),
  message: text('message').notNull(),
  category: text('category').notNull(), // workflow | deadline | compensation | grievance | field | notice
  severity: text('severity').notNull().default('info'), // info | warning | critical | success
  isRead: boolean('is_read').notNull().default(false),
  actionUrl: text('action_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const aiAnalyses = pgTable('ai_analyses', {
  id: serial('id').primaryKey(),
  analysisType: text('analysis_type').notNull(), // chat | document_extract | risk_explain | report_draft
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  requestedByUid: text('requested_by_uid').notNull(),
  modelUsed: text('model_used').notNull(),
  language: text('language').notNull().default('en'),
  promptSummary: text('prompt_summary').notNull(),
  resultJson: jsonb('result_json').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const integrationAdapters = pgTable('integration_adapters', {
  id: serial('id').primaryKey(),
  adapterKey: text('adapter_key').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(), // Land Records | Cadastral GIS | Financial PFMS | Infrastructure PMG | Notification Gateway | Document Verification
  mode: text('mode').notNull().default('sandbox'), // sandbox | configured
  endpointLabel: text('endpoint_label').notNull(),
  status: text('status').notNull().default('healthy'), // healthy | degraded | disconnected
  lastSyncAt: timestamp('last_sync_at').defaultNow().notNull(),
  syncedRecords: integer('synced_records').notNull().default(0),
  configNotes: text('config_notes').notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid').notNull(),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  summary: text('summary').notNull(),
  metadataJson: jsonb('metadata_json'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
