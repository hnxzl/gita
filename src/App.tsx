import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from '@/components/layout';
import { Login } from '@/features/auth/Login';
import { Dashboard } from '@/features/dashboard/Dashboard';
import { Creators } from '@/features/creators/Creators';
import { Campaigns } from '@/features/campaigns/Campaigns';
import { Performance } from '@/features/performance/Performance';
import { Actions } from '@/features/actions/Actions';
import { Content } from '@/features/content/Content';
import { Samples } from '@/features/samples/Samples';
import { Budgets } from '@/features/budgets/Budgets';
import { Payments } from '@/features/payments/Payments';
import { KPI } from '@/features/kpi/KPI';
import { Imports } from '@/features/imports/Imports';
import { Settings } from '@/features/settings/Settings';
import { Handover } from '@/features/handover/Handover';
import { ModuleSelector, type ModuleType } from '@/components/layout/ModuleSelector';
import { KOLDashboard } from '@/features/kol/dashboard/KOLDashboard';
import { CampaignPlanning } from '@/features/kol/campaign-planning/CampaignPlanning';
import { KOLMaster } from '@/features/kol/kol-master/KOLMaster';
import { SelectionApproval } from '@/features/kol/selection-approval/SelectionApproval';
import { CampaignPipeline } from '@/features/kol/pipeline/CampaignPipeline';
import { BudgetPayment } from '@/features/kol/budget-payment/BudgetPayment';
import { ContentPerformance } from '@/features/kol/content-performance/ContentPerformance';
import { Monitoring } from '@/features/kol/monitoring/Monitoring';
import { Scorecard } from '@/features/kol/scorecard/Scorecard';
import { LeaderStrategist } from '@/features/kol/leader-strategist/LeaderStrategist';
import { Benchmark } from '@/features/kol/evaluation/Benchmark';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { LanguageProvider, useLanguage } from '@/lib/i18n';
import { CampaignProvider } from '@/features/campaigns/Context';

interface ModuleContextType {
  currentModule: ModuleType;
  setCurrentModule: (module: ModuleType) => void;
}

const ModuleContext = createContext<ModuleContextType | null>(null);

const MODULE_STORAGE_KEY = 'gita:current-module';

export function ModuleProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [currentModule, setCurrentModuleState] = useState<ModuleType>(() => {
    if (location.pathname.startsWith('/kol')) return 'kol';
    if (typeof window !== 'undefined') {
      const saved = window.sessionStorage.getItem(MODULE_STORAGE_KEY);
      if (saved === 'kol' || saved === 'affiliate') return saved;
    }
    return 'affiliate';
  });

  const setCurrentModule = (module: ModuleType) => {
    setCurrentModuleState(module);
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(MODULE_STORAGE_KEY, module);
    }
  };

  useEffect(() => {
    if (location.pathname.startsWith('/kol')) {
      setCurrentModule('kol');
    } else if (
      location.pathname.startsWith('/dashboard') ||
      location.pathname.startsWith('/creators') ||
      location.pathname.startsWith('/campaigns') ||
      location.pathname.startsWith('/performance') ||
      location.pathname.startsWith('/actions') ||
      location.pathname.startsWith('/content') ||
      location.pathname.startsWith('/samples') ||
      location.pathname.startsWith('/budgets') ||
      location.pathname.startsWith('/payments') ||
      location.pathname.startsWith('/kpi') ||
      location.pathname.startsWith('/imports') ||
      location.pathname.startsWith('/settings') ||
      location.pathname.startsWith('/handover')
    ) {
      setCurrentModule('affiliate');
    }
  }, [location.pathname]);

  return (
    <ModuleContext.Provider value={{ currentModule, setCurrentModule }}>
      {children}
    </ModuleContext.Provider>
  );
}

export function useModule() {
  const context = useContext(ModuleContext);
  if (!context) throw new Error('useModule must be used within ModuleProvider');
  return context;
}

