import React from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ShieldAlert } from 'lucide-react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { OfflineIndicator } from './components/shared/PWAInstallButton';
import { PublicLayout } from './layouts/PublicLayout';
import { AppLayout } from './layouts/AppLayout';
import { LandingPage } from './pages/public/LandingPage';
import { PublicDashboardPage } from './pages/public/PublicDashboardPage';
import { PublicMapPage } from './pages/public/PublicMapPage';
import { TrackCasePage } from './pages/public/TrackCasePage';
import { PublicNoticesPage } from './pages/public/PublicNoticesPage';
import {
  AboutPage,
  ContactPage,
  FeaturesPage,
  HelpPage,
  LegalPage,
  PublicVerifyDocumentPage,
} from './pages/public/StaticInfoPages';
import { AuthPage } from './pages/auth/AuthPages';
import { DashboardPage } from './pages/app/DashboardPage';
import { NewProjectPage, ProjectsPage } from './pages/app/ProjectsPage';
import { ProjectDetailPage } from './pages/app/ProjectDetailPage';
import { WorkflowsPage } from './pages/app/WorkflowsPage';
import { GisCommandPage } from './pages/app/GisCommandPage';
import { ParcelDetailPage, ParcelsPage } from './pages/app/ParcelsPage';
import { LegalProceedingsPage } from './pages/app/LegalProceedingsPage';
import { CompensationPage } from './pages/app/CompensationPage';
import { RehabilitationPage } from './pages/app/RehabilitationPage';
import { FieldPortalPage } from './pages/app/FieldPortalPage';
import { DocumentsPage } from './pages/app/DocumentsPage';
import { GrievancesPage } from './pages/app/GrievancesPage';
import { NexaAiPage } from './pages/app/NexaAiPage';
import { MisReportsPage } from './pages/app/MisReportsPage';
import { CitizenPortalPage } from './pages/citizen/CitizenPortalPage';
import { AdminPortalPage, NotificationsPage, ProfileSettingsPage } from './pages/admin/AdminPortalPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'An unexpected interface error occurred.' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] dark:bg-[#07111F] p-6">
          <div className="max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-6 text-center space-y-3">
            <ShieldAlert className="h-10 w-10 text-amber-500 mx-auto" />
            <h1 className="font-display text-xl font-bold text-[#071C35] dark:text-white">Interface Recovery</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="rounded-lg bg-[#071C35] px-4 py-2 text-sm font-semibold text-white"
            >
              Return to BHU-NEXA Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] dark:bg-[#07111F]">
        <div className="text-center space-y-2">
          <div className="h-8 w-8 rounded-full border-2 border-[#071C35] border-t-transparent animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-500">Verifying BHU-NEXA session...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <Navigate to="/auth/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
};

const NotFoundPage: React.FC = () => (
  <div className="min-h-[65vh] flex items-center justify-center p-6">
    <div className="text-center space-y-3 max-w-md">
      <p className="font-mono text-sm font-bold text-[#0F766E]">404 · PAGE NOT FOUND</p>
      <h1 className="font-display text-2xl font-bold text-[#071C35] dark:text-white">
        Requested BHU-NEXA route does not exist
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Return to the National Transparency Portal or sign in to access the authenticated workspace.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link to="/" className="rounded-lg bg-[#071C35] px-4 py-2 text-sm font-semibold text-white">
          Public Portal
        </Link>
        <Link
          to="/app/dashboard"
          className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-semibold"
        >
          Command Centre
        </Link>
      </div>
    </div>
  </div>
);

