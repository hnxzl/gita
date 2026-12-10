import { useMemo, useState } from 'react';
import { SearchIcon, FilterIcon } from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Label';
import { Card } from '@/components/ui/Card';
import { DataTable, type ColumnDef } from '@/components/ui/Table';
import { formatCurrency, formatNumber } from '@/lib/utils';
import type { PerformanceLog } from '../types';

const mockPerformance: PerformanceLog[] = [
  { id: '1', campaign_id: '1', kol_id: 'KOL-001', kol_name: 'Sarah Beauty', content_id: 'CONT-001', content_type: 'reel', posted_at: '2026-11-05', views: 52000, likes: 2100, comments: 140, shares: 95, saves: 230, reach: 48000, impressions: 58000, clicks: 1200, allocated_spend: 5000000, gmv: 85000000, ctr: 2.07, cvr: 1.2, aov: 425000, created_at: '2026-11-05', updated_at: '2026-11-12' },
  { id: '2', campaign_id: '1', kol_id: 'KOL-001', kol_name: 'Sarah Beauty', content_id: 'CONT-002', content_type: 'story', posted_at: '2026-11-06', views: 38000, likes: 1200, comments: 80, shares: 45, saves: 150, reach: 35000, impressions: 42000, clicks: 800, allocated_spend: 3000000, gmv: 42000000, ctr: 1.9, cvr: 1.5, aov: 350000, created_at: '2026-11-06', updated_at: '2026-11-13' },
  { id: '3', campaign_id: '1', kol_id: 'KOL-002', kol_name: 'Tech Guru Budi', content_id: 'CONT-003', content_type: 'video', posted_at: '2026-11-10', views: 42000, likes: 2800, comments: 420, shares: 180, saves: 220, reach: 38000, impressions: 48000, clicks: 1500, allocated_spend: 4000000, gmv: 68000000, ctr: 3.13, cvr: 1.8, aov: 378000, created_at: '2026-11-10', updated_at: '2026-11-15' },
];

const typeOptions = ['post', 'story', 'reel', 'video', 'live'].map(t => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }));

export function ContentPerformance() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const filtered = useMemo(() => mockPerformance.filter(item => {
    const matchSearch = item.kol_name.toLowerCase().includes(search.toLowerCase()) || item.content_id.toLowerCase().includes(search.toLowerCase());
    const matchType = !typeFilter || item.content_type === typeFilter;
    return matchSearch && matchType;
  }), [search, typeFilter]);

  const totalViews = filtered.reduce((s, p) => s + p.views, 0);
  const totalGMV = filtered.reduce((s, p) => s + p.gmv, 0);
  const totalSpend = filtered.reduce((s, p) => s + p.allocated_spend, 0);

  const columns: ColumnDef<PerformanceLog>[] = [
    { accessorKey: 'content_id', header: 'Content ID', cell: ({ row }) => <span className="font-mono text-xs font-medium text-espresso">{row.original.content_id}</span> },
    { accessorKey: 'kol_name', header: 'KOL', cell: ({ row }) => <span className="font-medium text-espresso">{row.original.kol_name}</span> },
    { accessorKey: 'content_type', header: 'Format', cell: ({ row }) => <Badge variant="info" size="sm">{row.original.content_type}</Badge> },
    { accessorKey: 'views', header: 'Views', cell: ({ row }) => <span className="font-mono tabular-nums">{formatNumber(row.original.views)}</span> },
    { accessorKey: 'clicks', header: 'Clicks', cell: ({ row }) => <span className="font-mono tabular-nums">{formatNumber(row.original.clicks)}</span> },
    { accessorKey: 'ctr', header: 'CTR', cell: ({ row }) => <span className="font-mono tabular-nums">{row.original.ctr}%</span> },
    { accessorKey: 'allocated_spend', header: 'Spend', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums">{formatCurrency(row.original.allocated_spend)}</span> },
    { accessorKey: 'gmv', header: 'Attributed GMV', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums font-medium text-green-700">{formatCurrency(row.original.gmv)}</span> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-espresso">Content Performance</h1>
        <p className="text-[#6E6760] mt-1">Metrik views, engagement, klik, CTR, dan atribusi GMV per konten KOL.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Total Views</p><p className="mt-1 text-2xl font-bold tabular-nums text-espresso">{formatNumber(totalViews)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Allocated Spend</p><p className="mt-1 text-2xl font-bold tabular-nums text-espresso">{formatCurrency(totalSpend)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Attributed GMV</p><p className="mt-1 text-2xl font-bold tabular-nums text-green-600">{formatCurrency(totalGMV)}</p></Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E877F]" />
            <Input placeholder="Search content ID or KOL..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Select placeholder="All Formats" options={[{ value: '', label: 'All Formats' }, ...typeOptions]} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={16} />} onClick={() => { setSearch(''); setTypeFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <DataTable columns={columns} data={filtered} emptyMessage="No content performance records found" />
    </div>
  );
}
