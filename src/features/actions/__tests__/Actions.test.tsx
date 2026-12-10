import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Actions } from '../Actions';

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Actions', () => {
  let wrapper: ReturnType<typeof createWrapper>;

  beforeEach(() => {
    wrapper = createWrapper();
    vi.clearAllMocks();
  });

  it('renders actions title', () => {
    render(<Actions />, { wrapper });
    expect(screen.getByRole('heading', { name: /actions/i })).toBeInTheDocument();
  });

  it('displays search input', () => {
    render(<Actions />, { wrapper });
    expect(screen.getByPlaceholderText(/search actions/i)).toBeInTheDocument();
  });

  it('shows add action button', () => {
    render(<Actions />, { wrapper });
    expect(screen.getByRole('button', { name: /add action/i })).toBeInTheDocument();
  });

  it('displays stage filter select', () => {
    render(<Actions />, { wrapper });
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(1);
  });

  it('displays status filter select', () => {
    render(<Actions />, { wrapper });
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(2);
  });
});