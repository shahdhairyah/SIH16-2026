import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPatch, apiPost, formatInr } from '../../services/api';

export const RehabilitationPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['rehabilitation'],
    queryFn: () => apiGet<{ families: any[] }>('/api/rehabilitation'),
  });
  const { data: projectsData } = useQuery({
    queryKey: ['projects'],
    queryFn: () => apiGet<{ projects: any[] }>('/api/projects'),
  });

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    projectId: '',
    headName: '',
    districtName: 'Ahmedabad',
    stateName: 'Gujarat',
    membersCount: '4',
    isDisplaced: true,
    resettlementSite: 'Dholera Model R&R Colony Sector 4',
    totalBenefitInr: '1250000',
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiPost('/api/rehabilitation', {
        ...form,
        projectId: Number(form.projectId || projectsData?.projects?.[0]?.id),
        membersCount: Number(form.membersCount),
        totalBenefitInr: Number(form.totalBenefitInr),
      }),
    onSuccess: () => {
      setShowAdd(false);
      setForm((f) => ({ ...f, headName: '' }));
      queryClient.invalidateQueries({ queryKey: ['rehabilitation'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const advanceMutation = useMutation({
    mutationFn: (fam: any) => {
      const nextPct = Math.min(100, fam.completionPercent + 25);
      return apiPatch(`/api/rehabilitation/${fam.id}`, {
        completionPercent: nextPct,
        housingAssistanceStatus: nextPct >= 75 ? 'delivered' : 'in_progress',
        livelihoodAssistanceStatus: nextPct >= 50 ? 'delivered' : 'sanctioned',
        disbursedBenefitInr: (Number(fam.totalBenefitInr) * nextPct) / 100,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rehabilitation'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const families = data?.families ?? [];
  const displaced = families.filter((f) => f.isDisplaced).length;
  const avgPct = families.length > 0 ? Math.round(families.reduce((s, f) => s + f.completionPercent, 0) / families.length) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Rehabilitation & Resettlement (R&R) Management</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Track affected and displaced family entitlements, housing plots, livelihood grants, and resettlement milestones. Eligibility is determined solely by authorized officers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="rounded-lg bg-[#071C35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600"
        >
          {showAdd ? 'Cancel' : 'Register Affected Family'}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-4">
          <p className="text-xs text-slate-500">Registered Affected Families</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{families.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-4">
          <p className="text-xs text-slate-500">Displaced Families Requiring Housing</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{displaced}</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-4">
          <p className="text-xs text-slate-500">Average R&R Milestone Completion</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{avgPct}%</p>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 grid gap-4 sm:grid-cols-3"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Project</label>
            <select value={form.projectId || projectsData?.projects?.[0]?.id || ''} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-2 text-xs">
              {(projectsData?.projects ?? []).map((p) => (
                <option key={p.id} value={p.id}>{p.projectCode} — {p.districtName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Head of Family</label>
            <input required value={form.headName} onChange={(e) => setForm({ ...form, headName: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Resettlement Site</label>
            <input required value={form.resettlementSite} onChange={(e) => setForm({ ...form, resettlementSite: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">District</label>
            <input required value={form.districtName} onChange={(e) => setForm({ ...form, districtName: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Sanctioned Benefit Package (INR)</label>
            <input type="number" required value={form.totalBenefitInr} onChange={(e) => setForm({ ...form, totalBenefitInr: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
          </div>
          <div className="flex items-end gap-3">
            <label className="inline-flex items-center gap-2 text-xs mb-2">
              <input type="checkbox" checked={form.isDisplaced} onChange={(e) => setForm({ ...form, isDisplaced: e.target.checked })} />
              Displaced Family
            </label>
            <button type="submit" disabled={createMutation.isPending} className="ml-auto rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">
              Save Family Record
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] overflow-hidden">
        {isLoading ? (
          <div className="h-48 animate-pulse" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Family Code</th>
                  <th className="px-4 py-3 font-semibold">Head & Members</th>
                  <th className="px-4 py-3 font-semibold">Location & Colony</th>
                  <th className="px-4 py-3 font-semibold">Housing / Livelihood</th>
                  <th className="px-4 py-3 text-right font-semibold">Disbursed / Total</th>
                  <th className="px-4 py-3 text-right font-semibold">Progress</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {families.map((f) => (
                  <tr key={f.id}>
                    <td className="px-4 py-2.5 font-mono font-semibold">{f.familyCode}</td>
                    <td className="px-4 py-2.5">
                      <div className="font-medium">{f.headName}</div>
                      <div className="text-slate-400">{f.membersCount} members · {f.isDisplaced ? 'Displaced' : 'Affected'}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <div>{f.districtName}, {f.stateName}</div>
                      <div className="text-slate-400">{f.resettlementSite}</div>
                    </td>
                    <td className="px-4 py-2.5 capitalize">
                      <div>Housing: {String(f.housingAssistanceStatus).replace(/_/g, ' ')}</div>
                      <div className="text-slate-400">Livelihood: {String(f.livelihoodAssistanceStatus).replace(/_/g, ' ')}</div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatInr(f.disbursedBenefitInr)} / {formatInr(f.totalBenefitInr)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold">{f.completionPercent}%</td>
                    <td className="px-4 py-2.5 text-right">
                      {f.completionPercent < 100 ? (
                        <button
                          type="button"
                          onClick={() => advanceMutation.mutate(f)}
                          className="rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          +25% Milestone
                        </button>
                      ) : (
                        <span className="text-emerald-600 font-semibold">Completed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
