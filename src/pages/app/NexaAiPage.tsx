import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bot,
  Check,
  Copy,
  FileSearch,
  FileText,
  Printer,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import { apiGet, apiPost } from '../../services/api';

interface ProjectItem {
  id: number;
  projectCode: string;
  name: string;
  stateCode: string;
  stateName: string;
  riskScore: number;
  riskCategory: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  citedCodes?: string[];
  disclaimer?: string;
}

interface ExtractedDocResult {
  documentType: string;
  referenceNumber: string;
  issueDate: string;
  projectOrCorridor?: string;
  districtAndState?: string;
  surveyNumbers: string[];
  areaHectares?: string;
  monetaryAmountInr?: string;
  missingFields: string[];
  verificationSummary: string;
  confidenceLevel: string;
}

interface RiskResponse {
  indicators: {
    projectCode: string;
    projectName: string;
    currentStage: string;
    delayDays: number;
    parcelCount: number;
    gisInconsistencies: number;
    openObjections: number;
    openGrievances: number;
    pendingCompensationPct: number;
    avgRrCompletionPct: number;
    completedStages: number;
    totalStages: number;
    computedRiskScore: number;
    computedRiskCategory: string;
    factorBreakdown: {
      delayPoints: number;
      gisPoints: number;
      compPoints: number;
      grievancePoints: number;
      rrPoints: number;
    };
  };
  narrative: {
    executiveBrief: string;
    keyRiskFactors: string[];
    recommendedOfficerActions: string[];
    uncertaintyNote: string;
  };
  analyzedAt: string;
  model: string;
}

const SAMPLE_NOTICE_TEXT = `GOVERNMENT OF MAHARASHTRA — OFFICE OF THE DISTRICT COLLECTOR, PUNE
NOTIFICATION UNDER SECTION 11(1) OF RFCTLARR ACT, 2013
Reference No: GAZ/MH/PN/2026/SEC11-0482 | Date: 2026-02-14
Project: Western Dedicated Freight & Multimodal Logistics Corridor (BNX-2026-MH-002)
District: Pune, State: Maharashtra | Villages: Chakan, Talegaon Dabhade
Affected Survey Numbers: 104/2A, 105/1B, 108/4, 112/3C
Proposed Acquisition Area: 46.80 Hectares (Agricultural & Irrigated)
Estimated Initial Compensation Outlay: INR 38,40,00,000
Objections under Section 15 may be filed within 60 days from publication.`;

