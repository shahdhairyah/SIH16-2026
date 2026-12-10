import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { publicGet } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

interface PublicOverviewResponse {
  datasetLabel: string;
  kpis: {
    totalProjects: number;
    activeProjects: number;
    completedProjects: number;
    delayedProjects: number;
    totalParcels: number;
    proposedAreaHa: number;
    notifiedAreaHa: number;
    acquiredAreaHa: number;
    possessionAreaHa: number;
    noticesPublished: number;
    awardsDeclared: number;
    compensationAssessedCr: number;
    compensationDisbursedCr: number;
    affectedFamilies: number;
    displacedFamilies: number;
    rrCompletionPct: number;
  };
  stateSummary: Array<{ stateCode: string; stateName: string; projects: number; proposedHa: number; acquiredHa: number; delayed: number }>;
}

const LIFECYCLE_STEPS = [
  '01. Draft Proposal',
  '02. Submission',
  '03. Digital Scrutiny',
  '04. Clarification',
  '05. Field Survey & GIS',
  '06. Approval',
  '07. Statutory Notices',
  '08. Objections & Hearings',
  '09. Land Valuation',
  '10. Award Declaration',
  '11. Compensation',
  '12. R&R Delivery',
  '13. Possession Handover',
  '14. Project Closure',
];

const FAQS = [
  {
    q: 'How does BHU-NEXA prevent duplicate land parcel records and boundary overlaps?',
    a: 'Every land parcel polygon undergoes WGS84 geodesic area computation and automated intersection checking using Turf.js spatial validation before verification, flagging any boundary overlaps or duplicate survey references for District Collector review.',
  },
  {
    q: 'Can landowners track their parcel and compensation status without exposing private data?',
    a: 'Yes. The Public Case Tracker reveals only non-confidential stage, notice, and statutory milestone metadata. Detailed ownership shares, bank disbursements, and family R&R packages require verified citizen sign-in.',
  },
  {
    q: 'Does NEXA Intelligence make autonomous legal or compensation approvals?',
    a: 'No. NEXA Intelligence (powered by server-side Gemini 4 Hydrogen) assists officers with multilingual search, structured document extraction, transparent risk explanations, and editable MIS report drafts—every statutory decision remains strictly human-approved.',
  },
  {
    q: 'How do field officers capture parcel surveys in low-connectivity rural areas?',
    a: 'The Field Verification Mobile PWA stores GNSS coordinates, checklists, and survey observations locally in IndexedDB with unique idempotency keys, synchronizing reliably to PostgreSQL once connectivity returns without creating duplicate entries.',
  },
];

