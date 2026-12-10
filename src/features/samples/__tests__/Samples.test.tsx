import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Samples } from '../Samples';

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Samples', () => {
  let wrapper: ReturnType<typeof createWrapper>;

  beforeEach(() => {
    wrapper = createWrapper();
    vi.clearAllMocks();
  });

  it('renders samples title', () => {
    render(<Samples />, { wrapper });
    expect(screen.getByRole('heading', { name: /samples/i })).toBeInTheDocument();
  });

  it('displays search input', () => {
    render(<Samples />, { wrapper });
    expect(screen.getByPlaceholderText(/search samples/i)).toBeInTheDocument();
  });

  it('shows add sample button', () => {
    render(<Samples />, { wrapper });
    expect(screen.getByRole('button', { name: /add sample/i })).toBeInTheDocument();
  });

  it('displays status filter select', () => {
    render(<Samples />, { wrapper });
    // The select doesn't have a label, check by role
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(1);
  });

  it('displays cogs status filter select', () => {
    render(<Samples />, { wrapper });
    // The second select
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(2);
  });
});