import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { KPI } from '../KPI';

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
};

describe('KPI', () => {
  let wrapper: ReturnType<typeof createWrapper>;

  beforeEach(() => {
    wrapper = createWrapper();
    vi.clearAllMocks();
  });

  it('renders KPI title', () => {
    render(<KPI />, { wrapper });
    expect(screen.getByRole('heading', { name: /kpi dashboard/i })).toBeInTheDocument();
  });

  it('displays search input', () => {
    render(<KPI />, { wrapper });
    expect(screen.getByPlaceholderText(/search kpis/i)).toBeInTheDocument();
  });

  it('displays period filter select', () => {
    render(<KPI />, { wrapper });
    // The select doesn't have a label, check by role
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(1);
  });
});