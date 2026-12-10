import { useMemo, useState } from 'react';
import { SearchIcon, FilterIcon, CheckCircleIcon, XCircleIcon } from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Label';
import { Card } from '@/components/ui/Card';
import { DataTable, type ColumnDef } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { formatCurrency } from '@/lib/utils';
import type { ApprovalStatus, DailySelection } from '../types';

const initialSelections: DailySelection[] = [
  {
    id: '1', campaign_id: '1', kol_id: 'KOL-001', kol_name: 'Sarah Beauty', tier: 'macro', niche: 'beauty',
    proposed_fee: 15000000, proposed_deliverables: '3 IG Reels + 5 Stories', sourcing_pic: 'pic-1',
    status: 'approved', approval_pic: 'leader-1', approved_at: '2026-10-20', rejection_reason: null,
    revision_notes: null, audit_trail: ['2026-10-18: Submitted by pic-1', '2026-10-20: Approved by leader-1'],
    created_at: '2026-10-18', updated_at: '2026-10-20',
  },
  {
    id: '2', campaign_id: '1', kol_id: 'KOL-002', kol_name: 'Tech Guru Budi', tier: 'mid', niche: 'tech',
    proposed_fee: 8000000, proposed_deliverables: '1 YouTube Video + 3 Shorts', sourcing_pic: 'pic-1',
    status: 'pending', approval_pic: null, approved_at: null, rejection_reason: null,
    revision_notes: null, audit_trail: ['2026-10-25: Submitted by pic-1'],
    created_at: '2026-10-25', updated_at: '2026-10-25',
  },
  {
    id: '3', campaign_id: '1', kol_id: 'KOL-003', kol_name: 'Fashionista Maya', tier: 'macro', niche: 'fashion',
    proposed_fee: 25000000, proposed_deliverables: '5 TikTok Videos', sourcing_pic: 'pic-2',
    status: 'revised', approval_pic: 'leader-1', approved_at: null, rejection_reason: 'Fee above benchmark',
    revision_notes: 'Negosiasi ulang ke Rp 20.000.000', audit_trail: ['2026-10-22: Submitted by pic-2', '2026-10-24: Revision requested'],
    created_at: '2026-10-22', updated_at: '2026-10-24',
  },
];

const statusOptions: Array<{ value: string; label: string }> = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'revised', label: 'Revised' },
  { value: 'rejected', label: 'Rejected' },
];

export function SelectionApproval() {
  const [selections, setSelections] = useState<DailySelection[]>(initialSelections);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [activeRow, setActiveRow] = useState<DailySelection | null>(null);

  const filtered = useMemo(() => selections.filter(item => {
    const matchSearch = item.kol_name.toLowerCase().includes(search.toLowerCase()) || item.proposed_deliverables.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || item.status === statusFilter;
    return matchSearch && matchStatus;
  }), [selections, search, statusFilter]);

  const updateStatus = (id: string, status: ApprovalStatus) => {
    setSelections(prev => prev.map(item => item.id === id ? { ...item, status, approved_at: status === 'approved' ? new Date().toISOString().slice(0, 10) : item.approved_at } : item));
  };

  const columns: ColumnDef<DailySelection>[] = [
    { accessorKey: 'kol_name', header: 'KOL', cell: ({ row }) => <div><p className="font-medium text-espresso">{row.original.kol_name}</p><p className="text-xs text-[#6E6760] uppercase">{row.original.tier} · {row.original.niche}</p></div> },
    { accessorKey: 'proposed_deliverables', header: 'Deliverables', cell: ({ row }) => <span>{row.original.proposed_deliverables}</span> },
    { accessorKey: 'proposed_fee', header: 'Proposed Fee', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums">{formatCurrency(row.original.proposed_fee)}</span> },
    { accessorKey: 'sourcing_pic', header: 'Sourcing PIC', cell: ({ row }) => <span>{row.original.sourcing_pic}</span> },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'approved' ? 'success' : row.original.status === 'pending' ? 'warning' : row.original.status === 'revised' ? 'info' : 'danger'} size="sm">
          {row.original.status}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: 'Approval',
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button variant="outline" size="sm" icon={<CheckCircleIcon size={14} />} onClick={() => updateStatus(row.original.id, 'approved')} disabled={row.original.status === 'approved'}>
            Approve
          </Button>
          <Button variant="ghost" size="sm" icon={<XCircleIcon size={14} />} onClick={() => updateStatus(row.original.id, 'rejected')} disabled={row.original.status === 'rejected'}>
            Reject
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-espresso">Selection & Approval</h1>
        <p className="text-[#6E6760] mt-1">Kurasi harian kandidat KOL, review fee, dan audit trail persetujuan.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Pending Review</p><p className="mt-1 text-2xl font-bold tabular-nums text-amber-600">{selections.filter(s => s.status === 'pending').length}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Approved</p><p className="mt-1 text-2xl font-bold tabular-nums text-green-600">{selections.filter(s => s.status === 'approved').length}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Total Proposed Fee</p><p className="mt-1 text-2xl font-bold tabular-nums text-espresso">{formatCurrency(selections.reduce((a, b) => a + b.proposed_fee, 0))}</p></Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E877F]" />
            <Input placeholder="Search KOL or deliverables..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Select placeholder="All Status" options={[{ value: '', label: 'All Status' }, ...statusOptions]} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={16} />} onClick={() => { setSearch(''); setStatusFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <DataTable columns={columns} data={filtered} onRowClick={setActiveRow} emptyMessage="No selection items found" />

      <Modal isOpen={!!activeRow} onClose={() => setActiveRow(null)} title={activeRow?.kol_name || 'Selection Detail'}>
        {activeRow && (
          <div className="space-y-4 text-sm">
            <div><p className="text-[#6E6760]">Deliverables</p><p className="font-medium text-espresso">{activeRow.proposed_deliverables}</p></div>
            <div><p className="text-[#6E6760]">Audit Trail</p>
              <ul className="mt-1.5 space-y-1 list-disc list-inside text-[#524D47]">
                {activeRow.audit_trail.map((entry, idx) => <li key={idx}>{entry}</li>)}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
