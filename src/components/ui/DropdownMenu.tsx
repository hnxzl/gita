import { type HTMLAttributes, useRef, useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { createPortal } from 'react-dom';
// import { ChevronDownIcon } from './Icons';

interface DropdownMenuProps {
  children: React.ReactNode;
  trigger: React.ReactElement;
  align?: 'left' | 'right';
  className?: string;
}

export function DropdownMenu({ children, trigger, align = 'right', className }: DropdownMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node) &&
          triggerRef.current && !triggerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }
    
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const triggerElement = cloneElement(trigger, {
    ref: triggerRef,
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      setIsOpen(!isOpen);
      trigger.props.onClick?.(e);
    },
    'aria-haspopup': 'true',
    'aria-expanded': isOpen,
  });

  const menuContent = (
    <div
      ref={menuRef}
      className={cn(
        'absolute z-50 min-w-[180px] bg-white rounded-lg shadow-lg border border-neutral-200',
        'py-1 animate-in fade-in-0 zoom-in-95',
        align === 'right' ? 'right-0' : 'left-0',
        className
      )}
      role="menu"
    >
      {children}
    </div>
  );

  return (
    <div className="relative inline-flex">
      {triggerElement}
      {isOpen && createPortal(menuContent, document.body)}
    </div>
  );
}

import { cloneElement } from 'react';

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
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled) {
      onClick?.(e);
    }
  };

  return (
    <button
      {...props}
      onClick={handleClick}
      disabled={disabled}
      className={cn(
        'w-full flex items-center gap-2 px-3 py-2 text-sm',
        'text-left transition-colors',
        danger
          ? 'text-danger-600 hover:bg-danger-50'
          : 'text-neutral-700 hover:bg-neutral-100',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      role="menuitem"
      tabIndex={-1}
    >
      {icon && <span className="flex-shrink-0">{icon}</span>}
      <span className="flex-1">{children}</span>
      {shortcut && <span className="text-xs text-neutral-400 font-mono">{shortcut}</span>}
    </button>
  );
}

export function DropdownMenuSeparator() {
  return <hr className="my-1 border-neutral-200" role="separator" />;
}

export function DropdownMenuLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('px-3 py-1.5 text-xs font-semibold text-neutral-500 uppercase tracking-wider', className)}>
      {children}
    </div>
  );
}