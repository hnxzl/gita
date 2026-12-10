import '@testing-library/jest-dom';
import { vi } from 'vitest';
import React from 'react';

// ResizeObserver polyfill for Recharts
globalThis.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Mock Supabase client
vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      single: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockReturnThis(),
      then: vi.fn().mockResolvedValue({ data: [], error: null }),
    })),
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    },
  },
}));

// Mock React Query
vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(() => ({ data: undefined, isLoading: false, error: null, refetch: vi.fn() })),
  useMutation: vi.fn(() => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false })),
  useQueryClient: vi.fn(() => ({
    invalidateQueries: vi.fn(),
    setQueryData: vi.fn(),
    getQueryData: vi.fn(),
  })),
  QueryClient: vi.fn(),
  QueryClientProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock React Router
vi.mock('react-router-dom', () => ({
  useNavigate: vi.fn(),
  useParams: vi.fn(() => ({})),
  useLocation: vi.fn(() => ({ pathname: '/' })),
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => React.createElement('a', { href: to }, children),
  Routes: ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children),
  Route: ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children),
  BrowserRouter: ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children),
}));

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// Mock fetch
globalThis.fetch = vi.fn();

// Mock i18n context
vi.mock('@/lib/i18n', () => ({
  useLanguage: () => ({
    lang: 'en',
    setLang: vi.fn(),
    t: (en: string) => en,
  }),
  LanguageProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock SweetAlert2 for JSDOM
vi.mock('sweetalert2', () => ({
  default: {
    fire: vi.fn().mockResolvedValue({ isConfirmed: true, isDismissed: false }),
    close: vi.fn(),
  },
}));

// Mock Campaign context
vi.mock('@/features/campaigns/Context', () => ({
  useCampaign: () => ({
    currentCampaignId: null,
    currentCampaignName: null,
    currentCampaignPeriodStart: null,
    currentCampaignPeriodEnd: null,
    selectCampaign: vi.fn().mockResolvedValue(undefined),
    clearCurrentCampaign: vi.fn(),
    isInCampaign: false,
  }),
  CampaignProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Console error suppression for known test warnings
const originalError = console.error;
console.error = (...args) => {
  if (args[0]?.includes?.('Warning: ReactDOM.render is no longer supported')) return;
  if (args[0]?.includes?.('act(...)')) return;
  originalError.apply(console, args);
};