export const LandingPage: React.FC = () => {
  const { t } = useTranslation();
  const { firebaseUser } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { data, isLoading } = useQuery({
    queryKey: ['public-overview'],
    queryFn: () => publicGet<PublicOverviewResponse>('/api/public/overview'),
  });

  const k = data?.kpis;

  return (
    <div>
      {/* Hero Section — Balanced 2-column split with dominant visual anchor */}
      <section className="mx-auto max-w-7xl px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid gap-10 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('hero.kicker')}
            </p>
            <h1 className="font-display text-[clamp(2.25rem,3.8vw,3.5rem)] font-extrabold leading-[1.1] tracking-tight text-[#071C35] dark:text-white">
              {t('hero.title')}
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {t('hero.subtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={firebaseUser ? '/app/dashboard' : '/auth/login'}
                className="inline-flex items-center gap-2 rounded-lg bg-[#071C35] px-5 py-3 text-sm font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap"
              >
                {t('hero.ctaPrimary')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-4 py-3 text-sm font-semibold text-[#071C35] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                {t('hero.ctaTrack')}
              </Link>
              <Link
                to="/public-dashboard"
                className="px-2 py-2 text-sm font-medium text-[#123B65] dark:text-emerald-400 hover:underline underline-offset-4 whitespace-nowrap"
              >
                {t('hero.ctaDashboard')}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[320px] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#071C35]">
              <img
                src="/src/assets/images/hero_india_corridor_1796930483223.jpg"
                alt="Aerial view of an Indian national expressway and elevated rail infrastructure corridor"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071C35]/85 via-[#071C35]/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                <p className="text-xs text-slate-300">
                  Unified Spatial Corridor Monitoring · Highways · Railways · Industrial & Renewable Grids
                </p>
                <p className="mt-1 font-display text-lg font-bold">
                  {t('tagline')}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Live PostgreSQL KPI Proof Strip */}
        <div className="mt-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-sm font-bold text-[#071C35] dark:text-white">
              National Monitoring Snapshot
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {data?.datasetLabel ?? 'SIH 2026 Demonstration Data (PostgreSQL Aggregated View)'}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-6 lg:grid-cols-5">
            {[
              { label: 'Infrastructure Projects', value: isLoading ? '—' : String(k?.totalProjects ?? 0), sub: `${k?.activeProjects ?? 0} active · ${k?.completedProjects ?? 0} closed` },
              { label: 'Geo-Tagged Parcels', value: isLoading ? '—' : String(k?.totalParcels ?? 0), sub: `${k?.proposedAreaHa ?? 0} ha proposed` },
              { label: 'Land Acquired', value: isLoading ? '—' : `${k?.acquiredAreaHa ?? 0} ha`, sub: `${k?.possessionAreaHa ?? 0} ha in possession` },
              { label: 'Compensation Disbursed', value: isLoading ? '—' : `₹${k?.compensationDisbursedCr ?? 0} Cr`, sub: `of ₹${k?.compensationAssessedCr ?? 0} Cr assessed` },
              { label: 'R&R Families Covered', value: isLoading ? '—' : String(k?.affectedFamilies ?? 0), sub: `${k?.rrCompletionPct ?? 0}% avg milestone completion` },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-[#071C35] dark:text-white tabular-nums">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{stat.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Challenges & Proposed Solution */}
      <section className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A1628] py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#071C35] dark:text-white">
              Replacing Fragmented Land Acquisition Workflows with Auditable Digital Governance
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Land acquisition across India spans central ministries, state revenue boards, district collectors, and affected landowners. BHU-NEXA resolves systemic delays and data silos through standardized records and spatial verification.
            </p>
          </div>

          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              {
                num: '01.',
                title: 'Unified 14-Stage Workflow Engine',
                body: 'Eliminates manual file movement and unauthorized stage skipping with role-routed digital scrutiny, clarification loops, statutory deadlines, and append-only audit trails.',
              },
              {
                num: '02.',
                title: 'Geospatial Parcel Integrity (GIS)',
                body: 'Interactive Leaflet mapping with OpenStreetMap and Satellite layers, Turf.js WGS84 geodesic area math, overlap detection, and GeoJSON/CSV coordinate validation.',
              },
              {
                num: '03.',
                title: 'Transparent Compensation & R&R',
                body: 'Versioned statutory valuation calculators, beneficiary share validation, duplicate-payment blocks, rehabilitation milestone tracking, and direct citizen visibility.',
              },
            ].map((item) => (
              <div key={item.num} className="space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-5">
                <p className="font-mono text-xs font-semibold text-[#123B65] dark:text-emerald-400">{item.num}</p>
                <h3 className="font-display text-lg font-bold text-[#071C35] dark:text-white">{item.title}</h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 14-Stage Lifecycle Strip */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#071C35] dark:text-white">
              End-to-End Statutory Lifecycle Coverage
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Configurable stages aligned with RFCTLARR 2013 and sectoral infrastructure Acts, tracking every approval, notice, hearing, award, payout, and handover.
            </p>
          </div>
          <Link to="/features" className="text-sm font-semibold text-[#123B65] dark:text-emerald-400 hover:underline whitespace-nowrap">
            Explore all modules →
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          {LIFECYCLE_STEPS.map((step) => (
            <div
              key={step}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] px-3.5 py-3 text-xs font-medium text-[#071C35] dark:text-slate-200"
            >
              {step}
            </div>
          ))}
        </div>
      </section>

      {/* Visual Showcase: GIS Command Room + Field Mobile PWA */}
      <section className="mx-auto max-w-7xl px-6 pb-16">
        <div className="grid gap-8 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] flex flex-col">
            <div className="aspect-video w-full overflow-hidden bg-slate-900">
              <img
                src="/src/assets/images/gis_command_centre_1796930480359.jpg"
                alt="Infrastructure planning and GIS command centre workspace"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  NEXA Intelligence · GIS Command Centre
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[#071C35] dark:text-white">
                  Decision Support Powered by Live Spatial & Financial Data
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Combine deterministic delay risk scoring with server-side Gemini 4 Hydrogen assistance in English, Hindi, and Gujarati—extracting structured metadata from land notices and drafting editable executive MIS briefings.
                </p>
              </div>
              <div className="mt-5 flex items-center gap-4">
                <Link to="/public-map" className="text-sm font-semibold text-[#123B65] dark:text-emerald-400 hover:underline">
                  Open Public GIS Map →
                </Link>
                <Link to="/public-dashboard" className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:underline">
                  View State Analytics
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] flex flex-col">
            <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900">
              <img
                src="/src/assets/images/field_survey_team_1796930478551.jpg"
                alt="Field verification officer capturing GNSS parcel boundary coordinates on tablet"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Offline-Ready Mobile PWA · Citizen Portal
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[#071C35] dark:text-white">
                  Built for Rural Field Teams and Affected Landowners
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Field officers capture geo-tagged boundary checks offline via IndexedDB with idempotent sync, while landowners verify notices, lodge objections, and track R&R milestones in their preferred language.
                </p>
              </div>
              <div className="mt-5">
                <Link to="/notices" className="text-sm font-semibold text-[#123B65] dark:text-emerald-400 hover:underline">
                  Browse Published Statutory Notices →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stakeholder Ecosystem */}
      <section className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A1628] py-16">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="font-display text-2xl font-bold text-[#071C35] dark:text-white">
            10 Role-Scoped Stakeholder Portals
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Strict role-based and state/district jurisdiction boundaries ensure every officer, auditor, and citizen accesses only authorized records.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ['National Super Admin', 'Platform governance, RBAC, master data & audit logs'],
              ['Central Ministry Officer', 'Cross-state corridor progress & delay monitoring'],
              ['State Government Admin', 'State approvals, district oversight & escalations'],
              ['District Collector / LAO', 'Scrutiny, statutory notices, hearings & awards'],
              ['Implementing Agency', 'Proposal creation, corridor GeoJSON & responses'],
              ['Field Verification Officer', 'Offline GNSS parcel verification & evidence sync'],
              ['Finance Officer', 'Valuation ledgers, payouts & PFMS reconciliation'],
              ['Rehabilitation Officer', 'Affected family registration & R&R delivery'],
              ['Landowner / Citizen', 'Personal parcel dossier, objections & grievances'],
              ['Auditor (Read-Only)', 'Immutable workflow, financial & document audit'],
            ].map(([role, desc]) => (
              <div key={role} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F5F7FA] dark:bg-[#0D1B2E] p-4">
                <h3 className="font-display text-sm font-bold text-[#071C35] dark:text-white">{role}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="mx-auto max-w-4xl px-6 py-16">
        <h2 className="font-display text-2xl font-bold text-[#071C35] dark:text-white">
          Frequently Asked Questions
        </h2>
        <div className="mt-6 divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E]">
          {FAQS.map((item, idx) => (
            <div key={item.q} className="p-5">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between gap-4 text-left font-display text-sm font-semibold text-[#071C35] dark:text-white"
              >
                <span>{item.q}</span>
                {openFaq === idx ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
              </button>
              {openFaq === idx && (
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.a}</p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
