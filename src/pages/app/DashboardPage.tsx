import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowUpRight, Info } from 'lucide-react';
import { apiGet } from '../../services/api';

export const DashboardPage: React.FC = () => {
  const [stateFilter, setStateFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const queryParams = new URLSearchParams();
  if (stateFilter !== 'ALL') queryParams.set('state', stateFilter);
  if (categoryFilter !== 'ALL') queryParams.set('category', categoryFilter);
  if (statusFilter !== 'ALL') queryParams.set('status', statusFilter);

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard', stateFilter, categoryFilter, statusFilter],
    queryFn: () => apiGet<any>(`/api/dashboard?${queryParams.toString()}`),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-80 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-6 text-sm text-red-700 dark:text-red-300">
        {error instanceof Error ? error.message : 'Unable to load command centre analytics.'}
      </div>
    );
  }

  const k = data.kpis;

  const primaryKpis = [
    { label: 'Total Projects', value: String(k.totalProjects), meta: `${k.activeProjects} active · ${k.completedProjects} completed · ${k.delayedProjects} delayed` },
    { label: 'Land Proposed (ha)', value: `${k.proposedAreaHa}`, meta: `${k.notifiedAreaHa} ha notified · ${k.pendingAreaHa} ha pending` },
    { label: 'Land Acquired (ha)', value: `${k.acquiredAreaHa}`, meta: `${k.possessionAreaHa} ha handed over in possession` },
    { label: 'Timeline Adherence', value: `${k.timelineAdherencePct}%`, meta: `${k.notificationsIssued} notices · ${k.awardsDeclared} awards declared` },
    { label: 'Compensation Assessed', value: `₹${k.compensationAssessedCr} Cr`, meta: `Rupees Crore (verified rule schedules)` },
    { label: 'Compensation Disbursed', value: `₹${k.compensationDisbursedCr} Cr`, meta: `₹${k.compensationPendingCr} Cr pending disbursement` },
    { label: 'Affected & Displaced Families', value: `${k.affectedFamilies} / ${k.displacedFamilies}`, meta: `${k.rrCompletionPct}% average R&R completion` },
    { label: 'GIS & Grievance Alerts', value: `${k.overlapFlags} / ${k.openGrievances}`, meta: `Spatial overlap flags · Open grievance tickets` },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#071C35] dark:text-white">
            National Command Centre
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Real-time PostgreSQL aggregates across projects, land parcels, statutory notices, compensation ledgers, and R&R milestones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-1.5 text-xs font-medium"
          >
            <option value="ALL">All States & UTs</option>
            {['GJ', 'MH', 'UP', 'KA', 'RJ', 'TN', 'MP', 'OD'].map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-1.5 text-xs font-medium"
          >
            <option value="ALL">All Categories</option>
            {['Highways', 'Railways', 'Industrial Corridors', 'Irrigation', 'Urban Development', 'Renewable Energy', 'Public Infrastructure'].map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-1.5 text-xs font-medium"
          >
            <option value="ALL">All Statuses</option>
            <option value="active">Active</option>
            <option value="delayed">Delayed</option>
            <option value="completed">Completed</option>
          </select>

          <Link
            to="/app/projects/new"
            className="rounded-lg bg-[#071C35] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600 whitespace-nowrap"
          >
            New Proposal
          </Link>
        </div>
      </div>

      {/* 8-Tile Executive KPI Bento Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {primaryKpis.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-4"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className="mt-1.5 font-mono text-2xl font-bold text-[#071C35] dark:text-white tabular-nums">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.meta}</p>
          </div>
        ))}
      </div>

      {/* Primary Analytics Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold">State-Wise Acquisition Progress</h2>
              <p className="text-xs text-slate-500">Proposed vs Notified vs Acquired vs Possession (Hectares)</p>
            </div>
            <Link to="/app/gis" className="text-xs font-semibold text-[#123B65] dark:text-emerald-400 hover:underline">
              Open GIS Map →
            </Link>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.analytics.stateComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="stateCode" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="proposedHa" name="Proposed (ha)" fill="#071C35" radius={[3, 3, 0, 0]} />
                <Bar dataKey="acquiredHa" name="Acquired (ha)" fill="#059669" radius={[3, 3, 0, 0]} />
                <Bar dataKey="possessionHa" name="Possession (ha)" fill="#F59E0B" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold">14-Stage Acquisition Completion Funnel</h2>
            <p className="text-xs text-slate-500">Projects completed vs active at each statutory milestone</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.analytics.stageFunnel}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="stageKey" hide />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="completed" name="Completed Projects" stroke="#059669" fill="#059669" fillOpacity={0.2} />
                <Area type="monotone" dataKey="inProgress" name="Currently In Stage" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.25} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Upcoming Statutory Deadlines & Honest Forecasting Notice */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-base font-bold">Active Stages & Statutory Deadlines</h2>
            <Link to="/app/workflows" className="text-xs font-semibold text-[#123B65] dark:text-emerald-400 hover:underline">
              Manage Approvals →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">Project</th>
                  <th className="px-4 py-2.5 font-semibold">Active Stage</th>
                  <th className="px-4 py-2.5 font-semibold">Deadline</th>
                  <th className="px-4 py-2.5 font-semibold">SLA Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(data.analytics.upcomingDeadlines ?? []).map((d: any) => (
                  <tr key={d.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-5 py-3">
                      <div className="font-medium text-[#071C35] dark:text-white">{d.projectName}</div>
                      <div className="font-mono text-xs text-slate-500">{d.projectCode} · {d.stateName}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{d.stageLabel}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">{d.deadlineDate}</td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {d.isDelayed ? (
                        <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400">
                          <AlertTriangle className="h-3.5 w-3.5" /> Delayed ({d.delayDays}d)
                        </span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400">On Schedule</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/app/projects/${d.projectId}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#123B65] dark:text-emerald-400 hover:underline"
                      >
                        Inspect <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#123B65] dark:text-emerald-400">
              <Info className="h-4 w-4" />
              <h2 className="font-display text-sm font-bold text-[#071C35] dark:text-white">
                Predictive Forecasting Status
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {data.analytics.forecasting.reason}
            </p>
            <Link
              to="/app/ai"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123B65] dark:text-emerald-400 hover:underline"
            >
              Run Deterministic Risk Analysis in NEXA AI →
            </Link>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-3">
            <h2 className="font-display text-sm font-bold">Sector Distribution</h2>
            <div className="space-y-2.5 text-xs">
              {(data.analytics.categoryAnalysis ?? []).map((c: any) => (
                <div key={c.category} className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 last:border-0">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{c.category}</span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {c.count} proj · {Number(c.areaHa).toFixed(0)} ha
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
