import { useState, useMemo } from 'react';
import {
  SearchIcon,
  FilterIcon,
  DownloadIcon,
  UploadIcon,
  RefreshCwIcon,
  FilePlusIcon,
} from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  Select,
} from '@/components/ui/Select';
import { Badge } from '@/components/ui/Label';
import {
  Card,
} from '@/components/ui/Card';
import {
  DataTable,
} from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import {
  formatCurrency,
  formatNumber,
} from '@/lib/utils';

const mockPerformance = [
  { id: '1', import_run_id: 'imp-1', period: '2026-06', platform: 'tiktok', external_creator_id: 'TT-12345', username: 'beautyqueen', username_normalized: 'beautyqueen', gmv_gross: 500000000, refund: 25000000, net_gmv: 475000000, orders: 1250, products_count: 340, video_gmv: 300000000, live_gmv: 150000000, showcase_gmv: 25000000, clicks: 45000, ctr: 2.78, commission: 71250000, source_row: 1, raw_payload: {} },
  { id: '2', import_run_id: 'imp-1', period: '2026-06', platform: 'instagram', external_creator_id: 'IG-67890', username: 'techguru', username_normalized: 'techguru', gmv_gross: 420000000, refund: 15000000, net_gmv: 405000000, orders: 980, products_count: 280, video_gmv: 200000000, live_gmv: 180000000, showcase_gmv: 25000000, clicks: 38000, ctr: 2.58, commission: 60750000, source_row: 2, raw_payload: {} },
  { id: '3', import_run_id: 'imp-1', period: '2026-06', platform: 'tiktok', external_creator_id: 'TT-54321', username: 'fashionista', username_normalized: 'fashionista', gmv_gross: 350000000, refund: 10000000, net_gmv: 340000000, orders: 890, products_count: 220, video_gmv: 250000000, live_gmv: 70000000, showcase_gmv: 20000000, clicks: 32000, ctr: 2.78, commission: 51000000, source_row: 3, raw_payload: {} },
  { id: '4', import_run_id: 'imp-1', period: '2026-06', platform: 'shopee', external_creator_id: 'SP-98765', username: 'gamerpro', username_normalized: 'gamerpro', gmv_gross: 320000000, refund: 8000000, net_gmv: 312000000, orders: 750, products_count: 190, video_gmv: 100000000, live_gmv: 180000000, showcase_gmv: 32000000, clicks: 28000, ctr: 2.68, commission: 46800000, source_row: 4, raw_payload: {} },
  { id: '5', import_run_id: 'imp-1', period: '2026-06', platform: 'instagram', external_creator_id: 'IG-13579', username: 'lifestyle', username_normalized: 'lifestyle', gmv_gross: 280000000, refund: 5000000, net_gmv: 275000000, orders: 680, products_count: 150, video_gmv: 150000000, live_gmv: 100000000, showcase_gmv: 25000000, clicks: 25000, ctr: 2.72, commission: 41250000, source_row: 5, raw_payload: {} },
];

const platformOptions = ['tiktok', 'shopee', 'instagram', 'other'].map(p => ({ value: p, label: p.charAt(0).toUpperCase() + p.slice(1) }));
const periodOptions = ['2026-06', '2026-05', '2026-04', '2026-03', '2026-02', '2026-01'].map(p => ({ value: p, label: p }));

const columns = [
  { accessorKey: 'username', header: 'Creator', cell: ({ row }) => <div className="font-medium text-espresso">@{row.original.username}</div> },
  { accessorKey: 'platform', header: 'Platform', cell: ({ row }) => <Badge variant="info" size="sm">{row.original.platform}</Badge> },
  { accessorKey: 'period', header: 'Period', cell: ({ row }) => <span className="text-espresso">{row.original.period}</span> },
  { accessorKey: 'gmv_gross', header: 'GMV Gross', cell: ({ row }) => <span className="font-mono text-right w-full inline-block text-espresso">{formatCurrency(row.original.gmv_gross)}</span> },
  { accessorKey: 'refund', header: 'Refund', cell: ({ row }) => <span className="font-mono text-right w-full inline-block text-red-600">{formatCurrency(row.original.refund)}</span> },
  { accessorKey: 'net_gmv', header: 'Net GMV', cell: ({ row }) => <span className="font-mono font-medium text-right w-full inline-block text-espresso">{formatCurrency(row.original.net_gmv)}</span> },
  { accessorKey: 'orders', header: 'Orders', cell: ({ row }) => <span className="text-right text-espresso">{formatNumber(row.original.orders)}</span> },
  { accessorKey: 'products_count', header: 'Products', cell: ({ row }) => <span className="text-right text-espresso">{formatNumber(row.original.products_count)}</span> },
  { accessorKey: 'commission', header: 'Commission', cell: ({ row }) => <span className="font-mono font-medium text-right w-full inline-block text-green-600">{formatCurrency(row.original.commission)}</span> },
  { accessorKey: 'ctr', header: 'CTR', cell: ({ row }) => <span className="text-right text-espresso">{row.original.ctr?.toFixed(2)}%</span> },
];

