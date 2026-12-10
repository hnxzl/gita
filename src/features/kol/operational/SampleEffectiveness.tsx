import { useState } from 'react';
import {
  SearchIcon,
  FilterIcon,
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
import {
  formatCurrency,
  formatDate,
} from '@/lib/utils';

const mockSampleData = [
  { id: '1', creator_id: '1', creator_name: 'Sarah Beauty', campaign_id: '1', campaign_name: 'Holiday Campaign 2026', product_name: 'Holiday Bundle', sku: 'HB-001', quantity: 3, unit_value: 500000, shipping_cost: 150000, total_cogs: 1500000, shipping_status: 'delivered', received_date: '2026-11-10', post_date: '2026-11-15', posts_generated: 5, gmv_generated: 85000000, cost_per_post: 300000, gmv_per_post: 17000000, roi: 56.7 },
  { id: '2', creator_id: '2', creator_name: 'Tech Guru Budi', campaign_id: '1', campaign_name: 'Holiday Campaign 2026', product_name: 'Tech Kit', sku: 'TK-002', quantity: 1, unit_value: 2000000, shipping_cost: 200000, total_cogs: 2200000, shipping_status: 'delivered', received_date: '2026-11-12', post_date: '2026-11-20', posts_generated: 2, gmv_generated: 68000000, cost_per_post: 1100000, gmv_per_post: 34000000, roi: 29.1 },
  { id: '3', creator_id: '3', creator_name: 'Fashionista Maya', campaign_id: '3', campaign_name: 'New Year Launch', product_name: 'Fashion Box', sku: 'FB-003', quantity: 2, unit_value: 1500000, shipping_cost: 150000, total_cogs: 3150000, shipping_status: 'shipped', received_date: null, post_date: null, posts_generated: 0, gmv_generated: 0, cost_per_post: 0, gmv_per_post: 0, roi: 0 },
  { id: '4', creator_id: '4', creator_name: 'Foodie Jakarta', campaign_id: '1', campaign_name: 'Holiday Campaign 2026', product_name: 'Food Pack', sku: 'FP-004', quantity: 1, unit_value: 800000, shipping_cost: 120000, total_cogs: 920000, shipping_status: 'delivered', received_date: '2026-11-08', post_date: '2026-11-10', posts_generated: 4, gmv_generated: 35000000, cost_per_post: 230000, gmv_per_post: 8750000, roi: 37.0 },
  { id: '5', creator_id: '5', creator_name: 'Travel Buddy', campaign_id: '2', campaign_name: 'New Year Launch', product_name: 'Travel Kit', sku: 'TK-005', quantity: 2, unit_value: 1200000, shipping_cost: 180000, total_cogs: 2580000, shipping_status: 'received', received_date: '2026-11-15', post_date: '2026-11-20', posts_generated: 3, gmv_generated: 28000000, cost_per_post: 860000, gmv_per_post: 9333333, roi: 9.9 },
];

const columns = [
  { accessorKey: 'creator_name', header: 'Creator', cell: ({ row }) => <div className="flex items-center gap-2"><span className="font-medium text-espresso">{row.original.creator_name}</span></div> },
  { accessorKey: 'campaign_name', header: 'Campaign', cell: ({ row }) => <span className="text-espresso">{row.original.campaign_name}</span> },
  { accessorKey: 'product_name', header: 'Product', cell: ({ row }) => <span className="text-espresso">{row.original.product_name}</span> },
  { accessorKey: 'shipping_status', header: 'Shipping', cell: ({ row }) => <Badge variant={row.original.shipping_status === 'delivered' ? 'success' : row.original.shipping_status === 'shipped' ? 'info' : row.original.shipping_status === 'received' ? 'warning' : 'danger'} size="sm">{row.original.shipping_status}</Badge> },
  { accessorKey: 'received_date', header: 'Received', cell: ({ row }) => <span className="text-espresso">{row.original.received_date ? formatDate(row.original.received_date) : 'N/A'}</span> },
  { accessorKey: 'post_date', header: 'Posted', cell: ({ row }) => <span className="text-espresso">{row.original.post_date ? formatDate(row.original.post_date) : 'N/A'}</span> },
  { accessorKey: 'posts_generated', header: 'Posts', cell: ({ row }) => <span className="text-center text-espresso">{row.original.posts_generated}</span> },
  { accessorKey: 'total_cogs', header: 'Total COGS', cell: ({ row }) => <span className="font-mono text-right text-espresso">{formatCurrency(row.original.total_cogs)}</span> },
  { accessorKey: 'gmv_generated', header: 'GMV Generated', cell: ({ row }) => <span className="font-mono text-right text-green-600">{formatCurrency(row.original.gmv_generated)}</span> },
  { accessorKey: 'cost_per_post', header: 'Cost/Post', cell: ({ row }) => <span className="font-mono text-right text-espresso">{formatCurrency(row.original.cost_per_post)}</span> },
  { accessorKey: 'gmv_per_post', header: 'GMV/Post', cell: ({ row }) => <span className="font-mono text-right text-green-600">{formatCurrency(row.original.gmv_per_post)}</span> },
  { accessorKey: 'roi', header: 'ROI %', cell: ({ row }) => <span className="font-bold text-right text-green-600">{row.original.roi}%</span> },
];

export function SampleEffectiveness() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const avgROI = mockSampleData.filter(s => s.roi > 0).reduce((sum, s) => sum + s.roi, 0) / mockSampleData.filter(s => s.roi > 0).length || 0;
  const receivedRate = mockSampleData.filter(s => s.shipping_status === 'delivered' || s.shipping_status === 'received').length / mockSampleData.length * 100;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Sample Effectiveness</h1>
          <p className="text-dust-grey/70 mt-1">COGS + shipping; posting/received cohort; cost/activated creator; cost/qualified content; productive/received cohort; attributed GMV/cost</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Total Samples</p><p className="text-2xl font-bold text-espresso">{mockSampleData.length}</p></Card>
        <Card variant="default" padding="md" className="border-l-4 border-l-blue-500"><p className="text-sm text-dust-grey/70">Total COGS</p><p className="text-2xl font-bold text-blue-600">{formatCurrency(mockSampleData.reduce((sum, s) => sum + s.total_cogs, 0))}</p></Card>
        <Card variant="default" padding="md" className="border-l-4 border-l-green-500"><p className="text-sm text-dust-grey/70">Total GMV</p><p className="text-2xl font-bold text-green-600">{formatCurrency(mockSampleData.reduce((sum, s) => sum + s.gmv_generated, 0))}</p></Card>
        <Card variant="default" padding="md" className="border-l-4 border-l-amber-500"><p className="text-sm text-dust-grey/70">Total Posts</p><p className="text-2xl font-bold text-amber-600">{mockSampleData.reduce((sum, s) => sum + s.posts_generated, 0)}</p></Card>
        <Card variant="default" padding="md" className="border-l-4 border-l-emerald-500"><p className="text-sm text-dust-grey/70">Avg ROI</p><p className="text-2xl font-bold text-emerald-600">{avgROI.toFixed(1)}%</p></Card>
        <Card variant="default" padding="md" className="border-l-4 border-l-purple-500"><p className="text-sm text-dust-grey/70">Received Rate</p><p className="text-2xl font-bold text-purple-600">{receivedRate.toFixed(1)}%</p></Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" /><Input placeholder="Search samples..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
          <div className="flex flex-wrap gap-3">
            <Select placeholder="All Status" options={[{value:'',label:'All Status'},{value:'delivered',label:'Delivered'},{value:'shipped',label:'Shipped'},{value:'received',label:'Received'},{value:'pending',label:'Pending'},{value:'cancelled',label:'Cancelled'}]} value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)} className="w-36" />
            <Button variant="outline" icon={<FilterIcon size={18} />} onClick={() => { setSearch(''); setStatusFilter(''); }} title="Reset">Reset</Button>
          </div>
        </div>
      </Card>

      <Card variant="default" padding="none">
        <DataTable columns={columns} data={mockSampleData.filter(s => {
          const matchesSearch = s.creator_name.toLowerCase().includes(search.toLowerCase()) || s.campaign_name.toLowerCase().includes(search.toLowerCase());
          const matchesStatus = !statusFilter || s.shipping_status === statusFilter;
          return matchesSearch && matchesStatus;
        })} emptyMessage="No samples found" />
      </Card>
    </div>
  );
}