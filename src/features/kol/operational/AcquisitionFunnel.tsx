import { Badge } from '@/components/ui/Label';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import {
  DataTable,
} from '@/components/ui/Table';
import {
  formatNumber,
} from '@/lib/utils';

const mockFunnelData = [
  { stage: 'sourced', count: 1250, conversion_rate: 100, avg_days: 0, label: 'Sourced' },
  { stage: 'approached', count: 890, conversion_rate: 71.2, avg_days: 3, label: 'Approached' },
  { stage: 'responded', count: 534, conversion_rate: 42.7, avg_days: 7, label: 'Responded' },
  { stage: 'qualified', count: 312, conversion_rate: 25.0, avg_days: 14, label: 'Qualified' },
  { stage: 'deal', count: 198, conversion_rate: 15.8, avg_days: 21, label: 'Deal Signed' },
  { stage: 'activated', count: 145, conversion_rate: 11.6, avg_days: 28, label: 'Activated' },
  { stage: 'productive', count: 89, conversion_rate: 7.1, avg_days: 45, label: 'Productive' },
];

const columns = [
  { accessorKey: 'stage', header: 'Stage', cell: ({ row }) => <Badge variant="info" size="sm">{row.original.label}</Badge> },
  { accessorKey: 'count', header: 'Count', cell: ({ row }) => <span className="font-bold text-2xl text-espresso">{formatNumber(row.original.count)}</span> },
  { accessorKey: 'conversion_rate', header: 'Conversion %', cell: ({ row }) => <span className="font-bold text-lg text-espresso">{row.original.conversion_rate}%</span> },
  { accessorKey: 'avg_days', header: 'Avg Days', cell: ({ row }) => <span className="text-espresso">{row.original.avg_days} days</span> },
  { accessorKey: 'drop_off', header: 'Drop-off %', cell: ({ row }) => <span className="text-red-600">{100 - row.original.conversion_rate}%</span> },
];

export function AcquisitionFunnel() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Acquisition Funnel</h1>
          <p className="text-dust-grey/70 mt-1">Sourced → Approached → Responded → Qualified → Deal → Activated → Productive</p>
        </div>
      </div>

      <Card variant="default" padding="md">
        <CardHeader>
          <CardTitle>Funnel Overview</CardTitle>
          <CardDescription>Track conversion rates across acquisition stages</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {mockFunnelData.map((stage, index) => (
              <div key={stage.stage} className="border border-dust-grey/30 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-full bg-espresso/10 flex items-center justify-center">
                      <span className="text-espresso font-bold text-sm">{index + 1}</span>
                    </div>
                    <div>
                      <h3 className="font-bold text-espresso">{stage.label}</h3>
                      <p className="text-sm text-dust-grey/60">{stage.conversion_rate}% conversion • {stage.avg_days} avg days</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-24 text-center">
                      <p className="font-bold text-2xl text-espresso">{formatNumber(stage.count)}</p>
                    </div>
                    <div className="w-32">
                      <div className="h-2 bg-dust-grey/30 rounded-full overflow-hidden">
                        <div className="h-full bg-espresso rounded-full" style={{ width: `${stage.conversion_rate}%` }} />
                      </div>
                      <p className="text-xs text-dust-grey/60 mt-1">{stage.conversion_rate}% of sourced</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card variant="default" padding="md">
        <CardHeader>
          <CardTitle>Conversion Metrics</CardTitle>
          <CardDescription>Detailed conversion rates and time-to-conversion</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable columns={columns} data={mockFunnelData} emptyMessage="No funnel data" />
        </CardContent>
      </Card>
    </div>
  );
}