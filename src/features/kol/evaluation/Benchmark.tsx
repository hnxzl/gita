import { useMemo, useState } from 'react';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { DataTable, type ColumnDef } from '@/components/ui/Table';
import { formatCurrency } from '@/lib/utils';

interface BenchmarkRow {
  id: string;
  tier: string;
  niche: string;
  target_er: number;
  actual_er: number;
  target_cpv: number;
  actual_cpv: number;
  target_cpe: number;
  actual_cpe: number;
  status: 'exceeded' | 'on_track' | 'below';
}

const mockBenchmarks: BenchmarkRow[] = [
  { id: '1', tier: 'Micro', niche: 'Beauty', target_er: 5.0, actual_er: 6.1, target_cpv: 120, actual_cpv: 103, target_cpe: 1200, actual_cpe: 994, status: 'exceeded' },
  { id: '2', tier: 'Mid', niche: 'Tech', target_er: 4.0, actual_er: 5.4, target_cpv: 130, actual_cpv: 111, target_cpe: 1800, actual_cpe: 1670, status: 'exceeded' },
  { id: '3', tier: 'Macro', niche: 'Beauty', target_er: 3.5, actual_er: 4.8, target_cpv: 140, actual_cpv: 120, target_cpe: 900, actual_cpe: 635, status: 'on_track' },
  { id: '4', tier: 'Macro', niche: 'Fashion', target_er: 4.2, actual_er: 3.9, target_cpv: 100, actual_cpv: 105, target_cpe: 1000, actual_cpe: 1055, status: 'below' },
];

export function Benchmark() {
  const [tierFilter, setTierFilter] = useState('');

  const filtered = useMemo(
    () => mockBenchmarks.filter(b => !tierFilter || b.tier.toLowerCase() === tierFilter),
    [tierFilter]
  );

  const columns: ColumnDef<BenchmarkRow>[] = [
    { accessorKey: 'tier', header: 'Tier', cell: ({ row }) => <Badge variant="neutral" size="sm">{row.original.tier}</Badge> },
    { accessorKey: 'niche', header: 'Niche', cell: ({ row }) => <span className="font-medium text-espresso">{row.original.niche}</span> },
    { accessorKey: 'actual_er', header: 'ER (Actual / Target)', cell: ({ row }) => <span className="font-mono tabular-nums">{row.original.actual_er}% / {row.original.target_er}%</span> },
    { accessorKey: 'actual_cpv', header: 'CPV (Actual / Target)', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums">{formatCurrency(row.original.actual_cpv)} / {formatCurrency(row.original.target_cpv)}</span> },
    { accessorKey: 'actual_cpe', header: 'CPE (Actual / Target)', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums">{formatCurrency(row.original.actual_cpe)} / {formatCurrency(row.original.target_cpe)}</span> },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'exceeded' ? 'success' : row.original.status === 'on_track' ? 'info' : 'warning'} size="sm">
          {row.original.status.replace('_', ' ')}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-espresso">Benchmark</h1>
          <p className="text-[#6E6760] mt-1">Perbandingan efisiensi CPV, CPE, dan ER aktual terhadap standar benchmark per tier.</p>
        </div>
        <Select
          placeholder="All Tiers"
          options={[
            { value: '', label: 'All Tiers' },
            { value: 'micro', label: 'Micro' },
            { value: 'mid', label: 'Mid' },
            { value: 'macro', label: 'Macro' },
          ]}
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value)}
          className="w-40"
        />
      </div>

      <Card variant="default" padding="md">
        <CardHeader>
          <CardTitle>Tier & Niche Benchmark Matrix</CardTitle>
          <CardDescription>Acuan negosiasi rate card dan evaluasi efisiensi campaign KOL.</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable columns={columns} data={filtered} emptyMessage="No benchmark rows found" />
        </CardContent>
      </Card>
    </div>
  );
}
