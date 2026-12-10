import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MessageSquareWarning,
  Plus,
  Send,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { apiGet, apiPatch, apiPost } from '../../services/api';

interface GrievanceRecord {
  id: number;
  ticketRef: string;
  projectId: number | null;
  parcelId: number | null;
  complainantName: string;
  category: string;
  priority: string;
  subject: string;
  description: string;
  status: string;
  resolutionDeadline: string;
  resolutionNotes: string | null;
  escalated: boolean;
  createdAt: string;
}

interface ProjectOption {
  id: number;
  projectCode: string;
  name: string;
}

const STATUSES = ['ALL', 'open', 'assigned', 'under_review', 'awaiting_information', 'resolved', 'reopened', 'closed'] as const;

export const GrievancesPage: React.FC = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showCreate, setShowCreate] = useState(false);

  // Create form
  const [projectId, setProjectId] = useState<number>(0);
  const [category, setCategory] = useState('Compensation Discrepancy');
  const [priority, setPriority] = useState<'critical' | 'high' | 'medium' | 'low'>('high');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  // Officer Update Modal
  const [editing, setEditing] = useState<GrievanceRecord | null>(null);
  const [nextStatus, setNextStatus] = useState('under_review');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [escalated, setEscalated] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canManage =
    profile &&
    ['national_super_admin', 'state_admin', 'district_collector', 'finance_officer', 'rr_officer'].includes(profile.role);

  const { data: grievancesData, isLoading } = useQuery({
    queryKey: ['grievances'],
    queryFn: () => apiGet<{ grievances: GrievanceRecord[] }>('/api/grievances'),
  });

  const { data: projectsData } = useQuery({
    queryKey: ['grv-projects'],
    queryFn: () => apiGet<{ projects: ProjectOption[] }>('/api/projects'),
  });

  const allGrievances = grievancesData?.grievances ?? [];
  const projects = projectsData?.projects ?? [];
  const filtered = statusFilter === 'ALL' ? allGrievances : allGrievances.filter((g) => g.status === statusFilter);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiPost<{ grievance: GrievanceRecord }>('/api/grievances', {
        projectId: projectId || undefined,
        category,
        priority,
        subject: subject.trim(),
        description: description.trim(),
      });
      setSubject('');
      setDescription('');
      setShowCreate(false);
      setFeedback(`Registered grievance ticket ${res.grievance.ticketRef} with 14-day SLA deadline (${res.grievance.resolutionDeadline}).`);
      queryClient.invalidateQueries({ queryKey: ['grievances'] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to submit grievance.');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEdit = (g: GrievanceRecord) => {
    setEditing(g);
    setNextStatus(g.status);
    setResolutionNotes(g.resolutionNotes ?? '');
    setEscalated(g.escalated);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await apiPatch(`/api/grievances/${editing.id}`, {
        status: nextStatus,
        resolutionNotes: resolutionNotes.trim() || undefined,
        escalated,
      });
      setEditing(null);
      setFeedback(`Updated ticket ${editing.ticketRef} to "${nextStatus.replace(/_/g, ' ')}".`);
      queryClient.invalidateQueries({ queryKey: ['grievances'] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update ticket.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#071C35] dark:text-white">
            Grievance Redressal & SLA Escalation Desk
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track landowner compensation, survey boundary, and R&R benefit grievances with 14-day SLA monitoring.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#071C35] dark:bg-[#123B65] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2B4E] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          File New Grievance
        </button>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Create Form */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">Register Grievance Ticket</h2>
            <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-600">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Project Corridor</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
              >
                <option value={0}>General / Unlinked</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.projectCode} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
              >
                <option>Compensation Discrepancy</option>
                <option>Survey & Boundary Dispute</option>
                <option>R&R Housing & Livelihood Delay</option>
                <option>Bank Account / Disbursement Failure</option>
                <option>Notice & Hearing Opportunity</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as typeof priority)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Concise summary of the grievance"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
              required
              minLength={5}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Detailed Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include survey number, village, award reference, or bank verification context..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
              required
              minLength={10}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D625B] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {saving ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      )}

      {/* Status Filter Row */}
      <div className="flex flex-wrap gap-2">
        {STATUSES.map((st) => {
          const count = st === 'ALL' ? allGrievances.length : allGrievances.filter((g) => g.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-[#071C35] text-white dark:bg-[#123B65]'
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B172A] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {st.replace(/_/g, ' ')} <span className="opacity-70 tabular-nums">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Tickets List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-8 text-center text-sm text-slate-500">
            Loading grievance tickets...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-8 text-center text-sm text-slate-500">
            No grievances match the selected status filter.
          </div>
        ) : (
          filtered.map((g) => (
            <div
              key={g.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-5 flex flex-wrap items-start justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="font-mono font-bold text-[#071C35] dark:text-white">{g.ticketRef}</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-semibold text-slate-600 dark:text-slate-300">{g.category}</span>
                  <span className="text-slate-400">·</span>
                  <span
                    className={`font-semibold uppercase ${
                      g.priority === 'critical'
                        ? 'text-red-600'
                        : g.priority === 'high'
                        ? 'text-amber-600'
                        : 'text-slate-500'
                    }`}
                  >
                    {g.priority} Priority
                  </span>
                  {g.escalated && (
                    <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Escalated
                    </span>
                  )}
                </div>
                <h3 className="font-display text-base font-bold text-[#071C35] dark:text-white">{g.subject}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{g.description}</p>
                {g.resolutionNotes && (
                  <p className="mt-2 rounded-lg bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-[#071C35] dark:text-white">Officer Remarks: </span>
                    {g.resolutionNotes}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
                  <span>Filed by {g.complainantName}</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="h-3.5 w-3.5" />
                    SLA Deadline: {g.resolutionDeadline}
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="text-xs font-bold uppercase tracking-wide text-[#0F766E] dark:text-emerald-400">
                  {g.status.replace(/_/g, ' ')}
                </span>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(g)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <MessageSquareWarning className="h-3.5 w-3.5" />
                    Update / Resolve
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Officer Action Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleUpdate}
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B172A] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#071C35] dark:text-white">
                Action Grievance {editing.ticketRef}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Workflow Status</label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
              >
                {STATUSES.filter((s) => s !== 'ALL').map((st) => (
                  <option key={st} value={st}>
                    {st.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Resolution / Action Notes
              </label>
              <textarea
                rows={3}
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="Record hearing date, bank re-verification outcome, or resolution order..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={escalated}
                onChange={(e) => setEscalated(e.target.checked)}
                className="h-4 w-4 rounded accent-red-600"
              />
              <span>Escalate to District Collector / State Nodal Officer</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#071C35] dark:bg-[#123B65] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Action'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
