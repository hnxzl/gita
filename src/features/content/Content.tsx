import { confirmDialog, toast } from '@/lib/alerts';
import { useState, useMemo } from 'react';
import { useCampaign } from '@/features/campaigns/Context';
import { PlusIcon, SearchIcon, FilterIcon, EditIcon, TrashIcon, EyeIcon, MoreVerticalIcon, DollarSignIcon, BarChartIcon } from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { DatePicker } from '@/components/ui/DatePicker';
import { CreatorMentionSelect } from '@/components/ui/MentionSelect';
import { registeredPicSelectOptions } from '@/lib/masterOptions';
import {
  Select,
} from '@/components/ui/Select';
import { Badge } from '@/components/ui/Label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import {
  DataTable,
} from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/DropdownMenu';
import {
  formatDateTime,
  formatCurrency,
} from '@/lib/utils';
import { type ContentItem, ContentType, QualifiedStatus, ContentStatus } from '@/types';

const mockContent = [
  { id: '1', creator_id: '1', campaign_id: '1', pic_id: 'pic-1', content_type: 'video' as ContentType, content_url: 'https://tiktok.com/@beautyqueen/video/123', posted_at: '2026-06-10T14:30:00Z', qualified_status: 'qualified' as QualifiedStatus, status: 'posted' as ContentStatus, notes: 'High engagement', views: 150000, likes: 12000, comments: 800, shares: 2500, saves: 1200, clicks: 3500, reach: 200000, allocated_cost: 50000000, cost_per_view: 333.33, cost_per_engagement: 2500.00, created_at: '2026-06-10T14:30:00Z', updated_at: '2026-06-10T14:30:00Z' },
  { id: '2', creator_id: '2', campaign_id: '1', pic_id: 'pic-2', content_type: 'reel' as ContentType, content_url: 'https://instagram.com/reel/abc', posted_at: '2026-06-11T10:00:00Z', qualified_status: 'qualified' as QualifiedStatus, status: 'posted' as ContentStatus, notes: '', views: 80000, likes: 6500, comments: 450, shares: 1200, saves: 800, clicks: 2000, reach: 100000, allocated_cost: 30000000, cost_per_view: 375.00, cost_per_engagement: 2727.27, created_at: '2026-06-11T10:00:00Z', updated_at: '2026-06-11T10:00:00Z' },
  { id: '3', creator_id: '3', campaign_id: '2', pic_id: 'pic-1', content_type: 'live' as ContentType, content_url: 'https://tiktok.com/@fashionista/live/456', posted_at: null, qualified_status: 'pending' as QualifiedStatus, status: 'scheduled' as ContentStatus, notes: 'Scheduled for Jun 15', views: 0, likes: 0, comments: 0, shares: 0, saves: 0, clicks: 0, reach: 0, allocated_cost: 0, cost_per_view: null, cost_per_engagement: null, created_at: '2026-06-08T10:00:00Z', updated_at: '2026-06-08T10:00:00Z' },
  { id: '4', creator_id: '1', campaign_id: '1', pic_id: 'pic-1', content_type: 'video' as ContentType, content_url: 'https://tiktok.com/@beautyqueen/video/789', posted_at: '2026-06-05T18:00:00Z', qualified_status: 'not_qualified' as QualifiedStatus, status: 'posted' as ContentStatus, notes: 'Below minimum views', views: 25000, likes: 1500, comments: 100, shares: 200, saves: 100, clicks: 500, reach: 35000, allocated_cost: 20000000, cost_per_view: 800.00, cost_per_engagement: 10526.32, created_at: '2026-06-05T18:00:00Z', updated_at: '2026-06-05T18:00:00Z' },
];

const typeOptions = ['video', 'live', 'post', 'story', 'reel', 'short'].map(t => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }));
const qualifiedOptions = ['qualified', 'not_qualified', 'pending', 'disputed'].map(q => ({ value: q, label: q.charAt(0).toUpperCase() + q.slice(1).replace('_', ' ') }));
const statusOptions = ['draft', 'scheduled', 'posted', 'archived'].map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }));

function getStatusVariant(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  const variants = { active: 'success', completed: 'success', approved: 'success', paid: 'success', in_progress: 'info', submitted: 'warning', pending: 'warning', planned: 'warning', scheduled: 'info', draft: 'warning', overdue: 'danger', cancelled: 'danger', rejected: 'danger', not_qualified: 'danger', finance_pending: 'warning', shipped: 'info', received: 'success', ordered: 'warning', unmapped: 'neutral', ambiguous: 'warning', not_calculable: 'neutral' };
  return variants[status] || 'neutral';
}

