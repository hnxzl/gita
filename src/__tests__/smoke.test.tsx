import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from '@/App';
import { sanitizeExternalUrl } from '@/lib/utils';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { CreatorMentionSelect } from '@/components/ui/MentionSelect';
import { DatePicker } from '@/components/ui/DatePicker';
import Swal from 'sweetalert2';
import { computeContentMetrics, evaluateRateCard, evaluateScorecardGate } from '@/lib/kolCalculations';

const mockRole = vi.hoisted(() => ({ value: 'admin' as 'admin' | 'viewer' }));

vi.unmock('react-router-dom');
vi.unmock('@/lib/i18n');

vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => ({
    session: { access_token: 'test-token', user: { id: '1', email: 'admin@local.staging' } },
    user: { id: '1', name: 'Local Staging Admin', email: 'admin@local.staging', role: mockRole.value },
    isLoading: false,
    error: null,
    signIn: vi.fn(),
    signOut: vi.fn().mockResolvedValue(undefined),
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

function renderRoute(initialPath: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const allRoutes: Array<{ path: string; heading: RegExp }> = [
  { path: '/module-selector', heading: /select reporting module|pilih modul reporting/i },
  { path: '/dashboard', heading: /executive overview/i },
  { path: '/creators', heading: /creators/i },
  { path: '/campaigns', heading: /campaigns/i },
  { path: '/performance', heading: /performance/i },
  { path: '/actions', heading: /actions/i },
  { path: '/content', heading: /content/i },
  { path: '/samples', heading: /samples/i },
  { path: '/budgets', heading: /budgets/i },
  { path: '/payments', heading: /payments/i },
  { path: '/kpi', heading: /kpi/i },
  { path: '/imports', heading: /import/i },
  { path: '/settings', heading: /settings/i },
  { path: '/handover', heading: /handover/i },
  { path: '/kol', heading: /kol executive overview/i },
  { path: '/kol/dashboard', heading: /kol executive overview/i },
  { path: '/kol/campaign-planning', heading: /campaign planning/i },
  { path: '/kol/kol-master', heading: /kol master & audience/i },
  { path: '/kol/selection-approval', heading: /selection & approval/i },
  { path: '/kol/pipeline', heading: /campaign pipeline/i },
  { path: '/kol/budget-payment', heading: /budget & payment/i },
  { path: '/kol/content-performance', heading: /content performance/i },
  { path: '/kol/monitoring', heading: /monitoring/i },
  { path: '/kol/scorecard', heading: /scorecard/i },
  { path: '/kol/leader-strategist', heading: /leader & strategist/i },
  { path: '/kol/benchmark', heading: /benchmark/i },
];

describe('Application Route & UI Smoke Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRole.value = 'admin';
  });

  it.each(allRoutes)('renders $path without disabled-feature message', ({ path, heading }) => {
    renderRoute(path);
    expect(screen.getAllByText(heading).length).toBeGreaterThan(0);
    expect(screen.queryByText(/this feature is disabled because its current data is not connected/i)).not.toBeInTheDocument();
  });

  it('supports search, reset, and modal open/close in KOL Campaign Planning', () => {
    renderRoute('/kol/campaign-planning');
    const searchInput = screen.getByPlaceholderText(/search campaigns/i);
    fireEvent.change(searchInput, { target: { value: 'Holiday' } });
    expect(screen.getByText(/holiday campaign 2026/i)).toBeInTheDocument();
    expect(screen.queryByText(/new year launch/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /reset/i }));
    expect(screen.getByText(/new year launch/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /add campaign/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /close modal/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('supports approve/reject actions in KOL Selection & Approval', () => {
    renderRoute('/kol/selection-approval');
    const approveButtons = screen.getAllByRole('button', { name: /approve/i });
    const pendingBtn = approveButtons.find(btn => !btn.hasAttribute('disabled'));
    expect(pendingBtn).toBeDefined();
    if (pendingBtn) fireEvent.click(pendingBtn);
    expect(screen.getAllByText('approved').length).toBeGreaterThanOrEqual(2);
  });

  it('blocks non-admin users from /settings (RBAC 403)', () => {
    mockRole.value = 'viewer';
    renderRoute('/settings');
    expect(screen.getByText(/access denied \(403\)|akses ditolak \(403\)/i)).toBeInTheDocument();
  });

  it('sanitizes unsafe external URLs to prevent javascript:/data: XSS', () => {
    expect(sanitizeExternalUrl('https://example.com/evidence')).toBe('https://example.com/evidence');
    expect(sanitizeExternalUrl('http://localhost:3000/test')).toBe('http://localhost:3000/test');
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeExternalUrl('')).toBeNull();
    expect(sanitizeExternalUrl(null)).toBeNull();
  });

  it('formats nominal values with thousands separator in CurrencyInput', () => {
    const onValueChange = vi.fn();
    render(<CurrencyInput label="Budget" onValueChange={onValueChange} />);
    const input = screen.getByLabelText(/budget/i) as HTMLInputElement;
    fireEvent.change(input, { target: { value: '500000000' } });
    expect(input.value).toBe('500.000.000');
    expect(onValueChange).toHaveBeenCalledWith(500000000);
  });

  it('filters and selects registered creators via @mention in CreatorMentionSelect', () => {
    const onChange = vi.fn();
    // The component uses useLanguage() which is mocked in setup.ts - defaults to 'en'
    render(<CreatorMentionSelect onChange={onChange} />);
    const input = screen.getByPlaceholderText(/type @username or select creator/i);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '@sarah' } });
    const optionBtn = screen.getByRole('button', { name: /@sarahbeauty/i });
    fireEvent.click(optionBtn);
    expect(onChange).toHaveBeenCalledWith('KOL-001');
  });

  it('opens KOL Master reporting detail view showing Actual CPV and Actual CPE', () => {
    renderRoute('/kol/kol-master');
    const reportButtons = screen.getAllByRole('button', { name: /^report$/i });
    fireEvent.click(reportButtons[0]);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/actual cpv/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/actual cpe/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/content & campaign breakdown/i)).toBeInTheDocument();
  });

  it('separates F&B and Beauty creators in Sheet Output preview and allows adding new campaign sheets in Settings', () => {
    renderRoute('/settings');
    fireEvent.change(screen.getByLabelText(/nama campaign \/ kategori/i), { target: { value: 'Ramadan Glow' } });
    fireEvent.click(screen.getByRole('button', { name: /tambah campaign sheet/i }));
    expect(screen.getByText(/kol reporting - ramadan glow/i)).toBeInTheDocument();

    cleanup();
    renderRoute('/kol/kol-master');
    fireEvent.click(screen.getByRole('button', { name: /sheet output/i }));
    expect(screen.getByRole('button', { name: /kol reporting - f&b/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /kol reporting - beauty/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /kol reporting - ramadan glow/i })).toBeInTheDocument();
  });

  it('computes canonical KOL CPV/CPE/CPM/ROAS and returns null for zero denominators', () => {
    const zero = computeContentMetrics({ views: 0, likes: 0, comments: 0, shares: 0, saves: 0, spend: 5000000, gmv: 0 });
    expect(zero.cpv).toBeNull();
    expect(zero.cpe).toBeNull();
    expect(zero.erPct).toBeNull();

    // Example from Web_Reporting_System_Final.md Section 15
    const valid = computeContentMetrics({ views: 625000, likes: 20000, comments: 5000, shares: 1500, saves: 1278, spend: 5200000, gmv: 26000000 });
    expect(valid.engagement).toBe(27778);
    expect(valid.cpv).toBeCloseTo(8.32, 2);
    expect(valid.cpe).toBeCloseTo(187.2, 1);
    expect(valid.roas).toBeCloseTo(5, 2);
  });

  it('evaluates Scorecard Repeat gate and Rate Card max fee & gap', () => {
    const repeat = evaluateScorecardGate({
      viewsScore: 90, erScore: 85, cpvScore: 95, cpeScore: 80,
      onTimeScore: 100, revisionScore: 80, qualityScore: 90, communicationScore: 90,
      coverage: 95, contentCount: 2, reliability: 85,
    });
    expect(repeat.weightedScore).toBeCloseTo(89.0, 1);
    expect(repeat.decision).toBe('repeat');

    const rc = evaluateRateCard({
      estimatedViews: 100000, historicalErPct: 5, targetCpv: 15, targetCpe: 500,
      budgetLimit: 5000000, additionalCost: 200000, offeringFee: 2000000,
    });
    expect(rc.maxFee).toBe(1300000);
    expect(rc.negotiationGap).toBe(700000);
  });

  it('opens DatePicker calendar and triggers SweetAlert2 notifications on Settings save', () => {
    const onDateChange = vi.fn();
    render(<DatePicker label="Start Date" onChange={onDateChange} />);
    fireEvent.click(screen.getByRole('button', { name: /select date|pilih tanggal/i }));
    expect(screen.getByRole('grid')).toBeInTheDocument();

    cleanup();
    renderRoute('/settings');
    fireEvent.click(screen.getByRole('button', { name: /^kpi\b/i }));
    fireEvent.click(screen.getByRole('button', { name: /save kpi weights/i }));
    expect(vi.mocked(Swal.fire)).toHaveBeenCalled();
  });

  it('tests QuickActionsFab toggle and navigation buttons', () => {
    renderRoute('/dashboard');
    const fabBtn = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.click(fabBtn);
    expect(screen.getByRole('button', { name: /input creator gmv/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /manage handover/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /quick actions/i }));
    expect(screen.queryByRole('button', { name: /input creator gmv/i })).not.toBeInTheDocument();
  });

  it('tests Header EN/ID toggle and KOL Master Input Content Log flow', () => {
    renderRoute('/kol/kol-master');
    // Toggle EN -> ID (Sidebar & Header translate immediately)
    fireEvent.click(screen.getByRole('button', { name: /^id$/i }));
    expect(screen.getByRole('link', { name: /dasbor/i })).toBeInTheDocument();
    // Toggle ID -> EN
    fireEvent.click(screen.getByRole('button', { name: /^en$/i }));
    expect(screen.getByRole('link', { name: /dashboard/i })).toBeInTheDocument();

    // Open KOL Detail Report & Input Content Log
    fireEvent.click(screen.getAllByRole('button', { name: /^report$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /input content log/i }));
    expect(screen.getByText(/input content reporting/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
  });

  it('tests Leader & Strategist tab buttons (Comparison, Efficiency, Ranking, Team, Issues, Recommendations)', () => {
    renderRoute('/kol/leader-strategist');
    for (const tabLabel of [/budget efficiency/i, /kol ranking/i, /team kpi/i, /issues/i, /recommendations/i]) {
      fireEvent.click(screen.getByRole('button', { name: tabLabel }));
    }
    expect(screen.getByPlaceholderText(/search recommendations/i)).toBeInTheDocument();
  });
});
