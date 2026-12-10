import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { BhuNexaLogo } from '../../components/shared/BhuNexaLogo';
import { useAuth } from '../../hooks/useAuth';

export const AuthPage: React.FC<{ mode: 'login' | 'register' | 'forgot' | 'reset' }> = ({ mode }) => {
  const { loginWithGoogle, firebaseUser, authError } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setLocalError(null);
    try {
      await loginWithGoogle();
      navigate('/app/dashboard');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Google sign-in was cancelled or blocked.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-8 space-y-6">
        <div className="space-y-2">
          <BhuNexaLogo />
          <h1 className="pt-2 font-display text-2xl font-bold text-[#071C35] dark:text-white">
            {mode === 'login' && 'Access BHU-NEXA Portal'}
            {mode === 'register' && 'Register Citizen / Landowner Account'}
            {mode === 'forgot' && 'Account Recovery'}
            {mode === 'reset' && 'Reset Access Credentials'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {mode === 'forgot' || mode === 'reset'
              ? 'BHU-NEXA authenticates verified Google identities via Firebase Auth. Manage password recovery directly through your Google account security settings.'
              : 'Sign in with your verified Google account to access role-scoped acquisition workflows, GIS tools, and personal parcel records.'}
          </p>
        </div>

        {firebaseUser ? (
          <div className="space-y-4">
            <p className="text-sm text-emerald-700 dark:text-emerald-400 font-medium">
              Signed in as {firebaseUser.email}.
            </p>
            <button
              type="button"
              onClick={() => navigate('/app/dashboard')}
              className="w-full rounded-lg bg-[#071C35] py-2.5 text-sm font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600"
            >
              Continue to National Command Centre
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="flex w-full items-center justify-center gap-3 rounded-lg bg-[#071C35] px-4 py-3 text-sm font-semibold text-white hover:bg-[#123B65] dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.24-.94 2.29-2 2.99v2.48h3.24c1.9-1.75 2.99-4.33 2.99-7.39 0-.34-.03-.67-.09-1z" />
                <path fill="currentColor" d="M12.17 21c2.7 0 4.96-.9 6.62-2.43l-3.24-2.48c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.23v2.56C4.88 18.77 8.26 21 12.17 21z" />
                <path fill="currentColor" d="M6.58 12.93a5.96 5.96 0 0 1 0-3.86V6.51H3.23a9.98 9.98 0 0 0 0 8.98l3.35-2.56z" />
                <path fill="currentColor" d="M12.17 5.95c1.47 0 2.79.5 3.83 1.5l2.87-2.87C17.12 2.96 14.87 2 12.17 2 8.26 2 4.88 4.23 3.23 7.51l3.35 2.56c.79-2.36 2.99-4.12 5.59-4.12z" />
              </svg>
              {busy ? 'Verifying session...' : 'Sign in with Google'}
            </button>

            {(localError || authError) && (
              <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300">
                {localError || authError}
              </div>
            )}

            {infoMessage && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                {infoMessage}
              </div>
            )}

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0A1628] p-3.5 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#071C35] dark:text-slate-200">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Zero-Privilege-Escalation Governance
              </div>
              <p>
                New public accounts are provisioned strictly as <strong>Landowner / Citizen</strong>. Privileged officer roles (District Collector, State Admin, Finance, R&R, Field Officer) are assigned exclusively by authorized administrators in Governance & Admin.
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
          <Link to="/" className="hover:underline">← Back to Public Portal</Link>
          {mode === 'login' ? (
            <button type="button" onClick={() => setInfoMessage('Use your verified Google account above to sign in or recover access.')} className="hover:underline">
              Need help signing in?
            </button>
          ) : (
            <Link to="/auth/login" className="hover:underline">Sign In</Link>
          )}
        </div>
      </div>
    </div>
  );
};
