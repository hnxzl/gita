import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Budgets } from '../Budgets';

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Budgets', () => {
  let wrapper: ReturnType<typeof createWrapper>;

  beforeEach(() => {
    wrapper = createWrapper();
    vi.clearAllMocks();
  });

  it('renders budgets title', () => {
    render(<Budgets />, { wrapper });
    expect(screen.getByRole('heading', { name: /budgets/i })).toBeInTheDocument();
  });

  it('displays search input', () => {
    render(<Budgets />, { wrapper });
    expect(screen.getByPlaceholderText(/search budgets/i)).toBeInTheDocument();
  });

  it('shows add budget button', () => {
    render(<Budgets />, { wrapper });
    expect(screen.getByRole('button', { name: /add budget/i })).toBeInTheDocument();
  });

  it('displays period filter select', () => {
    render(<Budgets />, { wrapper });
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(1);
  });

  it('displays status filter select', () => {
    render(<Budgets />, { wrapper });
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(2);
  });
});