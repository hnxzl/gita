import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Campaigns } from '../Campaigns';

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Campaigns', () => {
  let wrapper: ReturnType<typeof createWrapper>;

  beforeEach(() => {
    wrapper = createWrapper();
    vi.clearAllMocks();
  });

  it('renders campaigns title', () => {
    render(<Campaigns />, { wrapper });
    expect(screen.getByRole('heading', { name: /campaigns/i })).toBeInTheDocument();
  });

  it('displays search input', () => {
    render(<Campaigns />, { wrapper });
    expect(screen.getByPlaceholderText(/search campaigns/i)).toBeInTheDocument();
  });

  it('shows add campaign button', () => {
    render(<Campaigns />, { wrapper });
    expect(screen.getByRole('button', { name: /add campaign/i })).toBeInTheDocument();
  });

  it('displays status filter select', () => {
    render(<Campaigns />, { wrapper });
    // The select doesn't have a label, check by role
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(1);
  });

  it('displays platform filter select', () => {
    render(<Campaigns />, { wrapper });
    // The second select
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(2);
  });
});