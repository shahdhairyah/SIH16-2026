import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '../../services/api';

export const WorkflowsPage: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', 'ALL', 'ALL', 'ALL'],
    queryFn: () => apiGet<any>('/api/dashboard'),
  });

  const deadlines = data?.analytics?.upcomingDeadlines ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Workflow Routing & Approval Queue</h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          Transaction-safe sequential 14-stage acquisition approvals with clarification loops and statutory SLA tracking.
        </p>
      </div>

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Project</th>
                  <th className="px-4 py-3 font-semibold">Active Statutory Stage</th>
                  <th className="px-4 py-3 font-semibold">Assigned Authority</th>
                  <th className="px-4 py-3 font-semibold">Target Deadline</th>
                  <th className="px-4 py-3 font-semibold">SLA Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Decision Console</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {deadlines.map((row: any) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold">{row.projectName}</div>
                      <div className="font-mono text-xs text-slate-500">{row.projectCode} · {row.stateName}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium">{row.stageLabel}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">{row.assignedOfficer}</td>
                    <td className="px-4 py-3.5 font-mono text-xs">{row.deadlineDate}</td>
                    <td className="px-4 py-3.5 text-xs font-semibold">
                      {row.isDelayed ? (
                        <span className="text-red-600 dark:text-red-400">Overdue ({row.delayDays}d)</span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400">Active / On Track</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        to={`/app/projects/${row.projectId}`}
                        className="rounded-lg bg-[#071C35] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600 whitespace-nowrap"
                      >
                        Review & Transition
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