export default function App() {
  return (
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <OfflineIndicator />
            <Routes>
              {/* Public Transparency Portal */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/features" element={<FeaturesPage />} />
                <Route path="/public-dashboard" element={<PublicDashboardPage />} />
                <Route path="/public-map" element={<PublicMapPage />} />
                <Route path="/track" element={<TrackCasePage />} />
                <Route path="/notices" element={<PublicNoticesPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/help" element={<HelpPage />} />
                <Route path="/privacy" element={<LegalPage mode="privacy" />} />
                <Route path="/terms" element={<LegalPage mode="terms" />} />
                <Route path="/verify/:code" element={<PublicVerifyDocumentPage />} />
              </Route>

              {/* Authentication Routes */}
              <Route path="/auth/login" element={<AuthPage mode="login" />} />
              <Route path="/auth/register" element={<AuthPage mode="register" />} />
              <Route path="/auth/forgot-password" element={<AuthPage mode="forgot" />} />
              <Route path="/auth/role-selection" element={<AuthPage mode="login" />} />

              {/* Authenticated Enterprise Workspace */}
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/app" element={<Navigate to="/app/dashboard" replace />} />
                <Route path="/app/dashboard" element={<DashboardPage />} />
                <Route path="/app/projects" element={<ProjectsPage />} />
                <Route path="/app/projects/new" element={<NewProjectPage />} />
                <Route path="/app/projects/:id" element={<ProjectDetailPage />} />
                <Route path="/app/workflows" element={<WorkflowsPage />} />
                <Route path="/app/gis" element={<GisCommandPage />} />
                <Route path="/app/parcels" element={<ParcelsPage />} />
                <Route path="/app/parcels/:id" element={<ParcelDetailPage />} />
                <Route path="/app/notices" element={<LegalProceedingsPage />} />
                <Route path="/app/objections" element={<LegalProceedingsPage />} />
                <Route path="/app/hearings" element={<LegalProceedingsPage />} />
                <Route path="/app/awards" element={<LegalProceedingsPage />} />
                <Route path="/app/compensation" element={<CompensationPage />} />
                <Route path="/app/payments" element={<CompensationPage />} />
                <Route path="/app/rehabilitation" element={<RehabilitationPage />} />
                <Route path="/app/documents" element={<DocumentsPage />} />
                <Route path="/app/field" element={<FieldPortalPage />} />
                <Route path="/app/field/assignments" element={<FieldPortalPage />} />
                <Route path="/app/field/inspections" element={<FieldPortalPage />} />
                <Route path="/app/grievances" element={<GrievancesPage />} />
                <Route path="/app/analytics" element={<MisReportsPage />} />
                <Route path="/app/reports" element={<MisReportsPage />} />
                <Route path="/app/ai" element={<NexaAiPage defaultTab="chat" />} />
                <Route path="/app/risk-intelligence" element={<NexaAiPage defaultTab="risk" />} />
                <Route path="/app/notifications" element={<NotificationsPage />} />
                <Route path="/app/profile" element={<ProfileSettingsPage />} />
                <Route path="/app/settings" element={<ProfileSettingsPage />} />

                {/* Citizen & Landowner Portal */}
                <Route path="/citizen" element={<Navigate to="/citizen/dashboard" replace />} />
                <Route path="/citizen/dashboard" element={<CitizenPortalPage initialTab="overview" />} />
                <Route path="/citizen/parcels" element={<CitizenPortalPage initialTab="overview" />} />
                <Route path="/citizen/compensation" element={<CitizenPortalPage initialTab="overview" />} />
                <Route path="/citizen/documents" element={<DocumentsPage />} />
                <Route path="/citizen/objections" element={<CitizenPortalPage initialTab="objections" />} />
                <Route path="/citizen/rehabilitation" element={<CitizenPortalPage initialTab="rehabilitation" />} />
                <Route path="/citizen/grievances" element={<CitizenPortalPage initialTab="grievances" />} />

                {/* Governance & Admin Portal */}
                <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="/admin/dashboard" element={<AdminPortalPage initialTab="users" />} />
                <Route path="/admin/users" element={<AdminPortalPage initialTab="users" />} />
                <Route path="/admin/roles" element={<AdminPortalPage initialTab="users" />} />
                <Route path="/admin/master-data" element={<AdminPortalPage initialTab="master" />} />
                <Route path="/admin/workflow-config" element={<WorkflowsPage />} />
                <Route path="/admin/compensation-rules" element={<AdminPortalPage initialTab="master" />} />
                <Route path="/admin/audit-logs" element={<AdminPortalPage initialTab="audit" />} />
                <Route path="/admin/integrations" element={<AdminPortalPage initialTab="integrations" />} />
                <Route path="/admin/system-settings" element={<ProfileSettingsPage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </AppErrorBoundary>
  );
}
