import { useState, useMemo } from 'react';
import {
  SearchIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
} from '@/components/ui/Icons';
import { Input } from '@/components/ui/Input';
import {
  Select,
} from '@/components/ui/Select';
import { Badge } from '@/components/ui/Label';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import {
  DataTable,
} from '@/components/ui/Table';
import {
  formatNumber,
} from '@/lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const mockKPIResults = [
  { id: '1', metric_code: 'GMV_TOTAL', period: '2026-06', actual: 2400000000, target: 2200000000, gap: 200000000, achievement: 109.09, status: 'exceeded', data_status: 'complete', numerator: 2400000000, denominator: 2200000000, source_description: 'Performance import', evidence: 'IMP-2026-06-001', calculation_version: 'v1.0', generated_at: '2026-06-15T10:00:00Z' },
  { id: '2', metric_code: 'CREATORS_ACTIVE', period: '2026-06', actual: 1247, target: 1200, gap: 47, achievement: 103.92, status: 'exceeded', data_status: 'complete', numerator: 1247, denominator: 1200, source_description: 'Creator master', evidence: 'MASTER-2026-06', calculation_version: 'v1.0', generated_at: '2026-06-15T10:00:00Z' },
  { id: '3', metric_code: 'CONTENT_QUALIFIED_RATE', period: '2026-06', actual: 87.5, target: 85, gap: 2.5, achievement: 102.94, status: 'exceeded', data_status: 'complete', numerator: 87.5, denominator: 85, source_description: 'Content log', evidence: 'CONTENT-2026-06', calculation_version: 'v1.0', generated_at: '2026-06-15T10:00:00Z' },
  { id: '4', metric_code: 'SAMPLE_COST_PER_CREATOR', period: '2026-06', actual: 185000, target: 200000, gap: -15000, achievement: 92.5, status: 'on_track', data_status: 'provisional', numerator: 185000, denominator: 200000, source_description: 'Sample items', evidence: 'SAMPLE-2026-06', calculation_version: 'v1.0', generated_at: '2026-06-15T10:00:00Z' },
  { id: '5', metric_code: 'PAYMENT_ON_TIME_RATE', period: '2026-06', actual: 78.3, target: 90, gap: -11.7, achievement: 87.0, status: 'at_risk', data_status: 'complete', numerator: 78.3, denominator: 90, source_description: 'Payment tracker', evidence: 'PAYMENT-2026-06', calculation_version: 'v1.0', generated_at: '2026-06-15T10:00:00Z' },
  { id: '6', metric_code: 'CAMPAIGN_ROI', period: '2026-06', actual: 3.2, target: 3.0, gap: 0.2, achievement: 106.67, status: 'exceeded', data_status: 'estimated', numerator: 3.2, denominator: 3.0, source_description: 'Campaign finance', evidence: 'CAMP-FIN-2026-06', calculation_version: 'v1.0', generated_at: '2026-06-15T10:00:00Z' },
];

const mockKPIDefinitions = [
  { id: '1', metric_code: 'GMV_TOTAL', label: 'Total GMV', unit: 'IDR', formula_key: 'SUM(net_gmv)', target: 2200000000, weight: 30, role: 'leader', effective_period: '2026-06', is_active: true },
  { id: '2', metric_code: 'CREATORS_ACTIVE', label: 'Active Creators', unit: 'Count', formula_key: 'COUNT(DISTINCT creator_id) WHERE lifecycle=active', target: 1200, weight: 20, role: 'leader', effective_period: '2026-06', is_active: true },
  { id: '3', metric_code: 'CONTENT_QUALIFIED_RATE', label: 'Content Qualified Rate', unit: '%', formula_key: 'COUNT(qualified)/COUNT(total)*100', target: 85, weight: 15, role: 'pic', effective_period: '2026-06', is_active: true },
  { id: '4', metric_code: 'SAMPLE_COST_PER_CREATOR', label: 'Sample Cost per Creator', unit: 'IDR', formula_key: 'SUM(sample_cogs)/COUNT(DISTINCT creator_id)', target: 200000, weight: 10, role: 'finance', effective_period: '2026-06', is_active: true },
  { id: '5', metric_code: 'PAYMENT_ON_TIME_RATE', label: 'Payment On-Time Rate', unit: '%', formula_key: 'COUNT(paid_on_time)/COUNT(total)*100', target: 90, weight: 15, role: 'finance', effective_period: '2026-06', is_active: true },
  { id: '6', metric_code: 'CAMPAIGN_ROI', label: 'Campaign ROI', unit: 'Ratio', formula_key: 'SUM(commission)/SUM(costs)', target: 3.0, weight: 10, role: 'leader', effective_period: '2026-06', is_active: true },
];

