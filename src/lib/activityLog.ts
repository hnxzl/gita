import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { fetchWorkspaceConfig, upsertWorkspaceConfig } from '@/lib/workspaceSync';

export interface ActivityLogEntry {
  id: string;
  actor: string;
  section: string;
  action: string;
  summary: string;
  changedAt: string;
}

export interface AppNotification {
  id: string;
  titleEn: string;
  titleId: string;
  route: string;
  unread: boolean;
  createdAt: string;
  readAt?: string | null;
}

const LOGS_STORAGE_KEY = 'gita:activity-logs-v1';
const NOTIFS_STORAGE_KEY = 'gita:notifications-v1';
const CHANGE_EVENT = 'gita:activity-log-changed';

const DEFAULT_LOGS: ActivityLogEntry[] = [
  {
    id: 'log-init-1',
    actor: 'System',
    section: 'Campaign & Sheet Output',
    action: 'init',
    summary: 'Default separated sheets active: F&B & Beauty',
    changedAt: '2026-12-10 20:45',
  },
];

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'n1',
    titleEn: 'KOL Rate Card over Max Fee',
    titleId: 'Rate Card KOL melebihi Max Fee',
    route: '/kol/kol-master',
    unread: true,
    createdAt: '2026-12-10 20:45',
  },
  {
    id: 'n2',
    titleEn: '2 KOLs awaiting Scorecard review',
    titleId: '2 KOL menunggu review Scorecard',
    route: '/kol/scorecard',
    unread: true,
    createdAt: '2026-12-10 20:46',
  },
  {
    id: 'n3',
    titleEn: 'Sheet categories synced (F&B & Beauty)',
    titleId: 'Kategori sheet tersinkron (F&B & Beauty)',
    route: '/settings',
    unread: false,
    createdAt: '2026-12-10 20:47',
    readAt: '2026-12-10 20:48',
  },
];

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function formatNow(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

async function resolveCurrentActor(explicitActor?: string): Promise<string> {
  if (explicitActor) return explicitActor;
  try {
    const { data } = await supabase.auth.getSession();
    const user = data?.session?.user;
    if (user?.email) {
      const name = (user.user_metadata?.display_name as string | undefined) || user.email.split('@')[0];
      return `${name} (${user.email})`;
    }
  } catch {
    // ignore
  }
  return 'Admin';
}

export async function recordActivity(input: {
  actor?: string;
  section: string;
  action: string;
  summary: string;
  notifyTitleEn?: string;
  notifyTitleId?: string;
  notifyRoute?: string;
}): Promise<void> {
  const actor = await resolveCurrentActor(input.actor);
  const now = formatNow();
  const currentLogs = readLocal<ActivityLogEntry[]>(LOGS_STORAGE_KEY, DEFAULT_LOGS);
  const nextLogs: ActivityLogEntry[] = [
    {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor,
      section: input.section,
      action: input.action,
      summary: input.summary,
      changedAt: now,
    },
    ...currentLogs,
  ].slice(0, 100);

  writeLocal(LOGS_STORAGE_KEY, nextLogs);
  void upsertWorkspaceConfig('activity_logs', nextLogs);

  if (input.notifyTitleEn && input.notifyTitleId) {
    const currentNotifs = readLocal<AppNotification[]>(NOTIFS_STORAGE_KEY, DEFAULT_NOTIFICATIONS);
    const nextNotifs: AppNotification[] = [
      {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        titleEn: input.notifyTitleEn,
        titleId: input.notifyTitleId,
        route: input.notifyRoute || '/settings',
        unread: true,
        createdAt: now,
      },
      ...currentNotifs,
    ].slice(0, 50);

    writeLocal(NOTIFS_STORAGE_KEY, nextNotifs);
    void upsertWorkspaceConfig('app_notifications', nextNotifs);
  }
}

export function markNotificationRead(id: string): void {
  const now = formatNow();
  const current = readLocal<AppNotification[]>(NOTIFS_STORAGE_KEY, DEFAULT_NOTIFICATIONS);
  const next = current.map((n) => (n.id === id ? { ...n, unread: false, readAt: n.readAt || now } : n));
  writeLocal(NOTIFS_STORAGE_KEY, next);
  void upsertWorkspaceConfig('app_notifications', next);
}

export function markAllNotificationsRead(): void {
  const now = formatNow();
  const current = readLocal<AppNotification[]>(NOTIFS_STORAGE_KEY, DEFAULT_NOTIFICATIONS);
  const next = current.map((n) => ({ ...n, unread: false, readAt: n.readAt || now }));
  writeLocal(NOTIFS_STORAGE_KEY, next);
  void upsertWorkspaceConfig('app_notifications', next);
}

export function clearReadNotifications(): void {
  const current = readLocal<AppNotification[]>(NOTIFS_STORAGE_KEY, DEFAULT_NOTIFICATIONS);
  const next = current.filter((n) => n.unread);
  writeLocal(NOTIFS_STORAGE_KEY, next);
  void upsertWorkspaceConfig('app_notifications', next);
}

export function useActivityAndNotifications() {
  const [logs, setLogs] = useState<ActivityLogEntry[]>(() => readLocal(LOGS_STORAGE_KEY, DEFAULT_LOGS));
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    readLocal(NOTIFS_STORAGE_KEY, DEFAULT_NOTIFICATIONS)
  );

  const syncFromStorage = useCallback(() => {
    setLogs(readLocal(LOGS_STORAGE_KEY, DEFAULT_LOGS));
    setNotifications(readLocal(NOTIFS_STORAGE_KEY, DEFAULT_NOTIFICATIONS));
  }, []);

  useEffect(() => {
    window.addEventListener(CHANGE_EVENT, syncFromStorage);
    window.addEventListener('storage', syncFromStorage);

    let mounted = true;
    void fetchWorkspaceConfig<ActivityLogEntry[]>('activity_logs').then((remote) => {
      if (!mounted || !Array.isArray(remote) || remote.length === 0) return;
      try { window.localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(remote)); } catch { /* ignore */ }
      setLogs(remote);
    });
    void fetchWorkspaceConfig<AppNotification[]>('app_notifications').then((remote) => {
      if (!mounted || !Array.isArray(remote)) return;
      try { window.localStorage.setItem(NOTIFS_STORAGE_KEY, JSON.stringify(remote)); } catch { /* ignore */ }
      setNotifications(remote);
    });

    return () => {
      mounted = false;
      window.removeEventListener(CHANGE_EVENT, syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, [syncFromStorage]);

  return {
    logs,
    notifications,
    unreadCount: notifications.filter((n) => n.unread).length,
    markNotificationRead,
    markAllNotificationsRead,
    clearReadNotifications,
  };
}
