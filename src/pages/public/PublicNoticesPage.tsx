import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { publicGet } from '../../services/api';

export const PublicNoticesPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const { data, isLoading } = useQuery({
    queryKey: ['public-overview'],
    queryFn: () => publicGet<{ publicNotices: any[]; datasetLabel: string }>('/api/public/overview'),
  });

  const notices = (data?.publicNotices ?? []).filter((n) => {
    const matchesSearch =
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.noticeRef.toLowerCase().includes(search.toLowerCase()) ||
      n.summary.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === 'ALL' || n.noticeType === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 space-y-6">
      <div>
        <p className="text-xs text-slate-500">{data?.datasetLabel ?? 'SIH 2026 Demonstration Data'}</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#071C35] dark:text-white">
          Published Statutory Acquisition Notices
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Public Section 11 Preliminary Notifications, Section 19 Declarations, and hearing schedules.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by reference, district, or corridor name..."
          className="flex-1 min-w-[240px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-4 py-2 text-sm"
        />
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 text-xs">
          {['ALL', 'Section 11 Preliminary', 'Section 19 Declaration'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                typeFilter === t
                  ? 'bg-white dark:bg-[#071C35] text-[#071C35] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t === 'ALL' ? 'All Notices' : t}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ) : notices.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-10 text-center text-sm text-slate-500">
          No published notices match your filter.
        </div>
      ) : (
        <div className="space-y-4">
          {notices.map((n) => (
            <article
              key={n.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-mono font-medium text-[#123B65] dark:text-emerald-400">
                  {n.noticeRef} · {n.sectionRef} · {n.noticeType}
                </span>
                <span className="font-mono">
                  Issued {n.issueDate} · Deadline {n.responseDeadline}
                </span>
              </div>
              <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">{n.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{n.summary}</p>
              <p className="text-xs text-slate-500">
                Channel: {n.publicationChannel} · Affected Parcels: {n.affectedParcelCount} · Signatory: {n.approvedBy ?? 'District Authority'}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
