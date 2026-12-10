import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  Bell,
  CheckCircle2,
  Database,
  PlugZap,
  RefreshCw,
  Save,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ROLE_LABELS, type StakeholderRole, useAuth } from '../../hooks/useAuth';
import { apiGet, apiPatch, apiPost } from '../../services/api';

export const AdminPortalPage: React.FC<{ initialTab?: 'users' | 'audit' | 'integrations' | 'master' }> = ({
  initialTab = 'users',
}) => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'users' | 'audit' | 'integrations' | 'master'>(initialTab);
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isAdmin = profile?.role === 'national_super_admin' || profile?.role === 'state_admin';
  const canViewAudit =
    profile && ['national_super_admin', 'central_ministry_officer', 'state_admin', 'auditor'].includes(profile.role);

  const { data: usersData } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => apiGet<{ users: any[] }>('/api/admin/users'),
    enabled: Boolean(isAdmin),
  });
  const { data: auditData } = useQuery({
    queryKey: ['admin-audit'],
    queryFn: () => apiGet<{ auditLogs: any[] }>('/api/admin/audit-logs'),
    enabled: Boolean(canViewAudit),
  });
  const { data: integrationsData } = useQuery({
    queryKey: ['admin-integrations'],
    queryFn: () => apiGet<{ integrations: any[] }>('/api/admin/integrations'),
    enabled: Boolean(canViewAudit),
  });
  const { data: masterData } = useQuery({
    queryKey: ['admin-master'],
    queryFn: () => apiGet<{ states: any[]; districts: any[]; organizations: any[]; compensationRules: any[] }>('/api/master-data'),
  });

  const handleUpdateUser = async (userId: number, patch: { role?: StakeholderRole; stateScope?: string | null; isActive?: boolean }) => {
    setBusyId(userId);
    setFeedback(null);
    try {
      await apiPatch(`/api/admin/users/${userId}`, patch);
      setFeedback('Updated user governance role and recorded immutable audit trail entry.');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit'] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to update user (Super Admin required).');
    } finally {
      setBusyId(null);
    }
  };

  const handleSyncAdapter = async (adapterKey: string) => {
    setBusyId(adapterKey);
    setFeedback(null);
    try {
      const res = await apiPost<{ adapter: { name: string; syncedRecords: number } }>(
        `/api/admin/integrations/${adapterKey}/sync`,
        {}
      );
      setFeedback(`Sandbox verification sync completed for ${res.adapter.name} (${res.adapter.syncedRecords} sandbox records).`);
      queryClient.invalidateQueries({ queryKey: ['admin-integrations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit'] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to run adapter sync.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#071C35] dark:text-white flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-[#0F766E]" />
          Governance, RBAC, Audit Trail & Government API Sandbox
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage 10 stakeholder roles, state jurisdiction scopes, immutable audit logs, master registries, and sandbox government interoperability adapters.
        </p>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'users', label: 'RBAC & User Governance', icon: <Users className="h-4 w-4" /> },
          { id: 'audit', label: 'Immutable Audit Logs', icon: <Activity className="h-4 w-4" /> },
          { id: 'integrations', label: 'Sandbox Gov API Adapters', icon: <PlugZap className="h-4 w-4" /> },
          { id: 'master', label: 'Master Data Registry', icon: <Database className="h-4 w-4" /> },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-[#071C35] text-white dark:bg-[#123B65]'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B172A] text-slate-600 dark:text-slate-300'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {/* RBAC USERS */}
      {tab === 'users' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] overflow-hidden">
          {!isAdmin ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Restricted to National Super Admin and State Government Admin accounts.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1B2E] text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-4 py-3">User & Email</th>
                    <th className="px-4 py-3">Stakeholder Role</th>
                    <th className="px-4 py-3">Jurisdiction Scope</th>
                    <th className="px-4 py-3 text-right">Account Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(usersData?.users ?? []).map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#071C35] dark:text-white">{u.fullName}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          disabled={profile?.role !== 'national_super_admin' || busyId === u.id}
                          value={u.role}
                          onChange={(e) => handleUpdateUser(u.id, { role: e.target.value as StakeholderRole })}
                          className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-2.5 py-1.5 text-xs font-medium"
                        >
                          {(Object.keys(ROLE_LABELS) as StakeholderRole[]).map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          disabled={profile?.role !== 'national_super_admin' || busyId === u.id}
                          value={u.stateScope || ''}
                          onChange={(e) => handleUpdateUser(u.id, { stateScope: e.target.value || null })}
                          className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-2.5 py-1.5 text-xs"
                        >
                          <option value="">National (All States)</option>
                          {(masterData?.states ?? []).map((s) => (
                            <option key={s.code} value={s.code}>
                              {s.name} ({s.code})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={profile?.role !== 'national_super_admin' || busyId === u.id}
                          onClick={() => handleUpdateUser(u.id, { isActive: !u.isActive })}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                            u.isActive
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Suspended'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* AUDIT LOGS */}
      {tab === 'audit' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] overflow-hidden">
          {!canViewAudit ? (
            <div className="p-8 text-center text-sm text-slate-500">Audit logs are restricted to authorized oversight officers.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1B2E] text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Actor & Role</th>
                    <th className="px-4 py-3">Action & Entity</th>
                    <th className="px-4 py-3">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(auditData?.auditLogs ?? []).map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-500 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-[#071C35] dark:text-white">{log.actorEmail}</p>
                        <p className="text-xs text-slate-500">{log.actorRole}</p>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs">
                        <span className="font-semibold text-[#0F766E]">{log.action}</span>
                        <div className="text-slate-400">
                          {log.entityType}:{log.entityId}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">{log.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SANDBOX GOV API ADAPTERS */}
      {tab === 'integrations' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
            <strong>Interoperability Notice:</strong> Adapters below demonstrate standardized API contracts (Bhoomi/Bhulekh RoR, Bhuvan GIS, PFMS Payment Ledger, DigiLocker, SMS/Email Gateway) running in <strong>Sandbox Simulation Mode</strong> with no live government credentials.
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(integrationsData?.integrations ?? []).map((ad) => (
              <div
                key={ad.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-500">{ad.adapterKey}</span>
                    <span className="font-semibold uppercase text-emerald-700 dark:text-emerald-400">{ad.mode} · {ad.status}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#071C35] dark:text-white">{ad.name}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{ad.description}</p>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
                  <span className="text-slate-500 tabular-nums">{ad.syncedRecords} synced records</span>
                  {isAdmin && (
                    <button
                      type="button"
                      disabled={busyId === ad.adapterKey}
                      onClick={() => handleSyncAdapter(ad.adapterKey)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-3 py-1 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${busyId === ad.adapterKey ? 'animate-spin' : ''}`} />
                      Test Sync
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MASTER DATA */}
      {tab === 'master' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">
              Registered States & UTs ({masterData?.states.length ?? 0})
            </h2>
            <div className="grid sm:grid-cols-2 gap-2 text-xs">
              {(masterData?.states ?? []).map((st) => (
                <div key={st.code} className="rounded-lg border border-slate-100 dark:border-slate-800 p-2.5 flex justify-between">
                  <span className="font-semibold">{st.name}</span>
                  <span className="font-mono text-slate-400">{st.code}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">
              Compensation Rules & Agencies ({masterData?.organizations.length ?? 0})
            </h2>
            <div className="space-y-2 text-xs">
              {(masterData?.compensationRules ?? []).map((rule) => (
                <div key={rule.id} className="rounded-lg border border-slate-100 dark:border-slate-800 p-3">
                  <p className="font-semibold text-[#071C35] dark:text-white">{rule.ruleVersion} — {rule.title}</p>
                  <p className="text-slate-500 mt-0.5">
                    Rural Multiplier: {rule.ruralMultiplier}x · Urban Multiplier: {rule.urbanMultiplier}x · Solatium: {rule.solatiumPercent}%
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ProfileSettingsPage: React.FC = () => {
  const { profile, refreshProfile } = useAuth();
  const { i18n } = useTranslation();
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [designation, setDesignation] = useState(profile?.designation ?? '');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'hi' | 'gu'>(
    (profile?.preferredLanguage as 'en' | 'hi' | 'gu') || 'en'
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await apiPatch('/api/auth/profile', { fullName, designation, preferredLanguage });
      i18n.changeLanguage(preferredLanguage);
      await refreshProfile();
      setMsg('Profile preferences updated.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#071C35] dark:text-white">Account Profile & Preferences</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Update display name, official designation, and interface language preference.
        </p>
      </div>
      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 text-sm text-emerald-800 dark:text-emerald-200">
          {msg}
        </div>
      )}
      <form
        onSubmit={handleSave}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-6 space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4 text-xs bg-slate-50 dark:bg-[#0D1B2E] p-3.5 rounded-lg">
          <div>
            <span className="text-slate-500">Email Account</span>
            <p className="font-semibold text-sm">{profile?.email}</p>
          </div>
          <div>
            <span className="text-slate-500">Assigned Role (Server Verified)</span>
            <p className="font-semibold text-sm">{profile ? ROLE_LABELS[profile.role] : ''}</p>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Full Name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Designation / Office</label>
          <input
            type="text"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Preferred Interface Language</label>
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as 'en' | 'hi' | 'gu')}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi)</option>
            <option value="gu">ગુજરાતી (Gujarati)</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#071C35] dark:bg-[#123B65] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2B4E]"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </form>
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiGet<{ notifications: any[] }>('/api/notifications'),
  });

  const handleMarkAll = async () => {
    await apiPost('/api/notifications/mark-all-read', {});
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#071C35] dark:text-white flex items-center gap-2">
            <Bell className="h-6 w-6 text-amber-500" />
            Statutory Alerts & Notification Center
          </h1>
        </div>
        <button
          type="button"
          onClick={handleMarkAll}
          className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Mark All Read
        </button>
      </div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] divide-y divide-slate-100 dark:divide-slate-800">
        {(data?.notifications ?? []).map((n) => (
          <div key={n.id} className="p-4 flex items-start justify-between gap-4">
            <div>
              <p className="font-semibold text-sm text-[#071C35] dark:text-white">{n.title}</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{n.message}</p>
            </div>
            <span className="text-xs font-semibold uppercase text-slate-400 shrink-0">{n.severity}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
