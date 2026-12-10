import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options?: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, helperText, options, placeholder, id, ...props }, ref) => {
    const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');
    const hasExplicitWidth = !label && /\bw-\S+/.test(className || '');
    
    return (
      <div className={hasExplicitWidth ? 'w-auto shrink-0' : 'w-full'}>
        {label && (
          <label htmlFor={selectId} className="block text-sm font-medium text-espresso mb-1.5">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'w-full px-3 pr-8 py-2 bg-white border rounded-lg text-sm text-espresso shadow-[inset_0_1px_2px_rgba(85,57,54,0.04)] transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-espresso/25 focus:border-espresso',
            'disabled:bg-[#F4F1EC] disabled:cursor-not-allowed',
            error ? 'border-danger-500 focus:ring-danger-500/25 focus:border-danger-500' : 'border-[#C8C2BA] hover:border-[#A8A198]',
            className
          )}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${selectId}-error` : helperText ? `${selectId}-helper` : undefined}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options?.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        {error && (
          <p id={`${selectId}-error`} className="mt-1.5 text-sm text-danger-600" role="alert">
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={`${selectId}-helper`} className="mt-1.5 text-sm text-neutral-500">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';