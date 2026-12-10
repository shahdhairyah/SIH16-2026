import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, Search } from 'lucide-react';
import { IndiaGisMap } from '../../components/maps/IndiaGisMap';
import { apiGet, formatInr } from '../../services/api';

export const ParcelsPage: React.FC<{ initialTab?: 'parcels' | 'landowners' }> = ({ initialTab = 'parcels' }) => {
  const [tab, setTab] = useState<'parcels' | 'landowners'>(initialTab);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const { data: parcelData, isLoading } = useQuery({
    queryKey: ['parcels', statusFilter],
    queryFn: () =>
      apiGet<{ parcels: any[] }>(statusFilter === 'ALL' ? '/api/parcels' : `/api/parcels?status=${statusFilter}`),
  });

  const { data: ownerData } = useQuery({
    queryKey: ['landowners'],
    queryFn: () => apiGet<{ landowners: any[] }>('/api/landowners'),
  });

  const filteredParcels = (parcelData?.parcels ?? []).filter((p) => {
    const q = search.toLowerCase();
    return (
      !q ||
      p.parcelCode.toLowerCase().includes(q) ||
      p.surveyNumber.toLowerCase().includes(q) ||
      p.villageName.toLowerCase().includes(q) ||
      p.districtName.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredParcels.length / pageSize));
  const pagedParcels = filteredParcels.slice((page - 1) * pageSize, page * pageSize);

  const exportCsv = () => {
    const headers = ['ParcelCode', 'State', 'District', 'Village', 'SurveyNo', 'Subdiv', 'ProposedHa', 'VerifiedHa', 'Classification', 'AcquisitionStatus', 'CompensationStatus', 'OverlapFlag'];
    const lines = [
      headers.join(','),
      ...filteredParcels.map((p) =>
        [
          p.parcelCode,
          p.stateName,
          p.districtName,
          `"${p.villageName}"`,
          p.surveyNumber,
          p.subdivisionNumber,
          p.proposedAreaHa,
          p.verifiedAreaHa,
          p.landClassification,
          p.acquisitionStatus,
          p.compensationStatus,
          p.hasOverlapFlag,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bhu-nexa-parcels-export.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Land Parcels & Ownership Registry</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Paginated parcel survey records with WGS84 verified area, spatial overlap detection, and multi-owner share claims.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <Link
            to="/app/gis"
            className="rounded-lg bg-[#071C35] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600"
          >
            Digitize on GIS Map
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab('parcels')}
            className={`rounded-md px-3 py-1.5 font-semibold ${tab === 'parcels' ? 'bg-white dark:bg-[#071C35] shadow-xs' : 'text-slate-600 dark:text-slate-300'}`}
          >
            Land Parcels ({filteredParcels.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('landowners')}
            className={`rounded-md px-3 py-1.5 font-semibold ${tab === 'landowners' ? 'bg-white dark:bg-[#071C35] shadow-xs' : 'text-slate-600 dark:text-slate-300'}`}
          >
            Landowners ({ownerData?.landowners?.length ?? 0})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search parcel code, survey no, village..."
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] pl-8 pr-3 py-1.5 text-xs w-64"
            />
          </div>
          {tab === 'parcels' && (
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-1.5 text-xs"
            >
              <option value="ALL">All Acquisition Stages</option>
              {['proposed', 'notified', 'surveyed', 'awarded', 'acquired', 'possession_taken'].map((s) => (
                <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {tab === 'parcels' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] overflow-hidden">
          {isLoading ? (
            <div className="p-6 h-48 animate-pulse" />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Parcel Code</th>
                      <th className="px-4 py-3 font-semibold">Survey / Subdiv</th>
                      <th className="px-4 py-3 font-semibold">Village / District</th>
                      <th className="px-4 py-3 font-semibold">Land Class</th>
                      <th className="px-4 py-3 text-right font-semibold">Verified Area (ha)</th>
                      <th className="px-4 py-3 font-semibold">Acquisition</th>
                      <th className="px-4 py-3 font-semibold">Compensation</th>
                      <th className="px-4 py-3 font-semibold">Spatial Integrity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {pagedParcels.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="px-4 py-2.5 font-mono font-semibold">
                          <Link to={`/app/parcels/${p.id}`} className="text-[#123B65] dark:text-emerald-400 hover:underline">
                            {p.parcelCode}
                          </Link>
                        </td>
                        <td className="px-4 py-2.5 font-mono">{p.surveyNumber}/{p.subdivisionNumber}</td>
                        <td className="px-4 py-2.5">{p.villageName}, {p.districtName}</td>
                        <td className="px-4 py-2.5">{p.landClassification}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">{p.verifiedAreaHa}</td>
                        <td className="px-4 py-2.5 capitalize">{String(p.acquisitionStatus).replace(/_/g, ' ')}</td>
                        <td className="px-4 py-2.5 capitalize">{String(p.compensationStatus).replace(/_/g, ' ')}</td>
                        <td className="px-4 py-2.5">
                          {p.hasOverlapFlag || p.duplicateFlag ? (
                            <span className="font-semibold text-red-600 dark:text-red-400">Review Required</span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400">Clean</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 px-4 py-3 text-xs text-slate-500">
                <span>
                  Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredParcels.length)} of {filteredParcels.length} parcels
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="rounded border border-slate-200 dark:border-slate-700 px-2.5 py-1 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="font-mono">{page} / {totalPages}</span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded border border-slate-200 dark:border-slate-700 px-2.5 py-1 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Owner Code</th>
                  <th className="px-4 py-3 font-semibold">Full Name (Synthetic Demo)</th>
                  <th className="px-4 py-3 font-semibold">Village / District</th>
                  <th className="px-4 py-3 font-semibold">State</th>
                  <th className="px-4 py-3 font-semibold">Masked Contact</th>
                  <th className="px-4 py-3 font-semibold">Masked Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(ownerData?.landowners ?? [])
                  .filter((o) => !search || o.fullName.toLowerCase().includes(search.toLowerCase()) || o.ownerCode.toLowerCase().includes(search.toLowerCase()))
                  .map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-2.5 font-mono font-semibold">{o.ownerCode}</td>
                      <td className="px-4 py-2.5 font-medium">{o.fullName}</td>
                      <td className="px-4 py-2.5">{o.villageName}, {o.districtName}</td>
                      <td className="px-4 py-2.5">{o.stateName}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-500">{o.contactMasked}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-500">{o.idRefMasked}</td>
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

export const ParcelDetailPage: React.FC = () => {
  const { id } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ['parcel', id],
    queryFn: () => apiGet<any>(`/api/parcels/${id}`),
    enabled: !!id,
  });

  if (isLoading) return <div className="h-64 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />;
  if (!data?.parcel) return <p className="text-sm text-red-600">Parcel record not found.</p>;

  const pcl = data.parcel;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-slate-500">
            {pcl.parcelCode} · Survey {pcl.surveyNumber}/{pcl.subdivisionNumber} · {pcl.landClassification}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold">
            {pcl.villageName}, {pcl.districtName}, {pcl.stateName}
          </h1>
          {data.project && (
            <Link to={`/app/projects/${data.project.id}`} className="text-xs font-semibold text-[#123B65] dark:text-emerald-400 hover:underline">
              Associated Project: {data.project.projectCode} — {data.project.name}
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-3 text-xs">
            <h2 className="font-display text-sm font-bold">Spatial & Acquisition Status</h2>
            <div className="grid grid-cols-2 gap-3 font-mono">
              <div><span className="text-slate-400 block">Recorded Area</span>{pcl.recordedAreaHa} ha</div>
              <div><span className="text-slate-400 block">Proposed Area</span>{pcl.proposedAreaHa} ha</div>
              <div><span className="text-slate-400 block">Verified GIS Area</span>{pcl.verifiedAreaHa} ha</div>
              <div><span className="text-slate-400 block">Centroid</span>{pcl.centroidLat}, {pcl.centroidLng}</div>
              <div><span className="text-slate-400 block">Acquisition</span>{pcl.acquisitionStatus}</div>
              <div><span className="text-slate-400 block">Possession</span>{pcl.possessionStatus}</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-3">
            <h2 className="font-display text-sm font-bold">Recorded Ownership Shares</h2>
            <p className="text-[11px] text-slate-500">Legal ownership is verified strictly by authorized revenue officers (never autonomously by AI).</p>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {(data.owners ?? []).map((o: any) => (
                <div key={o.id} className="py-2.5 flex justify-between">
                  <div>
                    <p className="font-semibold">{o.fullName}</p>
                    <p className="font-mono text-slate-500">{o.ownerCode} · {o.claimType.replace(/_/g, ' ')}</p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-bold">{o.sharePercent}%</p>
                    <p className="capitalize text-slate-500">{o.verificationStatus}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {data.compensation?.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-2 text-xs">
              <h2 className="font-display text-sm font-bold">Compensation Assessments</h2>
              {data.compensation.map((c: any) => (
                <div key={c.id} className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-2">
                  <span className="font-mono">{c.assessmentRef} ({c.ruleVersion})</span>
                  <span className="font-mono font-semibold">{formatInr(c.disbursedInr)} / {formatInr(c.totalAssessedInr)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <IndiaGisMap
            projects={data.project ? [data.project] : []}
            parcels={[pcl]}
            selectedProjectId={data.project?.id ?? null}
            heightClass="h-[480px]"
          />
        </div>
      </div>
    </div>
  );
};
