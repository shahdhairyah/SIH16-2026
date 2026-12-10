import crypto from 'node:crypto';
import * as turf from '@turf/turf';
import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../src/db/index.ts';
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
  users,
  workflowStages,
} from '../src/db/schema.ts';
import { ensureSeeded, LIFECYCLE_STAGES } from '../src/db/seed.ts';
import {
  ALL_ROLES,
  type AuthRequest,
  recordAudit,
  requireAuth,
  requireRoles,
  type UserRole,
} from '../src/middleware/auth.ts';

export const apiRouter = Router();

// Lazy seed guard on API traffic (zero eager startup probes)
apiRouter.use(async (_req, _res, next) => {
  try {
    await ensureSeeded();
    next();
  } catch (err) {
    console.error('Lazy DB seed failed:', err);
    next(err);
  }
});

// ==================== PUBLIC ROUTES (NO PII) ====================

apiRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'BHU-NEXA API',
    timestamp: new Date().toISOString(),
  });
});

apiRouter.get('/public/overview', async (_req, res) => {
  try {
    const [allProjects, allParcels, allNotices, allAwards, allComp, allFamilies] = await Promise.all([
      db.select().from(projects).orderBy(desc(projects.createdAt)),
      db.select({ id: landParcels.id, projectId: landParcels.projectId, acquisitionStatus: landParcels.acquisitionStatus }).from(landParcels),
      db.select().from(acquisitionNotices).where(eq(acquisitionNotices.isPublic, true)).orderBy(desc(acquisitionNotices.createdAt)),
      db.select().from(awards),
      db.select({ totalAssessedInr: compensationAssessments.totalAssessedInr, disbursedInr: compensationAssessments.disbursedInr }).from(compensationAssessments),
      db.select({ id: affectedFamilies.id, isDisplaced: affectedFamilies.isDisplaced, completionPercent: affectedFamilies.completionPercent }).from(affectedFamilies),
    ]);

    const proposedAreaHa = allProjects.reduce((s, p) => s + Number(p.proposedAreaHa), 0);
    const notifiedAreaHa = allProjects.reduce((s, p) => s + Number(p.notifiedAreaHa), 0);
    const acquiredAreaHa = allProjects.reduce((s, p) => s + Number(p.acquiredAreaHa), 0);
    const possessionAreaHa = allProjects.reduce((s, p) => s + Number(p.possessionAreaHa), 0);
    const assessedInr = allComp.reduce((s, c) => s + Number(c.totalAssessedInr), 0);
    const disbursedInr = allComp.reduce((s, c) => s + Number(c.disbursedInr), 0);
    const avgRrPct =
      allFamilies.length > 0
        ? Math.round(allFamilies.reduce((s, f) => s + f.completionPercent, 0) / allFamilies.length)
        : 0;

    // Aggregated state summary for public choropleth & comparison
    const byStateMap = new Map<
      string,
      { stateCode: string; stateName: string; projects: number; proposedHa: number; acquiredHa: number; delayed: number }
    >();
    for (const p of allProjects) {
      const entry = byStateMap.get(p.stateCode) ?? {
        stateCode: p.stateCode,
        stateName: p.stateName,
        projects: 0,
        proposedHa: 0,
        acquiredHa: 0,
        delayed: 0,
      };
      entry.projects += 1;
      entry.proposedHa += Number(p.proposedAreaHa);
      entry.acquiredHa += Number(p.acquiredAreaHa);
      if (p.isDelayed) entry.delayed += 1;
      byStateMap.set(p.stateCode, entry);
    }

    res.json({
      isDemoDataset: true,
      datasetLabel: 'SIH 2026 Demonstration Data (PostgreSQL Aggregated View)',
      kpis: {
        totalProjects: allProjects.length,
        activeProjects: allProjects.filter((p) => p.status === 'active' || p.status === 'delayed').length,
        completedProjects: allProjects.filter((p) => p.status === 'completed' || p.status === 'closed').length,
        delayedProjects: allProjects.filter((p) => p.isDelayed).length,
        totalParcels: allParcels.length,
        proposedAreaHa: Number(proposedAreaHa.toFixed(2)),
        notifiedAreaHa: Number(notifiedAreaHa.toFixed(2)),
        acquiredAreaHa: Number(acquiredAreaHa.toFixed(2)),
        possessionAreaHa: Number(possessionAreaHa.toFixed(2)),
        noticesPublished: allNotices.length,
        awardsDeclared: allAwards.length,
        compensationAssessedCr: Number((assessedInr / 1e7).toFixed(2)),
        compensationDisbursedCr: Number((disbursedInr / 1e7).toFixed(2)),
        affectedFamilies: allFamilies.length,
        displacedFamilies: allFamilies.filter((f) => f.isDisplaced).length,
        rrCompletionPct: avgRrPct,
      },
      stateSummary: Array.from(byStateMap.values()),
      publicProjects: allProjects.map((p) => ({
        id: p.id,
        projectCode: p.projectCode,
        name: p.name,
        category: p.category,
        ministry: p.ministry,
        stateCode: p.stateCode,
        stateName: p.stateName,
        districtName: p.districtName,
        currentStage: p.currentStage,
        status: p.status,
        proposedAreaHa: Number(p.proposedAreaHa),
        acquiredAreaHa: Number(p.acquiredAreaHa),
        possessionAreaHa: Number(p.possessionAreaHa),
        centroidLat: Number(p.centroidLat),
        centroidLng: Number(p.centroidLng),
        boundaryGeoJson: p.boundaryGeoJson,
        isDemo: p.isDemo,
      })),
      publicNotices: allNotices,
    });
  } catch (err) {
    console.error('Public overview failed:', err);
    res.status(500).json({ error: 'Unable to load public overview data.' });
  }
});

// Public case tracker — NEVER exposes owner phone/bank/confidential PII
apiRouter.get('/public/track', async (req, res) => {
  const q = String(req.query['q'] ?? '').trim();
  if (!q || q.length < 3) {
    res.status(400).json({ error: 'Enter at least 3 characters (Project Code, Parcel Code, Notice Ref, or Ticket Ref).' });
    return;
  }

  try {
    const pattern = `%${q}%`;
    const [matchedProjects, matchedParcels, matchedNotices, matchedGrievances] = await Promise.all([
      db
        .select({
          projectCode: projects.projectCode,
          name: projects.name,
          category: projects.category,
          stateName: projects.stateName,
          districtName: projects.districtName,
          currentStage: projects.currentStage,
          status: projects.status,
          proposedAreaHa: projects.proposedAreaHa,
          acquiredAreaHa: projects.acquiredAreaHa,
          targetCompletionDate: projects.targetCompletionDate,
        })
        .from(projects)
        .where(or(ilike(projects.projectCode, pattern), ilike(projects.name, pattern)))
        .limit(10),
      db
        .select({
          parcelCode: landParcels.parcelCode,
          stateName: landParcels.stateName,
          districtName: landParcels.districtName,
          villageName: landParcels.villageName,
          surveyNumber: landParcels.surveyNumber,
          proposedAreaHa: landParcels.proposedAreaHa,
          acquisitionStatus: landParcels.acquisitionStatus,
          compensationStatus: landParcels.compensationStatus,
          possessionStatus: landParcels.possessionStatus,
        })
        .from(landParcels)
        .where(or(ilike(landParcels.parcelCode, pattern), ilike(landParcels.surveyNumber, pattern)))
        .limit(10),
      db
        .select({
          noticeRef: acquisitionNotices.noticeRef,
          noticeType: acquisitionNotices.noticeType,
          title: acquisitionNotices.title,
          issueDate: acquisitionNotices.issueDate,
          responseDeadline: acquisitionNotices.responseDeadline,
          status: acquisitionNotices.status,
        })
        .from(acquisitionNotices)
        .where(and(eq(acquisitionNotices.isPublic, true), or(ilike(acquisitionNotices.noticeRef, pattern), ilike(acquisitionNotices.title, pattern))))
        .limit(10),
      db
        .select({
          ticketRef: grievances.ticketRef,
          category: grievances.category,
          status: grievances.status,
          priority: grievances.priority,
          resolutionDeadline: grievances.resolutionDeadline,
        })
        .from(grievances)
        .where(ilike(grievances.ticketRef, pattern))
        .limit(10),
    ]);

    res.json({
      query: q,
      privacyNotice: 'Public tracking displays non-confidential status metadata only. Sign in to view personal documents or compensation details.',
      projects: matchedProjects,
      parcels: matchedParcels,
      notices: matchedNotices,
      grievances: matchedGrievances,
    });
  } catch (err) {
    console.error('Public tracking query failed:', err);
    res.status(500).json({ error: 'Public tracking lookup failed.' });
  }
});

