import { useEffect, useRef, useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { format, isValid, parseISO } from 'date-fns';
import 'react-day-picker/style.css';
import { CalendarIcon } from './Icons';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n';

export interface DatePickerProps {
  label?: string;
  value?: string;
  onChange?: (isoDate: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function DatePicker({
  label,
  value,
  onChange,
  placeholder,
  disabled = false,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { t } = useLanguage();
  const resolvedPlaceholder = placeholder ?? t('Select date', 'Pilih tanggal');

  const selectedDate = value ? parseISO(value) : undefined;
  const validSelected = selectedDate && isValid(selectedDate) ? selectedDate : undefined;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      {label && (
        <label className="block text-sm font-medium text-espresso mb-1.5">
          {label}
        </label>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(!open)}
        className={cn(
          'flex w-full items-center justify-between gap-2 px-3 py-2 bg-white border border-[#C8C2BA] rounded-lg text-sm text-left shadow-[inset_0_1px_2px_rgba(85,57,54,0.04)] transition-colors',
          'hover:border-[#A8A198] focus:outline-none focus:ring-2 focus:ring-espresso/25 focus:border-espresso',
          'disabled:bg-[#F4F1EC] disabled:cursor-not-allowed',
          validSelected ? 'text-espresso' : 'text-[#8E877F]'
        )}
      >
        <span className="truncate">
          {validSelected ? format(validSelected, 'dd MMM yyyy') : resolvedPlaceholder}
        </span>
        <CalendarIcon size={16} className="shrink-0 text-[#6E6760]" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 rounded-xl border border-[#CCC6BE] bg-[#FCFBF9] p-3 shadow-[0_12px_32px_-8px_rgba(85,57,54,0.22)]">
          <DayPicker
            mode="single"
            selected={validSelected}
            onSelect={(day) => {
              if (day && onChange) {
                onChange(format(day, 'yyyy-MM-dd'));
              }
              setOpen(false);
            }}
            style={
              {
                '--rdp-accent-color': '#651E19',
                '--rdp-accent-background-color': '#f8ecec',
              } as React.CSSProperties
            }
          />
        </div>
      )}
    </div>
  );
}
