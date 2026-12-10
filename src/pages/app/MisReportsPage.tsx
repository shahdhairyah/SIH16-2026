import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import { Download, FileBarChart2, FileSpreadsheet, Printer } from 'lucide-react';
import { apiGet, formatInr } from '../../services/api';

type ReportKey =
  | 'national_projects'
  | 'state_comparison'
  | 'delayed_projects'
  | 'parcels_register'
  | 'compensation_ledger'
  | 'pending_payments'
  | 'rr_families'
  | 'grievances_sla';

export const MisReportsPage: React.FC = () => {
  const [reportKey, setReportKey] = useState<ReportKey>('national_projects');
  const [stateFilter, setStateFilter] = useState<string>('ALL');

  const { data: dashData } = useQuery({
    queryKey: ['mis-dashboard'],
    queryFn: () => apiGet<any>('/api/dashboard'),
  });
  const { data: parcelsData } = useQuery({
    queryKey: ['mis-parcels'],
    queryFn: () => apiGet<{ parcels: any[] }>('/api/parcels'),
  });
  const { data: compData } = useQuery({
    queryKey: ['mis-comp'],
    queryFn: () => apiGet<{ assessments: any[] }>('/api/compensation'),
  });
  const { data: rrData } = useQuery({
    queryKey: ['mis-rr'],
    queryFn: () => apiGet<{ families: any[] }>('/api/rehabilitation'),
  });
  const { data: grvData } = useQuery({
    queryKey: ['mis-grv'],
    queryFn: () => apiGet<{ grievances: any[] }>('/api/grievances'),
  });

  const generatedAt = useMemo(() => new Date().toLocaleString('en-IN'), [reportKey, stateFilter]);

  const { title, subtitle, units, columns, rows } = useMemo(() => {
    const projects: any[] = dashData?.projects ?? [];
    const scopedProjects =
      stateFilter === 'ALL' ? projects : projects.filter((p) => p.stateCode === stateFilter || p.stateName === stateFilter);

    switch (reportKey) {
      case 'state_comparison': {
        const list: any[] = dashData?.analytics?.stateComparison ?? [];
        const filtered = stateFilter === 'ALL' ? list : list.filter((s) => s.stateCode === stateFilter);
        return {
          title: 'State-Wise Land Acquisition Comparison MIS',
          subtitle: 'Aggregated proposed, notified, acquired, and possession area across Indian States & UTs',
          units: 'Area in Hectares (Ha)',
          columns: ['State', 'Code', 'Projects', 'Delayed', 'Proposed (Ha)', 'Notified (Ha)', 'Acquired (Ha)', 'Possession (Ha)'],
          rows: filtered.map((s) => [
            s.state,
            s.stateCode,
            s.projects,
            s.delayed,
            Number(s.proposedHa).toFixed(2),
            Number(s.notifiedHa).toFixed(2),
            Number(s.acquiredHa).toFixed(2),
            Number(s.possessionHa).toFixed(2),
          ]),
        };
      }
      case 'delayed_projects': {
        const delayed = scopedProjects.filter((p) => p.isDelayed);
        return {
          title: 'Delayed Projects & SLA Escalation Register',
          subtitle: 'Corridors exceeding statutory stage timelines requiring District Collector / Ministry review',
          units: 'Delay in Days · Budget in INR Crore',
          columns: ['Project Code', 'Corridor Name', 'State', 'Current Stage', 'Delay (Days)', 'Risk Score', 'Budget (Cr)'],
          rows: delayed.map((p) => [
            p.projectCode,
            p.name,
            p.stateName,
            p.currentStage.replace(/_/g, ' '),
            p.delayDays,
            `${p.riskScore} (${p.riskCategory})`,
            p.totalBudgetCr,
          ]),
        };
      }
      case 'parcels_register': {
        const parcels: any[] = parcelsData?.parcels ?? [];
        const filtered = stateFilter === 'ALL' ? parcels : parcels.filter((p) => p.stateName === stateFilter || p.parcelCode.includes(stateFilter));
        return {
          title: 'Geo-Tagged Land Parcel & Cadastral Status Register',
          subtitle: 'Survey-level land parcel area, acquisition status, possession status, and GIS overlap flags',
          units: 'Area in Hectares (Ha)',
          columns: ['Parcel Code', 'State', 'District', 'Village', 'Survey No', 'Area (Ha)', 'Acquisition', 'Possession', 'GIS Flag'],
          rows: filtered.map((p) => [
            p.parcelCode,
            p.stateName,
            p.districtName,
            p.villageName,
            p.surveyNumber,
            p.proposedAreaHa,
            p.acquisitionStatus,
            p.possessionStatus,
            p.hasOverlapFlag || p.duplicateFlag ? 'FLAGGED' : 'Clear',
          ]),
        };
      }
      case 'compensation_ledger': {
        const list: any[] = compData?.assessments ?? [];
        return {
          title: 'Compensation Assessment & Disbursement Ledger',
          subtitle: 'RFCTLARR Act 2013 rule-versioned compensation assessments, solatium, and disbursements',
          units: 'Currency in Indian Rupees (INR)',
          columns: ['Assessment Ref', 'Beneficiary', 'Rule Version', 'Assessed (INR)', 'Disbursed (INR)', 'Payment Status', 'Reconciliation'],
          rows: list.map((c) => [
            c.assessmentRef,
            c.beneficiaryName,
            c.ruleVersion,
            formatInr(c.totalAssessedInr),
            formatInr(c.disbursedInr),
            c.paymentStatus.replace(/_/g, ' '),
            c.reconciliationStatus,
          ]),
        };
      }
      case 'pending_payments': {
        const list: any[] = (compData?.assessments ?? []).filter((c) => c.paymentStatus !== 'disbursed');
        return {
          title: 'Pending Compensation Disbursements Action List',
          subtitle: 'Approved or partially paid beneficiaries awaiting balance disbursement or bank verification',
          units: 'Currency in Indian Rupees (INR)',
          columns: ['Assessment Ref', 'Beneficiary', 'Assessed (INR)', 'Disbursed (INR)', 'Pending Balance (INR)', 'Status'],
          rows: list.map((c) => {
            const pending = Math.max(0, Number(c.totalAssessedInr) - Number(c.disbursedInr));
            return [
              c.assessmentRef,
              c.beneficiaryName,
              formatInr(c.totalAssessedInr),
              formatInr(c.disbursedInr),
              formatInr(pending),
              c.paymentStatus.replace(/_/g, ' '),
            ];
          }),
        };
      }
      case 'rr_families': {
        const list: any[] = rrData?.families ?? [];
        return {
          title: 'Rehabilitation & Resettlement (R&R) Affected Families Register',
          subtitle: 'Tracking housing, livelihood, employment support, and resettlement colony progress',
          units: 'Benefits in INR · Completion %',
          columns: ['Family Code', 'Head of Family', 'State', 'District', 'Displaced', 'Resettlement Site', 'Housing', 'Completion %'],
          rows: list.map((f) => [
            f.familyCode,
            f.headName,
            f.stateName,
            f.districtName,
            f.isDisplaced ? 'Yes' : 'No',
            f.resettlementSite,
            f.housingAssistanceStatus,
            `${f.completionPercent}%`,
          ]),
        };
      }
      case 'grievances_sla': {
        const list: any[] = grvData?.grievances ?? [];
        return {
          title: 'Citizen Grievance & SLA Compliance Report',
          subtitle: 'Ticket-wise grievance status, priority, escalation flags, and statutory resolution deadlines',
          units: 'Dates in ISO YYYY-MM-DD',
          columns: ['Ticket Ref', 'Complainant', 'Category', 'Priority', 'Status', 'SLA Deadline', 'Escalated'],
          rows: list.map((g) => [
            g.ticketRef,
            g.complainantName,
            g.category,
            g.priority,
            g.status.replace(/_/g, ' '),
            g.resolutionDeadline,
            g.escalated ? 'Yes' : 'No',
          ]),
        };
      }
      case 'national_projects':
      default:
        return {
          title: 'National Land Acquisition Projects Master MIS',
          subtitle: 'End-to-end corridor progress across ministries, states, areas, and lifecycle stages',
          units: 'Area in Hectares (Ha) · Budget in INR Crore',
          columns: ['Project Code', 'Project Name', 'Ministry', 'State', 'Stage', 'Proposed (Ha)', 'Acquired (Ha)', 'Budget (Cr)', 'Status'],
          rows: scopedProjects.map((p) => [
            p.projectCode,
            p.name,
            p.ministry,
            p.stateName,
            p.currentStage.replace(/_/g, ' '),
            p.proposedAreaHa,
            p.acquiredAreaHa,
            p.totalBudgetCr,
            p.status,
          ]),
        };
    }
  }, [reportKey, stateFilter, dashData, parcelsData, compData, rrData, grvData]);

  const handleExportCsv = () => {
    const headerLines = [
      `"BHU-NEXA — ${title}"`,
      `"Jurisdiction Scope: ${stateFilter === 'ALL' ? 'All India (SIH 2026 Demonstration Dataset)' : stateFilter} | Units: ${units} | Generated: ${generatedAt}"`,
      '',
      columns.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','),
    ];
    const dataLines = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    const csv = [...headerLines, ...dataLines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bhu-nexa-${reportKey}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportXlsx = () => {
    const sheetData = [
      [`BHU-NEXA — ${title}`],
      [`Jurisdiction: ${stateFilter} | Units: ${units} | Generated: ${generatedAt} | SIH 2026 Demo Data`],
      [],
      columns,
      ...rows,
    ];
    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'BHU-NEXA MIS');
    XLSX.writeFile(wb, `bhu-nexa-${reportKey}-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#071C35] dark:text-white flex items-center gap-2">
            <FileBarChart2 className="h-6 w-6 text-[#123B65] dark:text-sky-400" />
            MIS Reporting & Statutory Exports
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Generate standardized national, state, compensation, R&R, and SLA compliance registers in CSV, Excel (.xlsx), or printable PDF format.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B172A] px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportXlsx}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D625B] whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#071C35] dark:bg-[#123B65] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D2B4E] whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Config Bar */}
      <div className="grid md:grid-cols-3 gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-4 no-print">
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-500 mb-1">Report Template</label>
          <select
            value={reportKey}
            onChange={(e) => setReportKey(e.target.value as ReportKey)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm font-medium"
          >
            <option value="national_projects">1. National Land Acquisition Master Register</option>
            <option value="state_comparison">2. State-Wise Progress & Area Comparison</option>
            <option value="delayed_projects">3. Delayed Projects & SLA Risk Register</option>
            <option value="parcels_register">4. Geo-Tagged Land Parcels & GIS Flag Register</option>
            <option value="compensation_ledger">5. Compensation Assessment & Disbursement Ledger</option>
            <option value="pending_payments">6. Pending Disbursements Action List</option>
            <option value="rr_families">7. Rehabilitation & Resettlement (R&R) Families Register</option>
            <option value="grievances_sla">8. Citizen Grievances & SLA Compliance Register</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Jurisdiction Filter</label>
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm font-medium"
          >
            <option value="ALL">All India (National Scope)</option>
            <option value="GJ">Gujarat (GJ)</option>
            <option value="MH">Maharashtra (MH)</option>
            <option value="UP">Uttar Pradesh (UP)</option>
            <option value="RJ">Rajasthan (RJ)</option>
            <option value="KA">Karnataka (KA)</option>
            <option value="TN">Tamil Nadu (TN)</option>
            <option value="MP">Madhya Pradesh (MP)</option>
            <option value="OD">Odisha (OD)</option>
          </select>
        </div>
      </div>

      {/* Printable Statutory Report Sheet */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 p-5 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-semibold uppercase tracking-wider text-[#0F766E]">
              BHU-NEXA · SIH 2026 Demonstration MIS Output
            </span>
            <span className="tabular-nums">Generated: {generatedAt}</span>
          </div>
          <h2 className="font-display text-lg font-bold text-[#071C35] dark:text-white">{title}</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {subtitle} · <strong>Units:</strong> {units} · <strong>Jurisdiction:</strong>{' '}
            {stateFilter === 'ALL' ? 'All India' : stateFilter} · <strong>Rows:</strong> {rows.length}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1B2E] text-xs font-semibold text-slate-500">
              <tr>
                {columns.map((col) => (
                  <th key={col} className="px-4 py-3 whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-8 text-center text-slate-500">
                    No records match the current report template and jurisdiction filter.
                  </td>
                </tr>
              ) : (
                rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-2.5 text-slate-700 dark:text-slate-200">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