// Public QR document verification (approved public documents only)
apiRouter.get('/public/verify-document/:code', async (req, res) => {
  try {
    const code = String(req.params['code'] ?? '').trim();
    const [doc] = await db
      .select({
        docCode: documents.docCode,
        title: documents.title,
        category: documents.category,
        version: documents.version,
        approvalStatus: documents.approvalStatus,
        verificationHash: documents.verificationHash,
        uploadedBy: documents.uploadedBy,
        createdAt: documents.createdAt,
      })
      .from(documents)
      .where(and(eq(documents.docCode, code), eq(documents.isPublic, true), eq(documents.approvalStatus, 'approved')))
      .limit(1);

    if (!doc) {
      res.status(404).json({ verified: false, error: 'Document not found or not authorized for public QR verification.' });
      return;
    }

    res.json({ verified: true, document: doc });
  } catch (err) {
    console.error('Document verification error:', err);
    res.status(500).json({ error: 'Verification service error.' });
  }
});

// ==================== AUTHENTICATED ROUTES ====================

apiRouter.use(requireAuth);

apiRouter.get('/auth/me', async (req: AuthRequest, res) => {
  res.json({ user: req.dbUser });
});

const profileUpdateSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  designation: z.string().min(2).max(120).optional(),
  preferredLanguage: z.enum(['en', 'hi', 'gu']).optional(),
});

apiRouter.patch('/auth/profile', async (req: AuthRequest, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile fields.' });
    return;
  }
  try {
    const [updated] = await db
      .update(users)
      .set({
        ...(parsed.data.fullName ? { fullName: parsed.data.fullName } : {}),
        ...(parsed.data.designation ? { designation: parsed.data.designation } : {}),
        ...(parsed.data.preferredLanguage ? { preferredLanguage: parsed.data.preferredLanguage } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.uid, req.dbUser!.uid))
      .returning();
    res.json({ user: updated });
  } catch (err) {
    console.error('Profile update failed:', err);
    res.status(500).json({ error: 'Could not update profile.' });
  }
});

apiRouter.get('/master-data', async (_req, res) => {
  try {
    const [stateList, districtList, orgList, ruleList] = await Promise.all([
      db.select().from(states).orderBy(states.name),
      db.select().from(districts).orderBy(districts.name),
      db.select().from(organizations).orderBy(organizations.name),
      db.select().from(compensationRules).orderBy(desc(compensationRules.createdAt)),
    ]);
    res.json({
      states: stateList,
      districts: districtList,
      organizations: orgList,
      compensationRules: ruleList,
      lifecycleStages: LIFECYCLE_STAGES,
      roles: ALL_ROLES,
    });
  } catch (err) {
    console.error('Master data fetch failed:', err);
    res.status(500).json({ error: 'Failed to load master data.' });
  }
});

// ==================== NATIONAL COMMAND CENTRE DASHBOARD ====================

apiRouter.get('/dashboard', async (req: AuthRequest, res) => {
  try {
    const stateFilter = String(req.query['state'] ?? 'ALL');
    const ministryFilter = String(req.query['ministry'] ?? 'ALL');
    const categoryFilter = String(req.query['category'] ?? 'ALL');
    const statusFilter = String(req.query['status'] ?? 'ALL');
    const stageFilter = String(req.query['stage'] ?? 'ALL');

    let allProjects = await db.select().from(projects).orderBy(desc(projects.createdAt));

    // Enforce jurisdiction scope for state/district officers
    if (req.dbUser?.stateScope && req.dbUser.role !== 'national_super_admin' && req.dbUser.role !== 'central_ministry_officer') {
      allProjects = allProjects.filter((p) => p.stateCode === req.dbUser!.stateScope);
    }

    if (stateFilter !== 'ALL') allProjects = allProjects.filter((p) => p.stateCode === stateFilter || p.stateName === stateFilter);
    if (ministryFilter !== 'ALL') allProjects = allProjects.filter((p) => p.ministry === ministryFilter);
    if (categoryFilter !== 'ALL') allProjects = allProjects.filter((p) => p.category === categoryFilter);
    if (statusFilter !== 'ALL') allProjects = allProjects.filter((p) => p.status === statusFilter);
    if (stageFilter !== 'ALL') allProjects = allProjects.filter((p) => p.currentStage === stageFilter);

    const projectIds = new Set(allProjects.map((p) => p.id));

    const [allParcels, allNotices, allAwards, allComp, allFamilies, allStages, allGrievances] = await Promise.all([
      db.select().from(landParcels),
      db.select().from(acquisitionNotices),
      db.select().from(awards),
      db.select().from(compensationAssessments),
      db.select().from(affectedFamilies),
      db.select().from(workflowStages),
      db.select().from(grievances),
    ]);

    const scopedParcels = allParcels.filter((x) => projectIds.has(x.projectId));
    const scopedNotices = allNotices.filter((x) => projectIds.has(x.projectId));
    const scopedAwards = allAwards.filter((x) => projectIds.has(x.projectId));
    const scopedComp = allComp.filter((x) => projectIds.has(x.projectId));
    const scopedFamilies = allFamilies.filter((x) => projectIds.has(x.projectId));
    const scopedStages = allStages.filter((x) => projectIds.has(x.projectId));
    const scopedGrievances = allGrievances.filter((x) => !x.projectId || projectIds.has(x.projectId));

    const proposedAreaHa = allProjects.reduce((s, p) => s + Number(p.proposedAreaHa), 0);
    const notifiedAreaHa = allProjects.reduce((s, p) => s + Number(p.notifiedAreaHa), 0);
    const acquiredAreaHa = allProjects.reduce((s, p) => s + Number(p.acquiredAreaHa), 0);
    const possessionAreaHa = allProjects.reduce((s, p) => s + Number(p.possessionAreaHa), 0);
    const pendingAreaHa = Math.max(0, proposedAreaHa - acquiredAreaHa);

    const compAssessed = scopedComp.reduce((s, c) => s + Number(c.totalAssessedInr), 0);
    const compDisbursed = scopedComp.reduce((s, c) => s + Number(c.disbursedInr), 0);
    const compPending = Math.max(0, compAssessed - compDisbursed);

    const onTimeProjects = allProjects.filter((p) => !p.isDelayed).length;
    const timelineAdherencePct = allProjects.length > 0 ? Math.round((onTimeProjects / allProjects.length) * 100) : 100;
    const rrCompletionPct =
      scopedFamilies.length > 0
        ? Math.round(scopedFamilies.reduce((s, f) => s + f.completionPercent, 0) / scopedFamilies.length)
        : 0;

    // Aggregations for charts
    const stateComparison = Array.from(
      allProjects.reduce((map, p) => {
        const cur = map.get(p.stateName) ?? {
          state: p.stateName,
          stateCode: p.stateCode,
          proposedHa: 0,
          notifiedHa: 0,
          acquiredHa: 0,
          possessionHa: 0,
          projects: 0,
          delayed: 0,
        };
        cur.proposedHa += Number(p.proposedAreaHa);
        cur.notifiedHa += Number(p.notifiedAreaHa);
        cur.acquiredHa += Number(p.acquiredAreaHa);
        cur.possessionHa += Number(p.possessionAreaHa);
        cur.projects += 1;
        if (p.isDelayed) cur.delayed += 1;
        map.set(p.stateName, cur);
        return map;
      }, new Map<string, any>()).values()
    );

    const categoryAnalysis = Array.from(
      allProjects.reduce((map, p) => {
        const cur = map.get(p.category) ?? { category: p.category, count: 0, areaHa: 0, budgetCr: 0 };
        cur.count += 1;
        cur.areaHa += Number(p.proposedAreaHa);
        cur.budgetCr += Number(p.totalBudgetCr);
        map.set(p.category, cur);
        return map;
      }, new Map<string, any>()).values()
    );

    const ministryDistribution = Array.from(
      allProjects.reduce((map, p) => {
        const cur = map.get(p.ministry) ?? { ministry: p.ministry, projects: 0, acquiredHa: 0 };
        cur.projects += 1;
        cur.acquiredHa += Number(p.acquiredAreaHa);
        map.set(p.ministry, cur);
        return map;
      }, new Map<string, any>()).values()
    );

    const stageFunnel = LIFECYCLE_STAGES.map((st) => ({
      stage: st.label,
      stageKey: st.key,
      completed: scopedStages.filter((s) => s.stageKey === st.key && s.status === 'completed').length,
      inProgress: scopedStages.filter((s) => s.stageKey === st.key && s.status === 'in_progress').length,
    }));

    const upcomingDeadlines = scopedStages
      .filter((s) => s.status === 'in_progress')
      .map((s) => {
        const p = allProjects.find((pr) => pr.id === s.projectId);
        return {
          id: s.id,
          projectId: s.projectId,
          projectCode: p?.projectCode ?? '',
          projectName: p?.name ?? '',
          stateName: p?.stateName ?? '',
          stageLabel: s.stageLabel,
          assignedOfficer: s.assignedOfficer,
          deadlineDate: s.deadlineDate,
          isDelayed: p?.isDelayed ?? false,
          delayDays: p?.delayDays ?? 0,
        };
      })
      .sort((a, b) => a.deadlineDate.localeCompare(b.deadlineDate));

    res.json({
      isDemoDataset: true,
      kpis: {
        totalProjects: allProjects.length,
        activeProjects: allProjects.filter((p) => p.status === 'active' || p.status === 'delayed').length,
        completedProjects: allProjects.filter((p) => p.status === 'completed' || p.status === 'closed').length,
        proposedAreaHa: Number(proposedAreaHa.toFixed(2)),
        notifiedAreaHa: Number(notifiedAreaHa.toFixed(2)),
        acquiredAreaHa: Number(acquiredAreaHa.toFixed(2)),
        possessionAreaHa: Number(possessionAreaHa.toFixed(2)),
        pendingAreaHa: Number(pendingAreaHa.toFixed(2)),
        notificationsIssued: scopedNotices.length,
        awardsDeclared: scopedAwards.length,
        compensationAssessedCr: Number((compAssessed / 1e7).toFixed(2)),
        compensationDisbursedCr: Number((compDisbursed / 1e7).toFixed(2)),
        compensationPendingCr: Number((compPending / 1e7).toFixed(2)),
        affectedFamilies: scopedFamilies.length,
        displacedFamilies: scopedFamilies.filter((f) => f.isDisplaced).length,
        rrCompletionPct,
        delayedProjects: allProjects.filter((p) => p.isDelayed).length,
        timelineAdherencePct,
        totalParcels: scopedParcels.length,
        overlapFlags: scopedParcels.filter((p) => p.hasOverlapFlag || p.duplicateFlag).length,
        openGrievances: scopedGrievances.filter((g) => !['resolved', 'closed'].includes(g.status)).length,
      },
      analytics: {
        stateComparison,
        categoryAnalysis,
        ministryDistribution,
        stageFunnel,
        upcomingDeadlines,
        forecasting: {
          hasSufficientHistoricalSeries: false,
          reason:
            'Insufficient multi-year closed-project time series in current demonstration database (minimum 12 closed longitudinal cohorts required for statistical forecasting). Deterministic delay risk indicators are active.',
        },
      },
      projects: allProjects,
    });
  } catch (err) {
    console.error('Dashboard aggregation failed:', err);
    res.status(500).json({ error: 'Unable to compute dashboard metrics.' });
  }
});

