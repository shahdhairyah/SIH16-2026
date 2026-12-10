import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPatch, apiPost, formatInr } from '../../services/api';

export const LegalProceedingsPage: React.FC<{ initialTab?: 'notices' | 'objections' | 'awards' }> = ({
  initialTab = 'notices',
}) => {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'notices' | 'objections' | 'awards'>(initialTab);
  const [msg, setMsg] = useState<string | null>(null);

  const { data: projectsData } = useQuery({ queryKey: ['projects'], queryFn: () => apiGet<{ projects: any[] }>('/api/projects') });
  const { data: noticesData } = useQuery({ queryKey: ['notices'], queryFn: () => apiGet<{ notices: any[] }>('/api/notices') });
  const { data: objectionsData } = useQuery({ queryKey: ['objections'], queryFn: () => apiGet<{ objections: any[] }>('/api/objections') });
  const { data: awardsData } = useQuery({ queryKey: ['awards'], queryFn: () => apiGet<{ awards: any[] }>('/api/awards') });

  const [noticeForm, setNoticeForm] = useState({
    projectId: '',
    noticeType: 'Section 11 Preliminary',
    title: '',
    sectionRef: 'RFCTLARR Sec. 11(1)',
    issueDate: '2026-12-12',
    responseDeadline: '2027-02-12',
    summary: '',
    affectedParcelCount: '8',
  });

  const [objForm, setObjForm] = useState({
    projectId: '',
    category: 'Valuation Objection',
    summary: '',
  });

  const [awardForm, setAwardForm] = useState({
    projectId: '',
    title: '',
    totalAwardedInr: '145000000',
    parcelCount: '10',
    notes: '',
  });

  const noticeMutation = useMutation({
    mutationFn: () =>
      apiPost('/api/notices', {
        ...noticeForm,
        projectId: Number(noticeForm.projectId || projectsData?.projects?.[0]?.id),
        affectedParcelCount: Number(noticeForm.affectedParcelCount),
        isPublic: true,
      }),
    onSuccess: () => {
      setMsg('Statutory notice published to PostgreSQL and public notice board.');
      setNoticeForm((f) => ({ ...f, title: '', summary: '' }));
      queryClient.invalidateQueries({ queryKey: ['notices'] });
    },
  });

  const objMutation = useMutation({
    mutationFn: () =>
      apiPost('/api/objections', {
        projectId: Number(objForm.projectId || projectsData?.projects?.[0]?.id),
        category: objForm.category,
        summary: objForm.summary,
      }),
    onSuccess: () => {
      setMsg('Objection registered and routed to District Collector hearing docket.');
      setObjForm((f) => ({ ...f, summary: '' }));
      queryClient.invalidateQueries({ queryKey: ['objections'] });
    },
  });

  const updateObjMutation = useMutation({
    mutationFn: ({ id, status, decisionSummary }: { id: number; status: string; decisionSummary: string }) =>
      apiPatch(`/api/objections/${id}`, {
        status,
        hearingDate: '2026-12-28',
        decisionSummary,
      }),
    onSuccess: () => {
      setMsg('Hearing schedule / decision recorded.');
      queryClient.invalidateQueries({ queryKey: ['objections'] });
    },
  });

  const awardMutation = useMutation({
    mutationFn: () =>
      apiPost('/api/awards', {
        projectId: Number(awardForm.projectId || projectsData?.projects?.[0]?.id),
        title: awardForm.title,
        totalAwardedInr: Number(awardForm.totalAwardedInr),
        parcelCount: Number(awardForm.parcelCount),
        notes: awardForm.notes,
      }),
    onSuccess: () => {
      setMsg('Statutory award declared and logged to append-only audit history.');
      setAwardForm((f) => ({ ...f, title: '', notes: '' }));
      queryClient.invalidateQueries({ queryKey: ['awards'] });
    },
  });

  const projects = projectsData?.projects ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Statutory Notices, Objections, Hearings & Awards</h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          Manage statutory publications, citizen hearing dockets, and formal award declarations. Draft templates never represent legally signed orders until authorized approval.
        </p>
      </div>

      <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 text-xs w-fit">
        {(
          [
            ['notices', `Acquisition Notices (${noticesData?.notices?.length ?? 0})`],
            ['objections', `Objections & Hearings (${objectionsData?.objections?.length ?? 0})`],
            ['awards', `Declared Awards (${awardsData?.awards?.length ?? 0})`],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-md px-3.5 py-1.5 font-semibold whitespace-nowrap ${
              tab === k ? 'bg-white dark:bg-[#071C35] shadow-xs' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
          {msg}
        </div>
      )}

      {tab === 'notices' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3">
            {(noticesData?.notices ?? []).map((n) => (
              <div key={n.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-4 space-y-1.5">
                <div className="flex justify-between text-xs text-slate-500 font-mono">
                  <span>{n.noticeRef} · {n.sectionRef}</span>
                  <span>Issued {n.issueDate} · Due {n.responseDeadline}</span>
                </div>
                <p className="font-display text-sm font-bold">{n.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{n.summary}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              noticeMutation.mutate();
            }}
            className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-3.5 h-fit"
          >
            <h2 className="font-display text-base font-bold">Publish Statutory Notice</h2>
            <div>
              <label className="block text-xs font-medium mb-1">Associated Project</label>
              <select
                value={noticeForm.projectId || projects[0]?.id || ''}
                onChange={(e) => setNoticeForm({ ...noticeForm, projectId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-2 text-xs"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.projectCode} — {p.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Notice Type</label>
                <select value={noticeForm.noticeType} onChange={(e) => setNoticeForm({ ...noticeForm, noticeType: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-2 text-xs">
                  <option>Section 11 Preliminary</option>
                  <option>Section 19 Declaration</option>
                  <option>Section 21 Public Hearing</option>
                  <option>Possession Notice</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Section Ref</label>
                <input required value={noticeForm.sectionRef} onChange={(e) => setNoticeForm({ ...noticeForm, sectionRef: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Notice Title</label>
              <input required value={noticeForm.title} onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })} placeholder="e.g. Section 19 Final Declaration — Cluster B" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Issue Date</label>
                <input type="date" value={noticeForm.issueDate} onChange={(e) => setNoticeForm({ ...noticeForm, issueDate: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Response Deadline</label>
                <input type="date" value={noticeForm.responseDeadline} onChange={(e) => setNoticeForm({ ...noticeForm, responseDeadline: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Gazette Summary</label>
              <textarea required rows={3} value={noticeForm.summary} onChange={(e) => setNoticeForm({ ...noticeForm, summary: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
            </div>
            <button type="submit" disabled={noticeMutation.isPending} className="w-full rounded-lg bg-[#071C35] py-2 text-xs font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600">
              {noticeMutation.isPending ? 'Publishing...' : 'Publish Statutory Notice'}
            </button>
          </form>
        </div>
      )}

      {tab === 'objections' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3">
            {(objectionsData?.objections ?? []).map((o) => (
              <div key={o.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-4 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-mono font-semibold text-[#123B65] dark:text-emerald-400">{o.objectionRef} · {o.category}</span>
                  <span className="capitalize font-semibold">{String(o.status).replace(/_/g, ' ')}</span>
                </div>
                <p className="text-xs text-slate-500">Filed by: {o.citizenName} {o.hearingDate ? `· Hearing: ${o.hearingDate}` : ''}</p>
                <p className="text-sm text-slate-700 dark:text-slate-200">{o.summary}</p>
                {o.decisionSummary && <p className="text-xs text-slate-500">Order / Note: {o.decisionSummary}</p>}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => updateObjMutation.mutate({ id: o.id, status: 'hearing_scheduled', decisionSummary: 'Hearing scheduled before District Collector.' })}
                    className="rounded border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Schedule Hearing
                  </button>
                  <button
                    type="button"
                    onClick={() => updateObjMutation.mutate({ id: o.id, status: 'resolved', decisionSummary: 'Objection heard and disposed with revised verification order.' })}
                    className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    Mark Resolved
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              objMutation.mutate();
            }}
            className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-3.5 h-fit"
          >
            <h2 className="font-display text-base font-bold">Lodge Formal Objection</h2>
            <div>
              <label className="block text-xs font-medium mb-1">Project</label>
              <select value={objForm.projectId || projects[0]?.id || ''} onChange={(e) => setObjForm({ ...objForm, projectId: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-2 text-xs">
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.projectCode} — {p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select value={objForm.category} onChange={(e) => setObjForm({ ...objForm, category: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-2 text-xs">
                <option>Valuation Objection</option>
                <option>Boundary Dispute</option>
                <option>Public Purpose Query</option>
                <option>R&R Eligibility</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Grounds of Objection</label>
              <textarea required rows={4} value={objForm.summary} onChange={(e) => setObjForm({ ...objForm, summary: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
            </div>
            <button type="submit" disabled={objMutation.isPending} className="w-full rounded-lg bg-[#071C35] py-2 text-xs font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600">
              Submit Objection
            </button>
          </form>
        </div>
      )}

      {tab === 'awards' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3">
            {(awardsData?.awards ?? []).map((a) => (
              <div key={a.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-4 space-y-1.5">
                <div className="flex justify-between text-xs font-mono text-slate-500">
                  <span>{a.awardRef} · {a.ruleVersion}</span>
                  <span>Declared {a.declaredDate}</span>
                </div>
                <p className="font-display text-sm font-bold">{a.title}</p>
                <p className="font-mono text-base font-bold text-emerald-700 dark:text-emerald-400">
                  {formatInr(a.totalAwardedInr)} · {a.parcelCount} parcels
                </p>
                <p className="text-xs text-slate-500">Approved by: {a.approvedBy} · {a.notes}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              awardMutation.mutate();
            }}
            className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-3.5 h-fit"
          >
            <h2 className="font-display text-base font-bold">Declare Acquisition Award</h2>
            <div>
              <label className="block text-xs font-medium mb-1">Project</label>
              <select value={awardForm.projectId || projects[0]?.id || ''} onChange={(e) => setAwardForm({ ...awardForm, projectId: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-2 text-xs">
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.projectCode} — {p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Award Title</label>
              <input required value={awardForm.title} onChange={(e) => setAwardForm({ ...awardForm, title: e.target.value })} placeholder="e.g. Final Land Award — Phase II" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Total Award (INR)</label>
                <input type="number" required value={awardForm.totalAwardedInr} onChange={(e) => setAwardForm({ ...awardForm, totalAwardedInr: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Parcels Covered</label>
                <input type="number" required value={awardForm.parcelCount} onChange={(e) => setAwardForm({ ...awardForm, parcelCount: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Valuation Basis & Remarks</label>
              <textarea rows={3} value={awardForm.notes} onChange={(e) => setAwardForm({ ...awardForm, notes: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
            </div>
            <button type="submit" disabled={awardMutation.isPending} className="w-full rounded-lg bg-[#071C35] py-2 text-xs font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600">
              Declare Award Record
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
