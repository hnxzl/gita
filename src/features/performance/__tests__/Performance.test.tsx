import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Performance } from '../Performance';

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Performance', () => {
  let wrapper: ReturnType<typeof createWrapper>;

  beforeEach(() => {
    wrapper = createWrapper();
    vi.clearAllMocks();
  });

  it('renders performance title', () => {
    render(<Performance />, { wrapper });
    expect(screen.getByRole('heading', { name: /performance/i })).toBeInTheDocument();
  });

  it('displays export button', () => {
    render(<Performance />, { wrapper });
    expect(screen.getByRole('button', { name: /export/i })).toBeInTheDocument();
  });

  it('displays refresh button', () => {
    render(<Performance />, { wrapper });
    expect(screen.getByRole('button', { name: /refresh/i })).toBeInTheDocument();
  });

  it('displays import button', () => {
    render(<Performance />, { wrapper });
    expect(screen.getByRole('button', { name: /import/i })).toBeInTheDocument();
  });

  it('displays period filter select', () => {
    render(<Performance />, { wrapper });
    // The select doesn't have a label, check by role
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(1);
  });

  it('displays platform filter select', () => {
    render(<Performance />, { wrapper });
    // The second select
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(2);
  });
});