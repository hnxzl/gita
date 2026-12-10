import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, icon, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-espresso focus-visible:ring-offset-2 focus-visible:ring-offset-alabaster-grey disabled:opacity-50 disabled:pointer-events-none rounded-lg active:translate-y-px';
    
    const variants = {
      primary: 'bg-espresso text-white border border-espresso-900/20 shadow-tactile hover:bg-espresso-2 active:bg-espresso-900',
      secondary: 'bg-[#EDEAE5] text-espresso border border-[#D5D0C9] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] hover:bg-[#E3DFD8] active:bg-[#DAD5CD]',
      outline: 'border border-[#C8C2BA] bg-white/85 text-espresso shadow-[0_1px_2px_rgba(85,57,54,0.05),inset_0_1px_0_rgba(255,255,255,0.8)] hover:bg-[#F7F5F2] hover:border-[#B5AEA4] active:bg-[#EFECE6]',
      ghost: 'bg-transparent text-chocolate-plum hover:bg-dust-grey/35 hover:text-espresso active:bg-dust-grey/50',
      danger: 'bg-danger-600 text-white border border-red-800/20 shadow-tactile hover:bg-red-700 active:bg-red-800',
    };
    
    const sizes = {
      sm: 'h-8 px-3 text-sm gap-1.5',
      md: 'h-10 px-4 text-sm gap-2',
      lg: 'h-12 px-6 text-base gap-2',
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
            <path d="M12 2a10 10 0 0 1 10 10" />
          </svg>
        )}
        {!loading && icon && <span className="flex-shrink-0">{icon}</span>}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';