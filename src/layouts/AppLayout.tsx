import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileBarChart2,
  FileText,
  Globe,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  MessageSquareWarning,
  Moon,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { BhuNexaLogo } from '../components/shared/BhuNexaLogo';
import { CommandPalette } from '../components/shared/CommandPalette';
import { PWAInstallButton } from '../components/shared/PWAInstallButton';
import { ROLE_LABELS, type StakeholderRole, useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { apiGet, apiPatch, apiPost } from '../services/api';

interface NavEntry {
  to: string;
  labelKey: string;
  fallback: string;
  icon: React.ReactNode;
  group: 'Core' | 'Land & Legal' | 'Operations' | 'Portals & Admin';
}

export const AppLayout: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { profile, activeViewRole, setActiveViewRole, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiGet<{ notifications: Array<{ id: number; title: string; message: string; severity: string; isRead: boolean; actionUrl: string | null }> }>('/api/notifications'),
    refetchInterval: 60_000,
  });

  const unreadCount = notifData?.notifications.filter((n) => !n.isRead).length ?? 0;

  const navItems: NavEntry[] = [
    { to: '/app/dashboard', labelKey: 'sidebar.commandCentre', fallback: 'Command Centre', icon: <LayoutDashboard className="h-4 w-4" />, group: 'Core' },
    { to: '/app/projects', labelKey: 'sidebar.projects', fallback: 'Projects & Proposals', icon: <Building2 className="h-4 w-4" />, group: 'Core' },
    { to: '/app/workflows', labelKey: 'sidebar.workflows', fallback: 'Workflow & Approvals', icon: <Compass className="h-4 w-4" />, group: 'Core' },
    { to: '/app/gis', labelKey: 'sidebar.gis', fallback: 'GIS Command Centre', icon: <Map className="h-4 w-4" />, group: 'Land & Legal' },
    { to: '/app/parcels', labelKey: 'sidebar.parcels', fallback: 'Land Parcels & Owners', icon: <Map className="h-4 w-4" />, group: 'Land & Legal' },
    { to: '/app/notices', labelKey: 'sidebar.legal', fallback: 'Notices, Hearings & Awards', icon: <Scale className="h-4 w-4" />, group: 'Land & Legal' },
    { to: '/app/compensation', labelKey: 'sidebar.compensation', fallback: 'Compensation & Payments', icon: <IndianRupee className="h-4 w-4" />, group: 'Land & Legal' },
    { to: '/app/rehabilitation', labelKey: 'sidebar.rehabilitation', fallback: 'R&R Management', icon: <Users className="h-4 w-4" />, group: 'Land & Legal' },
    { to: '/app/field', labelKey: 'sidebar.field', fallback: 'Field Mobile PWA', icon: <Smartphone className="h-4 w-4" />, group: 'Operations' },
    { to: '/app/documents', labelKey: 'sidebar.documents', fallback: 'Document Vault', icon: <FileText className="h-4 w-4" />, group: 'Operations' },
    { to: '/app/grievances', labelKey: 'sidebar.grievances', fallback: 'Grievance Redressal', icon: <MessageSquareWarning className="h-4 w-4" />, group: 'Operations' },
    { to: '/app/ai', labelKey: 'sidebar.ai', fallback: 'NEXA Intelligence', icon: <Sparkles className="h-4 w-4" />, group: 'Operations' },
    { to: '/app/reports', labelKey: 'sidebar.reports', fallback: 'MIS Reports & Exports', icon: <FileBarChart2 className="h-4 w-4" />, group: 'Operations' },
    { to: '/citizen/dashboard', labelKey: 'sidebar.citizen', fallback: 'Citizen Portal', icon: <UserCircle className="h-4 w-4" />, group: 'Portals & Admin' },
    { to: '/admin/dashboard', labelKey: 'sidebar.admin', fallback: 'Governance & Admin', icon: <ShieldCheck className="h-4 w-4" />, group: 'Portals & Admin' },
  ];

  const breadcrumbs = location.pathname
    .split('/')
    .filter(Boolean)
    .map((seg) => seg.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));

  const handleMarkRead = async (id: number, actionUrl: string | null) => {
    await apiPatch(`/api/notifications/${id}/read`, {});
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    setNotifOpen(false);
    if (actionUrl) navigate(actionUrl);
  };

  const handleMarkAllRead = async () => {
    await apiPost('/api/notifications/mark-all-read', {});
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const renderSidebarLinks = () => {
    const groups: Array<NavEntry['group']> = ['Core', 'Land & Legal', 'Operations', 'Portals & Admin'];
    return groups.map((group) => (
      <div key={group} className="mb-4">
        {!collapsed && (
          <p className="px-3 mb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
            {group}
          </p>
        )}
        <div className="space-y-0.5">
          {navItems
            .filter((n) => n.group === group)
            .map((item) => {
              const active =
                location.pathname === item.to ||
                (item.to !== '/app/dashboard' && location.pathname.startsWith(item.to + '/'));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  title={collapsed ? t(item.labelKey, item.fallback) : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#071C35] text-white dark:bg-[#123B65] dark:text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-[#071C35] dark:hover:text-white'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!collapsed && <span className="truncate">{t(item.labelKey, item.fallback)}</span>}
                </Link>
              );
            })}
        </div>
      </div>
    ));
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] text-[#071C35] dark:bg-[#07111F] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A1628] transition-all duration-200 shrink-0 no-print ${
          collapsed ? 'w-[70px]' : 'w-[260px]'
        }`}
      >
        <div className="h-1 w-full tricolour-rule" aria-hidden="true" />
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          {!collapsed ? (
            <Link to="/">
              <BhuNexaLogo compact />
            </Link>
          ) : (
            <Link to="/" className="mx-auto font-display font-extrabold text-sm text-[#071C35] dark:text-white">
              BN
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3" aria-label="Workspace navigation">
          {renderSidebarLinks()}
        </nav>

        <div className="border-t border-slate-200 dark:border-slate-800 p-3 space-y-2">
          {!collapsed && profile?.role === 'national_super_admin' && (
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Stakeholder Role Lens
              </label>
              <select
                value={activeViewRole}
                onChange={(e) => setActiveViewRole(e.target.value as StakeholderRole)}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-2 py-1.5 text-xs text-[#071C35] dark:text-slate-100"
              >
                {(Object.keys(ROLE_LABELS) as StakeholderRole[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/app/profile"
              className="flex items-center gap-2 min-w-0 text-xs text-slate-600 dark:text-slate-300 hover:text-[#071C35] dark:hover:text-white"
            >
              <Settings className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate font-medium">{profile?.fullName || 'Account'}</span>}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] flex flex-col bg-white dark:bg-[#0A1628] shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <BhuNexaLogo compact />
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3">{renderSidebarLinks()}</nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Context Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0A1628]/95 backdrop-blur-sm px-4 lg:px-6 h-14 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span aria-hidden="true">/</span>}
                  <span className={idx === breadcrumbs.length - 1 ? 'font-semibold text-[#071C35] dark:text-white truncate' : 'truncate'}>
                    {crumb}
                  </span>
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-1.5 text-xs text-slate-500 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 whitespace-nowrap"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Quick Jump</span>
              <kbd className="ml-1 font-mono text-[10px] text-slate-400">Ctrl+K</kbd>
            </button>

            <PWAInstallButton />

            <select
              aria-label="Language selector"
              value={i18n.language}
              onChange={(e) => i18n.changeLanguage(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="en">EN</option>
              <option value="hi">हिन्दी</option>
              <option value="gu">ગુજરાતી</option>
            </select>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] shadow-xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-2.5">
                    <span className="font-display text-sm font-semibold">Statutory Alerts & Updates</span>
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-xs font-medium text-[#123B65] dark:text-emerald-400 hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {(notifData?.notifications ?? []).slice(0, 8).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleMarkRead(n.id, n.actionUrl)}
                        className={`w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                          !n.isRead ? 'bg-slate-50/70 dark:bg-slate-800/30' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#071C35] dark:text-white">{n.title}</span>
                          <span className="text-[11px] font-medium text-slate-400 capitalize">{n.severity}</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{n.message}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Quiet SIH Demonstration Context Strip */}
        <div className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0B172A] px-4 lg:px-6 py-1.5 text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2 no-print">
          <span>{t('common.demoBanner')}</span>
          <span className="font-medium text-[#071C35] dark:text-slate-200">
            Role: {ROLE_LABELS[activeViewRole]} {profile?.stateScope ? `· Scope: ${profile.stateScope}` : '· National Scope'}
          </span>
        </div>

        <main className="flex-1 p-4 lg:p-6 pb-20 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation (<= 15% sticky cap, thumb-zone ergonomics) */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 h-14 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0A1628]/95 backdrop-blur-md no-print"
      >
        {[
          { to: '/app/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
          { to: '/app/gis', label: 'GIS Map', icon: <Map className="h-4 w-4" /> },
          { to: '/app/field', label: 'Field PWA', icon: <Smartphone className="h-4 w-4" /> },
          { to: '/app/ai', label: 'NEXA AI', icon: <Sparkles className="h-4 w-4" /> },
        ].map((tab) => {
          const active = location.pathname.startsWith(tab.to);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active ? 'text-[#071C35] dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} theme={theme} toggleTheme={toggleTheme} />
    </div>
  );
};