export const NexaAiPage: React.FC<{ defaultTab?: 'chat' | 'document' | 'risk' | 'report' }> = ({
  defaultTab = 'chat',
}) => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'chat' | 'document' | 'risk' | 'report'>(defaultTab);
  const [language, setLanguage] = useState<'en' | 'hi' | 'gu'>('en');

  // Chat state
  const [chatInput, setChatInput] = useState('');
  const [chatProjectId, setChatProjectId] = useState<number>(0);
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Welcome to NEXA Intelligence. Ask about delayed corridors, compensation disbursement gaps, R&R progress, or parcel flags across authorized BHU-NEXA records in English, Hindi, or Gujarati.',
      disclaimer: 'AI-assisted decision support only. Non-binding; verify with authorized statutory records.',
    },
  ]);

  // Document Intelligence state
  const [docTitle, setDocTitle] = useState('Section 11 Preliminary Notification — Pune Freight Corridor');
  const [docText, setDocText] = useState(SAMPLE_NOTICE_TEXT);
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imageMime, setImageMime] = useState<string | undefined>(undefined);
  const [docLoading, setDocLoading] = useState(false);
  const [docResult, setDocResult] = useState<{ extracted: ExtractedDocResult; notice: string } | null>(null);

  // Risk Intelligence state
  const [riskProjectId, setRiskProjectId] = useState<number>(0);
  const [riskLoading, setRiskLoading] = useState(false);
  const [riskData, setRiskData] = useState<RiskResponse | null>(null);

  // Report Drafter state
  const [reportType, setReportType] = useState<
    'executive_summary' | 'state_progress' | 'district_progress' | 'project_risk' | 'compensation_summary' | 'rr_progress'
  >('executive_summary');
  const [reportState, setReportState] = useState<string>('ALL');
  const [reportLoading, setReportLoading] = useState(false);
  const [reportDraft, setReportDraft] = useState<string>('');
  const [reportMeta, setReportMeta] = useState<{ generatedAt: string; scope: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const { data: projectsData } = useQuery({
    queryKey: ['ai-projects'],
    queryFn: () => apiGet<{ projects: ProjectItem[] }>('/api/projects'),
  });

  const { data: historyData } = useQuery({
    queryKey: ['ai-history'],
    queryFn: () =>
      apiGet<{
        history: Array<{ id: number; analysisType: string; promptSummary: string; createdAt: string; language: string }>;
        model: string;
      }>('/api/ai/history'),
  });

  const projects = projectsData?.projects ?? [];
  const selectedRiskProjectId = riskProjectId || projects[0]?.id || 0;

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const prompt = chatInput.trim();
    setChatInput('');
    setAiError(null);
    setMessages((prev) => [...prev, { role: 'user', text: prompt }]);
    setChatLoading(true);
    try {
      const res = await apiPost<{ reply: string; citedCodes: string[]; disclaimer: string }>('/api/ai/chat', {
        message: prompt,
        language,
        projectId: chatProjectId || undefined,
      });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.reply, citedCodes: res.citedCodes, disclaimer: res.disclaimer },
      ]);
      queryClient.invalidateQueries({ queryKey: ['ai-history'] });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach NEXA Intelligence.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocTitle(file.name.replace(/\.[^.]+$/, ''));
    if (file.type.startsWith('text/')) {
      const reader = new FileReader();
      reader.onload = () => {
        setDocText(String(reader.result || ''));
        setImageBase64(undefined);
        setImageMime(undefined);
      };
      reader.readAsText(file);
    } else if (file.type.startsWith('image/') || file.type === 'application/pdf') {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const b64 = result.includes(',') ? result.split(',')[1] : result;
        setImageBase64(b64);
        setImageMime(file.type);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleExtractDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError(null);
    setDocLoading(true);
    try {
      const res = await apiPost<{ extracted: ExtractedDocResult; notice: string }>('/api/ai/extract-document', {
        title: docTitle.trim() || 'Uploaded Land Record',
        documentText: docText.trim() || undefined,
        imageBase64,
        mimeType: imageMime,
      });
      setDocResult(res);
      queryClient.invalidateQueries({ queryKey: ['ai-history'] });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Document extraction failed.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleRunRisk = async () => {
    if (!selectedRiskProjectId) return;
    setAiError(null);
    setRiskLoading(true);
    try {
      const res = await apiPost<RiskResponse>('/api/ai/risk-explain', {
        projectId: selectedRiskProjectId,
        language,
      });
      setRiskData(res);
      queryClient.invalidateQueries({ queryKey: ['ai-history'] });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Risk analysis failed.');
    } finally {
      setRiskLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    setAiError(null);
    setReportLoading(true);
    try {
      const res = await apiPost<{ draftText: string; generatedAt: string; scope: string }>('/api/ai/generate-report', {
        reportType,
        stateFilter: reportState,
        language,
      });
      setReportDraft(res.draftText);
      setReportMeta({ generatedAt: res.generatedAt, scope: res.scope });
      queryClient.invalidateQueries({ queryKey: ['ai-history'] });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Report drafting failed.');
    } finally {
      setReportLoading(false);
    }
  };

  const handleCopyDraft = async () => {
    await navigator.clipboard.writeText(reportDraft);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#071C35] dark:text-white flex items-center gap-2.5">
            <Sparkles className="h-6 w-6 text-[#0F766E]" />
            NEXA Intelligence Decision-Support Suite
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Multilingual policy Q&A, structured document extraction, transparent delay risk explainability, and editable MIS drafting.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-500">Output Language:</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as 'en' | 'hi' | 'gu')}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B172A] px-3 py-2 text-xs font-semibold"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi)</option>
            <option value="gu">ગુજરાતી (Gujarati)</option>
          </select>
        </div>
      </div>

      {/* Mandatory Non-Binding Governance Guardrail */}
      <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 px-4 py-2.5 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
        <span>
          <strong>Human-in-the-Loop Governance:</strong> NEXA Intelligence provides non-binding analytical drafts with automatic PII redaction.
          All legal notices, awards, compensation approvals, and R&R eligibility decisions require authorized officer verification.
        </span>
      </div>

      {aiError && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{aiError}</span>
        </div>
      )}

      {/* Module Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'chat', label: 'Multilingual Assistant', icon: <Bot className="h-4 w-4" /> },
          { id: 'document', label: 'Document Intelligence', icon: <FileSearch className="h-4 w-4" /> },
          { id: 'risk', label: 'Delay Risk Explainability', icon: <AlertTriangle className="h-4 w-4" /> },
          { id: 'report', label: 'Executive Report Drafter', icon: <FileText className="h-4 w-4" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#071C35] text-white dark:bg-[#123B65]'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B172A] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-9">
          {/* TAB 1: MULTILINGUAL ASSISTANT */}
          {activeTab === 'chat' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] flex flex-col h-[560px]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
                <span className="text-xs font-semibold text-slate-500">Context Scope</span>
                <select
                  value={chatProjectId}
                  onChange={(e) => setChatProjectId(Number(e.target.value))}
                  className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-2.5 py-1 text-xs"
                >
                  <option value={0}>All Authorized Corridors (National Snapshot)</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.projectCode} — {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((m, idx) => (
                  <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        m.role === 'user'
                          ? 'bg-[#071C35] text-white'
                          : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <p>{m.text}</p>
                      {m.citedCodes && m.citedCodes.length > 0 && (
                        <p className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px] font-mono text-[#0F766E] dark:text-emerald-400">
                          Cited Records: {m.citedCodes.join(', ')}
                        </p>
                      )}
                      {m.disclaimer && (
                        <p className="mt-1.5 text-[11px] text-slate-400">{m.disclaimer}</p>
                      )}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="text-xs text-slate-500 italic">Analyzing authorized land acquisition snapshot...</div>
                )}
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 p-3 space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Which projects are currently delayed and why?',
                    'Summarize compensation assessed vs disbursed across corridors',
                    'गुजरात और महाराष्ट्र की परियोजनाओं की स्थिति बताएं',
                  ].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setChatInput(q)}
                      className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <form onSubmit={handleSendChat} className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask NEXA Intelligence about projects, delays, compensation, or R&R..."
                    className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3.5 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading || !chatInput.trim()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D625B] disabled:opacity-50 whitespace-nowrap"
                  >
                    <Send className="h-4 w-4" />
                    Ask
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 2: DOCUMENT INTELLIGENCE */}
          {activeTab === 'document' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-6 space-y-5">
              <form onSubmit={handleExtractDocument} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Document Title
                    </label>
                    <input
                      type="text"
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Optional File Upload (Text / PDF / Image)
                    </label>
                    <label className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                      <Upload className="h-4 w-4" />
                      <span>{imageBase64 ? `Attached (${imageMime})` : 'Upload notice, RoR scan, or award PDF'}</span>
                      <input type="file" accept=".txt,.pdf,image/*" onChange={handleFileAttach} className="hidden" />
                    </label>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Document Text Content (Sensitive IDs/phones are auto-redacted before AI processing)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setDocTitle('Section 11 Preliminary Notification — Pune Freight Corridor');
                        setDocText(SAMPLE_NOTICE_TEXT);
                        setImageBase64(undefined);
                      }}
                      className="text-xs font-semibold text-[#123B65] dark:text-sky-400 hover:underline"
                    >
                      Load Sample Notice
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={docText}
                    onChange={(e) => setDocText(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <button
                  type="submit"
                  disabled={docLoading}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#071C35] dark:bg-[#123B65] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2B4E] disabled:opacity-50"
                >
                  <FileSearch className="h-4 w-4" />
                  {docLoading ? 'Extracting Structured Fields...' : 'Extract Structured Metadata'}
                </button>
              </form>

              {docResult && (
                <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#071C35] dark:text-white">
                      Extracted Draft Metadata
                    </h3>
                    <span className="text-xs font-semibold text-[#0F766E] dark:text-emerald-400">
                      Confidence: {docResult.extracted.confidenceLevel} · Human Review Required
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    {[
                      ['Document Type', docResult.extracted.documentType],
                      ['Reference Number', docResult.extracted.referenceNumber],
                      ['Issue Date', docResult.extracted.issueDate],
                      ['Corridor / Project', docResult.extracted.projectOrCorridor || 'Not specified'],
                      ['District & State', docResult.extracted.districtAndState || 'Not specified'],
                      ['Area (Hectares)', docResult.extracted.areaHectares || 'Not specified'],
                      ['Monetary Outlay', docResult.extracted.monetaryAmountInr || 'Not specified'],
                      ['Survey Numbers', docResult.extracted.surveyNumbers.join(', ') || 'None detected'],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-lg border border-slate-200 dark:border-slate-700 p-3">
                        <p className="text-slate-500 font-medium">{k}</p>
                        <p className="mt-1 font-semibold text-[#071C35] dark:text-white">{v}</p>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-[#0D1B2E] p-3.5 text-xs space-y-1.5">
                    <p>
                      <strong>Verification Summary:</strong> {docResult.extracted.verificationSummary}
                    </p>
                    {docResult.extracted.missingFields.length > 0 && (
                      <p className="text-amber-700 dark:text-amber-400">
                        <strong>Missing Fields to Verify Manually:</strong> {docResult.extracted.missingFields.join(', ')}
                      </p>
                    )}
                    <p className="text-slate-500">{docResult.notice}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: RISK INTELLIGENCE */}
          {activeTab === 'risk' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-6 space-y-5">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[240px]">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Select Corridor for Deterministic Risk Scoring + AI Explanation
                  </label>
                  <select
                    value={selectedRiskProjectId}
                    onChange={(e) => setRiskProjectId(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2.5 text-sm"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.projectCode} — {p.name} ({p.stateName})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleRunRisk}
                  disabled={riskLoading || !selectedRiskProjectId}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#071C35] dark:bg-[#123B65] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2B4E] disabled:opacity-50 whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4" />
                  {riskLoading ? 'Computing Risk Factors...' : 'Run Risk Explainability'}
                </button>
              </div>

              {riskData && (
                <div className="space-y-5 border-t border-slate-200 dark:border-slate-800 pt-5">
                  <div className="grid sm:grid-cols-4 gap-3">
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3.5">
                      <p className="text-xs text-slate-500">Computed Risk Score</p>
                      <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#071C35] dark:text-white">
                        {riskData.indicators.computedRiskScore}/100
                      </p>
                      <p className="text-xs font-semibold uppercase text-amber-600">
                        {riskData.indicators.computedRiskCategory}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3.5">
                      <p className="text-xs text-slate-500">Schedule Delay</p>
                      <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                        {riskData.indicators.delayDays}d
                      </p>
                      <p className="text-xs text-slate-500">
                        {riskData.indicators.completedStages}/{riskData.indicators.totalStages} stages done
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3.5">
                      <p className="text-xs text-slate-500">Pending Compensation</p>
                      <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                        {riskData.indicators.pendingCompensationPct}%
                      </p>
                      <p className="text-xs text-slate-500">R&R avg: {riskData.indicators.avgRrCompletionPct}%</p>
                    </div>
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3.5">
                      <p className="text-xs text-slate-500">GIS & Open Disputes</p>
                      <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                        {riskData.indicators.gisInconsistencies + riskData.indicators.openObjections + riskData.indicators.openGrievances}
                      </p>
                      <p className="text-xs text-slate-500">
                        {riskData.indicators.gisInconsistencies} GIS · {riskData.indicators.openObjections} obj ·{' '}
                        {riskData.indicators.openGrievances} grv
                      </p>
                    </div>
                  </div>

                  {/* Transparent Factor Weights */}
                  <div className="rounded-lg bg-slate-50 dark:bg-[#0D1B2E] p-4 space-y-2">
                    <p className="text-xs font-bold text-[#071C35] dark:text-white">
                      Transparent Deterministic Score Breakdown (Database-Computed)
                    </p>
                    <div className="grid sm:grid-cols-5 gap-3 text-xs tabular-nums">
                      <div>Delay Weight: <strong>{riskData.indicators.factorBreakdown.delayPoints}/35</strong></div>
                      <div>GIS Overlaps: <strong>{riskData.indicators.factorBreakdown.gisPoints}/20</strong></div>
                      <div>Pending Comp: <strong>{riskData.indicators.factorBreakdown.compPoints}/20</strong></div>
                      <div>Disputes: <strong>{riskData.indicators.factorBreakdown.grievancePoints}/15</strong></div>
                      <div>R&R Gap: <strong>{riskData.indicators.factorBreakdown.rrPoints}/10</strong></div>
                    </div>
                  </div>

                  {/* Gemini Narrative */}
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Executive Brief</h4>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                        {riskData.narrative.executiveBrief}
                      </p>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4">
                        <h4 className="text-xs font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                          Key Bottleneck Drivers
                        </h4>
                        <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                          {riskData.narrative.keyRiskFactors.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4">
                        <h4 className="text-xs font-bold uppercase tracking-wide text-[#0F766E] dark:text-emerald-400">
                          Recommended Officer Actions
                        </h4>
                        <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                          {riskData.narrative.recommendedOfficerActions.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 italic">{riskData.narrative.uncertaintyNote}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: EXECUTIVE REPORT DRAFTER */}
          {activeTab === 'report' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-6 space-y-4">
              <div className="grid md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Briefing Template
                  </label>
                  <select
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value as typeof reportType)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
                  >
                    <option value="executive_summary">National Executive Summary</option>
                    <option value="state_progress">State-Wise Acquisition Review</option>
                    <option value="district_progress">District Collector Action Brief</option>
                    <option value="project_risk">Delayed & High-Risk Corridor Dossier</option>
                    <option value="compensation_summary">Compensation & Disbursement Note</option>
                    <option value="rr_progress">R&R Social Impact Progress Brief</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Jurisdiction Scope
                  </label>
                  <select
                    value={reportState}
                    onChange={(e) => setReportState(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2 text-sm"
                  >
                    <option value="ALL">All India (National)</option>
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
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={handleGenerateReport}
                    disabled={reportLoading}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D625B] disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" />
                    {reportLoading ? 'Drafting Brief...' : 'Generate Editable Draft'}
                  </button>
                </div>
              </div>

              {reportDraft && (
                <div className="space-y-3 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      Scope: <strong>{reportMeta?.scope}</strong> · Generated:{' '}
                      {reportMeta ? new Date(reportMeta.generatedAt).toLocaleString() : ''} · Editable Officer Draft
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyDraft}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? 'Copied' : 'Copy Text'}
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Print / PDF
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={14}
                    value={reportDraft}
                    onChange={(e) => setReportDraft(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] p-4 text-sm leading-relaxed font-sans"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Recent AI Audit Trail Sidebar */}
        <aside className="lg:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-4 h-fit space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#071C35] dark:text-white">Recent AI Activity</h2>
            <span className="font-mono text-[10px] text-slate-400">{historyData?.model ?? 'gemini-4-hydrogen'}</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(historyData?.history ?? []).slice(0, 8).map((item) => (
              <div key={item.id} className="py-2.5 text-xs space-y-0.5">
                <p className="font-semibold text-[#071C35] dark:text-slate-100 capitalize">
                  {item.analysisType.replace(/_/g, ' ')} ({item.language.toUpperCase()})
                </p>
                <p className="text-slate-500 line-clamp-2">{item.promptSummary}</p>
              </div>
            ))}
            {(historyData?.history ?? []).length === 0 && (
              <p className="py-4 text-xs text-slate-500">Your AI queries and extractions will be logged here.</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
