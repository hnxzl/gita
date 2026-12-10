import { confirmDialog, toast } from '@/lib/alerts';
import { DatePicker } from '@/components/ui/DatePicker';
import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  PlusIcon,
  SearchIcon,
  FilterIcon,
  EditIcon,
  TrashIcon,
  EyeIcon,
  MoreVerticalIcon,
  ArrowLeftIcon,
  SettingsIcon,
  DollarSignIcon,
  UsersIcon,
  BarChartIcon,
  CheckIcon,
  LoaderIcon,
} from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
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
import { formatCurrency, formatDate } from '@/lib/utils';
import { useCampaign } from './Context';
import { type Campaign, Platform, RewardType, CampaignStatus } from '@/types';
import { createCampaign, getCampaigns, syncCampaignToSheets, updateCampaign } from '@/lib/api';

const statusOptions = ['draft', 'active', 'completed', 'cancelled'].map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }));
const rewardOptions = ['fixed', 'commission', 'hybrid', 'sample_only'].map(r => ({ value: r, label: r.charAt(0).toUpperCase() + r.slice(1).replace('_', ' ') }));
const platformOptions = ['tiktok', 'shopee', 'instagram', 'other'].map(p => ({ value: p, label: p.charAt(0).toUpperCase() + p.slice(1) }));

