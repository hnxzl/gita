import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Allow only http/https external URLs to prevent javascript:/data: XSS vectors. */
export function sanitizeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return '-';
  // Manual formatting to ensure consistent output with comma
  const absAmount = Math.abs(Math.round(amount));
  const formatted = absAmount.toLocaleString('en-US'); // Always use comma for thousands
  const prefix = amount < 0 ? '-Rp ' : 'Rp ';
  return prefix + formatted;
}

export function formatNumber(num: number | null | undefined, locale = 'en-US'): string {
  if (num === null || num === undefined) return '-';
  return new Intl.NumberFormat(locale).format(num);
}

export function formatDate(date: string | null | undefined, options: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
}): string {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('en-US', options);
}

export function formatDateTime(date: string | null | undefined): string {
  if (!date) return '-';
  return new Date(date).toLocaleString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase().replace(/s+/g, '');
}

export function normalizeAlias(alias: string): string {
  return alias.trim().toLowerCase().replace(/s+/g, ' ');
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length - 1) + '...';
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    active: 'bg-success-500',
    inactive: 'bg-neutral-400',
    draft: 'bg-neutral-400',
    pending: 'bg-warning-500',
    approved: 'bg-success-500',
    rejected: 'bg-danger-500',
    completed: 'bg-success-500',
    cancelled: 'bg-danger-500',
    in_progress: 'bg-primary-500',
    overdue: 'bg-danger-500',
    submitted: 'bg-warning-500',
    planned: 'bg-warning-500',
    scheduled: 'bg-info-500',
    finance_pending: 'bg-warning-500',
    shipped: 'bg-info-500',
    received: 'bg-success-500',
    ordered: 'bg-warning-500',
    unmapped: 'bg-neutral-400',
    ambiguous: 'bg-warning-500',
    not_calculable: 'bg-neutral-400',
    not_qualified: 'bg-danger-500',
  };
  return colors[status] || 'bg-neutral-400';
}