const periodOptions = ['2026-06', '2026-05', '2026-04', '2026-03', '2026-02', '2026-01'].map(p => ({ value: p, label: p }));

function getStatusVariant(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  const variants = { exceeded: 'success', on_track: 'info', at_risk: 'danger', not_started: 'neutral', active: 'success', completed: 'success', approved: 'success', paid: 'success', in_progress: 'info', submitted: 'warning', pending: 'warning', planned: 'warning', scheduled: 'info', draft: 'warning', overdue: 'danger', cancelled: 'danger', rejected: 'danger', not_qualified: 'danger', finance_pending: 'warning', shipped: 'info', received: 'success', ordered: 'warning', unmapped: 'neutral', ambiguous: 'warning', not_calculable: 'neutral' };
  return variants[status] || 'neutral';
}

function KPICard({ result, definition }: { result: typeof mockKPIResults[0]; definition: typeof mockKPIDefinitions[0] }) {
  const statusColor = result.achievement >= 100 ? 'text-green-600' : result.achievement < 90 ? 'text-red-600' : 'text-amber-600';
  const statusBg = result.achievement >= 100 ? 'bg-green-50' : result.achievement < 90 ? 'bg-red-50' : 'bg-amber-50';
  const StatusIcon = result.achievement >= 100 ? CheckCircleIcon : result.achievement < 90 ? XCircleIcon : AlertTriangleIcon;

  return (
    <Card variant="default" padding="md" className="card-hover">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-semibold text-espresso">{definition.label}</span>
            <Badge variant={getStatusVariant(result.status)} size="sm">
              {result.status.replace('_', ' ')}
            </Badge>
          </div>
          <div className="flex items-baseline gap-4 text-sm text-dust-grey/70 mb-3">
            <span>Actual: <span className="font-mono font-medium text-espresso">{definition.unit === '%' ? result.actual?.toFixed(1) + '%' : definition.unit === 'Ratio' ? result.actual?.toFixed(1) : formatNumber(result.actual)}</span></span>
            <span>Target: <span className="font-mono font-medium text-espresso">{definition.unit === '%' ? definition.target?.toFixed(1) + '%' : definition.unit === 'Ratio' ? definition.target?.toFixed(1) : formatNumber(definition.target)}</span></span>
          </div>
          <div className="flex items-center gap-2">
            <StatusIcon size={16} className={statusColor} />
            <span className={`font-bold ${statusColor}`}>{result.achievement?.toFixed(1)}%</span>
            <span className="text-dust-grey/70">achievement</span>
          </div>
        </div>
        <div className={`p-3 rounded-xl ${statusBg}`}>
          <span className={`text-2xl font-bold ${statusColor}`}>{result.achievement?.toFixed(0)}%</span>
        </div>
      </div>
      <div className="mt-3 h-2 bg-dust-grey/30 rounded-full overflow-hidden">
        <div className="h-full bg-espresso rounded-full transition-all" style={{ width: Math.min((result.achievement || 0), 150) + '%' }} />
      </div>
      <p className="text-xs text-dust-grey/50 mt-2">Weight: {definition.weight}% | {result.data_status} | v{result.calculation_version}</p>
    </Card>
  );
}

