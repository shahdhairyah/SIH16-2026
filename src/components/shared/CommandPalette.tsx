import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  Compass,
  FileText,
  Globe,
  IndianRupee,
  LayoutDashboard,
  Map,
  MessageSquareWarning,
  Moon,
  Scale,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';

interface CommandItem {
  id: string;
  label: string;
  section: string;
  action: () => void;
  icon: React.ReactNode;
}

export const CommandPalette: React.FC<{
  open: boolean;
  onClose: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}> = ({ open, onClose, theme, toggleTheme }) => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { i18n } = useTranslation();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const items = useMemo<CommandItem[]>(() => {
    const go = (path: string) => () => {
      navigate(path);
      onClose();
    };
    return [
      { id: 'dash', label: 'National Command Centre Dashboard', section: 'Workspace', action: go('/app/dashboard'), icon: <LayoutDashboard className="h-4 w-4" /> },
      { id: 'proj', label: 'Projects & Proposals Registry', section: 'Workspace', action: go('/app/projects'), icon: <Building2 className="h-4 w-4" /> },
      { id: 'new-proj', label: 'Create New Acquisition Proposal', section: 'Workspace', action: go('/app/projects/new'), icon: <Building2 className="h-4 w-4" /> },
      { id: 'wf', label: '14-Stage Workflow & Approvals', section: 'Workspace', action: go('/app/workflows'), icon: <Compass className="h-4 w-4" /> },
      { id: 'gis', label: 'Full-Screen GIS Command Centre', section: 'Geospatial', action: go('/app/gis'), icon: <Map className="h-4 w-4" /> },
      { id: 'parcels', label: 'Land Parcels & Ownership Registry', section: 'Geospatial', action: go('/app/parcels'), icon: <Map className="h-4 w-4" /> },
      { id: 'notices', label: 'Notices, Objections, Hearings & Awards', section: 'Legal', action: go('/app/notices'), icon: <Scale className="h-4 w-4" /> },
      { id: 'comp', label: 'Compensation Calculator & Disbursements', section: 'Finance', action: go('/app/compensation'), icon: <IndianRupee className="h-4 w-4" /> },
      { id: 'rr', label: 'Rehabilitation & Resettlement (R&R)', section: 'Welfare', action: go('/app/rehabilitation'), icon: <Users className="h-4 w-4" /> },
      { id: 'field', label: 'Field Verification Mobile PWA', section: 'Operations', action: go('/app/field'), icon: <Smartphone className="h-4 w-4" /> },
      { id: 'docs', label: 'Secure Document Vault & QR Verification', section: 'Operations', action: go('/app/documents'), icon: <FileText className="h-4 w-4" /> },
      { id: 'grv', label: 'Grievance Redressal Portal', section: 'Operations', action: go('/app/grievances'), icon: <MessageSquareWarning className="h-4 w-4" /> },
      { id: 'ai', label: 'NEXA Intelligence (Gemini 4 Hydrogen)', section: 'Intelligence', action: go('/app/ai'), icon: <Sparkles className="h-4 w-4" /> },
      { id: 'mis', label: 'MIS Reports & CSV/Excel/PDF Exports', section: 'Intelligence', action: go('/app/reports'), icon: <FileText className="h-4 w-4" /> },
      { id: 'citizen', label: 'Citizen & Landowner Portal', section: 'Portals', action: go('/citizen/dashboard'), icon: <Users className="h-4 w-4" /> },
      { id: 'admin', label: 'Governance, RBAC, Audit & Sandbox APIs', section: 'Admin', action: go('/admin/dashboard'), icon: <ShieldCheck className="h-4 w-4" /> },
      {
        id: 'theme',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        section: 'Preferences',
        action: () => {
          toggleTheme();
          onClose();
        },
        icon: theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />,
      },
      {
        id: 'lang-en',
        label: 'Language: English',
        section: 'Preferences',
        action: () => {
          i18n.changeLanguage('en');
          onClose();
        },
        icon: <Globe className="h-4 w-4" />,
      },
      {
        id: 'lang-hi',
        label: 'Language: हिन्दी (Hindi)',
        section: 'Preferences',
        action: () => {
          i18n.changeLanguage('hi');
          onClose();
        },
        icon: <Globe className="h-4 w-4" />,
      },
      {
        id: 'lang-gu',
        label: 'Language: ગુજરાતી (Gujarati)',
        section: 'Preferences',
        action: () => {
          i18n.changeLanguage('gu');
          onClose();
        },
        icon: <Globe className="h-4 w-4" />,
      },
    ];
  }, [navigate, onClose, theme, toggleTheme, i18n]);

  const filtered = items.filter(
    (item) =>
      item.label.toLowerCase().includes(query.toLowerCase()) ||
      item.section.toLowerCase().includes(query.toLowerCase())
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-20 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module, GIS map, MIS report, or preference..."
            className="w-full bg-transparent text-sm text-[#071C35] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">No matching commands.</p>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
              >
                <span className="flex items-center gap-3">
                  <span className="text-slate-400">{item.icon}</span>
                  <span className="font-medium">{item.label}</span>
                </span>
                <span className="text-xs text-slate-400">{item.section}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
