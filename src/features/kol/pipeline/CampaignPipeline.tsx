import { useMemo, useState } from 'react';
import { SearchIcon, FilterIcon } from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Label';
import { Card } from '@/components/ui/Card';
import { DataTable, type ColumnDef } from '@/components/ui/Table';
import { formatCurrency } from '@/lib/utils';
import type { CampaignPipeline as PipelineType } from '../types';

const mockPipeline: PipelineType[] = [
  {
    id: '1', campaign_id: '1', kol_id: 'KOL-001', kol_name: 'Sarah Beauty', stage: 'posted',
    deal_value: 15000000, shipping_status: 'delivered', brief_status: 'acknowledged',
    draft_submitted_at: '2026-10-25', revision_count: 1, scheduled_at: '2026-11-05',
    posted_at: '2026-11-05', evaluated_at: '2026-11-12', blocker: null, reschedule_count: 0,
    created_at: '2026-10-20', updated_at: '2026-11-12',
  },
  {
    id: '2', campaign_id: '1', kol_id: 'KOL-002', kol_name: 'Tech Guru Budi', stage: 'draft',
    deal_value: 8000000, shipping_status: 'delivered', brief_status: 'acknowledged',
    draft_submitted_at: '2026-11-10', revision_count: 0, scheduled_at: '2026-11-20',
    posted_at: null, evaluated_at: null, blocker: null, reschedule_count: 0,
    created_at: '2026-10-25', updated_at: '2026-11-10',
  },
  {
    id: '3', campaign_id: '2', kol_id: 'KOL-003', kol_name: 'Fashionista Maya', stage: 'negotiation',
    deal_value: 20000000, shipping_status: 'pending', brief_status: 'pending',
    draft_submitted_at: null, revision_count: 0, scheduled_at: null,
    posted_at: null, evaluated_at: null, blocker: 'Rate negotiation', reschedule_count: 1,
    created_at: '2026-11-15', updated_at: '2026-11-15',
  },
];

const stageOptions = ['planning', 'negotiation', 'deal', 'shipping', 'brief', 'draft', 'revision', 'scheduled', 'posted', 'evaluated'].map(s => ({
  value: s,
  label: s.charAt(0).toUpperCase() + s.slice(1),
}));

export function CampaignPipeline() {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');

  const filtered = useMemo(() => mockPipeline.filter(item => {
    const matchSearch = item.kol_name.toLowerCase().includes(search.toLowerCase());
    const matchStage = !stageFilter || item.stage === stageFilter;
    return matchSearch && matchStage;
  }), [search, stageFilter]);

  const columns: ColumnDef<PipelineType>[] = [
    { accessorKey: 'kol_name', header: 'KOL', cell: ({ row }) => <span className="font-medium text-espresso">{row.original.kol_name}</span> },
    { accessorKey: 'stage', header: 'Stage', cell: ({ row }) => <Badge variant={row.original.stage === 'posted' ? 'success' : row.original.stage === 'negotiation' ? 'warning' : 'info'} size="sm">{row.original.stage}</Badge> },
    { accessorKey: 'deal_value', header: 'Deal Value', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums">{formatCurrency(row.original.deal_value)}</span> },
    { accessorKey: 'shipping_status', header: 'Shipping', cell: ({ row }) => <Badge variant={row.original.shipping_status === 'delivered' ? 'success' : 'warning'} size="sm">{row.original.shipping_status}</Badge> },
    { accessorKey: 'brief_status', header: 'Brief', cell: ({ row }) => <Badge variant={row.original.brief_status === 'acknowledged' ? 'success' : 'neutral'} size="sm">{row.original.brief_status}</Badge> },
    { accessorKey: 'revision_count', header: 'Revisions', cell: ({ row }) => <span className="tabular-nums">{row.original.revision_count}</span> },
    { accessorKey: 'blocker', header: 'Blocker', cell: ({ row }) => row.original.blocker ? <Badge variant="danger" size="sm">{row.original.blocker}</Badge> : <span className="text-[#8E877F]">None</span> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-espresso">Campaign Pipeline</h1>
        <p className="text-[#6E6760] mt-1">Pelacakan eksekusi KOL dari negosiasi, pengiriman sample, brief, draft, hingga tayang.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Total Active Pipeline</p><p className="mt-1 text-2xl font-bold tabular-nums text-espresso">{mockPipeline.length}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Total Deal Value</p><p className="mt-1 text-2xl font-bold tabular-nums text-espresso">{formatCurrency(mockPipeline.reduce((s, p) => s + p.deal_value, 0))}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Blockers</p><p className="mt-1 text-2xl font-bold tabular-nums text-red-600">{mockPipeline.filter(p => p.blocker).length}</p></Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E877F]" />
            <Input placeholder="Search KOL in pipeline..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Select placeholder="All Stages" options={[{ value: '', label: 'All Stages' }, ...stageOptions]} value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={16} />} onClick={() => { setSearch(''); setStageFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <DataTable columns={columns} data={filtered} emptyMessage="No pipeline records found" />
    </div>
  );
}
