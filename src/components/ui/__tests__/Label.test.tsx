import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '../Label';

describe('Badge', () => {
  it('renders children', () => {
    render(<Badge>Active</Badge>);
    expect(screen.getByText(/active/i)).toBeInTheDocument();
  });

  it('applies variant classes', () => {
    const { rerender } = render(<Badge variant="success">Success</Badge>);
    expect(screen.getByText(/success/i)).toHaveClass('bg-success-50 text-success-600');
    
    rerender(<Badge variant="warning">Warning</Badge>);
    expect(screen.getByText(/warning/i)).toHaveClass('bg-warning-50 text-warning-600');
    
    rerender(<Badge variant="danger">Danger</Badge>);
    expect(screen.getByText(/danger/i)).toHaveClass('bg-danger-50 text-danger-600');
    
    rerender(<Badge variant="info">Info</Badge>);
    expect(screen.getByText(/info/i)).toHaveClass('bg-primary-50 text-primary-600');
    
    rerender(<Badge variant="neutral">Neutral</Badge>);
    expect(screen.getByText(/neutral/i)).toHaveClass('bg-neutral-100 text-neutral-600');
    
    rerender(<Badge variant="default">Default</Badge>);
    expect(screen.getByText(/default/i)).toHaveClass('bg-primary-100 text-primary-700');
  });

  it('applies size classes', () => {
    const { rerender } = render(<Badge size="sm">Small</Badge>);
    expect(screen.getByText(/small/i)).toHaveClass('px-2 py-0.5 text-xs');
    
    rerender(<Badge size="md">Medium</Badge>);
    expect(screen.getByText(/medium/i)).toHaveClass('px-2.5 py-1 text-sm');
  });
});