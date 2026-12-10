import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  FileText,
  IndianRupee,
  MapPin,
  MessageSquareWarning,
  Scale,
  Send,
  Users,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { apiGet, apiPost, formatInr, publicGet } from '../../services/api';

export const CitizenPortalPage: React.FC<{ initialTab?: string }> = ({ initialTab = 'overview' }) => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState(initialTab);
  const [grvSubject, setGrvSubject] = useState('');
  const [grvCategory, setGrvCategory] = useState('Compensation Discrepancy');
  const [grvDescription, setGrvDescription] = useState('');
  const [objNoticeId, setObjNoticeId] = useState<number>(0);
  const [objSummary, setObjSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: parcelsData } = useQuery({
    queryKey: ['citizen-parcels'],
    queryFn: () => apiGet<{ parcels: any[] }>('/api/parcels'),
  });
  const { data: compData } = useQuery({
    queryKey: ['citizen-comp'],
    queryFn: () => apiGet<{ assessments: any[] }>('/api/compensation'),
  });
  const { data: rrData } = useQuery({
    queryKey: ['citizen-rr'],
    queryFn: () => apiGet<{ families: any[] }>('/api/rehabilitation'),
  });
  const { data: grvData } = useQuery({
    queryKey: ['citizen-grv'],
    queryFn: () => apiGet<{ grievances: any[] }>('/api/grievances'),
  });
  const { data: publicData } = useQuery({
    queryKey: ['citizen-public-notices'],
    queryFn: () => publicGet<{ publicNotices: any[] }>('/api/public/overview'),
  });

  const sampleParcels = (parcelsData?.parcels ?? []).slice(0, 6);
  const sampleComp = (compData?.assessments ?? []).slice(0, 6);
  const sampleRr = (rrData?.families ?? []).slice(0, 5);
  const myGrievances = grvData?.grievances ?? [];
  const publicNotices = publicData?.publicNotices ?? [];

  const handleSubmitGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiPost<{ grievance: { ticketRef: string } }>('/api/grievances', {
        category: grvCategory,
        priority: 'medium',
        subject: grvSubject.trim(),
        description: grvDescription.trim(),
      });
      setGrvSubject('');
      setGrvDescription('');
      setFeedback(`Grievance submitted successfully. Reference Number: ${res.grievance.ticketRef}`);
      queryClient.invalidateQueries({ queryKey: ['citizen-grv'] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to submit grievance.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitObjection = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetNotice = publicNotices.find((n) => n.id === objNoticeId) ?? publicNotices[0];
    if (!targetNotice) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiPost('/api/objections', {
        projectId: targetNotice.projectId,
        noticeId: targetNotice.id,
        objectorName: profile?.fullName || 'Citizen Landowner',
        summary: objSummary.trim(),
      });
      setObjSummary('');
      setFeedback(`Section 15 objection recorded against ${targetNotice.noticeRef}. Hearing date will be notified by the LAO.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to register objection.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-6">
        <p className="text-xs font-semibold text-[#0F766E]">Landowner & Citizen Transparency Services</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#071C35] dark:text-white">
          Namaste, {profile?.fullName || 'Citizen'}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Inspect parcel status, RFCTLARR compensation breakdown, Rehabilitation & Resettlement entitlements, file Section 15 objections, or track grievance tickets.
        </p>

        <div className="mt-5 grid sm:grid-cols-4 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <MapPin className="h-4 w-4 text-[#0F766E]" />
              <span>Linked Parcels View</span>
            </div>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums">{sampleParcels.length}</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <IndianRupee className="h-4 w-4 text-[#123B65] dark:text-sky-400" />
              <span>Compensation Records</span>
            </div>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums">{sampleComp.length}</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Users className="h-4 w-4 text-amber-600" />
              <span>R&R Entitlements</span>
            </div>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums">{sampleRr.length}</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <MessageSquareWarning className="h-4 w-4 text-rose-600" />
              <span>Active Tickets</span>
            </div>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums">{myGrievances.length}</p>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Citizen Service Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'overview', label: 'Parcels & Compensation' },
          { id: 'rehabilitation', label: 'R&R Entitlements' },
          { id: 'objections', label: 'File Section 15 Objection' },
          { id: 'grievances', label: 'My Grievances & Support' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-[#071C35] text-white dark:bg-[#123B65]'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B172A] text-slate-600 dark:text-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">
              Survey Parcels & Acquisition Status
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sampleParcels.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-semibold text-[#071C35] dark:text-white">
                      {p.parcelCode} · Survey {p.surveyNumber}
                    </p>
                    <p className="text-xs text-slate-500">
                      {p.villageName}, {p.districtName} ({p.stateName}) · {p.proposedAreaHa} Ha
                    </p>
                  </div>
                  <span className="text-xs font-semibold capitalize text-[#0F766E] dark:text-emerald-400">
                    {String(p.acquisitionStatus).replace(/_/g, ' ')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">
              Compensation Assessment & Payment Status
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sampleComp.map((c) => (
                <div key={c.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-semibold text-[#071C35] dark:text-white">{c.beneficiaryName}</p>
                    <p className="text-xs text-slate-500">
                      {c.assessmentRef} · {c.ruleVersion}
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-bold text-[#071C35] dark:text-white">{formatInr(c.totalAssessedInr)}</p>
                    <p className="text-xs text-slate-500 capitalize">
                      Paid: {formatInr(c.disbursedInr)} ({String(c.paymentStatus).replace(/_/g, ' ')})
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'rehabilitation' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">
            Rehabilitation & Resettlement Entitlement Tracker
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {sampleRr.map((f) => (
              <div key={f.id} className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#071C35] dark:text-white">{f.familyCode}</span>
                  <span className="text-xs font-semibold text-[#0F766E] tabular-nums">{f.completionPercent}% Complete</span>
                </div>
                <p className="font-semibold">{f.headName}</p>
                <p className="text-xs text-slate-500">
                  Site: {f.resettlementSite} · {f.districtName}, {f.stateName}
                </p>
                <div className="flex flex-wrap gap-3 text-xs pt-1">
                  <span>Housing: <strong>{f.housingAssistanceStatus}</strong></span>
                  <span>Livelihood: <strong>{f.livelihoodAssistanceStatus}</strong></span>
                  <span>Benefit: <strong>{formatInr(f.totalBenefitInr)}</strong></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'objections' && (
        <form
          onSubmit={handleSubmitObjection}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-6 space-y-4 max-w-2xl"
        >
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-[#123B65] dark:text-sky-400" />
            <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">
              Submit Section 15 Statutory Objection
            </h2>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Select Published Statutory Notice
            </label>
            <select
              value={objNoticeId || publicNotices[0]?.id || 0}
              onChange={(e) => setObjNoticeId(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
            >
              {publicNotices.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.noticeRef} — {n.title} (Deadline: {n.responseDeadline})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Grounds of Objection (Survey Area, Land Classification, or Public Purpose)
            </label>
            <textarea
              rows={4}
              value={objSummary}
              onChange={(e) => setObjSummary(e.target.value)}
              placeholder="Explain your objection clearly along with survey number and supporting grounds..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
              required
              minLength={10}
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#071C35] dark:bg-[#123B65] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2B4E] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Submitting Objection...' : 'Submit Statutory Objection'}
          </button>
        </form>
      )}

      {tab === 'grievances' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSubmitGrievance}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-6 space-y-4"
          >
            <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">
              Submit a Grievance Ticket
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Category</label>
              <select
                value={grvCategory}
                onChange={(e) => setGrvCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
              >
                <option>Compensation Discrepancy</option>
                <option>Survey & Boundary Dispute</option>
                <option>R&R Housing & Livelihood Delay</option>
                <option>Bank Account / Disbursement Failure</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Subject</label>
              <input
                type="text"
                value={grvSubject}
                onChange={(e) => setGrvSubject(e.target.value)}
                placeholder="Brief summary of issue"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
                required
                minLength={5}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Details</label>
              <textarea
                rows={4}
                value={grvDescription}
                onChange={(e) => setGrvDescription(e.target.value)}
                placeholder="Describe your grievance with parcel or award reference..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
                required
                minLength={10}
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D625B] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Filing...' : 'File Grievance'}
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">Your Tracked Tickets</h2>
              <Link to="/track" className="text-xs font-semibold text-[#123B65] dark:text-sky-400 hover:underline flex items-center gap-1">
                <FileText className="h-3.5 w-3.5" />
                Public Case Tracker
              </Link>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {myGrievances.map((g) => (
                <div key={g.id} className="py-3 space-y-1 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold">{g.ticketRef}</span>
                    <span className="text-xs font-semibold uppercase text-[#0F766E]">{String(g.status).replace(/_/g, ' ')}</span>
                  </div>
                  <p className="font-medium text-[#071C35] dark:text-white">{g.subject}</p>
                  <p className="text-xs text-slate-500">SLA Deadline: {g.resolutionDeadline}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
