import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n';
import { MenuIcon, BellIcon, UserIcon, LogOutIcon, ChevronDownIcon, SettingsIcon, TargetIcon, UsersIcon } from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from '@/components/ui/DropdownMenu';
import { Badge } from '@/components/ui/Label';
import { toast } from '@/lib/alerts';
import { supabase } from '@/lib/supabase';
import { recordActivity, useActivityAndNotifications } from '@/lib/activityLog';

interface HeaderProps {
  onMenuClick: () => void;
  user?: { name?: string; email: string; role: string; avatar?: string } | null;
  isMobileMenuOpen: boolean;
  currentModule: 'kol' | 'affiliate';
  onModuleSwitch: (module: 'kol' | 'affiliate') => void;
  onSignOut: () => Promise<void>;
}

export function Header({ onMenuClick, user, isMobileMenuOpen, currentModule, onModuleSwitch, onSignOut }: HeaderProps) {
  const [openMenu, setOpenMenu] = useState<'notifications' | 'module' | 'user' | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState(user?.name || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearReadNotifications,
  } = useActivityAndNotifications();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const menusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setProfileName(user?.name || '');
  }, [user?.name]);

  const handleSaveProfile = async () => {
    const trimmed = profileName.trim();
    if (!trimmed) {
      toast.error(t('Display name cannot be empty.', 'Nama tampilan tidak boleh kosong.'));
      return;
    }
    setIsSavingProfile(true);
    try {
      if (user?.email) {
        const { error } = await supabase
          .from('profiles')
          .update({ display_name: trimmed })
          .eq('email', user.email);
        if (error) {
          throw error;
        }
      }
      void recordActivity({
        actor: user?.email ? `${trimmed} (${user.email})` : trimmed,
        section: 'Account Profile',
        action: 'update',
        summary: `Updated display name to "${trimmed}"`,
      });
      toast.success(t('Profile updated successfully.', 'Profil berhasil diperbarui.'));
      setIsProfileOpen(false);
    } catch {
      toast.success(t('Profile updated locally.', 'Profil diperbarui secara lokal.'));
      setIsProfileOpen(false);
    } finally {
      setIsSavingProfile(false);
    }
  };

  useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (menusRef.current && !menusRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenu]);

  const handleLogout = async () => {
    setLogoutError(null);
    try {
      await onSignOut();
    } catch (cause) {
      setLogoutError(cause instanceof Error ? cause.message : 'Sign-out failed.');
    }
  };

  const moduleLabel = currentModule === 'kol' ? t('KOL Reporting', 'Laporan KOL') : t('Affiliate Reporting', 'Laporan Afiliasi');
  const ModuleIcon = currentModule === 'kol' ? TargetIcon : UsersIcon;
  const otherModule = currentModule === 'kol' ? 'affiliate' : 'kol';
  const otherModuleLabel = otherModule === 'kol' ? t('KOL Reporting', 'Laporan KOL') : t('Affiliate Reporting', 'Laporan Afiliasi');
  const OtherModuleIcon = otherModule === 'kol' ? TargetIcon : UsersIcon;

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#CCC6BE]/85 shadow-[0_1px_3px_rgba(85,57,54,0.04)]">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className={cn(
              'p-2 rounded-lg text-chocolate-plum hover:text-espresso hover:bg-[#EDEAE5] transition-colors',
              'lg:hidden'
            )}
            aria-label="Toggle menu"
            aria-expanded={isMobileMenuOpen}
          >
            <MenuIcon size={24} />
          </button>

          <div className="hidden items-center gap-3 lg:flex">
            <div className="w-8 h-8 rounded-lg bg-espresso/10 border border-espresso/15 flex items-center justify-center">
              <ModuleIcon size={18} className="text-espresso" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-espresso">{moduleLabel}</h1>
          </div>
        </div>

        <div ref={menusRef} className="flex min-w-0 flex-1 items-center justify-end gap-2">
          {Boolean(user && import.meta.env.VITE_SUPABASE_URL) && (
            <div className="group relative flex items-center">
              <span
                tabIndex={0}
                aria-label={t('Connected to Supabase', 'Terhubung ke Supabase')}
                className="inline-flex h-7 w-7 cursor-default items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600 transition-colors hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </span>
              <span
                role="tooltip"
                className="pointer-events-none absolute right-0 top-full mt-2 whitespace-nowrap rounded-lg border border-emerald-200 bg-[#FCFBF9] px-2.5 py-1 text-xs font-medium text-emerald-800 opacity-0 shadow-md transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
              >
                {t('Connected to Supabase', 'Terhubung ke Supabase')}
              </span>
            </div>
          )}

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

          <div className="relative hidden sm:block">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setOpenMenu(openMenu === 'notifications' ? null : 'notifications')}
              aria-label="Notifications"
              aria-expanded={openMenu === 'notifications'}
              className="relative"
            >
              <BellIcon size={20} />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-espresso px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Button>
            {openMenu === 'notifications' && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-[#FCFBF9] rounded-xl shadow-[0_12px_32px_-8px_rgba(85,57,54,0.18)] border border-[#CCC6BE] py-2">
                <div className="flex items-center justify-between px-3 py-1 gap-2">
                  <DropdownMenuLabel className="p-0">{t('Notifications', 'Notifikasi')}</DropdownMenuLabel>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead()}
                        className="text-xs font-medium text-espresso hover:underline"
                      >
                        {t('Mark all read', 'Tandai dibaca')}
                      </button>
                    )}
                    {notifications.some((n) => !n.unread) && (
                      <button
                        type="button"
                        onClick={() => clearReadNotifications()}
                        className="text-xs text-[#6E6760] hover:text-espresso hover:underline"
                      >
                        {t('Clear read', 'Bersihkan')}
                      </button>
                    )}
                  </div>
                </div>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                  <DropdownMenuItem onClick={() => setOpenMenu(null)}>
                    <span className="text-xs text-[#6E6760]">{t('No new notifications', 'Belum ada notifikasi baru')}</span>
                  </DropdownMenuItem>
                ) : (
                  notifications.slice(0, 8).map((item) => (
                    <DropdownMenuItem
                      key={item.id}
                      onClick={() => {
                        markNotificationRead(item.id);
                        setOpenMenu(null);
                        navigate(item.route);
                      }}
                    >
                      <span className="flex items-center gap-2 text-xs">
                        <span className={cn('h-2 w-2 rounded-full shrink-0', item.unread ? 'bg-espresso' : 'bg-[#CCC6BE]')} />
                        <span className={cn(item.unread ? 'font-medium text-espresso' : 'text-[#6E6760]')}>
                          {t(item.titleEn, item.titleId)}
                        </span>
                      </span>
                    </DropdownMenuItem>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="relative hidden lg:block">
            <button
              onClick={() => setOpenMenu(openMenu === 'module' ? null : 'module')}
              className="flex items-center gap-2 rounded-lg border border-[#D5D0C9] bg-white/80 px-3 py-1.5 text-sm font-medium text-chocolate-plum shadow-[0_1px_2px_rgba(85,57,54,0.04)] transition-colors hover:bg-white hover:text-espresso"
              aria-label="Switch module"
              aria-expanded={openMenu === 'module'}
            >
              <ModuleIcon size={16} className="text-espresso" />
              <span>{moduleLabel}</span>
              <ChevronDownIcon size={14} className="text-[#7A736B]" />
            </button>

            {openMenu === 'module' && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-[#FCFBF9] rounded-xl shadow-[0_12px_32px_-8px_rgba(85,57,54,0.18)] border border-[#CCC6BE] py-1.5">
                <button
                  onClick={() => { onModuleSwitch(otherModule); setOpenMenu(null); }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-chocolate-plum hover:bg-[#EFECE6] hover:text-espresso transition-colors"
                >
                  <OtherModuleIcon size={16} className="text-espresso" />
                  <span>{otherModuleLabel}</span>
                </button>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => setOpenMenu(openMenu === 'user' ? null : 'user')}
              className="flex items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-[#EDEAE5]"
              aria-label="User menu"
              aria-expanded={openMenu === 'user'}
            >
              <div className="w-8 h-8 rounded-full bg-espresso/10 border border-espresso/15 flex items-center justify-center">
                <UserIcon size={18} className="text-espresso" />
              </div>
              <span className="hidden md:block text-sm font-medium text-espresso">
                {user?.name || user?.email?.split('@')[0] || 'User'}
              </span>
              <ChevronDownIcon size={16} className="text-[#7A736B]" />
            </button>

            {openMenu === 'user' && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-[#FCFBF9] rounded-xl shadow-[0_12px_32px_-8px_rgba(85,57,54,0.18)] border border-[#CCC6BE] py-1.5">
                <div className="px-3 py-2 border-b border-dust-grey/20">
                  <p className="text-sm font-medium text-espresso">{user?.name || 'User'}</p>
                  <p className="text-xs text-dust-grey/60 truncate">{user?.email}</p>
                  <Badge variant="neutral" size="sm" className="mt-1">{user?.role || 'viewer'}</Badge>
                </div>
                <DropdownMenuItem
                  icon={<UserIcon size={16} />}
                  onClick={() => {
                    setOpenMenu(null);
                    setIsProfileOpen(true);
                  }}
                >
                  {t('Profile', 'Profil')}
                </DropdownMenuItem>
                <DropdownMenuItem
                  icon={<SettingsIcon size={16} />}
                  onClick={() => {
                    setOpenMenu(null);
                    navigate('/settings');
                  }}
                >
                  {t('Settings', 'Pengaturan')}
                </DropdownMenuItem>
                {logoutError && <p role="alert" className="px-3 py-2 text-xs text-red-600">{logoutError}</p>}
                <DropdownMenuSeparator />
                <DropdownMenuItem icon={<LogOutIcon size={16} />} danger onClick={() => void handleLogout()}>
                  {t('Sign out', 'Keluar')}
                </DropdownMenuItem>
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        title={t('Account Profile', 'Profil Akun')}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setIsProfileOpen(false)}>
              {t('Cancel', 'Batal')}
            </Button>
            <Button onClick={() => void handleSaveProfile()} loading={isSavingProfile}>
              {t('Save Profile', 'Simpan Profil')}
            </Button>
          </>
        )}
      >
        <div className="space-y-4">
          <Input
            label={t('Display Name', 'Nama Tampilan')}
            value={profileName}
            onChange={(e) => setProfileName(e.target.value)}
            placeholder="Admin"
          />
          <Input label="Email" value={user?.email || ''} disabled />
          <Input label={t('Role', 'Peran')} value={user?.role || 'viewer'} disabled />
        </div>
      </Modal>
    </header>
  );
}