import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PlusIcon,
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
  formatNumber,
} from '@/lib/utils';

const mockContent = [
  { id: '1', creator_id: '1', creator_name: 'Sarah Beauty', campaign_id: '1', campaign_name: 'Holiday Campaign 2026', content_type: 'video', hook: 'storytelling', duration_sec: 60, product: 'Holiday Bundle', cta: 'Shop Now', ai_reviewed: true, organic: true, views: 52000, engagement_rate: 4.2, ctr: 2.1, gmv: 85000000 },
  { id: '2', creator_id: '3', creator_name: 'Fashionista Maya', campaign_id: '2', campaign_name: 'New Year Launch', content_type: 'reel', hook: 'ASMR', duration_sec: 30, product: 'Fashion Box', cta: 'Swipe Up', ai_reviewed: true, organic: false, views: 750000, engagement_rate: 3.5, ctr: 1.8, gmv: 185000000 },
  { id: '3', creator_id: '4', creator_name: 'Foodie Jakarta', campaign_id: '1', campaign_name: 'Holiday Campaign 2026', content_type: 'reel', hook: 'review', duration_sec: 45, product: 'Food Pack', cta: 'Order Now', ai_reviewed: false, organic: true, views: 45000, engagement_rate: 6.1, ctr: 2.8, gmv: 35000000 },
  { id: '4', creator_id: '5', creator_name: 'Travel Buddy', campaign_id: '2', campaign_name: 'New Year Launch', content_type: 'video', hook: 'storytelling', duration_sec: 90, product: 'Travel Kit', cta: 'Book Now', ai_reviewed: true, organic: true, views: 28000, engagement_rate: 7.2, ctr: 2.5, gmv: 28000000 },
  { id: '5', creator_id: '6', creator_name: 'Finance Girl', campaign_id: '2', campaign_name: 'New Year Launch', content_type: 'short', hook: 'storytelling', duration_sec: 45, product: 'Finance Course', cta: 'Learn More', ai_reviewed: false, organic: false, views: 18000, engagement_rate: 8.5, ctr: 3.2, gmv: 12000000 },
];

const columns = [
  { accessorKey: 'creator_name', header: 'Creator', cell: ({ row }) => <div className="flex items-center gap-2"><span className="font-medium text-espresso">{row.original.creator_name}</span></div> },
  { accessorKey: 'campaign_name', header: 'Campaign', cell: ({ row }) => <span className="text-espresso">{row.original.campaign_name}</span> },
  { accessorKey: 'content_type', header: 'Type', cell: ({ row }) => <Badge variant="info" size="sm">{row.original.content_type}</Badge> },
  { accessorKey: 'hook', header: 'Hook', cell: ({ row }) => <Badge variant="neutral" size="sm">{row.original.hook}</Badge> },
  { accessorKey: 'duration_sec', header: 'Duration', cell: ({ row }) => <span className="text-center text-espresso">{row.original.duration_sec}s</span> },
  { accessorKey: 'product', header: 'Product', cell: ({ row }) => <span className="text-espresso">{row.original.product}</span> },
  { accessorKey: 'cta', header: 'CTA', cell: ({ row }) => <Badge variant="neutral" size="sm">{row.original.cta}</Badge> },
  { accessorKey: 'ai_reviewed', header: 'AI Review', cell: ({ row }) => <Badge variant={row.original.ai_reviewed ? 'success' : 'warning'} size="sm">{row.original.ai_reviewed ? 'Reviewed' : 'Pending'}</Badge> },
  { accessorKey: 'organic', header: 'Organic', cell: ({ row }) => <Badge variant={row.original.organic ? 'success' : 'info'} size="sm">{row.original.organic ? 'Organic' : 'Boosted'}</Badge> },
  { accessorKey: 'views', header: 'Views', cell: ({ row }) => <span className="font-mono text-right text-espresso">{formatNumber(row.original.views)}</span> },
  { accessorKey: 'engagement_rate', header: 'ER %', cell: ({ row }) => <span className="font-mono text-right text-espresso">{row.original.engagement_rate}%</span> },
  { accessorKey: 'ctr', header: 'CTR %', cell: ({ row }) => <span className="font-mono text-right text-espresso">{row.original.ctr}%</span> },
  { accessorKey: 'gmv', header: 'GMV', cell: ({ row }) => <span className="font-mono text-right text-green-600">{formatCurrency(row.original.gmv)}</span> },
];

