import { NavLink, useLocation } from 'react-router-dom';
import type { ComponentType } from 'react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n';
import {
  DashboardIcon,
  UsersIcon,
  TargetIcon,
  TrendingUpIcon,
  ClipboardListIcon,
  FileTextIcon,
  PackageIcon,
  DollarSignIcon,
  BarChartIcon,
  SettingsIcon,
  CreditCardIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  DatabaseIcon,
} from '@/components/ui/Icons';
import { Badge } from '@/components/ui/Label';

interface NavItem {
  label: string;
  labelId: string;
  path: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  badge?: string | number;
  roles?: string[];
}

const affiliateNavigation: NavItem[] = [
  { label: 'Dashboard', labelId: 'Dasbor', path: '/dashboard', icon: DashboardIcon },
  { label: 'Creators', labelId: 'Kreator', path: '/creators', icon: UsersIcon },
  { label: 'Campaigns', labelId: 'Kampanye', path: '/campaigns', icon: TargetIcon },
  { label: 'Performance', labelId: 'Performa', path: '/performance', icon: TrendingUpIcon },
  { label: 'Actions', labelId: 'Tindakan', path: '/actions', icon: ClipboardListIcon },
  { label: 'Content', labelId: 'Konten', path: '/content', icon: FileTextIcon },
  { label: 'Samples', labelId: 'Sampel', path: '/samples', icon: PackageIcon },
  { label: 'Budgets', labelId: 'Anggaran', path: '/budgets', icon: DollarSignIcon },
  { label: 'Payments', labelId: 'Pembayaran', path: '/payments', icon: CreditCardIcon },
  { label: 'KPIs', labelId: 'KPI', path: '/kpi', icon: BarChartIcon },
  { label: 'Imports', labelId: 'Impor Data', path: '/imports', icon: DatabaseIcon },
  { label: 'Settings', labelId: 'Pengaturan', path: '/settings', icon: SettingsIcon, roles: ['admin'] },
  { label: 'Handover', labelId: 'Serah Terima', path: '/handover', icon: ClipboardListIcon },
];

const kolNavigation: NavItem[] = [
  { label: 'Dashboard', labelId: 'Dasbor', path: '/kol/dashboard', icon: DashboardIcon },
  { label: 'Campaign Planning', labelId: 'Perencanaan Kampanye', path: '/kol/campaign-planning', icon: TargetIcon },
  { label: 'KOL Master & Audience', labelId: 'Master KOL & Audiens', path: '/kol/kol-master', icon: UsersIcon },
  { label: 'Selection & Approval', labelId: 'Seleksi & Persetujuan', path: '/kol/selection-approval', icon: ClipboardListIcon },
  { label: 'Campaign Pipeline', labelId: 'Pipeline Kampanye', path: '/kol/pipeline', icon: TargetIcon },
  { label: 'Budget & Payment', labelId: 'Anggaran & Pembayaran', path: '/kol/budget-payment', icon: DollarSignIcon },
  { label: 'Content Performance', labelId: 'Performa Konten', path: '/kol/content-performance', icon: FileTextIcon },
  { label: 'Monitoring', labelId: 'Pemantauan', path: '/kol/monitoring', icon: TrendingUpIcon },
  { label: 'Scorecard', labelId: 'Kartu Skor', path: '/kol/scorecard', icon: BarChartIcon },
  { label: 'Leader & Strategist', labelId: 'Leader & Strategist', path: '/kol/leader-strategist', icon: SettingsIcon },
  { label: 'Benchmark', labelId: 'Tolok Ukur', path: '/kol/benchmark', icon: TargetIcon },
];

interface SidebarProps {
  isCollapsed: boolean;
  isMobileMenuOpen: boolean;
  onToggle: () => void;
  onNavigate: () => void;
  currentModule: 'kol' | 'affiliate';
  onModuleSwitch: (module: 'kol' | 'affiliate') => void;
  userRole?: string;
}

