import { confirmDialog, toast } from '@/lib/alerts';
import { useState, useMemo } from 'react';
import {
  PlusIcon,
  SearchIcon,
  FilterIcon,
  EditIcon,
  TrashIcon,
  EyeIcon,
  MoreVerticalIcon,
} from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  Select,
} from '@/components/ui/Select';
import { Badge } from '@/components/ui/Label';
import { Card } from '@/components/ui/Card';
import {
  DataTable,
} from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/DropdownMenu';
import {
  formatNumber,
} from '@/lib/utils';
import { type Creator, Platform, Lifecycle, CollaborationStatus } from '@/types';

const mockCreators = [
  { id: '1', legacy_affiliate_id: 'AF-001', platform: 'tiktok' as Platform, external_creator_id: 'TT-12345', username: 'beautyqueen', username_normalized: 'beautyqueen', display_name: 'Beauty Queen', profile_url: 'https://tiktok.com/@beautyqueen', whatsapp: '+628123456789', pic_id: 'pic-1', source: 'manual', tier: 'gold', niche: 'beauty', city: 'Jakarta', lifecycle: 'active' as Lifecycle, collaboration_status: 'active' as CollaborationStatus, notes: '', archived_at: null, created_at: '2025-01-15T10:00:00Z', updated_at: '2026-06-10T14:30:00Z' },
  { id: '2', legacy_affiliate_id: 'AF-002', platform: 'instagram' as Platform, external_creator_id: 'IG-67890', username: 'techguru', username_normalized: 'techguru', display_name: 'Tech Guru', profile_url: 'https://instagram.com/techguru', whatsapp: '+628123456790', pic_id: 'pic-2', source: 'manual', tier: 'silver', niche: 'tech', city: 'Bandung', lifecycle: 'active' as Lifecycle, collaboration_status: 'active' as CollaborationStatus, notes: '', archived_at: null, created_at: '2025-02-20T10:00:00Z', updated_at: '2026-06-11T10:00:00Z' },
  { id: '3', legacy_affiliate_id: 'AF-003', platform: 'tiktok' as Platform, external_creator_id: 'TT-54321', username: 'fashionista', username_normalized: 'fashionista', display_name: 'Fashionista', profile_url: 'https://tiktok.com/@fashionista', whatsapp: '+628123456791', pic_id: 'pic-1', source: 'manual', tier: 'platinum', niche: 'fashion', city: 'Surabaya', lifecycle: 'active' as Lifecycle, collaboration_status: 'active' as CollaborationStatus, notes: '', archived_at: null, created_at: '2024-11-01T10:00:00Z', updated_at: '2026-06-09T18:00:00Z' },
  { id: '4', legacy_affiliate_id: 'AF-004', platform: 'shopee' as Platform, external_creator_id: 'SP-98765', username: 'gamerpro', username_normalized: 'gamerpro', display_name: 'Gamer Pro', profile_url: 'https://shopee.co.id/gamerpro', whatsapp: '+628123456792', pic_id: 'pic-3', source: 'manual', tier: 'bronze', niche: 'gaming', city: 'Medan', lifecycle: 'inactive' as Lifecycle, collaboration_status: 'ended' as CollaborationStatus, notes: '', archived_at: null, created_at: '2025-05-10T10:00:00Z', updated_at: '2026-03-15T10:00:00Z' },
  { id: '5', legacy_affiliate_id: 'AF-005', platform: 'instagram' as Platform, external_creator_id: 'IG-13579', username: 'lifestyle', username_normalized: 'lifestyle', display_name: 'Lifestyle', profile_url: 'https://instagram.com/lifestyle', whatsapp: '+628123456793', pic_id: 'pic-2', source: 'manual', tier: 'silver', niche: 'lifestyle', city: 'Jakarta', lifecycle: 'active' as Lifecycle, collaboration_status: 'active' as CollaborationStatus, notes: '', archived_at: null, created_at: '2025-03-01T10:00:00Z', updated_at: '2026-06-08T15:00:00Z' },
];

const platformOptions = ['tiktok', 'shopee', 'instagram', 'other'].map(p => ({ value: p, label: p.charAt(0).toUpperCase() + p.slice(1) }));
const lifecycleOptions = ['active', 'inactive', 'churned', 'onboarding'].map(l => ({ value: l, label: l.charAt(0).toUpperCase() + l.slice(1) }));
const collabOptions = ['active', 'paused', 'ended', 'pending'].map(c => ({ value: c, label: c.charAt(0).toUpperCase() + c.slice(1) }));
const tierOptions = ['bronze', 'silver', 'gold', 'platinum'].map(t => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }));