function AchievementChart() {
  const chartData = mockKPIResults.map(r => {
    const def = mockKPIDefinitions.find(d => d.metric_code === r.metric_code);
    return { label: def?.label || r.metric_code, achievement: r.achievement || 0, target: 100 };
  });

  return (
    <Card variant="default" padding="md">
      <CardHeader>
        <CardTitle>KPI Achievement Overview</CardTitle>
        <CardDescription>Current period achievement vs target (100%)</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 10, right: 30, left: 120, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#dcdad8" horizontal={false} />
              <XAxis type="number" stroke="#968e85" fontSize={12} tickLine={false} axisLine={false} tickFormatter={v => v + '%'} />
              <YAxis dataKey="label" type="category" stroke="#968e85" fontSize={12} tickLine={false} axisLine={false} width={120} />
              <Tooltip formatter={(v: number) => [v.toFixed(1) + '%', '']} labelFormatter={l => l} contentStyle={{ backgroundColor: '#fff', border: '1px solid #dcdad8', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Bar dataKey="achievement" radius={[0, 4, 4, 0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={(i % 2 === 0 ? '#651E19' : '#553936')} />
                ))}
              </Bar>
              <Bar dataKey="target" radius={[0, 4, 4, 0]} fill="#dcdad8" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function KPI() {
  const [periodFilter, setPeriodFilter] = useState('2026-06');
  const [search, setSearch] = useState('');
  
  const filteredResults = useMemo(() => {
    return mockKPIResults.filter(r => {
      const matchesPeriod = !periodFilter || r.period === periodFilter;
      const def = mockKPIDefinitions.find(d => d.metric_code === r.metric_code);
      const matchesSearch = !search || def?.label.toLowerCase().includes(search.toLowerCase()) || r.metric_code.toLowerCase().includes(search.toLowerCase());
      return matchesPeriod && matchesSearch;
    });
  }, [periodFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">KPI Dashboard</h1>
          <p className="text-dust-grey/70 mt-1">Key performance indicators and targets</p>
        </div>
        <div className="flex gap-2">
          <Select placeholder="Period" options={[{value:'',label:'All Periods'},...periodOptions]} value={periodFilter} onChange={(e)=>setPeriodFilter(e.target.value)} className="w-40" />
        </div>
      </div>

      <Card variant="default" padding="md">
        <div className="relative flex-1 max-w-md">
          <SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" />
          <Input placeholder="Search KPIs..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" />
        </div>
      </Card>

      <AchievementChart />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredResults.map(result => {
          const definition = mockKPIDefinitions.find(d => d.metric_code === result.metric_code)!;
          return <KPICard key={result.id} result={result} definition={definition} />;
        })}
      </div>

      <Card variant="default" padding="none">
        <CardHeader>
          <CardTitle>KPI Definitions</CardTitle>
          <CardDescription>Metric formulas, targets, and weights</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={[
              { accessorKey: 'metric_code', header: 'Code', cell: ({ row }) => <span className="font-mono text-sm text-espresso">{row.original.metric_code}</span> },
              { accessorKey: 'label', header: 'Label', cell: ({ row }) => <span className="font-medium text-espresso">{row.original.label}</span> },
              { accessorKey: 'unit', header: 'Unit', cell: ({ row }) => <Badge variant="neutral" size="sm">{row.original.unit}</Badge> },
              { accessorKey: 'target', header: 'Target', cell: ({ row }) => <span className="font-mono text-espresso">{formatNumber(row.original.target)}</span> },
              { accessorKey: 'weight', header: 'Weight', cell: ({ row }) => <span className="text-espresso">{row.original.weight}%</span> },
              { accessorKey: 'role', header: 'Role', cell: ({ row }) => <Badge variant="info" size="sm">{row.original.role || '-'}</Badge> },
              { accessorKey: 'formula_key', header: 'Formula', cell: ({ row }) => <span className="font-mono text-sm text-dust-grey/70 max-w-xs truncate block">{row.original.formula_key || '-'}</span> },
              { accessorKey: 'is_active', header: 'Active', cell: ({ row }) => <Badge variant={row.original.is_active ? 'success' : 'neutral'} size="sm">{row.original.is_active ? 'Yes' : 'No'}</Badge> },
            ]}
            data={mockKPIDefinitions}
            emptyMessage="No KPI definitions"
          />
        </CardContent>
      </Card>
    </div>
  );
}
