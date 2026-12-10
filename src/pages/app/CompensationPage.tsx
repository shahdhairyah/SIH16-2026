import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, formatInr } from '../../services/api';

export const CompensationPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['compensation'],
    queryFn: () => apiGet<{ assessments: any[]; rules: any[] }>('/api/compensation'),
  });
  const { data: parcelsData } = useQuery({
    queryKey: ['parcels-mini'],
    queryFn: () => apiGet<{ parcels: any[] }>('/api/parcels'),
  });

  const [selectedParcelId, setSelectedParcelId] = useState('');
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [sharePct, setSharePct] = useState('100');
  const [marketVal, setMarketVal] = useState('4500000');
  const [multiplier, setMultiplier] = useState('2.0');
  const [assetVal, setAssetVal] = useState('350000');
  const [solatiumPct, setSolatiumPct] = useState('100');
  const [ruleVersion, setRuleVersion] = useState('RFCTLARR-2013-V2.1');

  const [disburseTarget, setDisburseTarget] = useState<any | null>(null);
  const [disburseAmt, setDisburseAmt] = useState('');
  const [disburseRef, setDisburseRef] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const baseCalc = Number(marketVal || 0) * Number(multiplier || 1) + Number(assetVal || 0);
  const solatiumCalc = (baseCalc * Number(solatiumPct || 0)) / 100;
  const totalCalc = ((baseCalc + solatiumCalc) * Number(sharePct || 100)) / 100;

  const assessMutation = useMutation({
    mutationFn: () => {
      const pcl = (parcelsData?.parcels ?? []).find((p) => String(p.id) === selectedParcelId) ?? parcelsData?.parcels?.[0];
      return apiPost('/api/compensation/assess', {
        projectId: pcl.projectId,
        parcelId: pcl.id,
        beneficiaryName: beneficiaryName.trim(),
        ownershipSharePct: Number(sharePct),
        marketValueInr: Number(marketVal),
        multiplier: Number(multiplier),
        assetValueInr: Number(assetVal),
        solatiumPercent: Number(solatiumPct),
        ruleVersion,
      });
    },
    onSuccess: () => {
      setFeedback({ type: 'ok', text: 'Compensation assessment saved to PostgreSQL ledger.' });
      setBeneficiaryName('');
      queryClient.invalidateQueries({ queryKey: ['compensation'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Save failed.' }),
  });

  const disburseMutation = useMutation({
    mutationFn: () =>
      apiPost(`/api/compensation/${disburseTarget.id}/disburse`, {
        amountInr: Number(disburseAmt),
        paymentRef: disburseRef.trim(),
      }),
    onSuccess: () => {
      setFeedback({ type: 'ok', text: 'Sandbox disbursement recorded and reconciled cleanly.' });
      setDisburseTarget(null);
      setDisburseAmt('');
      setDisburseRef('');
      queryClient.invalidateQueries({ queryKey: ['compensation'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Disbursement blocked.' }),
  });

  const assessments = data?.assessments ?? [];
  const totalAssessed = assessments.reduce((s, a) => s + Number(a.totalAssessedInr), 0);
  const totalDisbursed = assessments.reduce((s, a) => s + Number(a.disbursedInr), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Compensation Valuation & Disbursement Ledger</h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          Rule-versioned valuation calculator, beneficiary share validation, and duplicate-payment prevention. Live bank transfers are disabled (sandbox PFMS reconciliation mode).
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-4">
          <p className="text-xs text-slate-500">Total Compensation Assessed</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{formatInr(totalAssessed)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-4">
          <p className="text-xs text-slate-500">Total Disbursed (Reconciled)</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{formatInr(totalDisbursed)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-4">
          <p className="text-xs text-slate-500">Pending Payable Balance</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-600 tabular-nums">{formatInr(Math.max(0, totalAssessed - totalDisbursed))}</p>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-xs ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
              : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Interactive Rule-Versioned Estimator */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="font-display text-base font-bold">Interactive Compensation Valuation Calculator</h2>
            <p className="text-xs text-slate-500">Rule-versioned breakdown · Non-binding estimate until formally signed off in an Award</p>
          </div>
          <select
            value={ruleVersion}
            onChange={(e) => {
              const v = e.target.value;
              setRuleVersion(v);
              const rule = (data?.rules ?? []).find((r) => r.versionCode === v);
              if (rule) {
                setMultiplier(String(rule.ruralMultiplier));
                setSolatiumPct(String(rule.solatiumPercent));
              }
            }}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-1.5 text-xs font-mono"
          >
            {(data?.rules ?? []).map((r) => (
              <option key={r.versionCode} value={r.versionCode}>{r.versionCode} — {r.title}</option>
            ))}
          </select>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            assessMutation.mutate();
          }}
          className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Land Parcel</label>
            <select value={selectedParcelId || parcelsData?.parcels?.[0]?.id || ''} onChange={(e) => setSelectedParcelId(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-2 text-xs font-mono">
              {(parcelsData?.parcels ?? []).slice(0, 40).map((p) => (
                <option key={p.id} value={p.id}>{p.parcelCode} (Sy. {p.surveyNumber})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Beneficiary Name</label>
            <input required value={beneficiaryName} onChange={(e) => setBeneficiaryName(e.target.value)} placeholder="e.g. Maheshbhai Patel" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Market Value (INR)</label>
            <input type="number" required value={marketVal} onChange={(e) => setMarketVal(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Multiplier Factor (Rural 2x / Urban 1x)</label>
            <input type="number" step="0.25" required value={multiplier} onChange={(e) => setMultiplier(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Trees / Wells / Structures (INR)</label>
            <input type="number" required value={assetVal} onChange={(e) => setAssetVal(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Solatium (%)</label>
            <input type="number" required value={solatiumPct} onChange={(e) => setSolatiumPct(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Beneficiary Ownership Share (%)</label>
            <input type="number" min="1" max="100" required value={sharePct} onChange={(e) => setSharePct(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
          </div>
          <div className="flex flex-col justify-end">
            <button type="submit" disabled={assessMutation.isPending} className="w-full rounded-lg bg-[#071C35] py-2 text-xs font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600">
              {assessMutation.isPending ? 'Saving...' : 'Save Assessment to Ledger'}
            </button>
          </div>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-slate-50 dark:bg-[#0A1628] px-4 py-3 text-xs font-mono">
          <span>Base + Assets: <strong>{formatInr(baseCalc)}</strong></span>
          <span>Solatium ({solatiumPct}%): <strong>{formatInr(solatiumCalc)}</strong></span>
          <span>Share-Adjusted Payable ({sharePct}%): <strong className="text-base text-emerald-700 dark:text-emerald-400">{formatInr(totalCalc)}</strong></span>
        </div>
      </div>

      {/* Disbursement Modal */}
      {disburseTarget && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-display text-sm font-bold">
              Record Sandbox Disbursement — {disburseTarget.assessmentRef} ({disburseTarget.beneficiaryName})
            </h3>
            <button type="button" onClick={() => setDisburseTarget(null)} className="text-xs text-slate-500 hover:underline">Close</button>
          </div>
          <p className="text-xs text-slate-500 font-mono">
            Remaining Payable: {formatInr(Number(disburseTarget.totalAssessedInr) - Number(disburseTarget.disbursedInr))}
          </p>
          <div className="flex flex-wrap gap-3">
            <input
              type="number"
              value={disburseAmt}
              onChange={(e) => setDisburseAmt(e.target.value)}
              placeholder="Disbursement Amount (INR)"
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs font-mono"
            />
            <input
              value={disburseRef}
              onChange={(e) => setDisburseRef(e.target.value)}
              placeholder="PFMS / UTR Reference (e.g. PFMS-DEMO-9011)"
              className="flex-1 min-w-[220px] rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs font-mono"
            />
            <button
              type="button"
              disabled={disburseMutation.isPending}
              onClick={() => disburseMutation.mutate()}
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Confirm Payout Record
            </button>
          </div>
        </div>
      )}

      {/* Ledger Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] overflow-hidden">
        {isLoading ? (
          <div className="h-48 animate-pulse" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ref & Rule</th>
                  <th className="px-4 py-3 font-semibold">Beneficiary</th>
                  <th className="px-4 py-3 text-right font-semibold">Assessed (INR)</th>
                  <th className="px-4 py-3 text-right font-semibold">Disbursed (INR)</th>
                  <th className="px-4 py-3 font-semibold">Payment Ref</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {assessments.map((a) => {
                  const balance = Number(a.totalAssessedInr) - Number(a.disbursedInr);
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-2.5">
                        <div className="font-mono font-semibold">{a.assessmentRef}</div>
                        <div className="text-[11px] text-slate-400">{a.ruleVersion}</div>
                      </td>
                      <td className="px-4 py-2.5 font-medium">{a.beneficiaryName} ({a.ownershipSharePct}%)</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatInr(a.totalAssessedInr)}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{formatInr(a.disbursedInr)}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-500">{a.paymentRef || '—'}</td>
                      <td className="px-4 py-2.5 capitalize">{String(a.paymentStatus).replace(/_/g, ' ')}</td>
                      <td className="px-4 py-2.5 text-right">
                        {balance > 1 ? (
                          <button
                            type="button"
                            onClick={() => {
                              setDisburseTarget(a);
                              setDisburseAmt(balance.toFixed(0));
                              setDisburseRef(`PFMS-DEMO-${Math.floor(10000 + Math.random() * 89999)}`);
                            }}
                            className="rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            Record Payout
                          </button>
                        ) : (
                          <span className="text-emerald-600 font-semibold">Reconciled</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
