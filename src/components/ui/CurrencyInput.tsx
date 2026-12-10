import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface CurrencyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  label?: string;
  error?: string;
  helperText?: string;
  value?: number | null;
  onValueChange?: (value: number) => void;
}

function formatThousands(num: number | null): string {
  if (num === null || Number.isNaN(num)) return '';
  return Math.round(Math.max(0, num)).toLocaleString('id-ID');
}

export const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ className, label, error, helperText, value, onValueChange, id, placeholder = '0', ...props }, ref) => {
    const [internalValue, setInternalValue] = useState<number | null>(null);
    const isControlled = value !== undefined;
    const displayNumeric = isControlled ? value : internalValue;
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

    const handleChange = (raw: string) => {
      const digitsOnly = raw.replace(/[^\d]/g, '');
      const parsed = digitsOnly === '' ? null : Number(digitsOnly);
      if (!isControlled) {
        setInternalValue(parsed);
      }
      onValueChange?.(parsed ?? 0);
    };

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-espresso mb-1.5">
            {label}
          </label>
        )}
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#6E6760]">
            Rp
          </span>
          <input
            ref={ref}
            id={inputId}
            type="text"
            inputMode="numeric"
            value={displayNumeric !== null && displayNumeric !== undefined ? formatThousands(displayNumeric) : ''}
            onChange={(e) => handleChange(e.target.value)}
            placeholder={placeholder}
            className={cn(
              'w-full pl-9 pr-3 py-2 bg-white border rounded-lg text-sm font-mono tabular-nums text-espresso shadow-[inset_0_1px_2px_rgba(85,57,54,0.04)] transition-colors',
              'placeholder:text-[#8E877F] placeholder:font-sans',
              'focus:outline-none focus:ring-2 focus:ring-espresso/25 focus:border-espresso',
              'disabled:bg-[#F4F1EC] disabled:cursor-not-allowed',
              error ? 'border-danger-500 focus:ring-danger-500/25 focus:border-danger-500' : 'border-[#C8C2BA] hover:border-[#A8A198]',
              className
            )}
            aria-invalid={error ? 'true' : 'false'}
            {...props}
          />
        </div>
        {error && (
          <p id={`${inputId}-error`} className="mt-1.5 text-sm text-danger-600" role="alert">
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={`${inputId}-helper`} className="mt-1.5 text-sm text-[#6E6760]">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

CurrencyInput.displayName = 'CurrencyInput';
