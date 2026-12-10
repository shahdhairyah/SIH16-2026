import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BhuNexaLogo } from '../components/shared/BhuNexaLogo';
import { useAuth } from '../hooks/useAuth';

export const PublicLayout: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { firebaseUser } = useAuth();
  const location = useLocation();

  const navItems = [
    { to: '/public-dashboard', label: t('nav.publicDashboard') },
    { to: '/public-map', label: t('nav.publicMap') },
    { to: '/track', label: t('nav.track') },
    { to: '/notices', label: t('nav.notices') },
    { to: '/about', label: t('nav.overview') },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#071C35] dark:bg-[#07111F] dark:text-slate-100">
      <div className="h-1 w-full tricolour-rule" aria-hidden="true" />
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-[#07111F]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5">
          <Link to="/" className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123B65]">
            <BhuNexaLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300" aria-label="Primary">
            {navItems.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'border-[#071C35] dark:border-emerald-400 text-[#071C35] dark:text-white'
                      : 'border-transparent hover:text-[#071C35] dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="shrink-0">
            <Link
              to={firebaseUser ? '/app/dashboard' : '/auth/login'}
              className="inline-flex items-center justify-center rounded-lg bg-[#071C35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
            >
              {firebaseUser ? 'Open Command Portal' : t('nav.accessPortal')}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A1628] mt-16">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="md:col-span-2 space-y-3">
              <BhuNexaLogo compact />
              <p className="max-w-md text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {t('tagline')} Built for Smart India Hackathon 2026 (SIH26016) to demonstrate end-to-end digital land acquisition monitoring, GIS parcel validation, and citizen transparency.
              </p>
              <div className="flex items-center gap-3 pt-1 text-xs text-slate-500 dark:text-slate-400">
                <span>Language:</span>
                {(['en', 'hi', 'gu'] as const).map((lng) => (
                  <button
                    key={lng}
                    type="button"
                    onClick={() => i18n.changeLanguage(lng)}
                    className={`underline-offset-4 transition-colors ${
                      i18n.language === lng
                        ? 'font-semibold text-[#071C35] dark:text-white underline'
                        : 'hover:text-[#071C35] dark:hover:text-white'
                    }`}
                  >
                    {lng === 'en' ? 'English' : lng === 'hi' ? 'हिन्दी' : 'ગુજરાતી'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <h3 className="font-display font-semibold text-[#071C35] dark:text-white">Public Access</h3>
              <ul className="space-y-2 text-slate-600 dark:text-slate-400">
                <li><Link to="/public-dashboard" className="hover:text-[#071C35] dark:hover:text-white">Public Dashboard</Link></li>
                <li><Link to="/public-map" className="hover:text-[#071C35] dark:hover:text-white">National GIS Map</Link></li>
                <li><Link to="/track" className="hover:text-[#071C35] dark:hover:text-white">Track Land Acquisition</Link></li>
                <li><Link to="/notices" className="hover:text-[#071C35] dark:hover:text-white">Statutory Notices</Link></li>
                <li><Link to="/features" className="hover:text-[#071C35] dark:hover:text-white">Platform Capabilities</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5 text-sm">
              <h3 className="font-display font-semibold text-[#071C35] dark:text-white">Governance & Help</h3>
              <ul className="space-y-2 text-slate-600 dark:text-slate-400">
                <li><Link to="/about" className="hover:text-[#071C35] dark:hover:text-white">About SIH26016</Link></li>
                <li><Link to="/help" className="hover:text-[#071C35] dark:hover:text-white">Help & FAQ</Link></li>
                <li><Link to="/contact" className="hover:text-[#071C35] dark:hover:text-white">Contact & Support</Link></li>
                <li><Link to="/privacy" className="hover:text-[#071C35] dark:hover:text-white">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-[#071C35] dark:hover:text-white">Terms of Use</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-6 text-xs text-slate-500 dark:text-slate-400">
            <p>
              BHU-NEXA · SIH 2026 Academic & Engineering Demonstration Platform · Not an officially accredited Government of India portal.
            </p>
            <p>All seeded datasets are synthetic demonstration records.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
