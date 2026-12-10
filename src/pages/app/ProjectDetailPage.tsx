import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { IndiaGisMap } from '../../components/maps/IndiaGisMap';
import { apiGet, apiPost, formatInr } from '../../services/api';

type TabKey = 'overview' | 'workflow' | 'parcels' | 'gis' | 'legal' | 'compensation' | 'rr' | 'ai';

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabKey>('workflow');
  const [stageRemarks, setStageRemarks] = useState('');
  const [activeStageId, setActiveStageId] = useState<number | null>(null);
  const [wfError, setWfError] = useState<string | null>(null);
  const [riskResult, setRiskResult] = useState<any | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['project', id],
    queryFn: () => apiGet<any>(`/api/projects/${id}`),
    enabled: !!id,
  });

  const transitionMutation = useMutation({
    mutationFn: ({ stageId, action }: { stageId: number; action: 'complete' | 'request_clarification' | 'reopen' }) =>
      apiPost(`/api/projects/${id}/workflow/${stageId}/transition`, {
        action,
        remarks: stageRemarks.trim() || `Officer executed ${action} action.`,
      }),
    onSuccess: () => {
      setWfError(null);
      setStageRemarks('');
      setActiveStageId(null);
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => {
      setWfError(err instanceof Error ? err.message : 'Workflow transition blocked.');
    },
  });

  const riskMutation = useMutation({
    mutationFn: () => apiPost('/api/ai/risk-explain', { projectId: Number(id), language: 'en' }),
    onSuccess: (res) => setRiskResult(res),
  });

  if (isLoading) return <div className="h-64 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />;
  if (error || !data?.project) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Project dossier could not be loaded. <Link to="/app/projects" className="underline">Return to projects</Link>.
      </div>
    );
  }

  const p = data.project;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-slate-500">
            {p.projectCode} · {p.category} · {p.districtName}, {p.stateName}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#071C35] dark:text-white">
            {p.name}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Ministry: {p.ministry} · Implementing Agency: {p.implementingAgency} · Nodal Officer: {p.responsibleOfficer}
          </p>
        </div>
        <div className="text-right font-mono text-xs">
          <div className="font-semibold text-sm capitalize text-[#071C35] dark:text-white">
            Stage: {String(p.currentStage).replace(/_/g, ' ')}
          </div>
          <div className={p.isDelayed ? 'text-red-600 font-semibold' : 'text-emerald-600 font-semibold'}>
            {p.isDelayed ? `Delayed (${p.delayDays} days)` : 'Within Statutory Schedule'}
          </div>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">
        {[
          ['Proposed Area', `${p.proposedAreaHa} ha`],
          ['Notified Area', `${p.notifiedAreaHa} ha`],
          ['Acquired Area', `${p.acquiredAreaHa} ha`],
          ['Possession', `${p.possessionAreaHa} ha`],
          ['Est. Acquisition Cost', `₹${p.estimatedCostCr} Cr`],
        ].map(([lbl, val]) => (
          <div key={lbl} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-3.5">
            <p className="text-[11px] text-slate-500">{lbl}</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums">{val}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200 dark:border-slate-800 pb-2">
        {(
          [
            ['workflow', `14-Stage Workflow (${data.workflowStages.length})`],
            ['overview', 'Overview & Docs'],
            ['parcels', `Land Parcels (${data.parcels.length})`],
            ['gis', 'GIS Corridor Map'],
            ['legal', `Notices & Awards (${data.notices.length + data.awards.length})`],
            ['compensation', `Compensation (${data.compensation.length})`],
            ['rr', `R&R Families (${data.rehabilitation.length})`],
            ['ai', 'AI Risk Intelligence'],
          ] as Array<[TabKey, string]>
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === k
                ? 'bg-[#071C35] text-white dark:bg-[#123B65]'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'workflow' && (
        <div className="space-y-4">
          {wfError && (
            <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300">
              {wfError}
            </div>
          )}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] divide-y divide-slate-100 dark:divide-slate-800">
            {data.workflowStages.map((s: any) => (
              <div key={s.id} className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-slate-400 w-6">
                      {String(s.stageOrder).padStart(2, '0')}
                    </span>
                    {s.status === 'completed' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                    )}
                    <div>
                      <p className="font-display text-sm font-bold">{s.stageLabel}</p>
                      <p className="text-xs text-slate-500">
                        Role: {String(s.assignedRole).replace(/_/g, ' ')} · Officer: {s.assignedOfficer} · Due {s.deadlineDate}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="capitalize font-semibold text-slate-700 dark:text-slate-200">
                      {String(s.status).replace(/_/g, ' ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveStageId(activeStageId === s.id ? null : s.id)}
                      className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Action
                    </button>
                  </div>
                </div>
                {s.remarks && <p className="pl-9 text-xs text-slate-600 dark:text-slate-400">{s.remarks}</p>}
                {activeStageId === s.id && (
                  <div className="ml-9 mt-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0A1628] p-3 space-y-2.5">
                    <input
                      value={stageRemarks}
                      onChange={(e) => setStageRemarks(e.target.value)}
                      placeholder="Enter mandatory statutory remarks or clarification query..."
                      className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-1.5 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={transitionMutation.isPending}
                        onClick={() => transitionMutation.mutate({ stageId: s.id, action: 'complete' })}
                        className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Approve & Complete Stage
                      </button>
                      <button
                        type="button"
                        disabled={transitionMutation.isPending}
                        onClick={() => transitionMutation.mutate({ stageId: s.id, action: 'request_clarification' })}
                        className="rounded-md bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        Request Clarification
                      </button>
                      {s.status === 'completed' && (
                        <button
                          type="button"
                          disabled={transitionMutation.isPending}
                          onClick={() => transitionMutation.mutate({ stageId: s.id, action: 'reopen' })}
                          className="rounded-md border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-xs font-semibold"
                        >
                          Reopen Stage
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-3 text-sm">
            <h2 className="font-display font-bold">Project Scope & Governance</h2>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{p.description}</p>
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
              <div><span className="text-slate-500">Taluka:</span> {p.taluka}</div>
              <div><span className="text-slate-500">Village Cluster:</span> {p.village}</div>
              <div><span className="text-slate-500">Start Date:</span> <span className="font-mono">{p.startDate}</span></div>
              <div><span className="text-slate-500">Target Closure:</span> <span className="font-mono">{p.targetCompletionDate}</span></div>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-3">
            <h2 className="font-display text-sm font-bold">Associated Documents ({data.documents.length})</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {data.documents.map((d: any) => (
                <div key={d.id} className="py-2.5 flex justify-between gap-2">
                  <div>
                    <p className="font-semibold">{d.title}</p>
                    <p className="font-mono text-slate-500">{d.docCode} · v{d.version} · {d.category}</p>
                  </div>
                  <span className="capitalize font-medium text-emerald-600">{d.approvalStatus}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'parcels' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-slate-500">
                <tr>
                  <th className="px-4 py-3">Parcel Code</th>
                  <th className="px-4 py-3">Survey / Subdiv</th>
                  <th className="px-4 py-3">Classification</th>
                  <th className="px-4 py-3 text-right">Verified Area (ha)</th>
                  <th className="px-4 py-3">Acquisition</th>
                  <th className="px-4 py-3">Compensation</th>
                  <th className="px-4 py-3">Spatial Flag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.parcels.map((pcl: any) => (
                  <tr key={pcl.id}>
                    <td className="px-4 py-2.5 font-mono font-semibold">
                      <Link to={`/app/parcels/${pcl.id}`} className="text-[#123B65] dark:text-emerald-400 hover:underline">
                        {pcl.parcelCode}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 font-mono">{pcl.surveyNumber}/{pcl.subdivisionNumber}</td>
                    <td className="px-4 py-2.5">{pcl.landClassification}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{pcl.verifiedAreaHa}</td>
                    <td className="px-4 py-2.5 capitalize">{String(pcl.acquisitionStatus).replace(/_/g, ' ')}</td>
                    <td className="px-4 py-2.5 capitalize">{String(pcl.compensationStatus).replace(/_/g, ' ')}</td>
                    <td className="px-4 py-2.5">
                      {pcl.hasOverlapFlag || pcl.duplicateFlag ? (
                        <span className="font-semibold text-red-600">Overlap / Duplicate</span>
                      ) : (
                        <span className="text-emerald-600">Validated</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'gis' && (
        <IndiaGisMap projects={[p]} parcels={data.parcels} selectedProjectId={p.id} enableTools heightClass="h-[520px]" />
      )}

      {tab === 'legal' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-3">
            <h2 className="font-display text-sm font-bold">Statutory Notices ({data.notices.length})</h2>
            {data.notices.map((n: any) => (
              <div key={n.id} className="border-t border-slate-100 dark:border-slate-800 pt-3 text-xs space-y-1">
                <p className="font-mono text-slate-500">{n.noticeRef} · {n.sectionRef}</p>
                <p className="font-semibold text-sm">{n.title}</p>
                <p className="text-slate-600 dark:text-slate-300">{n.summary}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-3">
            <h2 className="font-display text-sm font-bold">Declared Awards ({data.awards.length})</h2>
            {data.awards.length === 0 ? (
              <p className="text-xs text-slate-500">No awards declared yet for this project.</p>
            ) : (
              data.awards.map((a: any) => (
                <div key={a.id} className="border-t border-slate-100 dark:border-slate-800 pt-3 text-xs space-y-1">
                  <p className="font-mono text-slate-500">{a.awardRef} · Rule {a.ruleVersion}</p>
                  <p className="font-semibold text-sm">{a.title}</p>
                  <p className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                    Total Awarded: {formatInr(a.totalAwardedInr)} ({a.parcelCount} parcels)
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'compensation' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-slate-500">
              <tr>
                <th className="px-4 py-3">Assessment Ref</th>
                <th className="px-4 py-3">Beneficiary</th>
                <th className="px-4 py-3 text-right">Assessed (INR)</th>
                <th className="px-4 py-3 text-right">Disbursed (INR)</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.compensation.map((c: any) => (
                <tr key={c.id}>
                  <td className="px-4 py-2.5 font-mono">{c.assessmentRef}</td>
                  <td className="px-4 py-2.5">{c.beneficiaryName}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatInr(c.totalAssessedInr)}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatInr(c.disbursedInr)}</td>
                  <td className="px-4 py-2.5 capitalize">{String(c.paymentStatus).replace(/_/g, ' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'rr' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-slate-500">
              <tr>
                <th className="px-4 py-3">Family Code</th>
                <th className="px-4 py-3">Head of Family</th>
                <th className="px-4 py-3">Resettlement Site</th>
                <th className="px-4 py-3">Displaced</th>
                <th className="px-4 py-3 text-right">Completion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.rehabilitation.map((f: any) => (
                <tr key={f.id}>
                  <td className="px-4 py-2.5 font-mono">{f.familyCode}</td>
                  <td className="px-4 py-2.5 font-medium">{f.headName}</td>
                  <td className="px-4 py-2.5">{f.resettlementSite}</td>
                  <td className="px-4 py-2.5">{f.isDisplaced ? 'Yes' : 'No'}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{f.completionPercent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'ai' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold">Deterministic Risk Analysis + NEXA Gemini Summary</h2>
              <p className="text-xs text-slate-500">
                Computes transparent database indicators (delay days, GIS overlaps, open objections, pending compensation) and generates an executive explanation via Gemini 4 Hydrogen.
              </p>
            </div>
            <button
              type="button"
              disabled={riskMutation.isPending}
              onClick={() => riskMutation.mutate()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#071C35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {riskMutation.isPending ? 'Analyzing with Gemini...' : 'Run Risk Intelligence'}
            </button>
          </div>

          {riskMutation.isError && (
            <p className="text-xs text-red-600">
              {riskMutation.error instanceof Error ? riskMutation.error.message : 'Risk analysis error.'}
            </p>
          )}

          {riskResult && (
            <div className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-4">
              <div className="grid gap-3 sm:grid-cols-4 font-mono text-xs">
                <div className="rounded-lg bg-slate-50 dark:bg-[#0A1628] p-3">
                  <div className="text-slate-500">Computed Score</div>
                  <div className="text-xl font-bold mt-1">{riskResult.indicators.computedRiskScore} / 100</div>
                  <div className="capitalize text-amber-600">{riskResult.indicators.computedRiskCategory}</div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-[#0A1628] p-3">
                  <div className="text-slate-500">Delay Days</div>
                  <div className="text-xl font-bold mt-1">{riskResult.indicators.delayDays}d</div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-[#0A1628] p-3">
                  <div className="text-slate-500">GIS Overlaps</div>
                  <div className="text-xl font-bold mt-1">{riskResult.indicators.gisInconsistencies}</div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-[#0A1628] p-3">
                  <div className="text-slate-500">Pending Comp.</div>
                  <div className="text-xl font-bold mt-1">{riskResult.indicators.pendingCompensationPct}%</div>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <p className="font-semibold text-[#071C35] dark:text-white">{riskResult.narrative.executiveBrief}</p>
                <div className="grid gap-4 md:grid-cols-2 pt-2 text-xs">
                  <div>
                    <h3 className="font-semibold mb-1.5">Evidence-Backed Risk Factors</h3>
                    <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                      {(riskResult.narrative.keyRiskFactors ?? []).map((f: string, i: number) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1.5">Recommended Human Officer Actions</h3>
                    <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                      {(riskResult.narrative.recommendedOfficerActions ?? []).map((a: string, i: number) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 pt-2">
                  Uncertainty / Governance Note: {riskResult.narrative.uncertaintyNote}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