export function Performance() {
  const [search, setSearch] = useState('');
  const [periodFilter, setPeriodFilter] = useState('');
  const [platformFilter, setPlatformFilter] = useState('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  
  const filtered = useMemo(() => mockPerformance.filter(p => {
    const matchesSearch = p.username.toLowerCase().includes(search.toLowerCase());
    const matchesPeriod = !periodFilter || p.period === periodFilter;
    const matchesPlatform = !platformFilter || p.platform === platformFilter;
    return matchesSearch && matchesPeriod && matchesPlatform;
  }), [search, periodFilter, platformFilter]);

  const totals = useMemo(() => filtered.reduce((acc, p) => ({
    gmv: acc.gmv + p.gmv_gross,
    refund: acc.refund + p.refund,
    net: acc.net + p.net_gmv,
    orders: acc.orders + p.orders,
    commission: acc.commission + (p.commission || 0),
  }), { gmv: 0, refund: 0, net: 0, orders: 0, commission: 0 }), [filtered]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Performance</h1>
          <p className="text-dust-grey/70 mt-1">Platform performance data and imports</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" icon={<DownloadIcon size={18} />}>Export</Button>
          <Button variant="outline" icon={<RefreshCwIcon size={18} />}>Refresh</Button>
          <Button icon={<UploadIcon size={18} />} onClick={() => setIsImportModalOpen(true)}>Import</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Total GMV</p><p className="text-2xl font-bold text-espresso">{formatCurrency(totals.gmv)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Total Refund</p><p className="text-2xl font-bold text-red-600">{formatCurrency(totals.refund)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Net GMV</p><p className="text-2xl font-bold text-espresso">{formatCurrency(totals.net)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Total Orders</p><p className="text-2xl font-bold text-espresso">{formatNumber(totals.orders)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Commission</p><p className="text-2xl font-bold text-green-600">{formatCurrency(totals.commission)}</p></Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" /><Input placeholder="Search creators..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
          <div className="flex flex-wrap gap-3">
            <Select placeholder="All Periods" options={[{value:'',label:'All Periods'},...periodOptions]} value={periodFilter} onChange={(e)=>setPeriodFilter(e.target.value)} className="w-40" />
            <Select placeholder="All Platforms" options={[{value:'',label:'All Platforms'},...platformOptions]} value={platformFilter} onChange={(e)=>setPlatformFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={18} />} onClick={() => { setSearch(''); setPlatformFilter(''); setPeriodFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <Card variant="default" padding="none">
        <DataTable columns={columns} data={filtered} emptyMessage="No performance data found" />
      </Card>

      <Modal isOpen={isImportModalOpen} onClose={()=>setIsImportModalOpen(false)} title="Import Performance Data" size="lg" footer={<><Button variant="ghost" onClick={()=>setIsImportModalOpen(false)}>Cancel</Button><Button onClick={()=>setIsImportModalOpen(false)}>Import</Button></>}>
        <div className="space-y-4">
          <div className="border-2 border-dashed border-dust-grey/40 rounded-xl p-8 text-center">
            <FilePlusIcon size={48} className="mx-auto text-dust-grey/60 mb-4" />
            <p className="text-espresso mb-2">Drag & drop XLSX/CSV file here, or click to browse</p>
            <p className="text-sm text-dust-grey/60">Max file size: 10MB</p>
            <input type="file" accept=".xlsx,.xls,.csv" className="hidden" id="file-upload" />
            <Button variant="outline" className="mt-4" onClick={()=>document.getElementById('file-upload')?.click()}>Browse Files</Button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select label="Platform" options={platformOptions} placeholder="Select platform" required />
            <Select label="Period" options={periodOptions} placeholder="Select period" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-espresso mb-1.5">Worksheets to Import</label>
            <div className="space-y-2">
              {['34 PERFORMANCE RAW', '32 PERFORMANCE IMPORT LOG', '12 PERFORMANCE'].map(sheet => (
                <label key={sheet} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded border-dust-grey/40 text-espresso focus:ring-espresso" defaultChecked />
                  <span className="text-sm text-espresso">{sheet}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