function getQualifiedVariant(status: string): 'success' | 'danger' | 'warning' | 'info' {
  const variants = { qualified: 'success', not_qualified: 'danger', pending: 'warning', disputed: 'info' };
  return variants[status] || 'warning';
}

function getCPVVariant(cpv: number | null): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  if (cpv === null) return 'neutral';
  if (cpv < 200) return 'success';
  if (cpv < 500) return 'warning';
  return 'danger';
}

function getCPEVariant(cpe: number | null): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  if (cpe === null) return 'neutral';
  if (cpe < 3000) return 'success';
  if (cpe < 5000) return 'warning';
  return 'danger';
}

function formatNumber(num: number | null): string {
  if (num === null || num === undefined) return '-';
  return num.toLocaleString();
}

function formatCPV(cpv: number | null): string {
  if (cpv === null || cpv === undefined) return '-';
  return formatCurrency(cpv);
}

function formatCPE(cpe: number | null): string {
  if (cpe === null || cpe === undefined) return '-';
  return formatCurrency(cpe);
}

export function Content() {
  const { currentCampaignId, isInCampaign } = useCampaign();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [qualifiedFilter, setQualifiedFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContent, setEditingContent] = useState<ContentItem | null>(null);
  const [viewingContent, setViewingContent] = useState<ContentItem | null>(null);

  const viewContent = (c: ContentItem) => { setViewingContent(c); setIsModalOpen(true); };
  const editContent = (c: ContentItem) => { setEditingContent(c); setIsModalOpen(true); };
  const deleteContent = async (id: string) => {
    if (await confirmDialog({ title: 'Delete this content?', icon: 'warning', confirmButtonText: 'Delete' })) {
      toast.info(`Delete: (${id})`);
    }
  };

  const filteredContent = useMemo(() => mockContent.filter(c => {
    const matchesSearch = c.content_url.toLowerCase().includes(search.toLowerCase()) || c.creator_id.toLowerCase().includes(search.toLowerCase());
    const matchesType = !typeFilter || c.content_type === typeFilter;
    const matchesQualified = !qualifiedFilter || c.qualified_status === qualifiedFilter;
    const matchesCampaign = !currentCampaignId || c.campaign_id === currentCampaignId;
    return matchesSearch && matchesType && matchesQualified && matchesCampaign;
  }), [search, typeFilter, qualifiedFilter, currentCampaignId]);

  const saveButtonText = editingContent ? 'Save Changes' : 'Create Content';

  const modalFooter = [
    <Button key="cancel" variant="ghost" onClick={() => { setIsModalOpen(false); setEditingContent(null); setViewingContent(null); }}>Cancel</Button>,
    (editingContent || !viewingContent) && <Button key="save" onClick={() => { setIsModalOpen(false); setEditingContent(null); }}>{saveButtonText}</Button>,
  ];

  const columns = [
    { accessorKey: 'content_type', header: 'Type', cell: ({ row }) => <Badge variant="info" size="sm">{row.original.content_type}</Badge> },
    { accessorKey: 'creator_id', header: 'Creator', cell: ({ row }) => <span className="font-medium text-espresso">@{row.original.creator_id}</span> },
    { accessorKey: 'campaign_id', header: 'Campaign', cell: ({ row }) => <span className="text-espresso">{row.original.campaign_id || '-'}</span> },
    { accessorKey: 'content_url', header: 'URL', cell: ({ row }) => <a href={row.original.content_url} target="_blank" rel="noopener noreferrer" className="text-espresso hover:underline text-sm truncate block max-w-xs">{row.original.content_url}</a> },
    { accessorKey: 'posted_at', header: 'Posted', cell: ({ row }) => <span className="text-espresso">{row.original.posted_at ? formatDateTime(row.original.posted_at) : 'Not posted'}</span> },
    { accessorKey: 'views', header: 'Views', cell: ({ row }) => <span className="font-mono text-espresso">{formatNumber(row.original.views)}</span> },
    { accessorKey: 'engagements', header: 'Engagements', cell: ({ row }) => <span className="font-mono text-espresso">{formatNumber((row.original.likes || 0) + (row.original.comments || 0) + (row.original.shares || 0))}</span> },
    { accessorKey: 'cost_per_view', header: 'CPV', cell: ({ row }) => <Badge variant={getCPVVariant(row.original.cost_per_view)} size="sm">{formatCPV(row.original.cost_per_view)}</Badge> },
    { accessorKey: 'cost_per_engagement', header: 'CPE', cell: ({ row }) => <Badge variant={getCPEVariant(row.original.cost_per_engagement)} size="sm">{formatCPE(row.original.cost_per_engagement)}</Badge> },
    { accessorKey: 'qualified_status', header: 'Qualified', cell: ({ row }) => <Badge variant={getQualifiedVariant(row.original.qualified_status)} size="sm">{row.original.qualified_status.replace('_', ' ')}</Badge> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={getStatusVariant(row.original.status)} size="sm">{row.original.status}</Badge> },
    { id: 'actions', header: 'Actions', cell: ({ row }) => (<DropdownMenu trigger={<Button variant="ghost" size="sm" className="h-8 w-8 p-0"><MoreVerticalIcon size={18} /></Button>} align="right"><DropdownMenuItem icon={<EyeIcon size={14} />} onClick={() => viewContent(row.original)}>View</DropdownMenuItem><DropdownMenuItem icon={<EditIcon size={14} />} onClick={() => editContent(row.original)}>Edit</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem icon={<TrashIcon size={14} />} danger onClick={() => deleteContent(row.original.id)}>Delete</DropdownMenuItem></DropdownMenu>) },
  ];

  // Calculate summary stats
  const totalViews = filteredContent.reduce((sum, c) => sum + (c.views || 0), 0);
  const totalEngagements = filteredContent.reduce((sum, c) => sum + (c.likes || 0) + (c.comments || 0) + (c.shares || 0), 0);
  const totalCost = filteredContent.reduce((sum, c) => sum + (c.allocated_cost || 0), 0);
  const avgCPV = totalViews > 0 ? totalCost / totalViews : 0;
  const avgCPE = totalEngagements > 0 ? totalCost / totalEngagements : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Content</h1>
          <p className="text-dust-grey/70 mt-1">Monitor creator content, qualifications &amp; cost efficiency</p>
        </div>
        <Button onClick={() => { setEditingContent(null); setIsModalOpen(true); }} icon={<PlusIcon size={18} />}>Add Content</Button>
      </div>

      {/* CPV/CPE Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-[#FCFBF9] border border-dust-grey/20">
          <CardContent className="p-4">
            <p className="text-sm text-dust-grey/60">Total Views</p>
            <p className="text-2xl font-bold text-espresso mt-1">{formatNumber(totalViews)}</p>
          </CardContent>
        </Card>
        <Card className="bg-[#FCFBF9] border border-dust-grey/20">
          <CardContent className="p-4">
            <p className="text-sm text-dust-grey/60">Total Engagements</p>
            <p className="text-2xl font-bold text-espresso mt-1">{formatNumber(totalEngagements)}</p>
          </CardContent>
        </Card>
        <Card className="bg-[#FCFBF9] border border-dust-grey/20">
          <CardContent className="p-4">
            <p className="text-sm text-dust-grey/60">Avg CPV</p>
            <p className="text-2xl font-bold text-espresso mt-1">{formatCPV(avgCPV)}</p>
          </CardContent>
        </Card>
        <Card className="bg-[#FCFBF9] border border-dust-grey/20">
          <CardContent className="p-4">
            <p className="text-sm text-dust-grey/60">Avg CPE</p>
            <p className="text-2xl font-bold text-espresso mt-1">{formatCPE(avgCPE)}</p>
          </CardContent>
        </Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" /><Input placeholder="Search content..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
          <div className="flex flex-wrap gap-3">
            <Select placeholder="All Types" options={[{value:'',label:'All Types'},...typeOptions]} value={typeFilter} onChange={(e)=>setTypeFilter(e.target.value)} className="w-40" />
            <Select placeholder="All Qualified" options={[{value:'',label:'All Qualified'},...qualifiedOptions]} value={qualifiedFilter} onChange={(e)=>setQualifiedFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={18} />} onClick={() => { setSearch(''); setTypeFilter(''); setQualifiedFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <Card variant="default" padding="none">
        <DataTable columns={columns} data={filteredContent} onRowClick={viewContent} emptyMessage="No content found" />
      </Card>

      <Modal isOpen={isModalOpen} onClose={()=>{setIsModalOpen(false);setEditingContent(null);setViewingContent(null);}} title={editingContent?'Edit Content':viewingContent?'Content Details':'Add Content'} size="lg" footer={modalFooter}>
        {viewingContent && !editingContent ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Badge variant="info">{viewingContent.content_type}</Badge>
              <Badge variant={getQualifiedVariant(viewingContent.qualified_status)}>{viewingContent.qualified_status.replace('_',' ')}</Badge>
              <Badge variant={getStatusVariant(viewingContent.status)}>{viewingContent.status}</Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-espresso">Content Info</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><p className="text-dust-grey/70">Creator</p><p className="font-medium text-espresso">@{viewingContent.creator_id}</p></div>
                  <div><p className="text-dust-grey/70">Campaign</p><p className="font-medium text-espresso">{viewingContent.campaign_id || '-'}</p></div>
                  <div><p className="text-dust-grey/70">PIC</p><p className="font-medium text-espresso">{viewingContent.pic_id || '-'}</p></div>
                  <div><p className="text-dust-grey/70">Posted</p><p className="font-medium text-espresso">{viewingContent.posted_at ? formatDateTime(viewingContent.posted_at) : 'Not posted'}</p></div>
                  <div><p className="text-dust-grey/70">Content Type</p><p className="font-medium text-espresso">{viewingContent.content_type}</p></div>
                  <div><p className="text-dust-grey/70">Qualified Status</p><p className="font-medium text-espresso">{viewingContent.qualified_status.replace('_', ' ')}</p></div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold text-espresso">Performance Metrics</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-[#FCFBF9] rounded-lg">
                    <p className="text-sm text-dust-grey/60">Views</p>
                    <p className="text-xl font-bold text-espresso">{formatNumber(viewingContent.views)}</p>
                  </div>
                  <div className="p-3 bg-[#FCFBF9] rounded-lg">
                    <p className="text-sm text-dust-grey/60">Engagements</p>
                    <p className="text-xl font-bold text-espresso">{formatNumber((viewingContent.likes || 0) + (viewingContent.comments || 0) + (viewingContent.shares || 0))}</p>
                  </div>
                  <div className="p-3 bg-[#FCFBF9] rounded-lg">
                    <p className="text-sm text-dust-grey/60">Reach</p>
                    <p className="text-xl font-bold text-espresso">{formatNumber(viewingContent.reach)}</p>
                  </div>
                  <div className="p-3 bg-[#FCFBF9] rounded-lg">
                    <p className="text-sm text-dust-grey/60">Allocated Cost</p>
                    <p className="text-xl font-bold text-espresso">{formatCurrency(viewingContent.allocated_cost)}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="p-3 bg-[#FCFBF9] rounded-lg border-l-4 border-l-espresso">
                    <p className="text-sm text-dust-grey/60">CPV</p>
                    <p className="text-xl font-bold text-espresso">{formatCPV(viewingContent.cost_per_view)}</p>
                  </div>
                  <div className="p-3 bg-[#FCFBF9] rounded-lg border-l-4 border-l-green-500">
                    <p className="text-sm text-dust-grey/60">CPE</p>
                    <p className="text-xl font-bold text-espresso">{formatCPE(viewingContent.cost_per_engagement)}</p>
                  </div>
                </div>
              </div>
            </div>

            <div><p className="text-sm text-dust-grey/70">URL</p><a href={viewingContent.content_url} target="_blank" rel="noopener noreferrer" className="text-espresso hover:underline break-all">{viewingContent.content_url}</a></div>
            {viewingContent.notes && <div><p className="text-sm text-dust-grey/70">Notes</p><p className="font-medium text-espresso">{viewingContent.notes}</p></div>}
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(e)=>e.preventDefault()}>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Content Type" options={typeOptions} placeholder="Select type" required />
              <Select label="Status" options={statusOptions} placeholder="Select status" required />
            </div>
            <CreatorMentionSelect label="Creator (@username)" required />
            <Input label="Campaign ID" placeholder="Campaign ID" />
            <Input label="Content URL" placeholder="https://..." required />
            <DatePicker label="Posted At" />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Views" type="number" placeholder="150000" />
              <Input label="Reach" type="number" placeholder="200000" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Input label="Likes" type="number" placeholder="12000" />
              <Input label="Comments" type="number" placeholder="800" />
              <Input label="Shares" type="number" placeholder="2500" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Input label="Saves" type="number" placeholder="1200" />
              <Input label="Clicks" type="number" placeholder="3500" />
              <Input label="Allocated Cost" type="number" placeholder="50000000" />
            </div>
            <Select label="Qualified Status" options={qualifiedOptions} placeholder="Select status" required />
            <Select label="PIC" options={registeredPicSelectOptions} placeholder="Pilih PIC terdaftar" />
            <div>
              <label className="block text-sm font-medium text-espresso mb-1.5">Notes</label>
              <textarea className="w-full px-3 py-2 border border-dust-grey/40 rounded-lg text-sm min-h-[80px] focus:outline-none focus:ring-2 focus:ring-espresso" placeholder="Additional notes..." />
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}