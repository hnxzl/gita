import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 30,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const queryKeys = {
  profile: ['profile'] as const,
  creators: (filters?: Record<string, unknown>) => ['creators', filters] as const,
  creator: (id: string) => ['creator', id] as const,
  campaigns: (filters?: Record<string, unknown>) => ['campaigns', filters] as const,
  campaign: (id: string) => ['campaign', id] as const,
  actions: (filters?: Record<string, unknown>) => ['actions', filters] as const,
  content: (filters?: Record<string, unknown>) => ['content', filters] as const,
  samples: (filters?: Record<string, unknown>) => ['samples', filters] as const,
  budgets: (filters?: Record<string, unknown>) => ['budgets', filters] as const,
  payments: (filters?: Record<string, unknown>) => ['payments', filters] as const,
  kpis: (filters?: Record<string, unknown>) => ['kpis', filters] as const,
  imports: (filters?: Record<string, unknown>) => ['imports', filters] as const,
  cogsMappings: ['cogsMappings'] as const,
  dashboard: ['dashboard'] as const,
};