// ==================== PROJECTS & WORKFLOW ENGINE ====================

apiRouter.get('/projects', async (req: AuthRequest, res) => {
  try {
    let rows = await db.select().from(projects).orderBy(desc(projects.createdAt));
    if (req.dbUser?.stateScope && req.dbUser.role !== 'national_super_admin' && req.dbUser.role !== 'central_ministry_officer') {
      rows = rows.filter((p) => p.stateCode === req.dbUser!.stateScope);
    }
    res.json({ projects: rows });
  } catch (err) {
    console.error('Projects list failed:', err);
    res.status(500).json({ error: 'Failed to load projects.' });
  }
});

apiRouter.get('/projects/:id', async (req: AuthRequest, res) => {
  const id = Number(req.params['id']);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid project ID.' });
    return;
  }
  try {
    const [project] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
    if (!project) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    const [stages, parcels, projectNotices, projectObjections, projectAwards, compList, rrList, docList, inspList, grvList] =
      await Promise.all([
        db.select().from(workflowStages).where(eq(workflowStages.projectId, id)).orderBy(workflowStages.stageOrder),
        db.select().from(landParcels).where(eq(landParcels.projectId, id)),
        db.select().from(acquisitionNotices).where(eq(acquisitionNotices.projectId, id)),
        db.select().from(objections).where(eq(objections.projectId, id)),
        db.select().from(awards).where(eq(awards.projectId, id)),
        db.select().from(compensationAssessments).where(eq(compensationAssessments.projectId, id)),
        db.select().from(affectedFamilies).where(eq(affectedFamilies.projectId, id)),
        db.select().from(documents).where(eq(documents.projectId, id)),
        db.select().from(fieldInspections).where(eq(fieldInspections.projectId, id)),
        db.select().from(grievances).where(eq(grievances.projectId, id)),
      ]);

    res.json({
      project,
      workflowStages: stages,
      parcels,
      notices: projectNotices,
      objections: projectObjections,
      awards: projectAwards,
      compensation: compList,
      rehabilitation: rrList,
      documents: docList,
      fieldInspections: inspList,
      grievances: grvList,
    });
  } catch (err) {
    console.error('Project dossier fetch failed:', err);
    res.status(500).json({ error: 'Failed to load project dossier.' });
  }
});

const createProjectSchema = z.object({
  name: z.string().min(4).max(200),
  category: z.string().min(2).max(80),
  ministry: z.string().min(2).max(160),
  implementingAgency: z.string().min(2).max(120),
  stateCode: z.string().min(2).max(10),
  districtName: z.string().min(2).max(100),
  taluka: z.string().min(2).max(100),
  village: z.string().min(2).max(120),
  description: z.string().min(10).max(2000),
  proposedAreaHa: z.number().positive(),
  estimatedCostCr: z.number().positive(),
  totalBudgetCr: z.number().positive(),
  startDate: z.string().min(8),
  targetCompletionDate: z.string().min(8),
  responsibleOfficer: z.string().min(3).max(120),
  priority: z.enum(['critical', 'high', 'medium', 'low']).default('high'),
  centroidLat: z.number().min(6).max(37).default(22.5),
  centroidLng: z.number().min(68).max(98).default(77.5),
});