function ModuleSelectorPage() {
  const { currentModule, setCurrentModule } = useModule();
  const { user, signOut } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return (
    <ModuleSelector
      currentModule={currentModule}
      onModuleChange={setCurrentModule}
      userRole={user.role}
      userEmail={user.email}
      onSignOut={signOut}
    />
  );
}

function RequireAuth() {
  const { session, user, isLoading, error, signOut } = useAuth();
  const [signOutError, setSignOutError] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div role="status" className="min-h-screen flex items-center justify-center bg-alabaster-grey p-6">
        <div className="flex items-center gap-3 rounded-xl border border-[#CCC6BE] bg-[#FCFBF9] px-5 py-3.5 text-sm font-medium text-espresso shadow-card">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-espresso/25 border-t-espresso" aria-hidden="true" />
          Verifying session…
        </div>
      </div>
    );
  }
  if (!session) return <Navigate to="/login" replace />;
  if (!user) {
    return (
      <main className="mx-auto max-w-xl p-6">
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-800">
          <p>{error ?? 'This account is not authorized to access the application.'}</p>
          {signOutError && <p className="mt-2">{signOutError}</p>}
          <button
            type="button"
            className="mt-4 underline"
            onClick={() => void signOut().catch((cause: unknown) => {
              setSignOutError(cause instanceof Error ? cause.message : 'Sign-out failed.');
            })}
          >
            Sign out
          </button>
        </div>
      </main>
    );
  }
  return <Outlet />;
}

function RequireRole({ allowedRoles }: { allowedRoles: string[] }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div role="alert" className="mx-auto max-w-lg rounded-xl border border-red-300 bg-red-50 p-6 text-red-900 shadow-card">
        <h2 className="text-lg font-semibold">{t('Access Denied (403)', 'Akses Ditolak (403)')}</h2>
        <p className="mt-1 text-sm">{t('Your account does not have permission to view this page.', 'Akun Anda tidak memiliki izin untuk membuka halaman ini.')}</p>
      </div>
    );
  }
  return <Outlet />;
}

function ProtectedLayout() {
  const { currentModule } = useModule();
  const { user, signOut } = useAuth();
  return <Layout user={user} currentModule={currentModule} onSignOut={signOut} />;
}

export function App() {
  return (
    <LanguageProvider>
      <CampaignProvider>
      <ModuleProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<RequireAuth />}>
          <Route path="/module-selector" element={<ModuleSelectorPage />} />
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/kol">
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<KOLDashboard />} />
              <Route path="campaign-planning" element={<CampaignPlanning />} />
              <Route path="kol-master" element={<KOLMaster />} />
              <Route path="selection-approval" element={<SelectionApproval />} />
              <Route path="pipeline" element={<CampaignPipeline />} />
              <Route path="budget-payment" element={<BudgetPayment />} />
              <Route path="content-performance" element={<ContentPerformance />} />
              <Route path="monitoring" element={<Monitoring />} />
              <Route path="scorecard" element={<Scorecard />} />
              <Route path="leader-strategist" element={<LeaderStrategist />} />
              <Route path="benchmark" element={<Benchmark />} />
              <Route path="*" element={<Navigate to="dashboard" replace />} />
            </Route>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/creators" element={<Creators />} />
            <Route path="/campaigns" element={<Campaigns />} />
            <Route path="/campaigns/:campaignId" element={<Campaigns />} />
            <Route path="/campaigns/new" element={<Campaigns />} />
            <Route path="/performance" element={<Performance />} />
            <Route path="/actions" element={<Actions />} />
            <Route path="/content" element={<Content />} />
            <Route path="/samples" element={<Samples />} />
            <Route path="/budgets" element={<Budgets />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/kpi" element={<KPI />} />
            <Route path="/imports" element={<Imports />} />
            <Route element={<RequireRole allowedRoles={['admin']} />}>
              <Route path="/settings" element={<Settings />} />
            </Route>
            <Route path="/handover" element={<Handover />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      </ModuleProvider>
      </CampaignProvider>
    </LanguageProvider>
  );
}