import { cloneElement, createContext, type HTMLAttributes, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

const DropdownMenuContext = createContext<{ closeMenu: () => void } | null>(null);

interface DropdownMenuProps {
  children: React.ReactNode;
  trigger: React.ReactElement;
  align?: 'left' | 'right';
  className?: string;
}

export function DropdownMenu({ children, trigger, align = 'right', className }: DropdownMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const menuWidth = menuRef.current?.offsetWidth || 184;
    const menuHeight = menuRef.current?.offsetHeight || 140;

    let left = align === 'right' ? rect.right - menuWidth : rect.left;
    left = Math.max(8, Math.min(left, window.innerWidth - menuWidth - 8));

    let top = rect.bottom + 6;
    if (top + menuHeight > window.innerHeight - 8 && rect.top - menuHeight - 6 > 8) {
      top = rect.top - menuHeight - 6;
    }

    setCoords({ top, left });
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, align]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }
    function handleScrollOrResize() {
      updatePosition();
    }

    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen, align]);

  const triggerElement = cloneElement(trigger, {
    ref: triggerRef,
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      setIsOpen((prev) => !prev);
      trigger.props.onClick?.(e);
    },
    'aria-haspopup': 'true',
    'aria-expanded': isOpen,
  });

  const menuContent = (
    <div
      ref={menuRef}
      style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
      onClick={(e) => e.stopPropagation()}
      className={cn(
        'fixed z-50 min-w-[180px] rounded-xl border border-[#CCC6BE] bg-[#FCFBF9] py-1.5',
        'shadow-[0_12px_32px_-8px_rgba(85,57,54,0.22)]',
        className
      )}
      role="menu"
    >
      {children}
    </div>
  );

  return (
    <DropdownMenuContext.Provider value={{ closeMenu: () => setIsOpen(false) }}>
      <div className="relative inline-flex">
        {triggerElement}
        {isOpen && createPortal(menuContent, document.body)}
      </div>
    </DropdownMenuContext.Provider>
  );
}

interface DropdownMenuItemProps extends HTMLAttributes<HTMLButtonElement> {
  icon?: React.ReactNode;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
}

export function DropdownMenuItem({
  children,
  icon,
  shortcut,
  danger = false,
  disabled = false,
  onClick,
  className,
  ...props
}: DropdownMenuItemProps) {
  const ctx = useContext(DropdownMenuContext);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!disabled) {
      onClick?.(e);
      ctx?.closeMenu();
    }
  };

  return (
    <button
      type="button"
      {...props}
      onClick={handleClick}
      disabled={disabled}
      className={cn(
        'w-full flex items-center gap-2 px-3 py-2 text-sm',
        'text-left transition-colors',
        danger
          ? 'text-red-600 hover:bg-red-50'
          : 'text-espresso hover:bg-[#EFECE6]',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      role="menuitem"
      tabIndex={-1}
    >
      {icon && <span className="flex-shrink-0">{icon}</span>}
      <span className="flex-1">{children}</span>
      {shortcut && <span className="text-xs text-[#7A736B] font-mono">{shortcut}</span>}
    </button>
  );
}

export function DropdownMenuSeparator() {
  return <hr className="my-1 border-[#DCD7D0]" role="separator" />;
}

export function DropdownMenuLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('px-3 py-1.5 text-xs font-semibold text-[#6E6760] uppercase tracking-wider', className)}>
      {children}
    </div>
  );
}
