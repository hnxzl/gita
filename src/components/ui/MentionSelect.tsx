import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { registeredCreators } from '@/lib/masterOptions';
import { useLanguage } from '@/lib/i18n';

export interface CreatorMentionSelectProps {
  label?: string;
  value?: string;
  onChange?: (creatorId: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function CreatorMentionSelect({
  label = 'Creator (@username)',
  value,
  onChange,
  placeholder,
  required,
  disabled,
  className,
}: CreatorMentionSelectProps) {
  const { t } = useLanguage();
  const resolvedPlaceholder = placeholder ?? t('Type @username or select creator...', 'Ketik @username atau pilih creator terdaftar...');
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(value || '');
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const effectiveId = value !== undefined ? value : selectedId;
  const selectedCreator = useMemo(
    () => registeredCreators.find((c) => c.id === effectiveId || c.username === effectiveId),
    [effectiveId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().replace(/^@/, '').toLowerCase();
    if (!q) return registeredCreators;
    return registeredCreators.filter(
      (c) =>
        c.username.toLowerCase().includes(q) ||
        c.displayName.toLowerCase().includes(q) ||
        c.platform.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const inputValue = open
    ? query
    : selectedCreator
      ? `@${selectedCreator.username} — ${selectedCreator.displayName}`
      : '';

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      {label && (
        <label className="block text-sm font-medium text-espresso mb-1.5">
          {label}
        </label>
      )}
      <input
        type="text"
        value={inputValue}
        required={required && !selectedCreator}
        disabled={disabled}
        placeholder={resolvedPlaceholder}
        onFocus={() => {
          setOpen(true);
          setQuery('');
        }}
        onChange={(e) => {
          setOpen(true);
          setQuery(e.target.value);
        }}
        className={cn(
          'w-full px-3 py-2 bg-white border border-[#C8C2BA] rounded-lg text-sm text-espresso shadow-[inset_0_1px_2px_rgba(85,57,54,0.04)] transition-colors',
          'placeholder:text-[#8E877F] hover:border-[#A8A198] focus:outline-none focus:ring-2 focus:ring-espresso/25 focus:border-espresso',
          'disabled:bg-[#F4F1EC] disabled:cursor-not-allowed'
        )}
        aria-expanded={open}
        aria-autocomplete="list"
      />

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-[#CCC6BE] bg-[#FCFBF9] p-1 shadow-[0_12px_32px_-8px_rgba(85,57,54,0.22)]"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-xs text-[#6E6760]">
              Creator tidak ditemukan di master data.
            </li>
          ) : (
            filtered.map((creator) => {
              const isSelected = creator.id === effectiveId;
              return (
                <li key={creator.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(creator.id);
                      onChange?.(creator.id);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                      isSelected ? 'bg-espresso text-white' : 'text-espresso hover:bg-[#EFECE6]'
                    )}
                  >
                    <span className="truncate font-medium">
                      @{creator.username} <span className={isSelected ? 'text-white/80' : 'text-[#6E6760]'}>· {creator.displayName}</span>
                    </span>
                    <span className={cn('shrink-0 text-[11px] uppercase tracking-wide', isSelected ? 'text-white/80' : 'text-[#7A736B]')}>
                      {creator.platform}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
