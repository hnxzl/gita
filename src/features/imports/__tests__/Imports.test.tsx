import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Imports } from '../Imports';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  from: vi.fn(),
}));

vi.mock('@/features/auth/AuthContext', () => ({ useAuth: mocks.useAuth }));
vi.mock('@/lib/supabase', () => ({ supabase: { from: mocks.from } }));

function mockHistoryQuery() {
  const query = {
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ data: [], error: null }),
  };
  mocks.from.mockReturnValue({
    select: vi.fn().mockReturnValue(query),
  });
}

describe('Imports', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue({ user: { id: 'admin-test', role: 'admin' } });
    mockHistoryQuery();
  });

  it('renders the workbook staging page and import history controls', () => {
    render(<Imports />);

    expect(screen.getByRole('heading', { name: /data import/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/search imports/i)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /filter by status/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /import wizard/i })).toBeInTheDocument();
  });

  it('describes that staged workbooks do not change operational data', () => {
    render(<Imports />);
    expect(screen.getByText(/staging does not change dashboards or operational records/i)).toBeInTheDocument();
  });

  it('restricts the importer to administrators', () => {
    mocks.useAuth.mockReturnValue({ user: { id: 'viewer-test', role: 'viewer' } });

    render(<Imports />);

    expect(screen.getByRole('alert')).toHaveTextContent(/restricted to active administrators/i);
    expect(screen.queryByPlaceholderText(/search imports/i)).not.toBeInTheDocument();
    expect(mocks.from).not.toHaveBeenCalled();
  });
});