function getStatusVariant(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  const variants = { active: 'success', completed: 'success', approved: 'success', paid: 'success', in_progress: 'info', submitted: 'warning', pending: 'warning', planned: 'warning', scheduled: 'info', draft: 'warning', overdue: 'danger', cancelled: 'danger', rejected: 'danger', not_qualified: 'danger', finance_pending: 'warning', shipped: 'info', received: 'success', ordered: 'warning', unmapped: 'neutral', ambiguous: 'warning', not_calculable: 'neutral' };
  return variants[status] || 'neutral';
}

export function Creators() {
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('');
  const [lifecycleFilter, setLifecycleFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCreator, setEditingCreator] = useState<Creator | null>(null);
  const [viewingCreator, setViewingCreator] = useState<Creator | null>(null);

  const viewCreator = (c: Creator) => { setViewingCreator(c); setIsModalOpen(true); };
  const editCreator = (c: Creator) => { setEditingCreator(c); setIsModalOpen(true); };
  const deleteCreator = async (id: string) => {
    if (await confirmDialog({ title: 'Delete this creator?', icon: 'warning', confirmButtonText: 'Delete' })) {
      toast.info(`Delete: (${id})`);
    }
  };

  const filteredCreators = useMemo(() => mockCreators.filter(c => {
    const matchesSearch = c.username.toLowerCase().includes(search.toLowerCase()) || c.display_name?.toLowerCase().includes(search.toLowerCase());
    const matchesPlatform = !platformFilter || c.platform === platformFilter;
    const matchesLifecycle = !lifecycleFilter || c.lifecycle === lifecycleFilter;
    return matchesSearch && matchesPlatform && matchesLifecycle;
  }), [search, platformFilter, lifecycleFilter]);

  const saveButtonText = editingCreator ? 'Save Changes' : 'Create Creator';

  const modalFooter = [
    <Button key="cancel" variant="ghost" onClick={() => { setIsModalOpen(false); setEditingCreator(null); setViewingCreator(null); }}>Cancel</Button>,
    (editingCreator || !viewingCreator) && <Button key="save" onClick={() => { setIsModalOpen(false); setEditingCreator(null); }}>{saveButtonText}</Button>,
  ];

  const columns = [
    { accessorKey: 'username', header: 'Username', cell: ({ row }) => <div className="flex items-center gap-2"><span className="font-medium text-espresso">@{row.original.username}</span><Badge variant="info" size="sm">{row.original.platform}</Badge></div> },
    { accessorKey: 'display_name', header: 'Display Name', cell: ({ row }) => <span className="text-espresso">{row.original.display_name}</span> },
    { accessorKey: 'tier', header: 'Tier', cell: ({ row }) => { const tierColors = { bronze: 'neutral', silver: 'info', gold: 'warning', platinum: 'success' }; return <Badge variant={tierColors[row.original.tier] || 'neutral'} size="sm">{row.original.tier}</Badge>; } },
    { accessorKey: 'lifecycle', header: 'Lifecycle', cell: ({ row }) => { const variants = { active: 'success', inactive: 'warning', churned: 'danger', onboarding: 'info' }; return <Badge variant={variants[row.original.lifecycle] || 'neutral'} size="sm">{row.original.lifecycle}</Badge>; } },
    { accessorKey: 'collaboration_status', header: 'Collab', cell: ({ row }) => <Badge variant="info" size="sm">{row.original.collaboration_status}</Badge> },
    { accessorKey: 'total_gmv', header: 'Total GMV', cell: ({ row }) => <span className="font-mono text-right w-full inline-block text-espresso">{formatNumber(row.original.total_gmv || 0)}</span> },
    { accessorKey: 'total_orders', header: 'Orders', cell: ({ row }) => <span className="text-right text-espresso">{formatNumber(row.original.total_orders || 0)}</span> },
    { accessorKey: 'total_content', header: 'Content', cell: ({ row }) => <span className="text-right text-espresso">{formatNumber(row.original.total_content || 0)}</span> },
    { id: 'actions', header: 'Actions', cell: ({ row }) => (<DropdownMenu trigger={<Button variant="ghost" size="sm" className="h-8 w-8 p-0"><MoreVerticalIcon size={18} /></Button>} align="right"><DropdownMenuItem icon={<EyeIcon size={14} />} onClick={() => viewCreator(row.original)}>View</DropdownMenuItem><DropdownMenuItem icon={<EditIcon size={14} />} onClick={() => editCreator(row.original)}>Edit</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem icon={<TrashIcon size={14} />} danger onClick={() => deleteCreator(row.original.id)}>Delete</DropdownMenuItem></DropdownMenu>) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Creators</h1>
          <p className="text-dust-grey/70 mt-1">Manage creator profiles and partnerships</p>
        </div>
        <Button onClick={() => { setEditingCreator(null); setIsModalOpen(true); }} icon={<PlusIcon size={18} />}>Add Creator</Button>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" /><Input placeholder="Search creators..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
          <div className="flex flex-wrap gap-3">
            <Select placeholder="All Platforms" options={[{value:'',label:'All Platforms'},...platformOptions]} value={platformFilter} onChange={(e)=>setPlatformFilter(e.target.value)} className="w-40" />
            <Select placeholder="All Lifecycle" options={[{value:'',label:'All Lifecycle'},...lifecycleOptions]} value={lifecycleFilter} onChange={(e)=>setLifecycleFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={18} />}>Filters</Button>
          </div>
        </div>
      </Card>

      <Card variant="default" padding="none">
        <DataTable columns={columns} data={filteredCreators} onRowClick={viewCreator} emptyMessage="No creators found" />
      </Card>

      <Modal isOpen={isModalOpen} onClose={()=>{setIsModalOpen(false);setEditingCreator(null);setViewingCreator(null);}} title={editingCreator?'Edit Creator':viewingCreator?'Creator Details':'Add Creator'} size="lg" footer={modalFooter}>
        {viewingCreator && !editingCreator ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Badge variant="info">{viewingCreator.platform}</Badge>
              <Badge variant="warning">{viewingCreator.tier}</Badge>
              <Badge variant={getStatusVariant(viewingCreator.lifecycle)}>{viewingCreator.lifecycle}</Badge>
              <Badge variant="info">{viewingCreator.collaboration_status}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-dust-grey/70">Affiliate ID</p><p className="font-medium text-espresso">{viewingCreator.legacy_affiliate_id}</p></div>
              <div><p className="text-dust-grey/70">External ID</p><p className="font-medium text-espresso">{viewingCreator.external_creator_id}</p></div>
              <div><p className="text-dust-grey/70">Display Name</p><p className="font-medium text-espresso">{viewingCreator.display_name}</p></div>
              <div><p className="text-dust-grey/70">WhatsApp</p><p className="font-medium text-espresso">{viewingCreator.whatsapp}</p></div>
              <div><p className="text-dust-grey/70">Source</p><p className="font-medium text-espresso">{viewingCreator.source}</p></div>
              <div><p className="text-dust-grey/70">Niche</p><p className="font-medium text-espresso">{viewingCreator.niche}</p></div>
              <div><p className="text-dust-grey/70">City</p><p className="font-medium text-espresso">{viewingCreator.city}</p></div>
              <div><p className="text-dust-grey/70">Created</p><p className="font-medium text-espresso">{viewingCreator.created_at ? new Date(viewingCreator.created_at).toLocaleDateString() : '-'}</p></div>
              <div><p className="text-dust-grey/70">Updated</p><p className="font-medium text-espresso">{viewingCreator.updated_at ? new Date(viewingCreator.updated_at).toLocaleDateString() : '-'}</p></div>
            </div>
            <div><p className="text-sm text-dust-grey/70">Profile</p><a href={viewingCreator.profile_url} target="_blank" rel="noopener noreferrer" className="text-espresso hover:underline">{viewingCreator.profile_url}</a></div>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(e)=>e.preventDefault()}>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Platform" options={platformOptions} placeholder="Select platform" required />
              <Input label="External Creator ID" placeholder="TT-12345" required />
            </div>
            <Input label="Username" placeholder="beautyqueen" required />
            <Input label="Display Name" placeholder="Beauty Queen" />
            <Input label="WhatsApp" placeholder="+628123456789" />
            <div className="grid grid-cols-3 gap-4">
              <Select label="Tier" options={tierOptions} placeholder="Select tier" />
              <Select label="Lifecycle" options={lifecycleOptions} placeholder="Select lifecycle" />
              <Select label="Collab Status" options={collabOptions} placeholder="Select status" />
            </div>
            <Input label="Source" placeholder="manual" />
            <Input label="Niche" placeholder="beauty" />
            <Input label="City" placeholder="Jakarta" />
            <Input label="Profile URL" placeholder="https://..." />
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