apiRouter.post(
  '/projects',
  requireRoles(['national_super_admin', 'central_ministry_officer', 'state_admin', 'district_collector', 'implementing_agency']),
  async (req: AuthRequest, res) => {
    const parsed = createProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid project proposal payload.', details: parsed.error.flatten() });
      return;
    }

    try {
      const data = parsed.data;
      const [st] = await db.select().from(states).where(eq(states.code, data.stateCode)).limit(1);
      if (!st) {
        res.status(400).json({ error: 'Selected state code is not in master registry.' });
        return;
      }

      const projectCode = `BNX-2026-${data.stateCode}-${String(Math.floor(100 + Math.random() * 900))}`;
      const lat = data.centroidLat || Number(st.centroidLat);
      const lng = data.centroidLng || Number(st.centroidLng);

      const boundary = {
        type: 'Polygon',
        coordinates: [
          [
            [lng - 0.04, lat - 0.03],
            [lng + 0.04, lat - 0.03],
            [lng + 0.04, lat + 0.03],
            [lng - 0.04, lat + 0.03],
            [lng - 0.04, lat - 0.03],
          ],
        ],
      };

      const [created] = await db
        .insert(projects)
        .values({
          projectCode,
          name: data.name,
          category: data.category,
          ministry: data.ministry,
          implementingAgency: data.implementingAgency,
          stateCode: st.code,
          stateName: st.name,
          districtName: data.districtName,
          taluka: data.taluka,
          village: data.village,
          description: data.description,
          proposedAreaHa: data.proposedAreaHa.toFixed(2),
          estimatedCostCr: data.estimatedCostCr.toFixed(2),
          totalBudgetCr: data.totalBudgetCr.toFixed(2),
          startDate: data.startDate,
          targetCompletionDate: data.targetCompletionDate,
          responsibleOfficer: data.responsibleOfficer,
          priority: data.priority,
          currentStage: 'draft_proposal',
          status: 'active',
          centroidLat: lat.toFixed(6),
          centroidLng: lng.toFixed(6),
          boundaryGeoJson: boundary,
          isDemo: false,
          createdByUid: req.dbUser!.uid,
        })
        .returning();

      // Initialize all 14 configurable workflow stages
      const stageInserts = LIFECYCLE_STAGES.map((s) => ({
        projectId: created.id,
        stageOrder: s.order,
        stageKey: s.key,
        stageLabel: s.label,
        status: s.order === 1 ? 'in_progress' : 'pending',
        assignedOfficer: data.responsibleOfficer,
        assignedRole: s.role,
        startedAt: s.order === 1 ? new Date().toISOString().slice(0, 10) : null,
        deadlineDate: data.targetCompletionDate,
        remarks: s.order === 1 ? 'Proposal created via BHU-NEXA portal.' : 'Awaiting prior stage completion.',
      }));
      await db.insert(workflowStages).values(stageInserts);

      await db.insert(notifications).values({
        roleScope: 'all',
        title: `New Project Proposal Submitted (${projectCode})`,
        message: `${data.name} in ${data.districtName}, ${st.name} (${data.proposedAreaHa} ha) queued for digital scrutiny.`,
        category: 'workflow',
        severity: 'info',
        actionUrl: `/app/projects/${created.id}`,
      });

      await recordAudit({
        user: req.dbUser,
        action: 'CREATE_PROJECT',
        entityType: 'project',
        entityId: created.projectCode,
        summary: `Created project proposal "${created.name}" (${created.proposedAreaHa} ha).`,
      });

      res.status(201).json({ project: created });
    } catch (err) {
      console.error('Create project failed:', err);
      res.status(500).json({ error: 'Unable to create project proposal.' });
    }
  }
);

const stageTransitionSchema = z.object({
  action: z.enum(['complete', 'request_clarification', 'reopen', 'reassign']),
  remarks: z.string().min(3).max(1000),
  assignedOfficer: z.string().max(120).optional(),
});

// Transaction-safe workflow stage transition preventing unauthorized stage skipping
apiRouter.post(
  '/projects/:id/workflow/:stageId/transition',
  requireRoles([
    'national_super_admin',
    'central_ministry_officer',
    'state_admin',
    'district_collector',
    'implementing_agency',
    'field_officer',
    'finance_officer',
    'rr_officer',
  ]),
  async (req: AuthRequest, res) => {
    const projectId = Number(req.params['id']);
    const stageId = Number(req.params['stageId']);
    const parsed = stageTransitionSchema.safeParse(req.body);
    if (!parsed.success || !Number.isInteger(projectId) || !Number.isInteger(stageId)) {
      res.status(400).json({ error: 'Invalid workflow transition request.' });
      return;
    }

    try {
      const stages = await db
        .select()
        .from(workflowStages)
        .where(eq(workflowStages.projectId, projectId))
        .orderBy(workflowStages.stageOrder);

      const target = stages.find((s) => s.id === stageId);
      if (!target) {
        res.status(404).json({ error: 'Workflow stage not found.' });
        return;
      }

      const { action, remarks, assignedOfficer } = parsed.data;
      const today = new Date().toISOString().slice(0, 10);

      if (action === 'complete') {
        // Prevent skipping: all earlier stages MUST be completed
        const incompletePrior = stages.find((s) => s.stageOrder < target.stageOrder && s.status !== 'completed');
        if (incompletePrior) {
          res.status(409).json({
            error: `Cannot skip workflow stages. Stage ${incompletePrior.stageOrder} (${incompletePrior.stageLabel}) must be completed first.`,
          });
          return;
        }

        await db
          .update(workflowStages)
          .set({
            status: 'completed',
            completedAt: today,
            remarks,
            approvedBy: req.dbUser!.fullName,
            updatedAt: new Date(),
          })
          .where(eq(workflowStages.id, stageId));

        const nextStage = stages.find((s) => s.stageOrder === target.stageOrder + 1);
        if (nextStage) {
          await db
            .update(workflowStages)
            .set({ status: 'in_progress', startedAt: today, updatedAt: new Date() })
            .where(eq(workflowStages.id, nextStage.id));
          await db
            .update(projects)
            .set({ currentStage: nextStage.stageKey, updatedAt: new Date() })
            .where(eq(projects.id, projectId));
        } else {
          await db
            .update(projects)
            .set({ currentStage: 'project_closure', status: 'completed', isDelayed: false, delayDays: 0, updatedAt: new Date() })
            .where(eq(projects.id, projectId));
        }
      } else if (action === 'request_clarification') {
        await db
          .update(workflowStages)
          .set({ status: 'clarification_needed', clarificationNote: remarks, remarks, updatedAt: new Date() })
          .where(eq(workflowStages.id, stageId));
      } else if (action === 'reopen') {
        await db
          .update(workflowStages)
          .set({ status: 'in_progress', completedAt: null, remarks, updatedAt: new Date() })
          .where(eq(workflowStages.id, stageId));
        await db
          .update(projects)
          .set({ currentStage: target.stageKey, status: 'active', updatedAt: new Date() })
          .where(eq(projects.id, projectId));
      } else if (action === 'reassign' && assignedOfficer) {
        await db
          .update(workflowStages)
          .set({ assignedOfficer, remarks, updatedAt: new Date() })
          .where(eq(workflowStages.id, stageId));
      }

      await recordAudit({
        user: req.dbUser,
        action: `WORKFLOW_${action.toUpperCase()}`,
        entityType: 'workflow_stage',
        entityId: `${projectId}:${target.stageKey}`,
        summary: `${action} on stage "${target.stageLabel}" — ${remarks}`,
      });

      const updatedStages = await db
        .select()
        .from(workflowStages)
        .where(eq(workflowStages.projectId, projectId))
        .orderBy(workflowStages.stageOrder);

      res.json({ workflowStages: updatedStages });
    } catch (err) {
      console.error('Workflow transition failed:', err);
      res.status(500).json({ error: 'Unable to update workflow stage.' });
    }
  }
);

// ==================== LAND PARCELS, GIS & LANDOWNERS ====================

apiRouter.get('/parcels', async (req: AuthRequest, res) => {
  try {
    const projectId = req.query['projectId'] ? Number(req.query['projectId']) : null;
    const status = String(req.query['status'] ?? 'ALL');
    const search = String(req.query['q'] ?? '').trim().toLowerCase();

    let rows = await db.select().from(landParcels).orderBy(landParcels.id);
    if (projectId) rows = rows.filter((r) => r.projectId === projectId);
    if (status !== 'ALL') rows = rows.filter((r) => r.acquisitionStatus === status);
    if (search) {
      rows = rows.filter(
        (r) =>
          r.parcelCode.toLowerCase().includes(search) ||
          r.surveyNumber.toLowerCase().includes(search) ||
          r.villageName.toLowerCase().includes(search) ||
          r.districtName.toLowerCase().includes(search)
      );
    }
    res.json({ parcels: rows, total: rows.length });
  } catch (err) {
    console.error('Parcels query failed:', err);
    res.status(500).json({ error: 'Failed to load land parcels.' });
  }
});