export function Sidebar({ isCollapsed, isMobileMenuOpen, onToggle, onNavigate, currentModule, onModuleSwitch, userRole }: SidebarProps) {
  const location = useLocation();
  const { t } = useLanguage();
  const baseNavigation = currentModule === 'kol' ? kolNavigation : affiliateNavigation;
  const navigation = baseNavigation.filter((item) => !item.roles || (userRole ? item.roles.includes(userRole) : false));
  const moduleLabel = currentModule === 'kol' ? t('KOL Reporting', 'Laporan KOL') : t('Affiliate Reporting', 'Laporan Afiliasi');
  const ModuleIcon = currentModule === 'kol' ? TargetIcon : UsersIcon;
  const otherModule = currentModule === 'kol' ? 'affiliate' : 'kol';
  const otherModuleLabel = otherModule === 'kol' ? t('KOL Reporting', 'Laporan KOL') : t('Affiliate Reporting', 'Laporan Afiliasi');
  const OtherModuleIcon = otherModule === 'kol' ? TargetIcon : UsersIcon;

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen bg-[#FAF8F5] border-r border-[#CCC6BE]/85 shadow-[2px_0_12px_rgba(85,57,54,0.04)] transition-all duration-300',
        isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        'flex flex-col',
        isCollapsed ? 'w-16' : 'w-64'
      )}
      aria-label="Main navigation"
    >
      <div className={cn(
        'flex h-16 min-w-0 items-center border-b border-[#DCD7D0]',
        isCollapsed ? 'justify-center gap-0 px-1' : 'gap-1 px-4'
      )}>
        {!isCollapsed && (
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-espresso shadow-tactile">
              <ModuleIcon size={18} className="text-white" />
            </div>
            <span className="truncate text-sm font-semibold tracking-tight text-espresso">{moduleLabel}</span>
          </div>
        )}
        <div className={cn('flex shrink-0 items-center', isCollapsed ? 'gap-0' : 'gap-1')}>
          <button
            onClick={onToggle}
            className={cn(
              'rounded-lg text-neutral-600 transition-colors hover:bg-dust-grey/20 hover:text-espresso',
              isCollapsed ? 'p-1' : 'p-2',
              isCollapsed && 'mx-auto'
            )}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!isCollapsed}
          >
            {isCollapsed ? <ChevronRightIcon size={20} /> : <ChevronLeftIcon size={20} />}
          </button>
          <button
            onClick={() => {
              onModuleSwitch(otherModule);
              onNavigate();
            }}
            className={cn(
              'rounded-lg text-neutral-600 transition-colors hover:bg-dust-grey/20 hover:text-espresso',
              isCollapsed ? 'p-1' : 'p-2'
            )}
            aria-label={`Switch to ${otherModuleLabel}`}
            title={otherModuleLabel}
          >
            <OtherModuleIcon size={18} className="text-espresso" />
          </button>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto scrollbar-thin py-4 px-3" aria-label="Navigation">
        <ul className="space-y-1" role="list">
          {navigation.map((item) => {
            const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
            const Icon = item.icon;

            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  onClick={onNavigate}
                  className={({ isActive: active }) => cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 border',
                    'focus:outline-none focus:ring-2 focus:ring-espresso focus:ring-offset-2 focus:ring-offset-alabaster-grey',
                    active
                      ? 'bg-white text-espresso font-semibold border-[#CCC6BE]/90 shadow-[0_1px_3px_rgba(85,57,54,0.08),inset_0_1px_0_rgba(255,255,255,0.9)]'
                      : 'border-transparent font-medium text-[#635D56] hover:bg-[#EFECE6] hover:text-espresso',
                    isCollapsed && 'justify-center px-2'
                  )}
                  aria-current={isActive ? 'page' : undefined}
                  title={isCollapsed ? t(item.label, item.labelId) : undefined}
                >
                  <Icon size={19} className={cn('flex-shrink-0', isActive ? 'text-espresso' : 'text-[#7A736B]')} />
                  {!isCollapsed && (
                    <>
                      <span className="flex-1 truncate">{t(item.label, item.labelId)}</span>
                      {item.badge && <Badge variant="info" size="sm">{item.badge}</Badge>}
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="px-4 py-3 border-t border-[#DCD7D0]">
        {!isCollapsed && (
          <div className="text-center text-xs font-medium text-[#7A736B]">
            {moduleLabel} v1.0
          </div>
        )}
      </div>
    </aside>
  );
}