import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { apiGet, apiPost } from '../../services/api';

export const ProjectsPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const { data, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => apiGet<{ projects: any[] }>('/api/projects'),
  });

  const rows = (data?.projects ?? []).filter((p) => {
    const q = search.toLowerCase();
    const matchText =
      p.name.toLowerCase().includes(q) ||
      p.projectCode.toLowerCase().includes(q) ||
      p.stateName.toLowerCase().includes(q) ||
      p.districtName.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchText && matchStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Projects & Acquisition Proposals</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            End-to-end national infrastructure proposals with 14-stage workflow tracking and spatial boundaries.
          </p>
        </div>
        <Link
          to="/app/projects/new"
          className="inline-flex items-center gap-2 rounded-lg bg-[#071C35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" /> Submit New Proposal
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by project code, corridor, state, or district..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] pl-9 pr-4 py-2 text-sm"
          />
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 text-xs">
          {['ALL', 'active', 'delayed', 'completed'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-3 py-1.5 font-medium capitalize ${
                statusFilter === st
                  ? 'bg-white dark:bg-[#071C35] text-[#071C35] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No projects matched your filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Project & Agency</th>
                  <th className="px-4 py-3 font-semibold">Jurisdiction</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Active Stage</th>
                  <th className="px-4 py-3 font-semibold text-right">Acquired / Proposed (ha)</th>
                  <th className="px-4 py-3 font-semibold text-right">Est. Cost (₹ Cr)</th>
                  <th className="px-4 py-3 font-semibold">Risk / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30">
                    <td className="px-5 py-3.5">
                      <Link to={`/app/projects/${p.id}`} className="font-semibold text-[#071C35] dark:text-white hover:underline">
                        {p.name}
                      </Link>
                      <div className="font-mono text-xs text-slate-500">
                        {p.projectCode} · {p.implementingAgency}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      <div>{p.districtName}, {p.stateName}</div>
                      <div className="text-slate-400">{p.taluka} · {p.village}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs">{p.category}</td>
                    <td className="px-4 py-3.5 text-xs capitalize font-medium">
                      {String(p.currentStage).replace(/_/g, ' ')}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                      {p.acquiredAreaHa} / {p.proposedAreaHa}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                      ₹{p.estimatedCostCr}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span
                        className={`font-semibold capitalize ${
                          p.status === 'delayed'
                            ? 'text-red-600 dark:text-red-400'
                            : p.status === 'completed'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-[#123B65] dark:text-sky-400'
                        }`}
                      >
                        {p.status}
                      </span>
                      <div className="text-slate-400 capitalize">Risk: {p.riskCategory} ({p.riskScore})</div>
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

export const NewProjectPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: master } = useQuery({
    queryKey: ['master-data'],
    queryFn: () => apiGet<any>('/api/master-data'),
  });

  const [form, setForm] = useState({
    name: '',
    category: 'Highways',
    ministry: 'Ministry of Road Transport & Highways',
    implementingAgency: 'NHAI',
    stateCode: 'GJ',
    districtName: 'Surat',
    taluka: 'Kamrej',
    village: 'Vav-Navagam Corridor',
    description: '',
    proposedAreaHa: '145.50',
    estimatedCostCr: '540',
    totalBudgetCr: '1850',
    startDate: '2026-12-15',
    targetCompletionDate: '2028-06-30',
    responsibleOfficer: 'District Land Acquisition Officer',
    priority: 'high',
    centroidLat: '21.2450',
    centroidLng: '72.9420',
  });
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      apiPost<{ project: { id: number } }>('/api/projects', {
        ...form,
        proposedAreaHa: Number(form.proposedAreaHa),
        estimatedCostCr: Number(form.estimatedCostCr),
        totalBudgetCr: Number(form.totalBudgetCr),
        centroidLat: Number(form.centroidLat),
        centroidLng: Number(form.centroidLng),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate(`/app/projects/${res.project.id}`);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Unable to submit proposal.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 5 || form.description.trim().length < 10) {
      setError('Please enter a descriptive project name (min 5 chars) and scope description (min 10 chars).');
      return;
    }
    setError(null);
    mutation.mutate();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Submit New Land Acquisition Proposal</h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          Persists directly to Cloud SQL PostgreSQL and automatically initializes the 14-stage statutory acquisition workflow.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">Project Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Surat–Navsari Multimodal Freight Bypass"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-2 text-sm"
            >
              {['Highways', 'Railways', 'Industrial Corridors', 'Irrigation', 'Urban Development', 'Renewable Energy', 'Public Infrastructure'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Central / Nodal Ministry</label>
            <input
              required
              value={form.ministry}
              onChange={(e) => setForm({ ...form, ministry: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Implementing Agency</label>
            <input
              required
              value={form.implementingAgency}
              onChange={(e) => setForm({ ...form, implementingAgency: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">State / UT</label>
            <select
              value={form.stateCode}
              onChange={(e) => setForm({ ...form, stateCode: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-2 text-sm"
            >
              {(master?.states ?? [{ code: 'GJ', name: 'Gujarat' }, { code: 'MH', name: 'Maharashtra' }, { code: 'UP', name: 'Uttar Pradesh' }]).map((s: any) => (
                <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">District</label>
            <input required value={form.districtName} onChange={(e) => setForm({ ...form, districtName: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Taluka / Subdivision</label>
            <input required value={form.taluka} onChange={(e) => setForm({ ...form, taluka: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Village / Cluster</label>
            <input required value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Responsible Authority / Officer</label>
            <input required value={form.responsibleOfficer} onChange={(e) => setForm({ ...form, responsibleOfficer: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Proposed Land Area (Hectares)</label>
            <input type="number" step="0.01" required value={form.proposedAreaHa} onChange={(e) => setForm({ ...form, proposedAreaHa: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono" />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Estimated Acquisition Cost (₹ Cr)</label>
            <input type="number" step="0.01" required value={form.estimatedCostCr} onChange={(e) => setForm({ ...form, estimatedCostCr: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono" />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Total Project Budget (₹ Cr)</label>
            <input type="number" step="0.01" required value={form.totalBudgetCr} onChange={(e) => setForm({ ...form, totalBudgetCr: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono" />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Priority</label>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-2 text-sm">
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Start Date</label>
            <input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono" />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Target Completion Date</label>
            <input type="date" required value={form.targetCompletionDate} onChange={(e) => setForm({ ...form, targetCompletionDate: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono" />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Corridor Centroid Latitude (WGS84)</label>
            <input type="number" step="0.0001" required value={form.centroidLat} onChange={(e) => setForm({ ...form, centroidLat: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono" />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Corridor Centroid Longitude (WGS84)</label>
            <input type="number" step="0.0001" required value={form.centroidLng} onChange={(e) => setForm({ ...form, centroidLng: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono" />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">Public Purpose & Alignment Description</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Summarize infrastructure public purpose, corridor alignment, and land requirement..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Link to="/app/projects" className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="rounded-lg bg-[#071C35] px-5 py-2 text-xs font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600 disabled:opacity-60"
          >
            {mutation.isPending ? 'Submitting...' : 'Create Proposal & Initialize Workflow'}
          </button>
        </div>
      </form>
    </div>
  );
};
