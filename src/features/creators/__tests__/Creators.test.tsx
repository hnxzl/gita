import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Creators } from '../Creators';

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Creators', () => {
  let wrapper: ReturnType<typeof createWrapper>;

  beforeEach(() => {
    wrapper = createWrapper();
    vi.clearAllMocks();
  });

  it('renders creators title', () => {
    render(<Creators />, { wrapper });
    expect(screen.getByRole('heading', { name: /creators/i })).toBeInTheDocument();
  });

  it('displays search input', () => {
    render(<Creators />, { wrapper });
    expect(screen.getByPlaceholderText(/search creators/i)).toBeInTheDocument();
  });

  it('displays platform filter select', () => {
    render(<Creators />, { wrapper });
    // The select doesn't have a label, check by role
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(1);
  });

  it('displays lifecycle filter select', () => {
    render(<Creators />, { wrapper });
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes.length).toBeGreaterThanOrEqual(2);
  });

  it('shows add creator button', () => {
    render(<Creators />, { wrapper });
    expect(screen.getByRole('button', { name: /add creator/i })).toBeInTheDocument();
  });
});