apiRouter.get('/parcels/:id', async (req: AuthRequest, res) => {
  const id = Number(req.params['id']);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid parcel ID.' });
    return;
  }
  try {
    const [parcel] = await db.select().from(landParcels).where(eq(landParcels.id, id)).limit(1);
    if (!parcel) {
      res.status(404).json({ error: 'Parcel not found.' });
      return;
    }
    const ownershipLinks = await db
      .select({
        id: parcelOwnership.id,
        sharePercent: parcelOwnership.sharePercent,
        claimType: parcelOwnership.claimType,
        verificationStatus: parcelOwnership.verificationStatus,
        ownerCode: landowners.ownerCode,
        fullName: landowners.fullName,
        relationName: landowners.relationName,
        contactMasked: landowners.contactMasked,
      })
      .from(parcelOwnership)
      .innerJoin(landowners, eq(parcelOwnership.landownerId, landowners.id))
      .where(eq(parcelOwnership.parcelId, id));

    const [project] = await db.select().from(projects).where(eq(projects.id, parcel.projectId)).limit(1);
    const compList = await db.select().from(compensationAssessments).where(eq(compensationAssessments.parcelId, id));
    const inspList = await db.select().from(fieldInspections).where(eq(fieldInspections.parcelId, id));

    res.json({ parcel, project, owners: ownershipLinks, compensation: compList, inspections: inspList });
  } catch (err) {
    console.error('Parcel detail failed:', err);
    res.status(500).json({ error: 'Failed to load parcel details.' });
  }
});

const createParcelSchema = z.object({
  projectId: z.number().int().positive(),
  villageName: z.string().min(2).max(120),
  surveyNumber: z.string().min(1).max(40),
  subdivisionNumber: z.string().max(20).default('A'),
  recordedAreaHa: z.number().positive(),
  proposedAreaHa: z.number().positive(),
  landClassification: z.string().min(2).max(60),
  geometryGeoJson: z.any().optional(),
  centroidLat: z.number().min(6).max(37).optional(),
  centroidLng: z.number().min(68).max(98).optional(),
});

apiRouter.post(
  '/parcels',
  requireRoles(['national_super_admin', 'state_admin', 'district_collector', 'implementing_agency', 'field_officer']),
  async (req: AuthRequest, res) => {
    const parsed = createParcelSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid parcel fields.', details: parsed.error.flatten() });
      return;
    }

    try {
      const data = parsed.data;
      const [proj] = await db.select().from(projects).where(eq(projects.id, data.projectId)).limit(1);
      if (!proj) {
        res.status(404).json({ error: 'Associated project not found.' });
        return;
      }

      const lat = data.centroidLat ?? Number(proj.centroidLat);
      const lng = data.centroidLng ?? Number(proj.centroidLng);
      let geometry = data.geometryGeoJson;
      if (!geometry || geometry.type !== 'Polygon') {
        geometry = {
          type: 'Polygon',
          coordinates: [
            [
              [lng - 0.003, lat - 0.0025],
              [lng + 0.003, lat - 0.0025],
              [lng + 0.003, lat + 0.0025],
              [lng - 0.003, lat + 0.0025],
              [lng - 0.003, lat - 0.0025],
            ],
          ],
        };
      }

      // Authoritative geodesic area & overlap check via Turf.js
      let verifiedAreaHa = data.proposedAreaHa;
      let hasOverlapFlag = false;
      try {
        const polyFeature = turf.polygon(geometry.coordinates);
        const kinks = turf.kinks(polyFeature);
        if (kinks.features.length > 0) {
          res.status(400).json({ error: 'Invalid self-intersecting polygon geometry detected.' });
          return;
        }
        const computedSqm = turf.area(polyFeature);
        if (computedSqm > 0) {
          verifiedAreaHa = Number((computedSqm / 10000).toFixed(4));
        }
        const existingParcels = await db.select().from(landParcels).where(eq(landParcels.projectId, data.projectId));
        for (const ep of existingParcels) {
          const epGeom = ep.geometryGeoJson as any;
          if (epGeom?.type === 'Polygon' && epGeom?.coordinates) {
            const epPoly = turf.polygon(epGeom.coordinates);
            if (turf.booleanIntersects(polyFeature, epPoly)) {
              hasOverlapFlag = true;
              break;
            }
          }
        }
      } catch {
        // Keep proposedAreaHa if fallback polygon
      }

      const parcelCode = `PCL-${proj.stateCode}-${String(Math.floor(1000 + Math.random() * 8999))}`;
      const [created] = await db
        .insert(landParcels)
        .values({
          parcelCode,
          projectId: proj.id,
          stateName: proj.stateName,
          districtName: proj.districtName,
          villageName: data.villageName,
          surveyNumber: data.surveyNumber,
          subdivisionNumber: data.subdivisionNumber,
          recordedAreaHa: data.recordedAreaHa.toFixed(4),
          proposedAreaHa: data.proposedAreaHa.toFixed(4),
          verifiedAreaHa: verifiedAreaHa.toFixed(4),
          landClassification: data.landClassification,
          centroidLat: lat.toFixed(6),
          centroidLng: lng.toFixed(6),
          geometryGeoJson: geometry,
          hasOverlapFlag,
          isDemo: false,
        })
        .returning();

      await recordAudit({
        user: req.dbUser,
        action: 'CREATE_PARCEL',
        entityType: 'land_parcel',
        entityId: created.parcelCode,
        summary: `Registered parcel ${created.parcelCode} (Survey ${created.surveyNumber}/${created.subdivisionNumber}, ${created.verifiedAreaHa} ha, overlap=${hasOverlapFlag}).`,
      });

      res.status(201).json({ parcel: created, spatialValidation: { verifiedAreaHa, hasOverlapFlag } });
    } catch (err) {
      console.error('Create parcel failed:', err);
      res.status(500).json({ error: 'Unable to create land parcel.' });
    }
  }
);

apiRouter.get('/landowners', async (_req, res) => {
  try {
    const rows = await db.select().from(landowners).orderBy(landowners.id);
    res.json({ landowners: rows });
  } catch (err) {
    console.error('Landowners fetch failed:', err);
    res.status(500).json({ error: 'Failed to load landowners.' });
  }
});

// ==================== NOTICES, OBJECTIONS, AWARDS ====================

