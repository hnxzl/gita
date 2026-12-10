import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Dashboard } from '../Dashboard';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div style={{ width: '800px', height: '600px' }}>
          {children}
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Dashboard', () => {
  let wrapper: ReturnType<typeof createWrapper>;

  beforeEach(() => {
    wrapper = createWrapper();
    vi.clearAllMocks();
  });

  it('renders executive overview title', () => {
    render(<Dashboard />, { wrapper });
    expect(screen.getByRole('heading', { name: /executive overview/i })).toBeInTheDocument();
  });

  it('displays Valid Affiliate GMV metric', () => {
    render(<Dashboard />, { wrapper });
    expect(screen.getByText(/valid affiliate gmv/i)).toBeInTheDocument();
  });

  it('displays GMV Achievement metric', () => {
    render(<Dashboard />, { wrapper });
    expect(screen.getByText(/gmv achievement/i)).toBeInTheDocument();
  });

  it('displays CM After Marketing metric', () => {
    render(<Dashboard />, { wrapper });
    expect(screen.getByText(/cm after marketing/i)).toBeInTheDocument();
  });

  it('displays Active to Productive metric', () => {
    render(<Dashboard />, { wrapper });
    expect(screen.getByText(/active.*productive/i)).toBeInTheDocument();
  });

  it('displays Qualified Creator metric', () => {
    render(<Dashboard />, { wrapper });
    expect(screen.getByText(/qualified creator/i)).toBeInTheDocument();
  });

  it('displays Productive Retention metric', () => {
    render(<Dashboard />, { wrapper });
    expect(screen.getByText(/productive retention/i)).toBeInTheDocument();
  });

  it('displays Creator Lifecycle funnel', () => {
    render(<Dashboard />, { wrapper });
    expect(screen.getByText(/creator lifecycle/i)).toBeInTheDocument();
  });

  // Skip chart tests as they need actual container dimensions
});

