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
            <div
              role="status"
              className={cn(
                'mb-6 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-[0_1px_2px_rgba(85,57,54,0.06),inset_0_1px_0_rgba(255,255,255,0.8)]',
                isSupabaseConnected
                  ? 'border-emerald-200 bg-emerald-50/85 text-emerald-950'
                  : 'border-amber-300/90 bg-amber-50/95 text-amber-950'
              )}
            >
              <span
                className={cn('h-2 w-2 shrink-0 rounded-full', isSupabaseConnected ? 'bg-emerald-500' : 'bg-amber-500')}
                aria-hidden="true"
              />
              <span>
                {isSupabaseConnected
                  ? t(
                      'Connected to Supabase — workspace settings, KOL reporting logs, and actions sync automatically.',
                      'Terhubung ke Supabase — pengaturan workspace, log reporting KOL, dan action tersinkronisasi otomatis.'
                    )
                  : t(
                      'Demo mode: reporting views do not read or save data via Supabase yet. Do not use displayed numbers for operational decisions.',
                      'Mode demo: tampilan reporting belum membaca atau menyimpan data melalui Supabase. Jangan gunakan angka yang ditampilkan untuk keputusan operasional.'
                    )}
              </span>
            </div>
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