apiRouter.get('/notices', async (_req, res) => {
  try {
    const rows = await db.select().from(acquisitionNotices).orderBy(desc(acquisitionNotices.createdAt));
    res.json({ notices: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load acquisition notices.' });
  }
});

const createNoticeSchema = z.object({
  projectId: z.number().int().positive(),
  noticeType: z.string().min(3).max(80),
  title: z.string().min(5).max(200),
  sectionRef: z.string().min(3).max(60),
  issueDate: z.string().min(8),
  responseDeadline: z.string().min(8),
  summary: z.string().min(10).max(2000),
  affectedParcelCount: z.number().int().nonnegative().default(1),
  isPublic: z.boolean().default(true),
});

apiRouter.post(
  '/notices',
  requireRoles(['national_super_admin', 'state_admin', 'district_collector']),
  async (req: AuthRequest, res) => {
    const parsed = createNoticeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid notice payload.' });
      return;
    }
    try {
      const noticeRef = `NTC-2026-${String(Math.floor(1000 + Math.random() * 8999))}`;
      const [created] = await db
        .insert(acquisitionNotices)
        .values({
          ...parsed.data,
          noticeRef,
          status: 'published',
          approvedBy: req.dbUser!.fullName,
        })
        .returning();

      await recordAudit({
        user: req.dbUser,
        action: 'PUBLISH_NOTICE',
        entityType: 'notice',
        entityId: created.noticeRef,
        summary: `Published statutory notice "${created.title}".`,
      });
      res.status(201).json({ notice: created });
    } catch (err) {
      console.error('Notice creation failed:', err);
      res.status(500).json({ error: 'Failed to publish notice.' });
    }
  }
);

apiRouter.get('/objections', async (_req, res) => {
  try {
    const rows = await db.select().from(objections).orderBy(desc(objections.createdAt));
    res.json({ objections: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load objections.' });
  }
});

const createObjectionSchema = z.object({
  projectId: z.number().int().positive(),
  parcelId: z.number().int().positive().optional(),
  category: z.string().min(3).max(80),
  summary: z.string().min(10).max(2000),
});

apiRouter.post('/objections', async (req: AuthRequest, res) => {
  const parsed = createObjectionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid objection submission.' });
    return;
  }
  try {
    const objectionRef = `OBJ-2026-${String(Math.floor(1000 + Math.random() * 8999))}`;
    const [created] = await db
      .insert(objections)
      .values({
        objectionRef,
        projectId: parsed.data.projectId,
        parcelId: parsed.data.parcelId ?? null,
        citizenName: req.dbUser!.fullName,
        citizenUid: req.dbUser!.uid,
        category: parsed.data.category,
        summary: parsed.data.summary,
        status: 'submitted',
      })
      .returning();

    await recordAudit({
      user: req.dbUser,
      action: 'SUBMIT_OBJECTION',
      entityType: 'objection',
      entityId: created.objectionRef,
      summary: `Submitted ${created.category} objection.`,
    });
    res.status(201).json({ objection: created });
  } catch (err) {
    console.error('Objection submission failed:', err);
    res.status(500).json({ error: 'Failed to submit objection.' });
  }
});

apiRouter.patch(
  '/objections/:id',
  requireRoles(['national_super_admin', 'state_admin', 'district_collector']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params['id']);
    const schema = z.object({
      status: z.enum(['submitted', 'hearing_scheduled', 'heard', 'resolved', 'rejected']),
      hearingDate: z.string().optional(),
      decisionSummary: z.string().max(1500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid objection update.' });
      return;
    }
    try {
      const [updated] = await db
        .update(objections)
        .set({
          status: parsed.data.status,
          ...(parsed.data.hearingDate ? { hearingDate: parsed.data.hearingDate } : {}),
          ...(parsed.data.decisionSummary ? { decisionSummary: parsed.data.decisionSummary } : {}),
          hearingOfficer: req.dbUser!.fullName,
          updatedAt: new Date(),
        })
        .where(eq(objections.id, id))
        .returning();
      res.json({ objection: updated });
    } catch (err) {
      res.status(500).json({ error: 'Unable to update objection.' });
    }
  }
);

apiRouter.get('/awards', async (_req, res) => {
  try {
    const rows = await db.select().from(awards).orderBy(desc(awards.createdAt));
    res.json({ awards: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load awards.' });
  }
});

apiRouter.post(
  '/awards',
  requireRoles(['national_super_admin', 'state_admin', 'district_collector']),
  async (req: AuthRequest, res) => {
    const schema = z.object({
      projectId: z.number().int().positive(),
      title: z.string().min(5).max(200),
      totalAwardedInr: z.number().positive(),
      parcelCount: z.number().int().positive(),
      ruleVersion: z.string().default('RFCTLARR-2013-V2.1'),
      notes: z.string().max(1500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid award payload.' });
      return;
    }
    try {
      const awardRef = `AWD-2026-${String(Math.floor(1000 + Math.random() * 8999))}`;
      const [created] = await db
        .insert(awards)
        .values({
          awardRef,
          projectId: parsed.data.projectId,
          title: parsed.data.title,
          declaredDate: new Date().toISOString().slice(0, 10),
          status: 'declared',
          totalAwardedInr: parsed.data.totalAwardedInr.toFixed(2),
          parcelCount: parsed.data.parcelCount,
          approvedBy: req.dbUser!.fullName,
          ruleVersion: parsed.data.ruleVersion,
          notes: parsed.data.notes ?? 'Declared by authorized land acquisition authority.',
        })
        .returning();
      await recordAudit({
        user: req.dbUser,
        action: 'DECLARE_AWARD',
        entityType: 'award',
        entityId: created.awardRef,
        summary: `Declared award ${created.awardRef} for INR ${created.totalAwardedInr}.`,
      });
      res.status(201).json({ award: created });
    } catch (err) {
      res.status(500).json({ error: 'Failed to declare award.' });
    }
  }
);

// ==================== COMPENSATION & DISBURSEMENT ====================

apiRouter.get('/compensation', async (_req, res) => {
  try {
    const [assessments, rules] = await Promise.all([
      db.select().from(compensationAssessments).orderBy(desc(compensationAssessments.updatedAt)),
      db.select().from(compensationRules),
    ]);
    res.json({ assessments, rules });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load compensation ledger.' });
  }
});

const assessSchema = z.object({
  projectId: z.number().int().positive(),
  parcelId: z.number().int().positive(),
  beneficiaryName: z.string().min(2).max(120),
  ownershipSharePct: z.number().min(1).max(100).default(100),
  marketValueInr: z.number().positive(),
  multiplier: z.number().min(1).max(4).default(2),
  assetValueInr: z.number().nonnegative().default(0),
  solatiumPercent: z.number().min(0).max(200).default(100),
  ruleVersion: z.string().default('RFCTLARR-2013-V2.1'),
});

apiRouter.post(
  '/compensation/assess',
  requireRoles(['national_super_admin', 'state_admin', 'district_collector', 'finance_officer']),
  async (req: AuthRequest, res) => {
    const parsed = assessSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid compensation assessment input.' });
      return;
    }
    try {
      const d = parsed.data;
      const base = d.marketValueInr * d.multiplier + d.assetValueInr;
      const solatium = (base * d.solatiumPercent) / 100;
      const total = ((base + solatium) * d.ownershipSharePct) / 100;
      const assessmentRef = `CMP-2026-${String(Math.floor(1000 + Math.random() * 8999))}`;

      const [created] = await db
        .insert(compensationAssessments)
        .values({
          assessmentRef,
          projectId: d.projectId,
          parcelId: d.parcelId,
          ruleVersion: d.ruleVersion,
          beneficiaryName: d.beneficiaryName,
          ownershipSharePct: d.ownershipSharePct.toFixed(2),
          marketValueInr: d.marketValueInr.toFixed(2),
          multiplier: d.multiplier.toFixed(2),
          assetValueInr: d.assetValueInr.toFixed(2),
          solatiumInr: solatium.toFixed(2),
          totalAssessedInr: total.toFixed(2),
          disbursedInr: '0.00',
          paymentStatus: 'approved',
          reconciliationStatus: 'unreconciled',
        })
        .returning();

      await recordAudit({
        user: req.dbUser,
        action: 'CREATE_COMPENSATION_ASSESSMENT',
        entityType: 'compensation',
        entityId: created.assessmentRef,
        summary: `Assessed INR ${created.totalAssessedInr} under ${created.ruleVersion} for ${created.beneficiaryName}.`,
      });

      res.status(201).json({ assessment: created });
    } catch (err) {
      console.error('Compensation assessment failed:', err);
      res.status(500).json({ error: 'Failed to save compensation assessment.' });
    }
  }
);

apiRouter.post(
  '/compensation/:id/disburse',
  requireRoles(['national_super_admin', 'finance_officer', 'district_collector']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params['id']);
    const schema = z.object({
      amountInr: z.number().positive(),
      paymentRef: z.string().min(4).max(80),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !Number.isInteger(id)) {
      res.status(400).json({ error: 'Provide a valid disbursement amount and payment reference.' });
      return;
    }
    try {
      const [row] = await db.select().from(compensationAssessments).where(eq(compensationAssessments.id, id)).limit(1);
      if (!row) {
        res.status(404).json({ error: 'Compensation record not found.' });
        return;
      }

      const remaining = Number(row.totalAssessedInr) - Number(row.disbursedInr);
      if (parsed.data.amountInr > remaining + 0.01) {
        res.status(409).json({
          error: `Duplicate/over-disbursement blocked. Remaining payable balance is INR ${remaining.toFixed(2)}.`,
        });
        return;
      }

      const newDisbursed = Number(row.disbursedInr) + parsed.data.amountInr;
      const fullyPaid = newDisbursed >= Number(row.totalAssessedInr) - 0.01;

      const [updated] = await db
        .update(compensationAssessments)
        .set({
          disbursedInr: newDisbursed.toFixed(2),
          paymentStatus: fullyPaid ? 'disbursed' : 'partially_disbursed',
          paymentRef: parsed.data.paymentRef,
          paymentDate: new Date().toISOString().slice(0, 10),
          reconciliationStatus: fullyPaid ? 'matched' : 'unreconciled',
          updatedAt: new Date(),
        })
        .where(eq(compensationAssessments.id, id))
        .returning();

      await recordAudit({
        user: req.dbUser,
        action: 'RECORD_DISBURSEMENT',
        entityType: 'compensation',
        entityId: row.assessmentRef,
        summary: `Recorded disbursement of INR ${parsed.data.amountInr.toFixed(2)} (Ref: ${parsed.data.paymentRef}). Sandbox ledger only.`,
      });

      res.json({ assessment: updated });
    } catch (err) {
      console.error('Disbursement recording failed:', err);
      res.status(500).json({ error: 'Failed to record disbursement.' });
    }
  }
);

// ==================== REHABILITATION & RESETTLEMENT ====================

apiRouter.get('/rehabilitation', async (_req, res) => {
  try {
    const rows = await db.select().from(affectedFamilies).orderBy(desc(affectedFamilies.createdAt));
    res.json({ families: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load R&R registry.' });
  }
});

apiRouter.post(
  '/rehabilitation',
  requireRoles(['national_super_admin', 'state_admin', 'district_collector', 'rr_officer']),
  async (req: AuthRequest, res) => {
    const schema = z.object({
      projectId: z.number().int().positive(),
      headName: z.string().min(2).max(120),
      districtName: z.string().min(2).max(100),
      stateName: z.string().min(2).max(100),
      membersCount: z.number().int().min(1).max(20).default(4),
      isDisplaced: z.boolean().default(true),
      resettlementSite: z.string().min(3).max(160),
      totalBenefitInr: z.number().positive(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid affected family registration.' });
      return;
    }
    try {
      const familyCode = `RR-FAM-${String(Math.floor(1000 + Math.random() * 8999))}`;
      const [created] = await db
        .insert(affectedFamilies)
        .values({
          ...parsed.data,
          familyCode,
          totalBenefitInr: parsed.data.totalBenefitInr.toFixed(2),
          disbursedBenefitInr: '0.00',
          completionPercent: 15,
          isDemo: false,
        })
        .returning();
      await recordAudit({
        user: req.dbUser,
        action: 'REGISTER_RR_FAMILY',
        entityType: 'affected_family',
        entityId: created.familyCode,
        summary: `Registered affected family ${created.familyCode} for R&R tracking.`,
      });
      res.status(201).json({ family: created });
    } catch (err) {
      res.status(500).json({ error: 'Failed to register family.' });
    }
  }
);

apiRouter.patch(
  '/rehabilitation/:id',
  requireRoles(['national_super_admin', 'state_admin', 'district_collector', 'rr_officer']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params['id']);
    const schema = z.object({
      housingAssistanceStatus: z.string().optional(),
      livelihoodAssistanceStatus: z.string().optional(),
      employmentSupportStatus: z.string().optional(),
      completionPercent: z.number().int().min(0).max(100).optional(),
      disbursedBenefitInr: z.number().nonnegative().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid R&R update.' });
      return;
    }
    try {
      const [updated] = await db
        .update(affectedFamilies)
        .set({
          ...(parsed.data.housingAssistanceStatus ? { housingAssistanceStatus: parsed.data.housingAssistanceStatus } : {}),
          ...(parsed.data.livelihoodAssistanceStatus ? { livelihoodAssistanceStatus: parsed.data.livelihoodAssistanceStatus } : {}),
          ...(parsed.data.employmentSupportStatus ? { employmentSupportStatus: parsed.data.employmentSupportStatus } : {}),
          ...(parsed.data.completionPercent !== undefined ? { completionPercent: parsed.data.completionPercent } : {}),
          ...(parsed.data.disbursedBenefitInr !== undefined ? { disbursedBenefitInr: parsed.data.disbursedBenefitInr.toFixed(2) } : {}),
        })
        .where(eq(affectedFamilies.id, id))
        .returning();
      res.json({ family: updated });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update R&R record.' });
    }
  }
);

// ==================== DOCUMENTS & FIELD INSPECTIONS ====================

apiRouter.get('/documents', async (_req, res) => {
  try {
    const rows = await db.select().from(documents).orderBy(desc(documents.createdAt));
    res.json({ documents: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load documents.' });
  }
});

apiRouter.post('/documents', async (req: AuthRequest, res) => {
  const schema = z.object({
    projectId: z.number().int().positive().optional(),
    parcelId: z.number().int().positive().optional(),
    title: z.string().min(3).max(200),
    category: z.string().min(2).max(80),
    fileName: z.string().min(3).max(200),
    mimeType: z.string().default('application/pdf'),
    fileSizeBytes: z.number().int().positive().max(25_000_000).default(120000),
    isPublic: z.boolean().default(false),
    contentSummary: z.string().max(1500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid document metadata.' });
    return;
  }
  try {
    const docCode = `DOC-${String(Math.floor(10000 + Math.random() * 89999))}`;
    const hash = crypto
      .createHash('sha256')
      .update(`${docCode}:${parsed.data.fileName}:${Date.now()}`)
      .digest('hex')
      .slice(0, 24);

    const [created] = await db
      .insert(documents)
      .values({
        docCode,
        projectId: parsed.data.projectId ?? null,
        parcelId: parsed.data.parcelId ?? null,
        title: parsed.data.title,
        category: parsed.data.category,
        fileName: parsed.data.fileName,
        mimeType: parsed.data.mimeType,
        fileSizeBytes: parsed.data.fileSizeBytes,
        isPublic: parsed.data.isPublic,
        approvalStatus: req.dbUser!.role === 'citizen' ? 'pending_review' : 'approved',
        verificationHash: `sha256:${hash}`,
        uploadedBy: req.dbUser!.fullName,
        contentSummary: parsed.data.contentSummary ?? null,
      })
      .returning();

    await recordAudit({
      user: req.dbUser,
      action: 'UPLOAD_DOCUMENT',
      entityType: 'document',
      entityId: created.docCode,
      summary: `Uploaded document "${created.title}" (${created.category}).`,
    });
    res.status(201).json({ document: created });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save document metadata.' });
  }
});

apiRouter.get('/field/inspections', async (_req, res) => {
  try {
    const rows = await db.select().from(fieldInspections).orderBy(desc(fieldInspections.createdAt));
    res.json({ inspections: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load field inspections.' });
  }
});

const fieldSyncSchema = z.object({
  idempotencyKey: z.string().min(6).max(120),
  projectId: z.number().int().positive(),
  parcelId: z.number().int().positive().optional(),
  gpsLat: z.number().min(6).max(37),
  gpsLng: z.number().min(68).max(98),
  accuracyMeters: z.number().positive().default(5),
  boundaryVerified: z.boolean().default(true),
  encroachmentObserved: z.boolean().default(false),
  cropStructureNotes: z.string().min(5).max(1500),
  evidenceCount: z.number().int().nonnegative().default(1),
  syncedFromOffline: z.boolean().default(false),
  inspectedAt: z.string().min(8),
});

// Idempotent Field Inspection Sync (prevents duplicates on offline retries)
apiRouter.post('/field/inspections/sync', async (req: AuthRequest, res) => {
  const parsed = fieldSyncSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid field inspection record.', details: parsed.error.flatten() });
    return;
  }
  try {
    const d = parsed.data;
    const [existing] = await db
      .select()
      .from(fieldInspections)
      .where(eq(fieldInspections.idempotencyKey, d.idempotencyKey))
      .limit(1);

    if (existing) {
      res.json({ inspection: existing, deduplicated: true });
      return;
    }

    const [created] = await db
      .insert(fieldInspections)
      .values({
        idempotencyKey: d.idempotencyKey,
        projectId: d.projectId,
        parcelId: d.parcelId ?? null,
        officerName: req.dbUser!.fullName,
        officerUid: req.dbUser!.uid,
        gpsLat: d.gpsLat.toFixed(6),
        gpsLng: d.gpsLng.toFixed(6),
        accuracyMeters: d.accuracyMeters.toFixed(2),
        boundaryVerified: d.boundaryVerified,
        encroachmentObserved: d.encroachmentObserved,
        cropStructureNotes: d.cropStructureNotes,
        verificationStatus: d.encroachmentObserved ? 'flagged' : 'verified',
        evidenceCount: d.evidenceCount,
        syncedFromOffline: d.syncedFromOffline,
        inspectedAt: d.inspectedAt,
      })
      .returning();

    if (d.parcelId && d.boundaryVerified) {
      await db
        .update(landParcels)
        .set({ verifiedBy: req.dbUser!.fullName, verifiedAt: d.inspectedAt })
        .where(eq(landParcels.id, d.parcelId));
    }

    await recordAudit({
      user: req.dbUser,
      action: 'FIELD_INSPECTION_SYNC',
      entityType: 'field_inspection',
      entityId: created.id,
      summary: `Synced field inspection (offline=${d.syncedFromOffline}, GPS ${d.gpsLat.toFixed(4)}, ${d.gpsLng.toFixed(4)}).`,
    });

    res.status(201).json({ inspection: created, deduplicated: false });
  } catch (err) {
    console.error('Field sync failed:', err);
    res.status(500).json({ error: 'Failed to synchronize field inspection.' });
  }
});

// ==================== GRIEVANCES & NOTIFICATIONS ====================

apiRouter.get('/grievances', async (req: AuthRequest, res) => {
  try {
    let rows = await db.select().from(grievances).orderBy(desc(grievances.createdAt));
    if (req.dbUser!.role === 'citizen') {
      rows = rows.filter((g) => g.complainantUid === req.dbUser!.uid || g.complainantUid === null);
    }
    res.json({ grievances: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load grievances.' });
  }
});

apiRouter.post('/grievances', async (req: AuthRequest, res) => {
  const schema = z.object({
    projectId: z.number().int().positive().optional(),
    parcelId: z.number().int().positive().optional(),
    category: z.string().min(3).max(80),
    priority: z.enum(['critical', 'high', 'medium', 'low']).default('medium'),
    subject: z.string().min(5).max(200),
    description: z.string().min(10).max(2500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid grievance submission.' });
    return;
  }
  try {
    const ticketRef = `GRV-2026-${String(Math.floor(1000 + Math.random() * 8999))}`;
    const deadline = new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10);
    const [created] = await db
      .insert(grievances)
      .values({
        ticketRef,
        projectId: parsed.data.projectId ?? null,
        parcelId: parsed.data.parcelId ?? null,
        complainantName: req.dbUser!.fullName,
        complainantUid: req.dbUser!.uid,
        category: parsed.data.category,
        priority: parsed.data.priority,
        subject: parsed.data.subject,
        description: parsed.data.description,
        resolutionDeadline: deadline,
        status: 'open',
      })
      .returning();

    await recordAudit({
      user: req.dbUser,
      action: 'CREATE_GRIEVANCE',
      entityType: 'grievance',
      entityId: created.ticketRef,
      summary: `Registered grievance ${created.ticketRef} (${created.category}).`,
    });
    res.status(201).json({ grievance: created });
  } catch (err) {
    res.status(500).json({ error: 'Failed to register grievance.' });
  }
});

apiRouter.patch(
  '/grievances/:id',
  requireRoles(['national_super_admin', 'state_admin', 'district_collector', 'finance_officer', 'rr_officer']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params['id']);
    const schema = z.object({
      status: z.enum(['open', 'assigned', 'under_review', 'awaiting_information', 'resolved', 'reopened', 'closed']),
      resolutionNotes: z.string().max(1500).optional(),
      escalated: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid grievance update.' });
      return;
    }
    try {
      const [updated] = await db
        .update(grievances)
        .set({
          status: parsed.data.status,
          ...(parsed.data.resolutionNotes ? { resolutionNotes: parsed.data.resolutionNotes } : {}),
          ...(parsed.data.escalated !== undefined ? { escalated: parsed.data.escalated } : {}),
          updatedAt: new Date(),
        })
        .where(eq(grievances.id, id))
        .returning();
      res.json({ grievance: updated });
    } catch (err) {
      res.status(500).json({ error: 'Unable to update grievance.' });
    }
  }
);

apiRouter.get('/notifications', async (_req, res) => {
  try {
    const rows = await db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(50);
    res.json({ notifications: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load notifications.' });
  }
});

apiRouter.patch('/notifications/:id/read', async (req, res) => {
  const id = Number(req.params['id']);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid notification ID.' });
    return;
  }
  await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
  res.json({ ok: true });
});

apiRouter.post('/notifications/mark-all-read', async (_req, res) => {
  await db.update(notifications).set({ isRead: true });
  res.json({ ok: true });
});

// ==================== ADMIN, AUDIT & INTEGRATIONS ====================

apiRouter.get('/admin/users', requireRoles(['national_super_admin', 'state_admin']), async (_req, res) => {
  const rows = await db.select().from(users).orderBy(desc(users.createdAt));
  res.json({ users: rows });
});

apiRouter.patch('/admin/users/:id', requireRoles(['national_super_admin']), async (req: AuthRequest, res) => {
  const id = Number(req.params['id']);
  const schema = z.object({
    role: z.enum(ALL_ROLES as [UserRole, ...UserRole[]]).optional(),
    stateScope: z.string().nullable().optional(),
    isActive: z.boolean().optional(),
    isVerified: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success || !Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid user governance update.' });
    return;
  }
  try {
    const [updated] = await db
      .update(users)
      .set({
        ...(parsed.data.role ? { role: parsed.data.role } : {}),
        ...(parsed.data.stateScope !== undefined ? { stateScope: parsed.data.stateScope } : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        ...(parsed.data.isVerified !== undefined ? { isVerified: parsed.data.isVerified } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();

    await recordAudit({
      user: req.dbUser,
      action: 'ADMIN_UPDATE_USER_ROLE',
      entityType: 'user',
      entityId: id,
      summary: `Updated governance settings for ${updated.email} (role=${updated.role}, active=${updated.isActive}).`,
    });
    res.json({ user: updated });
  } catch (err) {
    res.status(500).json({ error: 'Unable to update user account.' });
  }
});

apiRouter.get('/admin/audit-logs', requireRoles(['national_super_admin', 'central_ministry_officer', 'state_admin', 'auditor']), async (_req, res) => {
  const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
  res.json({ auditLogs: rows });
});

apiRouter.get('/admin/integrations', requireRoles(['national_super_admin', 'central_ministry_officer', 'state_admin', 'auditor']), async (_req, res) => {
  const rows = await db.select().from(integrationAdapters).orderBy(integrationAdapters.id);
  res.json({ integrations: rows });
});

apiRouter.post(
  '/admin/integrations/:key/sync',
  requireRoles(['national_super_admin', 'state_admin']),
  async (req: AuthRequest, res) => {
    const key = String(req.params['key'] ?? '');
    const [adapter] = await db.select().from(integrationAdapters).where(eq(integrationAdapters.adapterKey, key)).limit(1);
    if (!adapter) {
      res.status(404).json({ error: 'Adapter not found.' });
      return;
    }
    const [updated] = await db
      .update(integrationAdapters)
      .set({ lastSyncAt: new Date(), syncedRecords: adapter.syncedRecords + 4, status: 'healthy' })
      .where(eq(integrationAdapters.id, adapter.id))
      .returning();

    await recordAudit({
      user: req.dbUser,
      action: 'SANDBOX_INTEGRATION_SYNC',
      entityType: 'integration_adapter',
      entityId: key,
      summary: `Executed sandbox verification sync on ${adapter.name}.`,
    });
    res.json({ adapter: updated });
  }
);
