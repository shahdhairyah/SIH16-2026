import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, logOut, signInWithGoogle } from '../lib/firebase';
import { apiGet } from '../services/api';

export type StakeholderRole =
  | 'national_super_admin'
  | 'central_ministry_officer'
  | 'state_admin'
  | 'district_collector'
  | 'implementing_agency'
  | 'field_officer'
  | 'finance_officer'
  | 'rr_officer'
  | 'citizen'
  | 'auditor';

export const ROLE_LABELS: Record<StakeholderRole, string> = {
  national_super_admin: 'National Super Admin',
  central_ministry_officer: 'Central Ministry Officer',
  state_admin: 'State Government Admin',
  district_collector: 'District Collector / LAO',
  implementing_agency: 'Implementing Agency',
  field_officer: 'Field Verification Officer',
  finance_officer: 'Finance Officer',
  rr_officer: 'Rehabilitation Officer',
  citizen: 'Landowner / Citizen',
  auditor: 'Auditor (Read-Only)',
};

export interface AppUserProfile {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: StakeholderRole;
  designation: string | null;
  stateScope: string | null;
  districtScope: string | null;
  isActive: boolean;
  isVerified: boolean;
  preferredLanguage: string;
}

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: AppUserProfile | null;
  activeViewRole: StakeholderRole;
  setActiveViewRole: (role: StakeholderRole) => void;
  loading: boolean;
  authError: string | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<AppUserProfile | null>(null);
  const [activeViewRole, setActiveViewRole] = useState<StakeholderRole>('citizen');
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadProfile = async () => {
    try {
      const data = await apiGet<{ user: AppUserProfile }>('/api/auth/me');
      setProfile(data.user);
      setActiveViewRole(data.user.role);
      setAuthError(null);
    } catch (err) {
      console.error('Failed to load profile:', err);
      setAuthError(err instanceof Error ? err.message : 'Unable to load user profile.');
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await loadProfile();
      } else {
        setProfile(null);
        setActiveViewRole('citizen');
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const loginWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      setAuthError(msg);
      throw err;
    }
  };

  const logout = async () => {
    await logOut();
    setProfile(null);
  };

  const handleSetViewRole = (role: StakeholderRole) => {
    // Only National Super Admin can preview other stakeholder UI lenses; server RBAC always verifies real DB role
    if (profile?.role === 'national_super_admin') {
      setActiveViewRole(role);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        activeViewRole,
        setActiveViewRole: handleSetViewRole,
        loading,
        authError,
        loginWithGoogle,
        logout,
        refreshProfile: loadProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
