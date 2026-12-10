import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { QuickActionsFab } from '@/components/ui/Fab';
import { useModule } from '@/App';
import { useLanguage } from '@/lib/i18n';

interface LayoutProps {
  user?: { name?: string; email: string; role: string; avatar?: string } | null;
  currentModule: 'kol' | 'affiliate';
  onSignOut: () => Promise<void>;
}

export function Layout({ user, currentModule, onSignOut }: LayoutProps) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { setCurrentModule } = useModule();
  const { t } = useLanguage();
  const isSupabaseConnected = Boolean(user && import.meta.env.VITE_SUPABASE_URL);

  const toggleSidebar = () => setIsSidebarCollapsed(!isSidebarCollapsed);
  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const handleModuleSwitch = (module: 'kol' | 'affiliate') => {
    setCurrentModule(module);
    navigate(module === 'kol' ? '/kol/dashboard' : '/dashboard');
  };

  return (
    <div className="min-h-screen bg-alabaster-grey">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isMobileMenuOpen={isMobileMenuOpen}
        onToggle={toggleSidebar}
        onNavigate={closeMobileMenu}
        currentModule={currentModule}
        onModuleSwitch={handleModuleSwitch}
        userRole={user?.role}
      />

      <div
        className={cn(
          'min-h-screen min-w-0 transition-all duration-300',
          isSidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'
        )}
      >
        <Header
          onMenuClick={toggleMobileMenu}
          user={user}
          isMobileMenuOpen={isMobileMenuOpen}
          currentModule={currentModule}
          onModuleSwitch={handleModuleSwitch}
          onSignOut={onSignOut}
        />

        <main className="px-4 py-5 sm:px-6 lg:px-8 lg:py-7" tabIndex={-1}>
          <div className="mx-auto max-w-[1440px]">
            {!isSupabaseConnected && (
              <div
                role="alert"
                className="mb-6 flex items-center gap-3 rounded-xl border border-amber-300/90 bg-amber-50/95 px-4 py-3 text-sm text-amber-950 shadow-[0_1px_2px_rgba(180,83,9,0.06),inset_0_1px_0_rgba(255,255,255,0.8)]"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
                <span>
                  {t(
                    'Demo mode: reporting views do not read or save data via Supabase yet. Do not use displayed numbers for operational decisions.',
                    'Mode demo: tampilan reporting belum membaca atau menyimpan data melalui Supabase. Jangan gunakan angka yang ditampilkan untuk keputusan operasional.'
                  )}
                </span>
              </div>
            )}
            <Outlet />
          </div>
        </main>
      </div>

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={closeMobileMenu}
          aria-hidden="true"
        />
      )}

      <QuickActionsFab />
    </div>
  );
}