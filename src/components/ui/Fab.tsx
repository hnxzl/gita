import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusIcon, UserPlusIcon, BarChartIcon, PackageIcon, DollarSignIcon } from './Icons';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n';

interface FabAction {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  shortcut?: string;
}

interface FabProps {
  actions: FabAction[];
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  mainIcon?: React.ReactNode;
  mainLabel?: string;
  className?: string;
}

export function Fab({ 
  actions, 
  position = 'bottom-right', 
  mainIcon, 
  mainLabel = 'Quick Actions',
  className 
}: FabProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useLanguage();

  const positionClasses = {
    'bottom-right': 'bottom-6 right-6',
    'bottom-left': 'bottom-6 left-6',
    'top-right': 'top-6 right-6',
    'top-left': 'top-6 left-6',
  };

  const alignmentClasses = position.endsWith('right') ? 'items-end' : 'items-start';

  const handleActionClick = (action: FabAction) => {
    action.onClick();
    setIsOpen(false);
  };

  return (
    <div className={cn('fixed z-50 flex flex-col', alignmentClasses, positionClasses[position], className)}>
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 bg-black/20 backdrop-blur-[1px] z-[-1]" 
            onClick={() => setIsOpen(false)} 
            aria-hidden="true"
          />
          <div className="mb-3 flex w-64 flex-col gap-2">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => handleActionClick(action)}
                className={cn(
                  'flex w-full items-center gap-3 px-3.5 py-2.5 rounded-xl border border-[#CCC6BE] shadow-[0_10px_28px_-4px_rgba(85,57,54,0.22)]',
                  'bg-[#FCFBF9] text-espresso font-medium',
                  'hover:bg-[#F4F1EC] transition-colors duration-150',
                  'focus:outline-none focus:ring-2 focus:ring-espresso focus:ring-offset-2'
                )}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-espresso/10 text-espresso">
                  {action.icon}
                </span>
                <span className="flex-1 text-left text-sm font-semibold">{action.label}</span>
                {action.shortcut && (
                  <span className="shrink-0 rounded bg-[#EDEAE5] px-2 py-0.5 font-mono text-xs text-[#6E6760]">
                    {action.shortcut}
                  </span>
                )}
              </button>
            ))}
          </div>
        </>
      )}

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'inline-flex items-center justify-center gap-2.5',
          'h-12 px-5 rounded-full border border-espresso-900/20 shadow-[0_10px_24px_-4px_rgba(101,30,25,0.45),inset_0_1px_0_rgba(255,255,255,0.22)]',
          'bg-espresso text-white text-sm font-semibold',
          'hover:bg-espresso-2 active:translate-y-px',
          'transition-all duration-200',
          'focus:outline-none focus:ring-2 focus:ring-espresso focus:ring-offset-2'
        )}
        aria-expanded={isOpen}
        aria-label={mainLabel}
      >
        <span className={cn('inline-flex transition-transform duration-200', isOpen ? 'rotate-45' : 'rotate-0')}>
          {mainIcon || <PlusIcon size={20} />}
        </span>
        <span>{isOpen ? t('Close', 'Tutup') : mainLabel}</span>
      </button>
    </div>
  );
}

export function QuickActionsFab() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <Fab
      mainIcon={<PlusIcon size={20} />}
      mainLabel={t('Quick Actions', 'Aksi Cepat')}
      position="bottom-right"
      className="hidden lg:flex"
      actions={[
        {
          label: t('Input Creator GMV', 'Input GMV Creator'),
          icon: <DollarSignIcon size={20} />,
          shortcut: 'G',
          onClick: () => navigate('/performance'),
        },
        {
          label: t('Import Performance', 'Import Performance'),
          icon: <BarChartIcon size={20} />,
          shortcut: 'P',
          onClick: () => navigate('/imports'),
        },
        {
          label: t('Add Creator', 'Input Creator'),
          icon: <UserPlusIcon size={20} />,
          shortcut: 'C',
          onClick: () => navigate('/creators'),
        },
        {
          label: t('Manage Samples', 'Kelola Sample'),
          icon: <PackageIcon size={20} />,
          shortcut: 'S',
          onClick: () => navigate('/samples'),
        },
        {
          label: t('Manage Handover', 'Kelola Handover'),
          icon: <PackageIcon size={20} />,
          shortcut: 'H',
          onClick: () => navigate('/handover'),
        },
      ]}
    />
  );
}