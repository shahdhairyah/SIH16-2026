import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Lock,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { apiGet, apiPost } from '../../services/api';

interface DocumentRecord {
  id: number;
  docCode: string;
  projectId: number | null;
  parcelId: number | null;
  title: string;
  category: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  version: number;
  isPublic: boolean;
  approvalStatus: string;
  verificationHash: string;
  uploadedBy: string;
  contentSummary: string | null;
  createdAt: string;
}

interface ProjectOption {
  id: number;
  projectCode: string;
  name: string;
}

const DOC_CATEGORIES = [
  'ALL',
  'Gazette Notification',
  'Joint Measurement Survey',
  'Award Order',
  'Land Record (RoR)',
  'R&R Scheme',
  'GIS Map Sheet',
  'Court / Hearing Order',
];

export const DocumentsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [showUpload, setShowUpload] = useState(false);

  // Upload form
  const [title, setTitle] = useState('');
  const [docCategory, setDocCategory] = useState('Gazette Notification');
  const [fileName, setFileName] = useState('');
  const [projectId, setProjectId] = useState<number>(0);
  const [isPublic, setIsPublic] = useState<boolean>(true);
  const [contentSummary, setContentSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // QR Verification Modal
  const [qrDoc, setQrDoc] = useState<DocumentRecord | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const { data: docsData, isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: () => apiGet<{ documents: DocumentRecord[] }>('/api/documents'),
  });

  const { data: projectsData } = useQuery({
    queryKey: ['doc-projects'],
    queryFn: () => apiGet<{ projects: ProjectOption[] }>('/api/projects'),
  });

  const docs = docsData?.documents ?? [];
  const projects = projectsData?.projects ?? [];

  const filteredDocs = docs.filter((d) => {
    const matchesCat = category === 'ALL' || d.category === category;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      d.title.toLowerCase().includes(q) ||
      d.docCode.toLowerCase().includes(q) ||
      d.fileName.toLowerCase().includes(q) ||
      d.uploadedBy.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const handleOpenQr = async (doc: DocumentRecord) => {
    const verifyUrl = `${window.location.origin}/verify/${doc.docCode}`;
    const url = await QRCode.toDataURL(verifyUrl, { width: 220, margin: 2 });
    setQrDataUrl(url);
    setQrDoc(doc);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await apiPost('/api/documents', {
        projectId: projectId || undefined,
        title: title.trim(),
        category: docCategory,
        fileName: fileName.trim() || `${title.trim().toLowerCase().replace(/\s+/g, '_')}.pdf`,
        mimeType: 'application/pdf',
        fileSizeBytes: 245000,
        isPublic,
        contentSummary: contentSummary.trim() || undefined,
      });
      setTitle('');
      setFileName('');
      setContentSummary('');
      setShowUpload(false);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to register document.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#071C35] dark:text-white">
            Secure Document Vault & QR Verification
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Version-controlled repository for notifications, awards, cadastral sheets, and R&R schemes with SHA-256 integrity digests.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowUpload((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#071C35] dark:bg-[#123B65] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2B4E] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Register Document
        </button>
      </div>

      {/* Upload Form */}
      {showUpload && (
        <form
          onSubmit={handleUpload}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">
              Register Statutory Document Metadata
            </h2>
            <button type="button" onClick={() => setShowUpload(false)} className="text-slate-400 hover:text-slate-700">
              <X className="h-5 w-5" />
            </button>
          </div>
          {errorMsg && (
            <p className="rounded-lg bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">{errorMsg}</p>
          )}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Document Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Section 19 Final Declaration — Vadodara Corridor"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Category</label>
              <select
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
              >
                {DOC_CATEGORIES.filter((c) => c !== 'ALL').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Linked Project</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
              >
                <option value={0}>National / Multi-Project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.projectCode} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">File Name</label>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="sec19_vadodara_2026.pdf"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer pb-2">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#0F766E]"
                />
                <span>Allow Public QR Verification</span>
              </label>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Summary / Legal Remarks</label>
            <input
              type="text"
              value={contentSummary}
              onChange={(e) => setContentSummary(e.target.value)}
              placeholder="Brief summary of gazette reference, parcel scope, or issuing authority"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowUpload(false)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D625B] disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {submitting ? 'Generating SHA-256 Digest...' : 'Store in Vault'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by document code, title, file name, or officer..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B172A] pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B172A] px-3 py-2 text-sm"
        >
          {DOC_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'ALL' ? 'All Document Categories' : c}
            </option>
          ))}
        </select>
      </div>

      {/* Document Registry Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading document vault...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1B2E] text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-4 py-3">Document & Code</th>
                  <th className="px-4 py-3">Category & Version</th>
                  <th className="px-4 py-3">Integrity Hash (SHA-256)</th>
                  <th className="px-4 py-3">Visibility & Approval</th>
                  <th className="px-4 py-3 text-right">QR Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3 align-top">
                      <div className="flex items-start gap-2.5">
                        <FileText className="h-4 w-4 text-[#123B65] dark:text-sky-400 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-[#071C35] dark:text-white">{doc.title}</p>
                          <p className="text-xs text-slate-500">
                            <span className="font-mono font-semibold">{doc.docCode}</span> · {doc.fileName} · By {doc.uploadedBy}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top text-xs">
                      <p className="font-medium text-slate-700 dark:text-slate-200">{doc.category}</p>
                      <p className="text-slate-400 tabular-nums">
                        v{doc.version}.0 · {(doc.fileSizeBytes / 1024).toFixed(0)} KB
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top font-mono text-xs text-slate-500">
                      {doc.verificationHash}
                    </td>
                    <td className="px-4 py-3 align-top text-xs">
                      <span className={doc.approvalStatus === 'approved' ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-600 font-semibold'}>
                        {doc.approvalStatus === 'approved' ? 'Approved' : 'Pending Review'}
                      </span>
                      <div className="text-slate-500 flex items-center gap-1 mt-0.5">
                        {doc.isPublic ? (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5 text-[#0F766E]" />
                            Public Verifiable
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5 text-slate-400" />
                            Restricted Official
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top text-right">
                      {doc.isPublic && doc.approvalStatus === 'approved' ? (
                        <button
                          type="button"
                          onClick={() => handleOpenQr(doc)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#071C35] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          QR Seal
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Internal Only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* QR Verification Modal */}
      {qrDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B172A] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0F766E] flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  Public Document Verification Seal
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#071C35] dark:text-white">{qrDoc.title}</h3>
              </div>
              <button type="button" onClick={() => setQrDoc(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex justify-center py-2">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt={`QR verification code for ${qrDoc.docCode}`}
                  className="rounded-xl border border-slate-200 p-2 bg-white"
                />
              )}
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#0D1B2E] p-3 text-xs space-y-1">
              <p>
                <span className="text-slate-500">Document Code:</span>{' '}
                <span className="font-mono font-semibold">{qrDoc.docCode}</span>
              </p>
              <p>
                <span className="text-slate-500">Integrity Digest:</span>{' '}
                <span className="font-mono">{qrDoc.verificationHash}</span>
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 pt-2">
              <Link
                to={`/verify/${qrDoc.docCode}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123B65] dark:text-sky-400 hover:underline"
              >
                Open Public Verification Page
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setQrDoc(null)}
                className="rounded-lg bg-[#071C35] px-4 py-2 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
