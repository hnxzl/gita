import { useMemo, useState } from 'react';
import { SearchIcon, FilterIcon } from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Label';
import { Card } from '@/components/ui/Card';
import { DataTable, type ColumnDef } from '@/components/ui/Table';
import { formatCurrency } from '@/lib/utils';
import type { PaymentLog } from '../types';

const mockPayments: PaymentLog[] = [
  { id: '1', campaign_id: '1', kol_id: 'KOL-001', kol_name: 'Sarah Beauty', amount: 15000000, payment_type: 'fee', status: 'paid', evidence_url: 'https://example.com/inv-1', paid_at: '2026-11-10', due_date: '2026-11-15', allocation_id: 'alloc-1', created_at: '2026-10-20', updated_at: '2026-11-10' },
  { id: '2', campaign_id: '1', kol_id: 'KOL-002', kol_name: 'Tech Guru Budi', amount: 8000000, payment_type: 'fee', status: 'committed', evidence_url: null, paid_at: null, due_date: '2026-11-25', allocation_id: 'alloc-2', created_at: '2026-10-25', updated_at: '2026-10-25' },
  { id: '3', campaign_id: '1', kol_id: 'KOL-001', kol_name: 'Sarah Beauty', amount: 500000, payment_type: 'shipping', status: 'paid', evidence_url: 'https://example.com/inv-3', paid_at: '2026-10-28', due_date: '2026-10-30', allocation_id: 'alloc-3', created_at: '2026-10-25', updated_at: '2026-10-28' },
  { id: '4', campaign_id: '2', kol_id: 'KOL-003', kol_name: 'Fashionista Maya', amount: 20000000, payment_type: 'fee', status: 'outstanding', evidence_url: null, paid_at: null, due_date: '2026-12-05', allocation_id: 'alloc-4', created_at: '2026-11-15', updated_at: '2026-11-15' },
];

const statusOptions = ['planned', 'committed', 'paid', 'outstanding', 'overdue'].map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }));

export function BudgetPayment() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const filtered = useMemo(() => mockPayments.filter(item => {
    const matchSearch = item.kol_name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || item.status === statusFilter;
    return matchSearch && matchStatus;
  }), [search, statusFilter]);

  const paidTotal = mockPayments.filter(p => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
  const committedTotal = mockPayments.filter(p => p.status === 'committed').reduce((s, p) => s + p.amount, 0);
  const outstandingTotal = mockPayments.filter(p => p.status === 'outstanding' || p.status === 'overdue').reduce((s, p) => s + p.amount, 0);

  const columns: ColumnDef<PaymentLog>[] = [
    { accessorKey: 'kol_name', header: 'KOL', cell: ({ row }) => <span className="font-medium text-espresso">{row.original.kol_name}</span> },
    { accessorKey: 'payment_type', header: 'Type', cell: ({ row }) => <Badge variant="neutral" size="sm">{row.original.payment_type}</Badge> },
    { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums text-espresso">{formatCurrency(row.original.amount)}</span> },
    { accessorKey: 'due_date', header: 'Due Date', cell: ({ row }) => <span className="whitespace-nowrap">{row.original.due_date}</span> },
    { accessorKey: 'paid_at', header: 'Paid At', cell: ({ row }) => <span className="whitespace-nowrap">{row.original.paid_at || '—'}</span> },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'paid' ? 'success' : row.original.status === 'committed' ? 'info' : row.original.status === 'outstanding' ? 'warning' : 'danger'} size="sm">
          {row.original.status}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-espresso">Budget & Payment</h1>
        <p className="text-[#6E6760] mt-1">Alokasi biaya KOL, termin pembayaran, dan status rekonsiliasi tagihan.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Total Paid</p><p className="mt-1 text-2xl font-bold tabular-nums text-green-600">{formatCurrency(paidTotal)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Committed</p><p className="mt-1 text-2xl font-bold tabular-nums text-blue-600">{formatCurrency(committedTotal)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Outstanding</p><p className="mt-1 text-2xl font-bold tabular-nums text-amber-600">{formatCurrency(outstandingTotal)}</p></Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E877F]" />
            <Input placeholder="Search KOL payment..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Select placeholder="All Status" options={[{ value: '', label: 'All Status' }, ...statusOptions]} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={16} />} onClick={() => { setSearch(''); setStatusFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <DataTable columns={columns} data={filtered} emptyMessage="No payment logs found" />
    </div>
  );
}
