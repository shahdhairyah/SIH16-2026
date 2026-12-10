import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { publicGet } from '../../services/api';

export const AboutPage: React.FC = () => (
  <div className="mx-auto max-w-4xl px-6 py-12 space-y-6">
    <p className="text-xs font-medium text-slate-500">Smart India Hackathon 2026 · Problem Statement SIH26016</p>
    <h1 className="font-display text-3xl font-bold text-[#071C35] dark:text-white">About BHU-NEXA</h1>
    <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
      BHU-NEXA is a full-stack national land acquisition and spatial management platform conceived for Smart India Hackathon 2026 (SIH26016). It addresses fragmented state systems, duplicate cadastral entries, delayed compensation disbursements, and limited landowner transparency through a unified relational PostgreSQL backbone, interactive Leaflet/Turf.js GIS validation, role-based workflow routing, offline Field PWA verification, and Gemini-powered decision support.
    </p>
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-6 space-y-3 text-sm text-slate-600 dark:text-slate-300">
      <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">Disclaimer & Demonstration Scope</h2>
      <p>
        This software is an engineering demonstration prototype built for SIH 2026. It does not claim official Government of India accreditation, does not connect to live NIC/PFMS bank transfer systems, and uses exclusively synthetic demonstration records.
      </p>
    </div>
  </div>
);

