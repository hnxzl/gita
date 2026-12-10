import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Payments } from '../Payments';

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Payments', () => {
  let wrapper: ReturnType<typeof createWrapper>;

  beforeEach(() => {
    wrapper = createWrapper();
    vi.clearAllMocks();
  });

  it('renders payments title', () => {
    render(<Payments />, { wrapper });
    expect(screen.getByRole('heading', { name: /payments/i })).toBeInTheDocument();
  });

  it('displays search input', () => {
    render(<Payments />, { wrapper });
    expect(screen.getByPlaceholderText(/search payments/i)).toBeInTheDocument();
  });

  it('shows add payment button', () => {
    render(<Payments />, { wrapper });
    expect(screen.getByRole('button', { name: /add payment/i })).toBeInTheDocument();
  });

  it('displays status filter select', () => {
    render(<Payments />, { wrapper });
    // The select doesn't have a label, check by role
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(1);
  });
});