import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Card, CardHeader, CardTitle, CardDescription } from '../Card';

describe('Card', () => {
  it('renders children', () => {
    render(<Card>Card content</Card>);
    expect(screen.getByText(/card content/i)).toBeInTheDocument();
  });

  it('applies padding variants', () => {
    const { rerender } = render(<Card padding="none">No padding</Card>);
    expect(screen.getByText(/no padding/i)).toHaveClass('rounded-xl');
    
    rerender(<Card padding="sm">Small padding</Card>);
    expect(screen.getByText(/small padding/i)).toHaveClass('p-4');
    
    rerender(<Card padding="md">Medium padding</Card>);
    expect(screen.getByText(/medium padding/i)).toHaveClass('p-6');
    
    rerender(<Card padding="lg">Large padding</Card>);
    expect(screen.getByText(/large padding/i)).toHaveClass('p-8');
  });

  it('applies variant classes', () => {
    const { rerender } = render(<Card variant="default">Default</Card>);
    expect(screen.getByText(/default/i)).toHaveClass('shadow-card');
    
    rerender(<Card variant="outlined">Outlined</Card>);
    expect(screen.getByText(/outlined/i)).toHaveClass('border-[#C8C2BA]');
    
    rerender(<Card variant="elevated">Elevated</Card>);
    expect(screen.getByText(/elevated/i)).toHaveClass('shadow-card-hover');
  });

  it('CardHeader renders title and description', () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Title</CardTitle>
          <CardDescription>Description</CardDescription>
        </CardHeader>
      </Card>
    );
    expect(screen.getByText(/title/i)).toBeInTheDocument();
    expect(screen.getByText(/description/i)).toBeInTheDocument();
  });
});