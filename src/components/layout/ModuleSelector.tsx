import { useNavigate } from 'react-router-dom';
import type { ComponentType } from 'react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n';
import { TargetIcon, UsersIcon, BarChartIcon, SettingsIcon, LogOutIcon, ArrowUpRightIcon } from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Label';

export type ModuleType = 'kol' | 'affiliate';

interface ModuleConfig {
  id: ModuleType;
  label: string;
  subtitle: string;
  description: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  iconContainerClass: string;
  iconClass: string;
  worksheets: number;
  menus: string[];
}

const modules: ModuleConfig[] = [
  {
    id: 'kol',
    label: 'KOL Reporting',
    subtitle: 'Partnership & Brand Awareness',
    description: 'Campaign planning, KOL master & approval, pipeline, budget, dan evaluasi performa.',
    icon: TargetIcon,
    iconContainerClass: 'bg-espresso/10 border-espresso/20',
    iconClass: 'text-espresso',
    worksheets: 44,
    menus: [
      'Executive Overview',
      'Campaign Planning',
      'KOL Master & Audience',
      'Selection & Approval',
      'Campaign Pipeline',
      'Budget & Payment',
      'Content Performance',
      'Monitoring',
      'Scorecard',
      'Leader & Strategist',
    ],
  },
  {
    id: 'affiliate',
    label: 'Affiliate Reporting',
    subtitle: 'Acquisition & Revenue Growth',
    description: 'Acquisition, activation, retention, conversion, dan pertumbuhan GMV affiliate.',
    icon: UsersIcon,
    iconContainerClass: 'bg-chocolate-plum/10 border-chocolate-plum/20',
    iconClass: 'text-chocolate-plum',
    worksheets: 53,
    menus: [
      'Executive Overview',
      'Hire',
      'Activate',
      'Retain',
      'Convert',
      'Grow',
      'Creator Database',
      'Sample & SOW',
      'Campaign & Reward',
      'Budget & Payment',
      'Community',
      'Action Tracker',
      'Capacity & Close',
    ],
  },
];

interface ModuleSelectorProps {
  currentModule: ModuleType;
  onModuleChange: (module: ModuleType) => void;
  userRole: string;
  userEmail?: string;
  onSignOut?: () => Promise<void>;
}

