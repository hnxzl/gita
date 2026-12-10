import { useCallback, useEffect, useState } from 'react';
import { fetchWorkspaceConfig, upsertWorkspaceConfig } from '@/lib/workspaceSync';

export interface SheetCategoryConfig {
  id: string;
  name: string;
  sheetName: string;
  nicheKeys: string[];
  targetCpv?: number;
  targetCpe?: number;
  isDefault?: boolean;
}

const STORAGE_KEY = 'gita:sheet-categories';
const CHANGE_EVENT = 'gita:sheet-categories-changed';

export const DEFAULT_SHEET_CATEGORIES: SheetCategoryConfig[] = [
  {
    id: 'fnb',
    name: 'F&B',
    sheetName: 'KOL Reporting - F&B',
    nicheKeys: ['food', 'fnb', 'beverage', 'culinary'],
    targetCpv: 110,
    targetCpe: 1000,
    isDefault: true,
  },
  {
    id: 'beauty',
    name: 'Beauty',
    sheetName: 'KOL Reporting - Beauty',
    nicheKeys: ['beauty', 'skincare', 'makeup'],
    targetCpv: 120,
    targetCpe: 850,
    isDefault: true,
  },
];

let memoryCategories: SheetCategoryConfig[] = [...DEFAULT_SHEET_CATEGORIES];

export function loadSheetCategories(): SheetCategoryConfig[] {
  if (typeof window === 'undefined') return memoryCategories;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return memoryCategories;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return memoryCategories;
    memoryCategories = parsed;
    return parsed;
  } catch {
    return memoryCategories;
  }
}

export function saveSheetCategories(categories: SheetCategoryConfig[]): void {
  memoryCategories = categories;
  void upsertWorkspaceConfig('sheet_categories', categories);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(categories));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
}

export function resolveSheetCategory(
  niche: string,
  categories: SheetCategoryConfig[]
): SheetCategoryConfig | null {
  const normalized = niche.trim().toLowerCase();
  return (
    categories.find(
      (cat) =>
        cat.id.toLowerCase() === normalized ||
        cat.name.toLowerCase() === normalized ||
        cat.nicheKeys.some((k) => k.toLowerCase() === normalized)
    ) ?? null
  );
}

export function useSheetCategories() {
  const [categories, setCategories] = useState<SheetCategoryConfig[]>(loadSheetCategories);

  useEffect(() => {
    const sync = () => setCategories(loadSheetCategories());
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    let mounted = true;
    void fetchWorkspaceConfig<SheetCategoryConfig[]>('sheet_categories').then((remote) => {
      if (!mounted || !Array.isArray(remote) || remote.length === 0) return;
      memoryCategories = remote;
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(remote));
      } catch {
        // ignore storage errors
      }
      setCategories(remote);
    });
    return () => {
      mounted = false;
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const addCategory = useCallback(
    (input: { name: string; sheetName?: string; nicheKeys?: string[]; targetCpv?: number; targetCpe?: number }) => {
      const trimmedName = input.name.trim();
      if (!trimmedName) return;
      const slug = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `cat-${Date.now()}`;
      const next: SheetCategoryConfig = {
        id: slug,
        name: trimmedName,
        sheetName: (input.sheetName?.trim() || `KOL Reporting - ${trimmedName}`),
        nicheKeys: input.nicheKeys?.length
          ? input.nicheKeys.map((k) => k.trim().toLowerCase()).filter(Boolean)
          : [slug, trimmedName.toLowerCase()],
        targetCpv: input.targetCpv,
        targetCpe: input.targetCpe,
        isDefault: false,
      };
      const current = loadSheetCategories();
      const updated = [...current.filter((c) => c.id !== next.id), next];
      saveSheetCategories(updated);
      setCategories(updated);
    },
    []
  );

  const removeCategory = useCallback((id: string) => {
    const current = loadSheetCategories();
    const updated = current.filter((c) => c.id !== id || c.isDefault);
    saveSheetCategories(updated);
    setCategories(updated);
  }, []);

  return { categories, addCategory, removeCategory };
}
