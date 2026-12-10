import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Content } from '../Content';

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Content', () => {
  let wrapper: ReturnType<typeof createWrapper>;

  beforeEach(() => {
    wrapper = createWrapper();
    vi.clearAllMocks();
  });

  it('renders content title', () => {
    render(<Content />, { wrapper });
    expect(screen.getByRole('heading', { name: /content/i })).toBeInTheDocument();
  });

  it('displays search input', () => {
    render(<Content />, { wrapper });
    expect(screen.getByPlaceholderText(/search content/i)).toBeInTheDocument();
  });

  it('shows add content button', () => {
    render(<Content />, { wrapper });
    expect(screen.getByRole('button', { name: /add content/i })).toBeInTheDocument();
  });

  it('displays type filter select', () => {
    render(<Content />, { wrapper });
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(1);
  });

  it('displays qualified filter select', () => {
    render(<Content />, { wrapper });
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(2);
  });
});