export function ModuleSelector({ currentModule, onModuleChange, userRole, userEmail, onSignOut }: ModuleSelectorProps) {
  const navigate = useNavigate();
  const { lang, setLang, t } = useLanguage();

  const handleSelect = (module: ModuleType) => {
    onModuleChange(module);
    const basePath = module === 'kol' ? '/kol/dashboard' : '/dashboard';
    navigate(basePath);
  };

  return (
    <div className="min-h-screen bg-alabaster-grey">
      <header className="sticky top-0 z-20 h-16 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#CCC6BE]/85 shadow-[0_1px_3px_rgba(85,57,54,0.04)]">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-espresso shadow-tactile">
              <TargetIcon size={18} className="text-white" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-espresso">Gita Reporting Workspace</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center rounded-lg border border-[#D5D0C9] bg-[#F4F1EC] p-0.5 text-xs font-semibold" role="group" aria-label="Language">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={cn(
                  'rounded-md px-2 py-1 transition-colors',
                  lang === 'en' ? 'bg-white text-espresso shadow-sm' : 'text-[#6E6760] hover:text-espresso'
                )}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('id')}
                className={cn(
                  'rounded-md px-2 py-1 transition-colors',
                  lang === 'id' ? 'bg-white text-espresso shadow-sm' : 'text-[#6E6760] hover:text-espresso'
                )}
              >
                ID
              </button>
            </div>
            {userEmail && (
              <span className="hidden sm:inline-block text-xs font-medium text-[#6E6760] truncate max-w-[200px]">
                {userEmail}
              </span>
            )}
            <Badge variant="neutral" size="sm" className="uppercase tracking-wide text-[11px]">
              {userRole}
            </Badge>
            {onSignOut && (
              <Button
                variant="ghost"
                size="sm"
                icon={<LogOutIcon size={15} />}
                onClick={() => void onSignOut()}
              >
                Sign out
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-espresso/75">Workspace Selection</p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-espresso">
              {t('Select Reporting Module', 'Pilih Modul Reporting')}
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-[#635D56]">
              {t(
                'Choose a module to access dashboards, data sources, and operational workflows.',
                'Pilih modul untuk mengakses dashboard, data source, dan workflow operasional.'
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {modules.map((module) => {
            const isActive = currentModule === module.id;
            const Icon = module.icon;

            return (
              <Card
                key={module.id}
                variant="default"
                padding="lg"
                className={cn(
                  'flex h-full flex-col cursor-pointer transition-all duration-200 border',
                  isActive
                    ? 'border-espresso/70 shadow-card-hover ring-2 ring-espresso/15'
                    : 'border-[#CCC6BE]/90 hover:border-espresso/45 hover:shadow-card-hover'
                )}
                onClick={() => handleSelect(module.id)}
              >
                <div className="flex items-start justify-between gap-4 mb-5">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={cn(
                        'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-colors',
                        isActive
                          ? 'bg-espresso border-espresso-900/20 text-white shadow-tactile'
                          : module.iconContainerClass
                      )}
                    >
                      <Icon size={22} className={cn(isActive ? 'text-white' : module.iconClass)} />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold tracking-tight text-espresso">{module.label}</h2>
                      <p className="text-xs font-medium text-[#6E6760]">{module.subtitle}</p>
                    </div>
                  </div>
                  {isActive && (
                    <span className="shrink-0 rounded-full bg-espresso px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white shadow-tactile">
                      Active
                    </span>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-[#524D47] mb-5">{module.description}</p>

                <div className="mb-5 flex items-center gap-5 rounded-lg border border-[#E2DDD5] bg-[#F4F1EC] px-3.5 py-2.5 text-xs font-medium text-[#524D47] tabular-nums">
                  <span className="flex items-center gap-1.5">
                    <BarChartIcon size={14} className="text-espresso" />
                    {module.worksheets} worksheets
                  </span>
                  <span className="h-3.5 w-px bg-[#D5D0C9]" aria-hidden="true" />
                  <span className="flex items-center gap-1.5">
                    <SettingsIcon size={14} className="text-espresso" />
                    {module.menus.length} menus
                  </span>
                </div>

                <div className="border-t border-[#E4DFD7] pt-4 mb-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6760] mb-3">
                    {t('Available Menus', 'Menu Tersedia')}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm text-[#524D47]">
                    {module.menus.map((menu) => (
                      <div key={menu} className="flex items-center gap-2 min-w-0">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-espresso/50" />
                        <span className="truncate">{menu}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-auto pt-4 border-t border-[#E4DFD7]">
                  <Button
                    className="w-full"
                    variant={isActive ? 'primary' : 'outline'}
                    size="md"
                    icon={<ArrowUpRightIcon size={16} />}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelect(module.id);
                    }}
                  >
                    {isActive
                      ? t(`Continue to ${module.label}`, `Lanjutkan ke ${module.label}`)
                      : t(`Open ${module.label}`, `Buka ${module.label}`)}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>

        <Card variant="outlined" padding="md" className="mt-8 text-sm text-[#635D56]">
          <p className="text-xs font-semibold uppercase tracking-wider text-espresso mb-2">
            Arsitektur & Pemisahan Modul
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-espresso/60" />
              <span>KOL dan Affiliate menggunakan database & backend terpisah (97 worksheet total).</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-espresso/60" />
              <span>Login tunggal, akses berbasis role, dan navigasi independen per modul.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-espresso/60" />
              <span>KPI, data source, dan workflow tetap terpisah sesuai spesifikasi.</span>
            </li>
          </ul>
        </Card>
      </main>
    </div>
  );
}