export function ContentIntelligence() {
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const [contentTypeFilter, setContentTypeFilter] = useState('');
  const [hookFilter, setHookFilter] = useState('');
  const [organicFilter, setOrganicFilter] = useState('');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Content Intelligence</h1>
          <p className="text-dust-grey/70 mt-1">Tag hook, format, duration, product, CTA, ASMR, review, storytelling, AI review, organic/paid; compare comparable cohorts</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" icon={<PlusIcon size={18} />} onClick={() => navigate('/imports')}>Import Content</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Total Content</p><p className="text-2xl font-bold text-espresso">{mockContent.length}</p></Card>
        <Card variant="default" padding="md" className="border-l-4 border-l-blue-500"><p className="text-sm text-dust-grey/70">Total Views</p><p className="text-2xl font-bold text-blue-600">{formatNumber(mockContent.reduce((sum, c) => sum + c.views, 0))}</p></Card>
        <Card variant="default" padding="md" className="border-l-4 border-l-green-500"><p className="text-sm text-dust-grey/70">Total GMV</p><p className="text-2xl font-bold text-green-600">{formatCurrency(mockContent.reduce((sum, c) => sum + c.gmv, 0))}</p></Card>
        <Card variant="default" padding="md" className="border-l-4 border-l-amber-500"><p className="text-sm text-dust-grey/70">Avg ER</p><p className="text-2xl font-bold text-amber-600">{mockContent.reduce((sum, c) => sum + c.engagement_rate, 0) / mockContent.length || 0}%</p></Card>
        <Card variant="default" padding="md" className="border-l-4 border-l-purple-500"><p className="text-sm text-dust-grey/70">Avg CTR</p><p className="text-2xl font-bold text-purple-600">{mockContent.reduce((sum, c) => sum + c.ctr, 0) / mockContent.length || 0}%</p></Card>
        <Card variant="default" padding="md" className="border-l-4 border-l-emerald-500"><p className="text-sm text-dust-grey/70">AI Reviewed</p><p className="text-2xl font-bold text-emerald-600">{mockContent.filter(c => c.ai_reviewed).length / mockContent.length * 100}%</p></Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" /><Input placeholder="Search content..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
          <div className="flex flex-wrap gap-3">
            <Select placeholder="All Types" options={[{value:'',label:'All Types'},{value:'video',label:'Video'},{value:'reel',label:'Reel'},{value:'short',label:'Short'},{value:'story',label:'Story'},{value:'live',label:'Live'},{value:'post',label:'Post'}]} value={contentTypeFilter} onChange={(e)=>setContentTypeFilter(e.target.value)} className="w-36" />
            <Select placeholder="All Hooks" options={[{value:'',label:'All Hooks'},{value:'storytelling',label:'Storytelling'},{value:'ASMR',label:'ASMR'},{value:'review',label:'Review'},{value:'tutorial',label:'Tutorial'},{value:'unboxing',label:'Unboxing'},{value:'challenge',label:'Challenge'},{value:'educational',label:'Educational'}]} value={hookFilter} onChange={(e)=>setHookFilter(e.target.value)} className="w-36" />
            <Select placeholder="Organic/Paid" options={[{value:'',label:'All'},{value:'true',label:'Organic'},{value:'false',label:'Paid'}]} value={organicFilter} onChange={(e)=>setOrganicFilter(e.target.value)} className="w-36" />
            <Button variant="outline" icon={<FilterIcon size={18} />} onClick={() => { setSearch(''); setContentTypeFilter(''); setHookFilter(''); setOrganicFilter(''); }} title="Reset">Reset</Button>
          </div>
        </div>
      </Card>

      <Card variant="default" padding="none">
        <DataTable columns={columns} data={mockContent.filter(c => {
          const matchesSearch = c.creator_name.toLowerCase().includes(search.toLowerCase()) || c.campaign_name.toLowerCase().includes(search.toLowerCase());
          const matchesType = !contentTypeFilter || c.content_type === contentTypeFilter;
          const matchesHook = !hookFilter || c.hook === hookFilter;
          const matchesOrganic = !organicFilter || c.organic === (organicFilter === 'true');
          return matchesSearch && matchesType && matchesHook && matchesOrganic;
        })} emptyMessage="No content found" />
      </Card>
    </div>
  );
}