export function Campaigns() {
  const { currentCampaignId, selectCampaign, clearCurrentCampaign, isInCampaign } = useCampaign();
  const params = useParams();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [platformFilter, setPlatformFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [viewingCampaign, setViewingCampaign] = useState<Campaign | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'creators' | 'content' | 'performance' | 'budget' | 'settings'>('overview');
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);

  // Load campaigns on mount
  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
    try {
      const data = await getCampaigns();
      setCampaigns(data);
    } catch (error) {
      console.error('Failed to load campaigns:', error);
      toast.error('Failed to load campaigns');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle route params
  useEffect(() => {
    if (params.campaignId === 'new') {
      setEditingCampaign(null);
      setIsModalOpen(true);
    } else if (params.campaignId) {
      const campaign = campaigns.find(c => c.id === params.campaignId);
      if (campaign) {
        selectCampaign(campaign.id);
        setViewingCampaign(campaign);
        setIsModalOpen(true);
      }
    } else {
      clearCurrentCampaign();
    }
  }, [params.campaignId, campaigns, selectCampaign, clearCurrentCampaign]);

  const viewCampaign = (c: Campaign) => {
    setViewingCampaign(c);
    setIsModalOpen(true);
    selectCampaign(c.id);
    navigate(`/campaigns/${c.id}`);
  };

  const editCampaign = (c: Campaign) => {
    setEditingCampaign(c);
    setIsModalOpen(true);
  };

  const deleteCampaign = async (id: string) => {
    if (await confirmDialog({ title: 'Archive this campaign?', icon: 'warning', confirmButtonText: 'Archive' })) {
      toast.info(`Archive: (${id})`);
    }
  };

  const createNewCampaign = () => {
    navigate('/campaigns/new');
    setIsModalOpen(true);
    setEditingCampaign(null);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCampaign(null);
    setViewingCampaign(null);
    clearCurrentCampaign();
    navigate('/campaigns');
  };

  const handleCreateCampaign = async (formData: any) => {
    setIsCreating(true);
    try {
      const result = await createCampaign({
        name: formData.name,
        objective: formData.objective,
        start_date: formData.start_date,
        end_date: formData.end_date,
        period_start: formData.period_start,
        period_end: formData.period_end,
        platform: formData.platform,
        reward_type: formData.reward_type,
        reward_rule: formData.reward_rule,
        reward_budget: formData.reward_budget,
        total_budget: formData.total_budget,
        sample_product: formData.sample_product,
        sample_value_per_creator: formData.sample_value_per_creator,
        target_creators: formData.target_creators,
        owner_id: formData.owner_id,
      }, formData.create_sheets); // Auto-create Google Sheets

      toast.success('Campaign created successfully');

      if (result.sheets) {
        toast.success(`Google Sheets created: ${result.sheets.spreadsheetUrl}`);
      }

      await loadCampaigns();
      closeModal();
      if (result.campaign) {
        navigate(`/campaigns/${result.campaign.id}`);
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to create campaign');
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateCampaign = async (formData: any) => {
    if (!editingCampaign) return;
    try {
      await updateCampaign(editingCampaign.id, formData);
      toast.success('Campaign updated successfully');
      await loadCampaigns();
      closeModal();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update campaign');
    }
  };

  const handleSyncToSheets = async () => {
    if (!viewingCampaign) return;
    setIsSyncingSheets(true);
    try {
      const result = await syncCampaignToSheets(viewingCampaign.id, 'sync_to_sheets');
      if (result.success) {
        toast.success('Synced to Google Sheets successfully');
        setViewingCampaign({ ...viewingCampaign, google_sheets_url: result.spreadsheetUrl, google_sheets_id: result.spreadsheetId });
      } else {
        toast.error(result.message || 'Sync failed');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to sync to Google Sheets');
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const handleCreateSheets = async () => {
    if (!viewingCampaign) return;
    setIsSyncingSheets(true);
    try {
      const result = await syncCampaignToSheets(viewingCampaign.id, 'create_sheets');
      if (result.success) {
        toast.success('Google Sheets created successfully');
        setViewingCampaign({ ...viewingCampaign, google_sheets_url: result.spreadsheetUrl, google_sheets_id: result.spreadsheetId });
      } else {
        toast.error(result.message || 'Failed to create Google Sheets');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to create Google Sheets');
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const filteredCampaigns = useMemo(() => campaigns.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || c.status === statusFilter;
    const matchesPlatform = !platformFilter || c.platform === platformFilter;
    return matchesSearch && matchesStatus && matchesPlatform;
  }), [search, statusFilter, platformFilter, campaigns]);

  const saveButtonText = editingCampaign ? 'Save Changes' : 'Create Campaign';

  const modalFooter = [
    <Button key="cancel" variant="ghost" onClick={closeModal}>Cancel</Button>,
    (editingCampaign || !viewingCampaign) && <Button key="save" onClick={() => {
      setIsModalOpen(false);
      setEditingCampaign(null);
    }}>{saveButtonText}</Button>,
  ];

  const columns = [
    { accessorKey: 'name', header: 'Campaign', cell: ({ row }) => <div><p className="font-medium text-espresso">{row.original.name}</p><p className="text-xs text-dust-grey/70">{formatDate(row.original.start_date)} - {formatDate(row.original.end_date)}</p></div> },
    { accessorKey: 'platform', header: 'Platform', cell: ({ row }) => row.original.platform ? <Badge variant="info" size="sm">{row.original.platform}</Badge> : <span className="text-dust-grey/50">-</span> },
    { accessorKey: 'reward_type', header: 'Reward Type', cell: ({ row }) => row.original.reward_type ? <Badge variant="neutral" size="sm">{row.original.reward_type.replace('_', ' ')}</Badge> : <span className="text-dust-grey/50">-</span> },
    { accessorKey: 'reward_budget', header: 'Budget', cell: ({ row }) => <span className="font-mono text-espresso">{formatCurrency(row.original.reward_budget)}</span> },
    { accessorKey: 'target_creators', header: 'Target Creators', cell: ({ row }) => <span className="text-espresso">{row.original.target_creators || '-'}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => { const status = row.original.status; const variants = { active: 'success', draft: 'info', completed: 'success', cancelled: 'danger' }; return <Badge variant={variants[status] || 'neutral'} size="sm">{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>; } },
    { accessorKey: 'owner_id', header: 'Owner', cell: ({ row }) => <span className="text-espresso">{row.original.owner_id || '-'}</span> },
    { id: 'actions', header: 'Actions', cell: ({ row }) => (<DropdownMenu trigger={<Button variant="ghost" size="sm" className="h-8 w-8 p-0"><MoreVerticalIcon size={18} /></Button>} align="right"><DropdownMenuItem icon={<EyeIcon size={14} />} onClick={() => viewCampaign(row.original)}>View</DropdownMenuItem><DropdownMenuItem icon={<EditIcon size={14} />} onClick={() => editCampaign(row.original)}>Edit</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem icon={<TrashIcon size={14} />} danger onClick={() => deleteCampaign(row.original.id)}>Archive</DropdownMenuItem></DropdownMenu>) },
  ];

  // Campaign Detail View (when a specific campaign is selected)
  if (isInCampaign && viewingCampaign && !editingCampaign) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={closeModal} icon={<ArrowLeftIcon size={18} />}>Back to Campaigns</Button>
            <div>
              <h1 className="text-2xl font-bold text-espresso">{viewingCampaign.name}</h1>
              <p className="text-dust-grey/70 mt-1">{viewingCampaign.objective || 'Manage campaign details and performance'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={viewingCampaign.status === 'active' ? 'success' : viewingCampaign.status === 'draft' ? 'info' : viewingCampaign.status === 'completed' ? 'success' : 'danger'} size="md">
              {viewingCampaign.status.charAt(0).toUpperCase() + viewingCampaign.status.slice(1)}
            </Badge>
            <Button variant="outline" icon={<EditIcon size={18} />} onClick={() => { setEditingCampaign(viewingCampaign); }}>Edit</Button>
            <Button variant="outline" icon={<SettingsIcon size={18} />} onClick={() => setActiveTab('settings')}>Settings</Button>
          </div>
        </div>

        {/* Campaign Tab Navigation */}
        <div className="flex flex-wrap gap-2 border-b border-dust-grey/20 pb-2">
          {[
            { id: 'overview', label: 'Overview', icon: BarChartIcon },
            { id: 'creators', label: 'Creators', icon: UsersIcon },
            { id: 'content', label: 'Content', icon: BarChartIcon },
            { id: 'performance', label: 'Performance', icon: DollarSignIcon },
            { id: 'budget', label: 'Budget', icon: DollarSignIcon },
            { id: 'settings', label: 'Settings', icon: SettingsIcon },
          ].map(tab => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? 'primary' : 'ghost'}
              size="sm"
              className="gap-2"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
            >
              <tab.icon size={16} />
              {tab.label}
            </Button>
          ))}
        </div>

        {/* Tab Content */}
        <Card variant="default" padding="lg">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl border border-dust-grey/20 bg-[#FCFBF9]">
                  <p className="text-sm text-dust-grey/70">Total Budget</p>
                  <p className="text-2xl font-bold text-espresso mt-1">{formatCurrency(viewingCampaign.total_budget || viewingCampaign.reward_budget)}</p>
                </div>
                <div className="p-4 rounded-xl border border-dust-grey/20 bg-[#FCFBF9]">
                  <p className="text-sm text-dust-grey/70">Period</p>
                  <p className="text-lg font-medium text-espresso mt-1">{formatDate(viewingCampaign.period_start || viewingCampaign.start_date)} - {formatDate(viewingCampaign.period_end || viewingCampaign.end_date)}</p>
                </div>
                <div className="p-4 rounded-xl border border-dust-grey/20 bg-[#FCFBF9]">
                  <p className="text-sm text-dust-grey/70">Platform</p>
                  <p className="text-lg font-medium text-espresso mt-1 capitalize">{viewingCampaign.platform || '-'}</p>
                </div>
                <div className="p-4 rounded-xl border border-dust-grey/20 bg-[#FCFBF9]">
                  <p className="text-sm text-dust-grey/70">Target Creators</p>
                  <p className="text-2xl font-bold text-espresso mt-1">{viewingCampaign.target_creators || '-'}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold text-espresso mb-3">Campaign Details</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between"><span className="text-dust-grey/70">Reward Type</span><span className="font-medium text-espresso capitalize">{viewingCampaign.reward_type?.replace('_', ' ') || '-'}</span></div>
                    <div className="flex justify-between"><span className="text-dust-grey/70">Reward Budget</span><span className="font-medium text-espresso">{formatCurrency(viewingCampaign.reward_budget)}</span></div>
                    <div className="flex justify-between"><span className="text-dust-grey/70">Reward Rule</span><span className="font-medium text-espresso">{viewingCampaign.reward_rule || '-'}</span></div>
                    <div className="flex justify-between"><span className="text-dust-grey/70">Sample Product</span><span className="font-medium text-espresso">{viewingCampaign.sample_product || '-'}</span></div>
                    <div className="flex justify-between"><span className="text-dust-grey/70">Sample Value/Creator</span><span className="font-medium text-espresso">{formatCurrency(viewingCampaign.sample_value_per_creator)}</span></div>
                    <div className="flex justify-between"><span className="text-dust-grey/70">Owner (PIC)</span><span className="font-medium text-espresso">{viewingCampaign.owner_id || '-'}</span></div>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-espresso mb-3">CPV / CPE Metrics</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl border border-dust-grey/20 bg-[#FCFBF9]">
                      <p className="text-sm text-dust-grey/70">Cost per View (CPV)</p>
                      <p className="text-2xl font-bold text-espresso mt-1">-</p>
                    </div>
                    <div className="p-4 rounded-xl border border-dust-grey/20 bg-[#FCFBF9]">
                      <p className="text-sm text-dust-grey/70">Cost per Engagement (CPE)</p>
                      <p className="text-2xl font-bold text-espresso mt-1">-</p>
                    </div>
                    <div className="p-4 rounded-xl border border-dust-grey/20 bg-[#FCFBF9]">
                      <p className="text-sm text-dust-grey/70">Total Views</p>
                      <p className="text-2xl font-bold text-espresso mt-1">-</p>
                    </div>
                    <div className="p-4 rounded-xl border border-dust-grey/20 bg-[#FCFBF9]">
                      <p className="text-sm text-dust-grey/70">Total Engagements</p>
                      <p className="text-2xl font-bold text-espresso mt-1">-</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'creators' && (
            <div className="text-center py-8">
              <p className="text-dust-grey/60">Creators management for this campaign - coming soon</p>
            </div>
          )}

          {activeTab === 'content' && (
            <div className="text-center py-8">
              <p className="text-dust-grey/60">Content performance for this campaign - coming soon</p>
            </div>
          )}

          {activeTab === 'performance' && (
            <div className="text-center py-8">
              <p className="text-dust-grey/60">Performance analytics for this campaign - coming soon</p>
            </div>
          )}

          {activeTab === 'budget' && (
            <div className="text-center py-8">
              <p className="text-dust-grey/60">Budget realization for this campaign - coming soon</p>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-4 max-w-2xl">
              <h3 className="font-semibold text-espresso">Campaign Settings</h3>
              <Card variant="default" padding="md">
                <h4 className="font-medium text-espresso mb-3">Google Sheets Integration</h4>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-dust-grey/70">Sync Status</span><Badge variant="info">Not Connected</Badge></div>
                  <div className="flex justify-between"><span className="text-dust-grey/70">Sync Direction</span><span className="font-medium text-espresso">Bidirectional</span></div>
                  <Button variant="outline" size="sm" icon={<SettingsIcon size={16} />}>Connect Google Sheets</Button>
                </div>
              </Card>
            </div>
          )}
        </Card>
      </div>
    );
  }

  // Campaign List View (default)
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Campaigns</h1>
          <p className="text-dust-grey/70 mt-1">Manage campaigns and reward programs</p>
        </div>
        <Button onClick={createNewCampaign} icon={<PlusIcon size={18} />}>Add Campaign</Button>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" /><Input placeholder="Search campaigns..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
          <div className="flex flex-wrap gap-3">
            <Select placeholder="All Status" options={[{value:'',label:'All Status'},...statusOptions]} value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)} className="w-40" />
            <Select placeholder="All Platforms" options={[{value:'',label:'All Platforms'},...platformOptions]} value={platformFilter} onChange={(e)=>setPlatformFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={18} />} onClick={() => { setSearch(''); setStatusFilter(''); setPlatformFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <Card variant="default" padding="none">
        <DataTable columns={columns} data={filteredCampaigns} onRowClick={viewCampaign} emptyMessage="No campaigns found" />
      </Card>

      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingCampaign?'Edit Campaign':viewingCampaign?'Campaign Details':'Add Campaign'} size="lg" footer={modalFooter}>
        {viewingCampaign && !editingCampaign ? (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-espresso">{viewingCampaign.name}</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-dust-grey/70">Period</p><p className="font-medium text-espresso">{formatDate(viewingCampaign.start_date)} - {formatDate(viewingCampaign.end_date)}</p></div>
              <div><p className="text-dust-grey/70">Platform</p><p className="font-medium text-espresso">{viewingCampaign.platform || '-'}</p></div>
              <div><p className="text-dust-grey/70">Reward Type</p><p className="font-medium text-espresso">{viewingCampaign.reward_type?.replace('_',' ') || '-'}</p></div>
              <div><p className="text-dust-grey/70">Budget</p><p className="font-medium text-espresso">{formatCurrency(viewingCampaign.reward_budget)}</p></div>
              <div><p className="text-dust-grey/70">Sample Product</p><p className="font-medium text-espresso">{viewingCampaign.sample_product || '-'}</p></div>
              <div><p className="text-dust-grey/70">Sample Value/Creator</p><p className="font-medium text-espresso">{formatCurrency(viewingCampaign.sample_value_per_creator)}</p></div>
              <div><p className="text-dust-grey/70">Target Creators</p><p className="font-medium text-espresso">{viewingCampaign.target_creators || '-'}</p></div>
              <div><p className="text-dust-grey/70">Status</p><p className="font-medium text-espresso">{viewingCampaign.status}</p></div>
              <div><p className="text-dust-grey/70">Owner</p><p className="font-medium text-espresso">{viewingCampaign.owner_id || '-'}</p></div>
            </div>
            {viewingCampaign.reward_rule && <div><p className="text-sm text-dust-grey/70">Reward Rule</p><p className="font-medium text-espresso">{viewingCampaign.reward_rule}</p></div>}
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(e)=>e.preventDefault()}>
            <Input label="Campaign Name" placeholder="Summer Campaign 2026" required />
            <Input label="Objective" placeholder="Drive summer sales through creator partnerships" />
            <div className="grid grid-cols-2 gap-4">
              <DatePicker label="Start Date" />
              <DatePicker label="End Date" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <DatePicker label="Period Start" />
              <DatePicker label="Period End" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Platform" options={platformOptions} placeholder="Select platform" />
              <Select label="Reward Type" options={rewardOptions} placeholder="Select type" />
            </div>
            <Input label="Reward Rule" placeholder="15% commission on net GMV" />
            <div className="grid grid-cols-2 gap-4">
              <CurrencyInput label="Reward Budget" placeholder="500,000,000" />
              <CurrencyInput label="Total Budget" placeholder="600,000,000" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Sample Product" placeholder="Summer Collection" />
              <CurrencyInput label="Sample Value per Creator" placeholder="150,000" />
            </div>
            <Input label="Target Creators" type="number" placeholder="50" />
            <Select label="Status" options={statusOptions} placeholder="Select status" />
            <Select label="Owner (PIC)" options={registeredPicSelectOptions} placeholder="Pilih PIC terdaftar" />
          </form>
        )}
      </Modal>
    </div>
  );
}