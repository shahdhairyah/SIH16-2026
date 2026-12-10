import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  acquisitionNotices,
  affectedFamilies,
  auditLogs,
  awards,
  compensationAssessments,
  compensationRules,
  districts,
  documents,
  fieldInspections,
  grievances,
  integrationAdapters,
  landowners,
  landParcels,
  notifications,
  objections,
  organizations,
  parcelOwnership,
  projects,
  states,
  workflowStages,
} from './schema.ts';

export const LIFECYCLE_STAGES = [
  { order: 1, key: 'draft_proposal', label: 'Draft Proposal', role: 'implementing_agency' },
  { order: 2, key: 'submission', label: 'Proposal Submission', role: 'implementing_agency' },
  { order: 3, key: 'digital_scrutiny', label: 'Digital Scrutiny', role: 'district_collector' },
  { order: 4, key: 'clarification', label: 'Clarification & Compliance', role: 'implementing_agency' },
  { order: 5, key: 'field_survey', label: 'Field Survey & Geo-Tagging', role: 'field_officer' },
  { order: 6, key: 'approval', label: 'Administrative Approval', role: 'state_admin' },
  { order: 7, key: 'notifications', label: 'Statutory Notifications (Sec 11/19)', role: 'district_collector' },
  { order: 8, key: 'objections_hearings', label: 'Objections & Public Hearings', role: 'district_collector' },
  { order: 9, key: 'land_valuation', label: 'Land Valuation & Assessment', role: 'finance_officer' },
  { order: 10, key: 'award_declaration', label: 'Award Declaration', role: 'district_collector' },
  { order: 11, key: 'compensation', label: 'Compensation Disbursement', role: 'finance_officer' },
  { order: 12, key: 'rehabilitation', label: 'Rehabilitation & Resettlement (R&R)', role: 'rr_officer' },
  { order: 13, key: 'possession', label: 'Possession Handover', role: 'district_collector' },
  { order: 14, key: 'project_closure', label: 'Project Closure & Audit', role: 'central_ministry_officer' },
] as const;