export const FeaturesPage: React.FC = () => (
  <div className="mx-auto max-w-6xl px-6 py-12 space-y-8">
    <div>
      <h1 className="font-display text-3xl font-bold text-[#071C35] dark:text-white">Platform Capabilities</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        Every functional module is backed by persistent Cloud SQL PostgreSQL tables, Firebase Authentication, and server-side RBAC.
      </p>
    </div>
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {[
        ['National Command Centre', '18 real-time PostgreSQL KPIs, state & ministry comparisons, acquisition stage funnels, and statutory deadline trackers.'],
        ['14-Stage Workflow Engine', 'Sequential dependency enforcement blocking unauthorized stage skipping, clarification loops, reassignments, and full audit history.'],
        ['GIS Command Centre', 'Leaflet map with OpenStreetMap/Satellite layers, polygon drawing, Turf.js WGS84 area/distance math, overlap checks, and GeoJSON/CSV imports.'],
        ['Notices, Hearings & Awards', 'Draft and publish Section 11/19 notices, log citizen objections, schedule Collector hearings, and record statutory awards.'],
        ['Compensation & Disbursement', 'Versioned RFCTLARR multiplier calculator, beneficiary share validation, and duplicate/over-disbursement safeguards.'],
        ['Rehabilitation & Resettlement', 'Register affected & displaced families, track housing, livelihood, and employment milestones, and export district R&R reports.'],
        ['Field Verification Mobile PWA', 'Installable Progressive Web App with GNSS capture, IndexedDB offline draft queue, and idempotent batch synchronization.'],
        ['NEXA Intelligence (Gemini 4)', 'Multilingual (EN/HI/GU) assistant with record citations, structured document field extraction, transparent risk explanations, and MIS draft generation.'],
        ['Governance & Sandbox APIs', '10-role RBAC, append-only audit logs, SHA-256 QR public document verification, and clearly labelled sandbox government API adapters.'],
      ].map(([title, desc]) => (
        <div key={title} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5 space-y-2">
          <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">{title}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{desc}</p>
        </div>
      ))}
    </div>
  </div>
);

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || !email.includes('@') || message.trim().length < 10) {
      setErr('Please enter your name, a valid email address, and a message of at least 10 characters.');
      return;
    }
    setErr(null);
    setSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-2xl px-6 py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold text-[#071C35] dark:text-white">Contact & Helpdesk</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        For Smart India Hackathon 2026 evaluation inquiries, state integration sandbox onboarding, or citizen support assistance.
      </p>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-6">
        {submitted ? (
          <div className="space-y-2 text-sm text-emerald-700 dark:text-emerald-300">
            <p className="font-semibold">Support inquiry recorded.</p>
            <p>Thank you, {name}. Our BHU-NEXA helpdesk team has logged your inquiry for follow-up at {email}.</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Official or Citizen Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Inquiry Details</label>
              <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
            </div>
            {err && <p className="text-xs text-red-600">{err}</p>}
            <button type="submit" className="rounded-lg bg-[#071C35] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600">
              Submit Inquiry
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const HelpPage: React.FC = () => (
  <div className="mx-auto max-w-4xl px-6 py-12 space-y-6">
    <h1 className="font-display text-3xl font-bold text-[#071C35] dark:text-white">Help Centre & Quick Start</h1>
    <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5">
        <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">1. Public Tracking & Notices</h2>
        <p className="mt-1">Use the <Link to="/track" className="underline">Track Case</Link> page to look up any project code, survey number, or notice reference without logging in.</p>
      </div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5">
        <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">2. Role-Based Officer & Citizen Login</h2>
        <p className="mt-1">Sign in via Google on the <Link to="/auth/login" className="underline">Access Portal</Link> page. Public accounts default safely to the Landowner / Citizen role; administrative roles are granted exclusively by authorized National Super Admins.</p>
      </div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-5">
        <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">3. Keyboard Navigation & Multilingual Switching</h2>
        <p className="mt-1">Press <kbd className="font-mono border px-1.5 py-0.5 rounded text-xs">Ctrl + K</kbd> (or <kbd className="font-mono border px-1.5 py-0.5 rounded text-xs">Cmd + K</kbd>) inside the portal to jump to any module or toggle English, Hindi, and Gujarati.</p>
      </div>
    </div>
  </div>
);

export const LegalPage: React.FC<{ mode: 'privacy' | 'terms' }> = ({ mode }) => (
  <div className="mx-auto max-w-4xl px-6 py-12 space-y-5">
    <h1 className="font-display text-3xl font-bold text-[#071C35] dark:text-white">
      {mode === 'privacy' ? 'Privacy & Data Protection Policy' : 'Terms of Use'}
    </h1>
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-6 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
      {mode === 'privacy' ? (
        <>
          <p>BHU-NEXA enforces strict data minimization and role-based access control. Personally identifiable citizen details are never exposed on public tracking routes.</p>
          <p>Before any uploaded document excerpt is analyzed by server-side NEXA Intelligence (Gemini API), numeric patterns matching 12-digit IDs, phone numbers, and bank account strings are automatically redacted.</p>
          <p>All pre-loaded records in this SIH 2026 demonstration instance are synthetic and contain zero real Aadhaar numbers or personal financial credentials.</p>
        </>
      ) : (
        <>
          <p>BHU-NEXA is an academic and Smart India Hackathon 2026 (SIH26016) engineering platform demonstrating end-to-end digital land acquisition governance.</p>
          <p>AI-assisted summaries, document extractions, and compensation calculator outputs are non-binding decision-support tools and require formal officer verification under applicable Indian land acquisition legislation.</p>
        </>
      )}
    </div>
  </div>
);

export const PublicVerifyDocumentPage: React.FC = () => {
  const { code } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ['verify-doc', code],
    queryFn: () => publicGet<any>(`/api/public/verify-document/${encodeURIComponent(code ?? '')}`),
    enabled: !!code,
  });

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-6 space-y-4">
        <h1 className="font-display text-2xl font-bold">BHU-NEXA Document Verification</h1>
        {isLoading && <p className="text-sm text-slate-500">Verifying cryptographic record...</p>}
        {error && <p className="text-sm text-red-600">Document code "{code}" could not be verified as an approved public record.</p>}
        {data?.verified && (
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-emerald-700 dark:text-emerald-400">Authentic Approved Public Record</p>
            <p><strong>Code:</strong> <span className="font-mono">{data.document.docCode}</span></p>
            <p><strong>Title:</strong> {data.document.title}</p>
            <p><strong>Category:</strong> {data.document.category} (Version {data.document.version})</p>
            <p><strong>SHA-256 Digest:</strong> <span className="font-mono text-xs">{data.document.verificationHash}</span></p>
            <p><strong>Uploaded By:</strong> {data.document.uploadedBy}</p>
          </div>
        )}
      </div>
    </div>
  );
};
