import React, { useState } from 'react';
import { Search, ShieldCheck } from 'lucide-react';
import { publicGet } from '../../services/api';

export const TrackCasePage: React.FC = () => {
  const [query, setQuery] = useState('BNX-2026-GJ-001');
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [docCode, setDocCode] = useState('DOC-PRP-001');
  const [verifyResult, setVerifyResult] = useState<any | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await publicGet(`/api/public/track?q=${encodeURIComponent(query.trim())}`);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lookup failed.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await publicGet(`/api/public/verify-document/${encodeURIComponent(docCode.trim())}`);
      setVerifyResult(data);
    } catch (err) {
      setVerifyResult({ verified: false, error: err instanceof Error ? err.message : 'Document not verified.' });
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 space-y-10">
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Public Transparency Service · Confidential Owner & Bank Data Protected
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#071C35] dark:text-white">
          Track Land Acquisition Case or Verify Public Document
        </h1>
      </div>

      {/* Case Tracking Form */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-6 space-y-5">
        <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Project Code (BNX-2026-GJ-001), Parcel (PCL-GJ-0001), Notice, or Grievance Ref"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent pl-10 pr-4 py-2.5 text-sm focus:border-[#123B65] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-[#071C35] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600 whitespace-nowrap"
          >
            {loading ? 'Searching...' : 'Track Status'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Try sample references:</span>
          {['BNX-2026-GJ-001', 'PCL-GJ-0001', 'NTC-S11-MH-2026-002', 'GRV-2026-1001'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setQuery(sample)}
              className="font-mono underline underline-offset-2 hover:text-[#071C35] dark:hover:text-white"
            >
              {sample}
            </button>
          ))}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        {result && (
          <div className="space-y-6 pt-3 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500">{result.privacyNotice}</p>

            {result.projects?.length > 0 && (
              <div>
                <h2 className="font-display text-sm font-bold mb-2">Matching Infrastructure Projects</h2>
                <div className="space-y-2">
                  {result.projects.map((p: any) => (
                    <div key={p.projectCode} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs text-slate-500">{p.projectCode}</p>
                        <p className="font-semibold text-sm">{p.name}</p>
                        <p className="text-xs text-slate-500">{p.districtName}, {p.stateName} · {p.category}</p>
                      </div>
                      <div className="text-right text-xs">
                        <p className="font-semibold capitalize">Stage: {String(p.currentStage).replace(/_/g, ' ')}</p>
                        <p className="font-mono text-slate-500">Acquired: {p.acquiredAreaHa} / {p.proposedAreaHa} ha</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.parcels?.length > 0 && (
              <div>
                <h2 className="font-display text-sm font-bold mb-2">Matching Land Parcels</h2>
                <div className="space-y-2">
                  {result.parcels.map((pcl: any) => (
                    <div key={pcl.parcelCode} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap justify-between gap-3 text-xs">
                      <div>
                        <p className="font-mono font-semibold text-sm">{pcl.parcelCode} · Survey {pcl.surveyNumber}</p>
                        <p className="text-slate-500">{pcl.villageName}, {pcl.districtName}, {pcl.stateName}</p>
                      </div>
                      <div className="text-right space-y-0.5 capitalize">
                        <p>Acquisition: <strong>{String(pcl.acquisitionStatus).replace(/_/g, ' ')}</strong></p>
                        <p>Compensation: <strong>{String(pcl.compensationStatus).replace(/_/g, ' ')}</strong> · Possession: <strong>{String(pcl.possessionStatus).replace(/_/g, ' ')}</strong></p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.notices?.length > 0 && (
              <div>
                <h2 className="font-display text-sm font-bold mb-2">Matching Statutory Notices</h2>
                {result.notices.map((n: any) => (
                  <div key={n.noticeRef} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 text-xs">
                    <p className="font-mono text-slate-500">{n.noticeRef} · {n.noticeType}</p>
                    <p className="font-semibold text-sm mt-0.5">{n.title}</p>
                    <p className="mt-1 text-slate-500">Issued: {n.issueDate} · Deadline: {n.responseDeadline}</p>
                  </div>
                ))}
              </div>
            )}

            {result.grievances?.length > 0 && (
              <div>
                <h2 className="font-display text-sm font-bold mb-2">Matching Grievance Tickets</h2>
                {result.grievances.map((g: any) => (
                  <div key={g.ticketRef} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 text-xs flex justify-between">
                    <div>
                      <p className="font-mono font-semibold">{g.ticketRef}</p>
                      <p className="text-slate-500">{g.category}</p>
                    </div>
                    <div className="text-right capitalize">
                      <p className="font-semibold">Status: {String(g.status).replace(/_/g, ' ')}</p>
                      <p className="text-slate-500">SLA Due: {g.resolutionDeadline}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!result.projects?.length && !result.parcels?.length && !result.notices?.length && !result.grievances?.length && (
              <p className="text-sm text-slate-500">No public records matched "{result.query}".</p>
            )}
          </div>
        )}
      </div>

      {/* Document QR / Code Verification */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          <h2 className="font-display text-lg font-bold">Public Document Authenticity Verification</h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Verify approved public proposals and statutory notices using their BHU-NEXA Document Code or QR verification link.
        </p>
        <form onSubmit={handleVerifyDoc} className="flex flex-col sm:flex-row gap-3">
          <input
            value={docCode}
            onChange={(e) => setDocCode(e.target.value)}
            placeholder="e.g. DOC-PRP-001 or DOC-NTC-001"
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-4 py-2 text-sm font-mono"
          />
          <button
            type="submit"
            className="rounded-lg border border-[#071C35] dark:border-emerald-500 px-5 py-2 text-sm font-semibold text-[#071C35] dark:text-emerald-400 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Verify Hash
          </button>
        </form>

        {verifyResult && (
          <div
            className={`rounded-lg border p-4 text-xs ${
              verifyResult.verified
                ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                : 'border-red-200 bg-red-50/70 dark:border-red-900 dark:bg-red-950/30 text-red-800 dark:text-red-300'
            }`}
          >
            {verifyResult.verified ? (
              <div className="space-y-1">
                <p className="font-semibold">Verified Approved Public Document</p>
                <p>{verifyResult.document.title} ({verifyResult.document.docCode} · v{verifyResult.document.version})</p>
                <p className="font-mono">Integrity Digest: {verifyResult.document.verificationHash}</p>
              </div>
            ) : (
              <p>{verifyResult.error}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