function makePolygon(lat: number, lng: number, dLat = 0.008, dLng = 0.011) {
  return {
    type: 'Polygon',
    coordinates: [
      [
        [Number((lng - dLng).toFixed(6)), Number((lat - dLat).toFixed(6))],
        [Number((lng + dLng).toFixed(6)), Number((lat - dLat * 0.85).toFixed(6))],
        [Number((lng + dLng * 0.92).toFixed(6)), Number((lat + dLat).toFixed(6))],
        [Number((lng - dLng * 0.95).toFixed(6)), Number((lat + dLat * 0.9).toFixed(6))],
        [Number((lng - dLng).toFixed(6)), Number((lat - dLat).toFixed(6))],
      ],
    ],
  };
}

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = runSeed().catch((err) => {
    seedPromise = null;
    throw err;
  });
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const existing = await db.select({ total: count() }).from(projects);
  if ((existing[0]?.total ?? 0) >= 8) {
    return;
  }

  console.log('Seeding BHU-NEXA SIH 2026 Demonstration Dataset into Cloud SQL PostgreSQL...');

  await db
    .insert(states)
    .values([
      { code: 'GJ', name: 'Gujarat', region: 'West', capital: 'Gandhinagar', centroidLat: '22.258700', centroidLng: '71.192400' },
      { code: 'MH', name: 'Maharashtra', region: 'West', capital: 'Mumbai', centroidLat: '19.751500', centroidLng: '75.713900' },
      { code: 'UP', name: 'Uttar Pradesh', region: 'North', capital: 'Lucknow', centroidLat: '26.846700', centroidLng: '80.946200' },
      { code: 'KA', name: 'Karnataka', region: 'South', capital: 'Bengaluru', centroidLat: '15.317300', centroidLng: '75.713900' },
      { code: 'TN', name: 'Tamil Nadu', region: 'South', capital: 'Chennai', centroidLat: '11.127100', centroidLng: '78.656900' },
      { code: 'RJ', name: 'Rajasthan', region: 'North', capital: 'Jaipur', centroidLat: '27.023800', centroidLng: '74.217900' },
      { code: 'MP', name: 'Madhya Pradesh', region: 'Central', capital: 'Bhopal', centroidLat: '22.973400', centroidLng: '78.656900' },
      { code: 'OD', name: 'Odisha', region: 'East', capital: 'Bhubaneswar', centroidLat: '20.951700', centroidLng: '85.098500' },
      { code: 'AP', name: 'Andhra Pradesh', region: 'South', capital: 'Amaravati', centroidLat: '15.912900', centroidLng: '79.740000' },
      { code: 'TS', name: 'Telangana', region: 'South', capital: 'Hyderabad', centroidLat: '18.112400', centroidLng: '79.019300' },
    ])
    .onConflictDoNothing();

  await db
    .insert(districts)
    .values([
      { code: 'GJ-AHD', stateCode: 'GJ', name: 'Ahmedabad', centroidLat: '23.022500', centroidLng: '72.571400' },
      { code: 'GJ-SRT', stateCode: 'GJ', name: 'Surat', centroidLat: '21.170200', centroidLng: '72.831100' },
      { code: 'GJ-BHC', stateCode: 'GJ', name: 'Bharuch', centroidLat: '21.705100', centroidLng: '72.995900' },
      { code: 'MH-PUN', stateCode: 'MH', name: 'Pune', centroidLat: '18.520400', centroidLng: '73.856700' },
      { code: 'MH-NGP', stateCode: 'MH', name: 'Nagpur', centroidLat: '21.145800', centroidLng: '79.088200' },
      { code: 'UP-GZB', stateCode: 'UP', name: 'Gautam Buddha Nagar', centroidLat: '28.474400', centroidLng: '77.504000' },
      { code: 'UP-LKO', stateCode: 'UP', name: 'Lucknow', centroidLat: '26.846700', centroidLng: '80.946200' },
      { code: 'KA-BLR', stateCode: 'KA', name: 'Bengaluru Rural', centroidLat: '13.284600', centroidLng: '77.607800' },
      { code: 'KA-TMK', stateCode: 'KA', name: 'Tumakuru', centroidLat: '13.337900', centroidLng: '77.117300' },
      { code: 'TN-KPM', stateCode: 'TN', name: 'Kanchipuram', centroidLat: '12.834200', centroidLng: '79.703600' },
      { code: 'RJ-JPR', stateCode: 'RJ', name: 'Jaipur', centroidLat: '26.912400', centroidLng: '75.787300' },
      { code: 'RJ-JSL', stateCode: 'RJ', name: 'Jaisalmer', centroidLat: '26.915700', centroidLng: '70.908300' },
      { code: 'MP-IND', stateCode: 'MP', name: 'Indore', centroidLat: '22.719600', centroidLng: '75.857700' },
      { code: 'OD-KHD', stateCode: 'OD', name: 'Khordha', centroidLat: '20.182500', centroidLng: '85.616800' },
    ])
    .onConflictDoNothing();

  await db
    .insert(organizations)
    .values([
      { code: 'MORTH', name: 'Ministry of Road Transport & Highways', orgType: 'central_ministry', ministryName: 'MoRTH' },
      { code: 'MOR', name: 'Ministry of Railways', orgType: 'central_ministry', ministryName: 'Ministry of Railways' },
      { code: 'MNRE', name: 'Ministry of New & Renewable Energy', orgType: 'central_ministry', ministryName: 'MNRE' },
      { code: 'MOJS', name: 'Ministry of Jal Shakti', orgType: 'central_ministry', ministryName: 'Ministry of Jal Shakti' },
      { code: 'NHAI', name: 'National Highways Authority of India', orgType: 'implementing_agency', ministryName: 'MoRTH' },
      { code: 'DFCCIL', name: 'Dedicated Freight Corridor Corp.', orgType: 'implementing_agency', ministryName: 'Ministry of Railways' },
      { code: 'NICDC', name: 'National Industrial Corridor Dev. Corp.', orgType: 'implementing_agency', ministryName: 'DPIIT' },
      { code: 'GJ-REV', name: 'Gujarat Revenue & Land Acquisition Dept.', orgType: 'state_dept', stateCode: 'GJ' },
      { code: 'MH-REV', name: 'Maharashtra Land Acquisition Directorate', orgType: 'state_dept', stateCode: 'MH' },
      { code: 'UP-REV', name: 'Uttar Pradesh Revenue Board', orgType: 'state_dept', stateCode: 'UP' },
    ])
    .onConflictDoNothing();

  await db
    .insert(compensationRules)
    .values([
      {
        versionCode: 'RFCTLARR-2013-V2.1',
        title: 'RFCTLARR Act 2013 Standard Rural/Urban Schedule (Demo)',
        ruralMultiplier: '2.00',
        urbanMultiplier: '1.00',
        solatiumPercent: '100.00',
        additionalInterestPercent: '12.00',
        effectiveFrom: '2025-04-01',
        isActive: true,
        createdBy: 'National Policy Cell',
      },
      {
        versionCode: 'NH-ACT-1956-V1.4',
        title: 'National Highways Act Linear Corridor Schedule (Demo)',
        ruralMultiplier: '1.75',
        urbanMultiplier: '1.00',
        solatiumPercent: '100.00',
        additionalInterestPercent: '12.00',
        effectiveFrom: '2024-04-01',
        isActive: true,
        createdBy: 'MoRTH Valuation Desk',
      },
    ])
    .onConflictDoNothing();

  const projectSeeds = [
    {
      projectCode: 'BNX-2026-GJ-001',
      name: 'Ahmedabad–Dholera Greenfield Expressway Corridor',
      category: 'Highways',
      ministry: 'Ministry of Road Transport & Highways',
      implementingAgency: 'NHAI',
      stateCode: 'GJ',
      stateName: 'Gujarat',
      districtName: 'Ahmedabad',
      taluka: 'Dholera',
      village: 'Bavla-Pipli Cluster',
      description: 'Six-lane access-controlled expressway linking Ahmedabad Ring Road to Dholera Special Investment Region with multi-modal utility ducts.',
      financialYear: '2026-27',
      proposedAreaHa: '420.50',
      notifiedAreaHa: '408.20',
      acquiredAreaHa: '356.80',
      possessionAreaHa: '312.40',
      estimatedCostCr: '1180.00',
      totalBudgetCr: '3450.00',
      startDate: '2025-05-12',
      targetCompletionDate: '2027-06-30',
      responsibleOfficer: 'Dr. Vikramaditya Solanki, IAS',
      currentStage: 'compensation',
      status: 'active',
      priority: 'critical',
      riskCategory: 'low',
      riskScore: 22,
      isDelayed: false,
      delayDays: 0,
      centroidLat: '22.482000',
      centroidLng: '72.291000',
      stageIndex: 11,
    },
    {
      projectCode: 'BNX-2026-MH-002',
      name: 'Pune–Nashik Semi-High-Speed Rail Alignment',
      category: 'Railways',
      ministry: 'Ministry of Railways',
      implementingAgency: 'Maharail / DFCCIL',
      stateCode: 'MH',
      stateName: 'Maharashtra',
      districtName: 'Pune',
      taluka: 'Khed',
      village: 'Chakan-Rajgurunagar Sector',
      description: 'Double-line electrified broad-gauge corridor reducing Pune–Nashik freight and passenger travel times with grade-separated crossings.',
      financialYear: '2026-27',
      proposedAreaHa: '318.40',
      notifiedAreaHa: '296.00',
      acquiredAreaHa: '184.50',
      possessionAreaHa: '128.00',
      estimatedCostCr: '1640.00',
      totalBudgetCr: '5120.00',
      startDate: '2025-02-01',
      targetCompletionDate: '2027-03-31',
      responsibleOfficer: 'Smt. Ananya Deshmukh, IAS',
      currentStage: 'objections_hearings',
      status: 'delayed',
      priority: 'critical',
      riskCategory: 'high',
      riskScore: 76,
      isDelayed: true,
      delayDays: 68,
      centroidLat: '18.842000',
      centroidLng: '73.884000',
      stageIndex: 8,
    },
    {
      projectCode: 'BNX-2026-UP-003',
      name: 'Noida Multimodal Logistics & Freight Node',
      category: 'Industrial Corridors',
      ministry: 'Ministry of Commerce & Industry (DPIIT)',
      implementingAgency: 'NICDC',
      stateCode: 'UP',
      stateName: 'Uttar Pradesh',
      districtName: 'Gautam Buddha Nagar',
      taluka: 'Dadri',
      village: 'Bodaki-Palla Zone',
      description: 'Integrated logistics park connecting Western and Eastern Dedicated Freight Corridors for northern industrial exports.',
      financialYear: '2026-27',
      proposedAreaHa: '510.00',
      notifiedAreaHa: '510.00',
      acquiredAreaHa: '482.00',
      possessionAreaHa: '454.00',
      estimatedCostCr: '2150.00',
      totalBudgetCr: '4800.00',
      startDate: '2024-09-15',
      targetCompletionDate: '2026-12-31',
      responsibleOfficer: 'Shri Rajeev Pratap Verma, IAS',
      currentStage: 'possession',
      status: 'active',
      priority: 'high',
      riskCategory: 'low',
      riskScore: 18,
      isDelayed: false,
      delayDays: 0,
      centroidLat: '28.532000',
      centroidLng: '77.568000',
      stageIndex: 13,
    },
    {
      projectCode: 'BNX-2026-KA-004',
      name: 'Bengaluru–Tumakuru Aerospace Industrial Node',
      category: 'Urban Development',
      ministry: 'Ministry of Housing & Urban Affairs',
      implementingAgency: 'KIADB / NICDC',
      stateCode: 'KA',
      stateName: 'Karnataka',
      districtName: 'Tumakuru',
      taluka: 'Vasanthanarasapura',
      village: 'Sira-Kora Sector',
      description: 'Precision manufacturing and aerospace supply-chain industrial cluster with integrated R&R township infrastructure.',
      financialYear: '2026-27',
      proposedAreaHa: '285.00',
      notifiedAreaHa: '262.40',
      acquiredAreaHa: '215.60',
      possessionAreaHa: '188.20',
      estimatedCostCr: '940.00',
      totalBudgetCr: '2680.00',
      startDate: '2025-03-20',
      targetCompletionDate: '2027-04-15',
      responsibleOfficer: 'Smt. Kavitha Rao, IAS',
      currentStage: 'award_declaration',
      status: 'active',
      priority: 'high',
      riskCategory: 'moderate',
      riskScore: 44,
      isDelayed: false,
      delayDays: 0,
      centroidLat: '13.412000',
      centroidLng: '77.081000',
      stageIndex: 10,
    },
    {
      projectCode: 'BNX-2026-RJ-005',
      name: 'Thar Ultra-Mega Solar & Green Hydrogen Park',
      category: 'Renewable Energy',
      ministry: 'Ministry of New & Renewable Energy',
      implementingAgency: 'SECI / RRECL',
      stateCode: 'RJ',
      stateName: 'Rajasthan',
      districtName: 'Jaisalmer',
      taluka: 'Fatehgarh',
      village: 'Devikot-Nokh Grid',
      description: '4 GW solar generation and transmission corridor across arid parcels with community grazing-land mitigation.',
      financialYear: '2026-27',
      proposedAreaHa: '640.00',
      notifiedAreaHa: '640.00',
      acquiredAreaHa: '640.00',
      possessionAreaHa: '640.00',
      estimatedCostCr: '720.00',
      totalBudgetCr: '4100.00',
      startDate: '2024-06-01',
      targetCompletionDate: '2026-09-30',
      responsibleOfficer: 'Shri Devendra Singh Rathore, IAS',
      currentStage: 'project_closure',
      status: 'completed',
      priority: 'high',
      riskCategory: 'low',
      riskScore: 10,
      isDelayed: false,
      delayDays: 0,
      centroidLat: '26.645000',
      centroidLng: '71.182000',
      stageIndex: 14,
    },
    {
      projectCode: 'BNX-2026-TN-006',
      name: 'Chennai Peripheral Multimodal Ring Corridor',
      category: 'Highways',
      ministry: 'Ministry of Road Transport & Highways',
      implementingAgency: 'TNRDC / NHAI',
      stateCode: 'TN',
      stateName: 'Tamil Nadu',
      districtName: 'Kanchipuram',
      taluka: 'Sriperumbudur',
      village: 'Oragadam-Singaperumal Belt',
      description: 'Outer ring freight bypass linking Ennore and Kattupalli ports to southern automotive manufacturing hubs.',
      financialYear: '2026-27',
      proposedAreaHa: '264.80',
      notifiedAreaHa: '220.50',
      acquiredAreaHa: '112.40',
      possessionAreaHa: '64.00',
      estimatedCostCr: '1320.00',
      totalBudgetCr: '3890.00',
      startDate: '2025-01-10',
      targetCompletionDate: '2027-02-28',
      responsibleOfficer: 'Shri Karthikeyan Subramanian, IAS',
      currentStage: 'land_valuation',
      status: 'delayed',
      priority: 'critical',
      riskCategory: 'critical',
      riskScore: 84,
      isDelayed: true,
      delayDays: 92,
      centroidLat: '12.891000',
      centroidLng: '79.942000',
      stageIndex: 9,
    },
    {
      projectCode: 'BNX-2026-MP-007',
      name: 'Narmada–Malwa Micro-Irrigation Canal Link',
      category: 'Irrigation',
      ministry: 'Ministry of Jal Shakti',
      implementingAgency: 'NVDA',
      stateCode: 'MP',
      stateName: 'Madhya Pradesh',
      districtName: 'Indore',
      taluka: 'Sanwer',
      village: 'Kshipra-Depalpur Basin',
      description: 'Pressurized piped irrigation canal and pump-house network serving 48 drought-prone agricultural villages.',
      financialYear: '2026-27',
      proposedAreaHa: '192.60',
      notifiedAreaHa: '164.00',
      acquiredAreaHa: '86.20',
      possessionAreaHa: '48.00',
      estimatedCostCr: '485.00',
      totalBudgetCr: '1620.00',
      startDate: '2025-07-01',
      targetCompletionDate: '2027-08-31',
      responsibleOfficer: 'Smt. Prerna Tiwari, IAS',
      currentStage: 'field_survey',
      status: 'delayed',
      priority: 'medium',
      riskCategory: 'high',
      riskScore: 67,
      isDelayed: true,
      delayDays: 41,
      centroidLat: '22.921000',
      centroidLng: '75.834000',
      stageIndex: 5,
    },
    {
      projectCode: 'BNX-2026-OD-008',
      name: 'Bhubaneswar–Paradip Coastal Freight & Port Link',
      category: 'Public Infrastructure',
      ministry: 'Ministry of Ports, Shipping & Waterways',
      implementingAgency: 'NHAI / Paradip Port Authority',
      stateCode: 'OD',
      stateName: 'Odisha',
      districtName: 'Khordha',
      taluka: 'Jatni',
      village: 'Tapanga-Pipili Corridor',
      description: 'Dedicated coastal logistics arterial link upgrading port evacuation capacity with cyclone-resilient embankments.',
      financialYear: '2026-27',
      proposedAreaHa: '238.00',
      notifiedAreaHa: '238.00',
      acquiredAreaHa: '198.50',
      possessionAreaHa: '162.00',
      estimatedCostCr: '810.00',
      totalBudgetCr: '2290.00',
      startDate: '2025-04-05',
      targetCompletionDate: '2027-05-15',
      responsibleOfficer: 'Shri Debashish Mohanty, IAS',
      currentStage: 'rehabilitation',
      status: 'active',
      priority: 'high',
      riskCategory: 'moderate',
      riskScore: 39,
      isDelayed: false,
      delayDays: 0,
      centroidLat: '20.194000',
      centroidLng: '85.721000',
      stageIndex: 12,
    },
  ];

  const insertedProjects: Array<typeof projects.$inferSelect & { stageIndex: number }> = [];
  for (const p of projectSeeds) {
    const lat = Number(p.centroidLat);
    const lng = Number(p.centroidLng);
    const [created] = await db
      .insert(projects)
      .values({
        projectCode: p.projectCode,
        name: p.name,
        category: p.category,
        ministry: p.ministry,
        implementingAgency: p.implementingAgency,
        stateCode: p.stateCode,
        stateName: p.stateName,
        districtName: p.districtName,
        taluka: p.taluka,
        village: p.village,
        description: p.description,
        financialYear: p.financialYear,
        proposedAreaHa: p.proposedAreaHa,
        notifiedAreaHa: p.notifiedAreaHa,
        acquiredAreaHa: p.acquiredAreaHa,
        possessionAreaHa: p.possessionAreaHa,
        estimatedCostCr: p.estimatedCostCr,
        totalBudgetCr: p.totalBudgetCr,
        startDate: p.startDate,
        targetCompletionDate: p.targetCompletionDate,
        responsibleOfficer: p.responsibleOfficer,
        currentStage: p.currentStage,
        status: p.status,
        priority: p.priority,
        riskCategory: p.riskCategory,
        riskScore: p.riskScore,
        isDelayed: p.isDelayed,
        delayDays: p.delayDays,
        centroidLat: p.centroidLat,
        centroidLng: p.centroidLng,
        boundaryGeoJson: makePolygon(lat, lng, 0.045, 0.06),
        isDemo: true,
      })
      .onConflictDoNothing()
      .returning();
    if (created) {
      insertedProjects.push({ ...created, stageIndex: p.stageIndex });
    }
  }

  if (insertedProjects.length === 0) return;

  // Insert 14 workflow stages per project (112 rows)
  const stageRows = [];
  for (const proj of insertedProjects) {
    for (const s of LIFECYCLE_STAGES) {
      let status: string = 'pending';
      if (s.order < proj.stageIndex) status = 'completed';
      else if (s.order === proj.stageIndex) status = proj.status === 'completed' ? 'completed' : 'in_progress';
      const monthOffset = Math.min(11, Math.floor((s.order - 1) * 0.8));
      const deadline = `2026-${String(monthOffset + 1).padStart(2, '0')}-${String(10 + (s.order % 15)).padStart(2, '0')}`;
      stageRows.push({
        projectId: proj.id,
        stageOrder: s.order,
        stageKey: s.key,
        stageLabel: s.label,
        status,
        assignedOfficer: proj.responsibleOfficer,
        assignedRole: s.role,
        startedAt: s.order <= proj.stageIndex ? '2026-01-15' : null,
        completedAt: status === 'completed' ? '2026-04-20' : null,
        deadlineDate: deadline,
        remarks:
          status === 'completed'
            ? `Verified and signed off under statutory checklist (${proj.projectCode}).`
            : status === 'in_progress'
              ? proj.isDelayed
                ? `Delayed by ${proj.delayDays} days pending district hearing and valuation clearance.`
                : 'Active execution within statutory SLA window.'
              : 'Scheduled upon prior stage completion.',
        approvedBy: status === 'completed' ? proj.responsibleOfficer : null,
      });
    }
  }
  await db.insert(workflowStages).values(stageRows);

  // Insert 50 synthetic landowners (completely fictional SIH demo identities)
  const firstNames = [
    'Rameshbhai', 'Savitaben', 'Mahesh', 'Sunita', 'Prakash', 'Rekha', 'Dinesh', 'Meena', 'Harish', 'Lakshmi',
    'Narayan', 'Kamala', 'Suresh', 'Geeta', 'Ashok', 'Pushpa', 'Mohan', 'Radha', 'Vijay', 'Anjali',
    'Kishore', 'Bhavna', 'Jagdish', 'Nirmala', 'Bharat', 'Usha', 'Ganesh', 'Shanta', 'Manoj', 'Padma',
    'Raghav', 'Sarla', 'Vinod', 'Kiran', 'Santosh', 'Asha', 'Deepak', 'Parvati', 'Arvind', 'Suman',
    'Nitin', 'Lata', 'Hemant', 'Jyoti', 'Girish', 'Sudha', 'Mukesh', 'Vimala', 'Shankar', 'Leela',
  ];
  const lastNames = [
    'Patel', 'Kulkarni', 'Yadav', 'Gowda', 'Nair', 'Sharma', 'Verma', 'Mohanty', 'Chaudhary', 'Desai',
    'Joshi', 'Reddy', 'Mehta', 'Rathore', 'Tiwari', 'Subramanian', 'Pawar', 'Solanki', 'Nayak', 'Chauhan',
  ];

  const ownerValues = firstNames.map((fn, idx) => {
    const proj = insertedProjects[idx % insertedProjects.length];
    const ln = lastNames[idx % lastNames.length];
    return {
      ownerCode: `OWN-DEMO-${String(idx + 1).padStart(4, '0')}`,
      fullName: `${fn} ${ln}`,
      relationName: `S/o / W/o ${lastNames[(idx + 7) % lastNames.length]} Family`,
      villageName: proj.village,
      districtName: proj.districtName,
      stateName: proj.stateName,
      contactMasked: `+91-98XXX-XX${String(100 + idx).slice(-3)}`,
      idRefMasked: `SYNTH-ID-${String(5000 + idx)}`,
      isDemo: true,
    };
  });
  const insertedOwners = await db.insert(landowners).values(ownerValues).returning();

  // Insert 100 synthetic land parcels across the 8 projects
  const classifications = ['Agricultural', 'Non-Agricultural', 'Government', 'Industrial', 'Agricultural'];
  const parcelValues = [];
  for (let i = 0; i < 100; i++) {
    const proj = insertedProjects[i % insertedProjects.length];
    const row = Math.floor(i / 8);
    const col = i % 4;
    const baseLat = Number(proj.centroidLat);
    const baseLng = Number(proj.centroidLng);
    // Intentional slight overlap on parcel indices 12 and 27 for GIS overlap demonstration
    const latOffset = i === 12 ? 0.002 : (row - 6) * 0.0065;
    const lngOffset = i === 12 ? 0.002 : (col - 1.5) * 0.0095;
    const pLat = baseLat + latOffset;
    const pLng = baseLng + lngOffset;

    const area = Number((1.4 + ((i * 37) % 52) * 0.12).toFixed(4));
    const proposed = Number((area * 0.88).toFixed(4));
    const verified = Number((proposed * (i % 7 === 0 ? 0.96 : 1.0)).toFixed(4));

    let acqStatus = 'notified';
    let compStatus = 'pending';
    let possStatus = 'not_taken';
    if (proj.stageIndex >= 13) {
      acqStatus = 'possession_taken';
      compStatus = 'disbursed';
      possStatus = 'handed_over';
    } else if (proj.stageIndex >= 11) {
      acqStatus = i % 3 === 0 ? 'acquired' : 'possession_taken';
      compStatus = i % 3 === 0 ? 'partially_paid' : 'disbursed';
      possStatus = i % 3 === 0 ? 'notice_issued' : 'taken';
    } else if (proj.stageIndex >= 9) {
      acqStatus = 'awarded';
      compStatus = 'assessed';
    } else if (proj.stageIndex >= 6) {
      acqStatus = 'notified';
    } else {
      acqStatus = 'surveyed';
    }

    parcelValues.push({
      parcelCode: `PCL-${proj.stateCode}-${String(i + 1).padStart(4, '0')}`,
      projectId: proj.id,
      stateName: proj.stateName,
      districtName: proj.districtName,
      villageName: proj.village,
      surveyNumber: `${100 + Math.floor(i * 3.5)}`,
      subdivisionNumber: String.fromCharCode(65 + (i % 4)),
      recordedAreaHa: area.toFixed(4),
      proposedAreaHa: proposed.toFixed(4),
      verifiedAreaHa: verified.toFixed(4),
      landClassification: classifications[i % classifications.length],
      acquisitionStatus: acqStatus,
      compensationStatus: compStatus,
      possessionStatus: possStatus,
      centroidLat: pLat.toFixed(6),
      centroidLng: pLng.toFixed(6),
      geometryGeoJson: makePolygon(pLat, pLng, 0.0028, 0.0038),
      hasOverlapFlag: i === 12 || i === 27 || i === 45,
      duplicateFlag: i === 27 || i === 61,
      verifiedBy: proj.stageIndex >= 5 ? 'Field Survey Unit' : null,
      verifiedAt: proj.stageIndex >= 5 ? '2026-03-18' : null,
      isDemo: true,
    });
  }
  const insertedParcels = await db.insert(landParcels).values(parcelValues).returning();

  // Map parcel ownership shares (some with co-sharers summing to 100%)
  const ownershipRows = [];
  for (let i = 0; i < insertedParcels.length; i++) {
    const parcel = insertedParcels[i];
    const primaryOwner = insertedOwners[i % insertedOwners.length];
    if (i % 4 === 0) {
      const coOwner = insertedOwners[(i + 13) % insertedOwners.length];
      ownershipRows.push({
        parcelId: parcel.id,
        landownerId: primaryOwner.id,
        sharePercent: '60.00',
        claimType: 'primary_holder',
        verificationStatus: 'verified',
      });
      ownershipRows.push({
        parcelId: parcel.id,
        landownerId: coOwner.id,
        sharePercent: '40.00',
        claimType: 'co_sharer',
        verificationStatus: i % 8 === 0 ? 'disputed' : 'verified',
      });
    } else {
      ownershipRows.push({
        parcelId: parcel.id,
        landownerId: primaryOwner.id,
        sharePercent: '100.00',
        claimType: 'primary_holder',
        verificationStatus: 'verified',
      });
    }
  }
  await db.insert(parcelOwnership).values(ownershipRows);

  // Statutory Notices
  const noticeValues = insertedProjects.flatMap((proj, idx) => [
    {
      noticeRef: `NTC-S11-${proj.stateCode}-2026-${String(idx + 1).padStart(3, '0')}`,
      projectId: proj.id,
      noticeType: 'Section 11 Preliminary',
      title: `Preliminary Acquisition Notification — ${proj.name}`,
      sectionRef: 'RFCTLARR Sec. 11(1)',
      issueDate: '2026-01-22',
      responseDeadline: '2026-03-23',
      publicationChannel: 'State Gazette & BHU-NEXA Portal',
      status: 'published',
      summary: `Preliminary notification covering ${proj.notifiedAreaHa} ha across ${proj.village}, ${proj.districtName}. Objections invited within 60 statutory days.`,
      affectedParcelCount: 12,
      isPublic: true,
      approvedBy: proj.responsibleOfficer,
    },
    ...(proj.stageIndex >= 8
      ? [
          {
            noticeRef: `NTC-S19-${proj.stateCode}-2026-${String(idx + 1).padStart(3, '0')}`,
            projectId: proj.id,
            noticeType: 'Section 19 Declaration',
            title: `Final Declaration & R&R Summary — ${proj.name}`,
            sectionRef: 'RFCTLARR Sec. 19(1)',
            issueDate: '2026-05-14',
            responseDeadline: '2026-07-15',
            publicationChannel: 'Official Gazette & Panchayat Noticeboard',
            status: 'published',
            summary: `Final declaration issued after public hearing disposal for ${proj.districtName} acquisition corridor.`,
            affectedParcelCount: 10,
            isPublic: true,
            approvedBy: proj.responsibleOfficer,
          },
        ]
      : []),
  ]);
  const insertedNotices = await db.insert(acquisitionNotices).values(noticeValues).returning();

  // Objections & Hearings
  const objectionRows = [
    {
      objectionRef: 'OBJ-2026-0001',
      projectId: insertedProjects[1].id,
      parcelId: insertedParcels[1].id,
      noticeId: insertedNotices[2]?.id ?? null,
      citizenName: insertedOwners[1].fullName,
      category: 'Valuation Objection',
      summary: 'Requesting revision of irrigated horticultural crop valuation multiplier along Khed alignment.',
      status: 'hearing_scheduled',
      hearingDate: '2026-12-22',
      hearingOfficer: 'Smt. Ananya Deshmukh, IAS',
      decisionSummary: 'Scheduled for District Collector hearing with Joint Valuation Report.',
    },
    {
      objectionRef: 'OBJ-2026-0002',
      projectId: insertedProjects[5].id,
      parcelId: insertedParcels[5].id,
      noticeId: insertedNotices[0]?.id ?? null,
      citizenName: insertedOwners[5].fullName,
      category: 'Boundary Dispute',
      summary: 'Subdivision boundary discrepancy of 0.08 ha between village tippan and digital survey overlay.',
      status: 'submitted',
      hearingDate: '2026-12-28',
      hearingOfficer: 'Shri Karthikeyan Subramanian, IAS',
      decisionSummary: 'Assigned for resurvey verification by Field Officer.',
    },
    {
      objectionRef: 'OBJ-2026-0003',
      projectId: insertedProjects[0].id,
      parcelId: insertedParcels[0].id,
      noticeId: insertedNotices[0]?.id ?? null,
      citizenName: insertedOwners[0].fullName,
      category: 'R&R Eligibility',
      summary: 'Clarification on adult son independent family unit entitlement under R&R schedule.',
      status: 'resolved',
      hearingDate: '2026-09-10',
      hearingOfficer: 'Dr. Vikramaditya Solanki, IAS',
      decisionSummary: 'Approved as eligible affected family unit; added to R&R register.',
    },
    {
      objectionRef: 'OBJ-2026-0004',
      projectId: insertedProjects[3].id,
      parcelId: insertedParcels[3].id,
      noticeId: insertedNotices[1]?.id ?? null,
      citizenName: insertedOwners[3].fullName,
      category: 'Public Purpose Query',
      summary: 'Requesting service road access underpass for severed agricultural holding.',
      status: 'heard',
      hearingDate: '2026-11-18',
      hearingOfficer: 'Smt. Kavitha Rao, IAS',
      decisionSummary: 'Forwarded to KIADB engineering wing for culvert realignment feasibility.',
    },
  ];
  await db.insert(objections).values(objectionRows);

  // Awards & Compensation Assessments
  const awardValues = insertedProjects
    .filter((p) => p.stageIndex >= 9)
    .map((proj, idx) => ({
      awardRef: `AWD-${proj.stateCode}-2026-${String(idx + 1).padStart(3, '0')}`,
      projectId: proj.id,
      title: `Land Acquisition Award — ${proj.village} (${proj.districtName})`,
      declaredDate: '2026-08-18',
      status: proj.stageIndex >= 13 ? 'disbursed' : 'declared',
      totalAwardedInr: String((Number(proj.estimatedCostCr) * 10000000 * 0.62).toFixed(2)),
      parcelCount: 12,
      approvedBy: proj.responsibleOfficer,
      ruleVersion: 'RFCTLARR-2013-V2.1',
      notes: 'Synthetic SIH demonstration award declared after verification of market rate and 100% solatium.',
    }));
  const insertedAwards = await db.insert(awards).values(awardValues).returning();

  const assessmentRows = [];
  for (let i = 0; i < 32; i++) {
    const parcel = insertedParcels[i];
    const proj = insertedProjects.find((p) => p.id === parcel.projectId)!;
    const owner = insertedOwners[i % insertedOwners.length];
    const award = insertedAwards.find((a) => a.projectId === proj.id) ?? null;
    const marketVal = Number((Number(parcel.verifiedAreaHa) * 4250000).toFixed(2));
    const mult = parcel.landClassification === 'Agricultural' ? 2.0 : 1.0;
    const assetVal = Number((285000 + (i % 5) * 95000).toFixed(2));
    const baseTotal = marketVal * mult + assetVal;
    const solatium = Number(baseTotal.toFixed(2));
    const total = Number((baseTotal + solatium).toFixed(2));
    const isPaid = proj.stageIndex >= 11 && i % 3 !== 0;
    const isPartial = proj.stageIndex >= 11 && i % 3 === 0;
    const disbursed = isPaid ? total : isPartial ? Number((total * 0.55).toFixed(2)) : 0;

    assessmentRows.push({
      assessmentRef: `CMP-2026-${String(i + 1).padStart(4, '0')}`,
      projectId: proj.id,
      parcelId: parcel.id,
      awardId: award?.id ?? null,
      ruleVersion: 'RFCTLARR-2013-V2.1',
      beneficiaryName: owner.fullName,
      ownershipSharePct: '100.00',
      marketValueInr: marketVal.toFixed(2),
      multiplier: mult.toFixed(2),
      assetValueInr: assetVal.toFixed(2),
      solatiumInr: solatium.toFixed(2),
      totalAssessedInr: total.toFixed(2),
      disbursedInr: disbursed.toFixed(2),
      paymentStatus: isPaid ? 'disbursed' : isPartial ? 'partially_disbursed' : 'approved',
      paymentRef: disbursed > 0 ? `PFMS-DEMO-${20260000 + i}` : null,
      paymentDate: disbursed > 0 ? '2026-10-14' : null,
      reconciliationStatus: isPaid ? 'matched' : 'unreconciled',
    });
  }
  await db.insert(compensationAssessments).values(assessmentRows);

  // 20 Affected & Displaced Families (R&R)
  const familyRows = [];
  for (let i = 0; i < 20; i++) {
    const proj = insertedProjects[i % insertedProjects.length];
    const parcel = insertedParcels[i];
    const owner = insertedOwners[i];
    const isDisplaced = i % 2 === 0;
    const totalBenefit = isDisplaced ? 1250000 : 550000;
    const pct = proj.stageIndex >= 13 ? 100 : proj.stageIndex >= 11 ? 75 : 35;
    familyRows.push({
      familyCode: `RR-FAM-${String(i + 1).padStart(4, '0')}`,
      projectId: proj.id,
      parcelId: parcel.id,
      headName: owner.fullName,
      districtName: proj.districtName,
      stateName: proj.stateName,
      membersCount: 3 + (i % 4),
      isDisplaced,
      eligibilityStatus: pct === 100 ? 'completed' : pct >= 70 ? 'benefits_assigned' : 'verified',
      resettlementSite: `${proj.districtName} Model R&R Colony Sector ${(i % 3) + 1}`,
      housingAssistanceStatus: isDisplaced ? (pct === 100 ? 'delivered' : 'in_progress') : 'not_applicable',
      livelihoodAssistanceStatus: pct >= 75 ? 'delivered' : 'sanctioned',
      employmentSupportStatus: i % 3 === 0 ? 'placed' : 'enrolled',
      totalBenefitInr: totalBenefit.toFixed(2),
      disbursedBenefitInr: ((totalBenefit * pct) / 100).toFixed(2),
      completionPercent: pct,
      isDemo: true,
    });
  }
  await db.insert(affectedFamilies).values(familyRows);

  // Documents repository
  const docRows = insertedProjects.flatMap((proj, idx) => [
    {
      docCode: `DOC-PRP-${String(idx + 1).padStart(3, '0')}`,
      projectId: proj.id,
      parcelId: insertedParcels[idx]?.id ?? null,
      title: `Detailed Land Acquisition Proposal — ${proj.projectCode}`,
      category: 'Project Proposal',
      fileName: `${proj.projectCode}_proposal_v2.pdf`,
      mimeType: 'application/pdf',
      fileSizeBytes: 1843200 + idx * 92160,
      version: 2,
      approvalStatus: 'approved',
      isPublic: true,
      verificationHash: `sha256:bnx-demo-${proj.stateCode.toLowerCase()}-${1000 + idx}`,
      uploadedBy: proj.implementingAgency,
      retentionYears: 20,
      contentSummary: `Official proposal packet including alignment corridor GeoJSON, land schedule (${proj.proposedAreaHa} ha), and budget sanction of Rs. ${proj.totalBudgetCr} Cr.`,
    },
    {
      docCode: `DOC-NTC-${String(idx + 1).padStart(3, '0')}`,
      projectId: proj.id,
      parcelId: null,
      title: `Gazette Preliminary Notification Copy — ${proj.districtName}`,
      category: 'Legal Notice',
      fileName: `${proj.projectCode}_sec11_gazette.pdf`,
      mimeType: 'application/pdf',
      fileSizeBytes: 642048,
      version: 1,
      approvalStatus: 'approved',
      isPublic: true,
      verificationHash: `sha256:bnx-ntc-${proj.stateCode.toLowerCase()}-${2000 + idx}`,
      uploadedBy: proj.responsibleOfficer,
      retentionYears: 30,
      contentSummary: `Published Section 11 statutory notice for ${proj.name} with survey schedule and public objection window.`,
    },
  ]);
  await db.insert(documents).values(docRows);

  // Field Inspections
  const inspectionRows = insertedProjects.map((proj, idx) => ({
    idempotencyKey: `SEED-INSP-${proj.projectCode}`,
    projectId: proj.id,
    parcelId: insertedParcels[idx]?.id ?? null,
    officerName: `Field Officer Unit ${idx + 1} (${proj.districtName})`,
    gpsLat: proj.centroidLat,
    gpsLng: proj.centroidLng,
    accuracyMeters: '3.40',
    boundaryVerified: idx !== 1 && idx !== 5,
    encroachmentObserved: idx === 5,
    cropStructureNotes:
      idx === 5
        ? 'Temporary warehouse shed noticed near north-east pillar; flagged for district collector verification.'
        : 'All 4 boundary pillars geo-tagged via GNSS; seasonal agricultural standing crop documented.',
    verificationStatus: idx === 5 ? 'flagged' : 'verified',
    evidenceCount: 3 + (idx % 3),
    syncedFromOffline: idx % 2 === 0,
    inspectedAt: '2026-11-28',
  }));
  await db.insert(fieldInspections).values(inspectionRows);

  // Grievances
  const grievanceRows = [
    {
      ticketRef: 'GRV-2026-1001',
      projectId: insertedProjects[1].id,
      parcelId: insertedParcels[1].id,
      complainantName: insertedOwners[1].fullName,
      category: 'Compensation Delay',
      priority: 'high',
      status: 'under_review',
      assignedOfficer: 'Finance Disbursement Desk — Pune',
      subject: 'Pending disbursement of second installment after award declaration',
      description: 'Award declared in August 2026; 45% balance installment awaiting PFMS reconciliation sign-off.',
      resolutionDeadline: '2026-12-20',
      escalated: true,
    },
    {
      ticketRef: 'GRV-2026-1002',
      projectId: insertedProjects[5].id,
      parcelId: insertedParcels[12].id,
      complainantName: insertedOwners[12].fullName,
      category: 'Incorrect Land Records',
      priority: 'critical',
      status: 'assigned',
      assignedOfficer: 'District Land Records Officer — Kanchipuram',
      subject: 'Spatial overlap flagged between Survey 142/A and adjacent parcel',
      description: 'Parcel boundary overlaps 0.06 ha with neighbouring subdivision in GIS layer; requesting joint field measurement.',
      resolutionDeadline: '2026-12-18',
      escalated: true,
    },
    {
      ticketRef: 'GRV-2026-1003',
      projectId: insertedProjects[0].id,
      parcelId: insertedParcels[0].id,
      complainantName: insertedOwners[0].fullName,
      category: 'Rehabilitation Concerns',
      priority: 'medium',
      status: 'resolved',
      assignedOfficer: 'R&R Nodal Officer — Ahmedabad',
      subject: 'Allotment letter for residential plot at Dholera Model R&R Colony',
      description: 'Requested confirmed plot allotment certificate under housing assistance package.',
      resolutionDeadline: '2026-11-30',
      resolutionNotes: 'Allotment letter issued and digitally uploaded to citizen dossier.',
      escalated: false,
    },
    {
      ticketRef: 'GRV-2026-1004',
      projectId: insertedProjects[6].id,
      parcelId: insertedParcels[6].id,
      complainantName: insertedOwners[6].fullName,
      category: 'Survey Concerns',
      priority: 'medium',
      status: 'open',
      assignedOfficer: 'Indore Field Survey Unit',
      subject: 'Standing tube-well and drip irrigation assets omitted in preliminary sheet',
      description: 'Asset inventory during preliminary survey missed existing 200ft borewell pump; requesting addendum.',
      resolutionDeadline: '2026-12-26',
      escalated: false,
    },
  ];
  await db.insert(grievances).values(grievanceRows);

  // Notifications
  await db.insert(notifications).values([
    {
      roleScope: 'all',
      title: 'Statutory Hearing Deadline Approaching (Pune–Nashik Rail)',
      message: 'Section 15 objection hearing schedule for Khed taluka closes in 8 days. 3 objections pending officer orders.',
      category: 'deadline',
      severity: 'critical',
      isRead: false,
      actionUrl: '/app/objections',
    },
    {
      roleScope: 'all',
      title: 'GIS Overlap Detected on 3 Parcels',
      message: 'Automated Turf.js spatial integrity check flagged boundary intersections on PCL-GJ-0013, PCL-KA-0028, and PCL-TN-0046.',
      category: 'field',
      severity: 'warning',
      isRead: false,
      actionUrl: '/app/gis',
    },
    {
      roleScope: 'all',
      title: 'Thar Solar Corridor Reached Project Closure',
      message: 'All 640.00 ha handed over with 100% compensation reconciliation and R&R milestone sign-off.',
      category: 'workflow',
      severity: 'success',
      isRead: false,
      actionUrl: '/app/projects',
    },
    {
      roleScope: 'all',
      title: 'Compensation Reconciliation Batch Ready',
      message: '14 assessed compensation records across Ahmedabad and Noida corridors are queued for PFMS disbursement verification.',
      category: 'compensation',
      severity: 'info',
      isRead: false,
      actionUrl: '/app/compensation',
    },
  ]);

  // Sandbox Government API Integration Adapters (explicitly labelled sandbox)
  await db
    .insert(integrationAdapters)
    .values([
      {
        adapterKey: 'dilrmp-land-records',
        name: 'DILRMP / State RoR Land Records Adapter',
        category: 'Land Records',
        mode: 'sandbox',
        endpointLabel: 'Sandbox Adapter (Synthetic RoR Mirror)',
        status: 'healthy',
        syncedRecords: 100,
        configNotes: 'Simulated RoR/Khatauni metadata sync for SIH demonstration. Configure authorized state API credentials for production.',
      },
      {
        adapterKey: 'bhu-naksha-cadastral',
        name: 'Cadastral GeoJSON / Bhu-Naksha Connector',
        category: 'Cadastral GIS',
        mode: 'sandbox',
        endpointLabel: 'Sandbox Adapter (GeoJSON/WMS Compliant)',
        status: 'healthy',
        syncedRecords: 100,
        configNotes: 'Supports OGC GeoJSON/KML import and WGS84 geodesic validation. Official state cadastral endpoints require NIC authorization.',
      },
      {
        adapterKey: 'pfms-dbt-finance',
        name: 'PFMS / DBT Compensation Disbursement Bridge',
        category: 'Financial PFMS',
        mode: 'sandbox',
        endpointLabel: 'Sandbox Reconciliation Ledger (No Live Transfers)',
        status: 'healthy',
        syncedRecords: 32,
        configNotes: 'Strict read/reconciliation sandbox. Actual bank transfers are disabled until authorized treasury credentials are configured.',
      },
      {
        adapterKey: 'pm-gati-shakti-pmg',
        name: 'Infrastructure Corridor Monitoring (PMG) Sync',
        category: 'Infrastructure PMG',
        mode: 'sandbox',
        endpointLabel: 'Sandbox Milestone Feed',
        status: 'healthy',
        syncedRecords: 8,
        configNotes: 'Exchanges milestone timelines and bottleneck flags with national infrastructure tracking portals.',
      },
      {
        adapterKey: 'digilocker-doc-verify',
        name: 'Public Document QR & Hash Verification',
        category: 'Document Verification',
        mode: 'sandbox',
        endpointLabel: 'Local Cryptographic SHA-256 Registry',
        status: 'healthy',
        syncedRecords: 16,
        configNotes: 'Verifies approved public notices and proposals via QR verification codes without exposing confidential files.',
      },
      {
        adapterKey: 'gov-notify-gateway',
        name: 'SMS / Email Statutory Alert Gateway',
        category: 'Notification Gateway',
        mode: 'sandbox',
        endpointLabel: 'Sandbox Delivery Log (Configure EMAIL_API_KEY / SMS_API_KEY)',
        status: 'healthy',
        syncedRecords: 24,
        configNotes: 'Logs in-app alerts immediately; external SMS/Email delivery activates when gateway secrets are configured.',
      },
    ])
    .onConflictDoNothing();

  // Initial append-only audit log entry
  await db.insert(auditLogs).values({
    actorUid: 'system-seed',
    actorEmail: 'system@bhu-nexa.demo',
    actorRole: 'national_super_admin',
    action: 'SEED_DEMO_DATASET',
    entityType: 'system',
    entityId: 'SIH26016-DEMO-V1',
    summary: 'Initialized SIH 2026 synthetic demonstration dataset (8 projects, 100 parcels, 50 landowners, 20 R&R families).',
    metadataJson: { projects: insertedProjects.length, parcels: insertedParcels.length, isDemo: true },
  });

  console.log('BHU-NEXA SIH 2026 Demonstration Dataset seeded successfully.');
}
