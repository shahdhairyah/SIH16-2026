import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { publicGet } from '../../services/api';

export const PublicDashboardPage: React.FC = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['public-overview'],
    queryFn: () => publicGet<any>('/api/public/overview'),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-12 space-y-6">
        <div className="h-8 w-72 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16 text-center">
        <p className="text-sm text-red-600">Unable to load public dashboard aggregates right now.</p>
      </div>
    );
  }

  const k = data.kpis;

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {data.datasetLabel} · Non-Confidential Aggregated Statistics
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#071C35] dark:text-white">
            Public National Monitoring Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/public-map"
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Open National GIS Map
          </Link>
          <Link
            to="/auth/login"
            className="rounded-lg bg-[#071C35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600"
          >
            Officer Command Login
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: 'Proposed vs Acquired Area', value: `${k.acquiredAreaHa} ha`, meta: `of ${k.proposedAreaHa} ha proposed (${Math.round((k.acquiredAreaHa / Math.max(1, k.proposedAreaHa)) * 100)}%)` },
          { title: 'Possession Handed Over', value: `${k.possessionAreaHa} ha`, meta: `${k.notifiedAreaHa} ha notified across ${k.totalProjects} projects` },
          { title: 'Compensation Disbursed', value: `₹${k.compensationDisbursedCr} Cr`, meta: `₹${k.compensationAssessedCr} Cr assessed · ${k.awardsDeclared} awards` },
          { title: 'Rehabilitation & Resettlement', value: `${k.rrCompletionPct}%`, meta: `${k.affectedFamilies} affected · ${k.displacedFamilies} displaced families` },
        ].map((card) => (
          <div key={card.title} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">{card.title}</p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#071C35] dark:text-white tabular-nums">{card.value}</p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{card.meta}</p>
          </div>
        ))}
      </div>

      {/* State-Wise Acquisition Chart */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#071C35] dark:text-white">
              State-Wise Land Proposed vs Acquired (Hectares)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unit: Hectares (ha) · Derived live from Cloud SQL PostgreSQL project records
            </p>
          </div>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.stateSummary} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
              <XAxis dataKey="stateName" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="proposedHa" name="Proposed (ha)" fill="#123B65" radius={[4, 4, 0, 0]} />
              <Bar dataKey="acquiredHa" name="Acquired (ha)" fill="#059669" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Public Projects Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">
            Public Infrastructure Acquisition Registry
          </h2>
          <span className="text-xs text-slate-500">{data.publicProjects.length} projects</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Project Code & Corridor</th>
                <th className="px-4 py-3 font-semibold">State / District</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Current Stage</th>
                <th className="px-4 py-3 font-semibold text-right">Acquired / Proposed (ha)</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.publicProjects.map((p: any) => (
                <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-[#071C35] dark:text-white">{p.name}</div>
                    <div className="font-mono text-xs text-slate-500">{p.projectCode}</div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                    {p.districtName}, {p.stateName}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">{p.category}</td>
                  <td className="px-4 py-3.5 capitalize text-slate-600 dark:text-slate-300">
                    {String(p.currentStage).replace(/_/g, ' ')}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                    {p.acquiredAreaHa} / {p.proposedAreaHa}
                  </td>
                  <td className="px-4 py-3.5 capitalize font-medium">
                    <span className={p.status === 'delayed' ? 'text-red-600 dark:text-red-400' : p.status === 'completed' ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#123B65] dark:text-sky-400'}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
