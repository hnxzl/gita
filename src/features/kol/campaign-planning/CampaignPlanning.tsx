import { useEffect, useState, useMemo } from 'react';
import { fetchWorkspaceConfig, upsertWorkspaceConfig } from '@/lib/workspaceSync';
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
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { DatePicker } from '@/components/ui/DatePicker';
import { confirmDialog, toast } from '@/lib/alerts';
import { recordActivity } from '@/lib/activityLog';
import {
  Select,
} from '@/components/ui/Select';
import { registeredPicSelectOptions } from '@/lib/masterOptions';
import { Badge } from '@/components/ui/Label';
import { Card } from '@/components/ui/Card';
import {
  DataTable,
} from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/DropdownMenu';
import { formatCurrency, formatDate } from '@/lib/utils';
import { CampaignPlan } from '../types';

const mockCampaigns: CampaignPlan[] = [
  { id: '1', campaign_name: 'Holiday Campaign 2026', objective: 'awareness', pic_id: 'pic-1', start_date: '2026-11-01', end_date: '2026-12-31', approved_budget: 500000000, commitment: 380000000, forecast: 480000000, remaining_budget: 120000000, status: 'active', target_kols: 20, actual_kols: 15, created_at: '2026-10-01', updated_at: '2026-11-01' },
  { id: '2', campaign_name: 'New Year Launch', objective: 'conversion', pic_id: 'pic-2', start_date: '2026-12-15', end_date: '2027-01-31', approved_budget: 300000000, commitment: 150000000, forecast: 280000000, remaining_budget: 150000000, status: 'draft', target_kols: 12, actual_kols: 5, created_at: '2026-11-01', updated_at: '2026-11-15' },
  { id: '3', campaign_name: 'Back to School', objective: 'awareness', pic_id: 'pic-1', start_date: '2026-07-01', end_date: '2026-08-31', approved_budget: 250000000, commitment: 245000000, forecast: 245000000, remaining_budget: 5000000, status: 'completed', target_kols: 10, actual_kols: 10, created_at: '2026-06-01', updated_at: '2026-09-01' },
  { id: '4', campaign_name: 'Ramadan Special', objective: 'consideration', pic_id: 'pic-3', start_date: '2026-03-01', end_date: '2026-04-30', approved_budget: 400000000, commitment: 395000000, forecast: 395000000, remaining_budget: 5000000, status: 'completed', target_kols: 18, actual_kols: 17, created_at: '2026-02-01', updated_at: '2026-05-01' },
];

const statusOptions = ['draft', 'active', 'completed', 'cancelled'].map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }));
const objectiveOptions = ['awareness', 'consideration', 'conversion', 'loyalty'].map(o => ({ value: o, label: o.charAt(0).toUpperCase() + o.slice(1) }));

function getStatusVariant(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  const variants = { active: 'success', completed: 'success', approved: 'success', paid: 'success', in_progress: 'info', submitted: 'warning', pending: 'warning', planned: 'warning', scheduled: 'info', draft: 'warning', overdue: 'danger', cancelled: 'danger', rejected: 'danger', not_qualified: 'danger', finance_pending: 'warning', shipped: 'info', received: 'success', ordered: 'warning', unmapped: 'neutral', ambiguous: 'warning', not_calculable: 'neutral' };
  return variants[status] || 'neutral';
}

const CAMPAIGN_STORAGE_KEY = 'gita:kol:campaign-plans-v1';

function loadCampaigns(): CampaignPlan[] {
  try {
    const raw = window.localStorage.getItem(CAMPAIGN_STORAGE_KEY);
    if (!raw) return mockCampaigns;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as CampaignPlan[]) : mockCampaigns;
  } catch {
    return mockCampaigns;
  }
}

export function CampaignPlanning() {
  const [campaigns, setCampaigns] = useState<CampaignPlan[]>(loadCampaigns);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [objectiveFilter, setObjectiveFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<CampaignPlan | null>(null);
  const [viewingCampaign, setViewingCampaign] = useState<CampaignPlan | null>(null);
  const [campaignName, setCampaignName] = useState('');
  const [objective, setObjective] = useState('awareness');
  const [status, setStatus] = useState('active');
  const [picId, setPicId] = useState(registeredPicSelectOptions[0]?.value || 'pic-1');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [approvedBudget, setApprovedBudget] = useState<number>(0);
  const [targetKols, setTargetKols] = useState<number>(10);

  useEffect(() => {
    let mounted = true;
    void fetchWorkspaceConfig<CampaignPlan[]>('kol_campaign_plans').then((remote) => {
      if (!mounted || !Array.isArray(remote) || remote.length === 0) return;
      setCampaigns(remote);
      try { window.localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(remote)); } catch { /* ignore */ }
    });
    return () => { mounted = false; };
  }, []);

  const updateCampaigns = (updater: (prev: CampaignPlan[]) => CampaignPlan[]) => {
    setCampaigns((prev) => {
      const next = updater(prev);
      void upsertWorkspaceConfig('kol_campaign_plans', next);
      try {
        window.localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const viewCampaign = (c: CampaignPlan) => { setViewingCampaign(c); setIsModalOpen(true); };
  const editCampaign = (c: CampaignPlan) => {
    setEditingCampaign(c);
    setViewingCampaign(null);
    setCampaignName(c.campaign_name);
    setObjective(c.objective);
    setStatus(c.status);
    setPicId(c.pic_id);
    setStartDate(c.start_date);
    setEndDate(c.end_date);
    setApprovedBudget(c.approved_budget);
    setTargetKols(c.target_kols);
    setIsModalOpen(true);
  };
  const deleteCampaign = async (id: string) => {
    const confirmed = await confirmDialog({
      title: 'Archive this campaign?',
      icon: 'warning',
      confirmButtonText: 'Archive',
      cancelButtonText: 'Cancel',
    });
    if (confirmed) {
      updateCampaigns((prev) => prev.filter((c) => c.id !== id));
      void recordActivity({ section: 'Campaign Planning', action: 'archive', summary: `Archived campaign ${id}` });
      toast.info(`Campaign ${id} diarsipkan.`);
    }
  };

  const filteredCampaigns = useMemo(() => campaigns.filter(c => {
    const matchesSearch = c.campaign_name.toLowerCase().includes(search.toLowerCase()) || c.pic_id.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || c.status === statusFilter;
    const matchesObjective = !objectiveFilter || c.objective === objectiveFilter;
    return matchesSearch && matchesStatus && matchesObjective;
  }), [campaigns, search, statusFilter, objectiveFilter]);

  const saveButtonText = editingCampaign ? 'Save Changes' : 'Create Campaign';

  const handleSaveCampaign = () => {
    const name = campaignName.trim();
    if (!name) {
      toast.error('Campaign Name wajib diisi.');
      return;
    }
    if (editingCampaign) {
      updateCampaigns((prev) =>
        prev.map((c) =>
          c.id === editingCampaign.id
            ? {
                ...c,
                campaign_name: name,
                objective: objective as CampaignPlan['objective'],
                status: status as CampaignPlan['status'],
                pic_id: picId,
                start_date: startDate || c.start_date,
                end_date: endDate || c.end_date,
                approved_budget: approvedBudget,
                remaining_budget: Math.max(0, approvedBudget - c.commitment),
                target_kols: targetKols,
              }
            : c,
        ),
      );
      toast.success('Perubahan campaign disimpan.');
    } else {
      const today = new Date().toISOString().slice(0, 10);
      const newPlan: CampaignPlan = {
        id: `c-${Date.now()}`,
        campaign_name: name,
        objective: objective as CampaignPlan['objective'],
        status: status as CampaignPlan['status'],
        pic_id: picId,
        start_date: startDate || today,
        end_date: endDate || today,
        approved_budget: approvedBudget,
        commitment: 0,
        forecast: approvedBudget,
        remaining_budget: approvedBudget,
        target_kols: targetKols,
        actual_kols: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      updateCampaigns((prev) => [newPlan, ...prev]);
      void recordActivity({
        section: 'Campaign Planning',
        action: 'create',
        summary: `Created campaign "${name}"`,
        notifyTitleEn: `New campaign created: ${name}`,
        notifyTitleId: `Campaign baru dibuat: ${name}`,
        notifyRoute: '/kol/campaign-planning',
      });
      toast.success('Campaign baru berhasil dibuat.');
    }
    setIsModalOpen(false);
    setEditingCampaign(null);
  };

  const modalFooter = [
    <Button key="cancel" variant="ghost" onClick={() => { setIsModalOpen(false); setEditingCampaign(null); setViewingCampaign(null); }}>Cancel</Button>,
    (editingCampaign || !viewingCampaign) && <Button key="save" onClick={handleSaveCampaign}>{saveButtonText}</Button>,
  ];

  const columns = [
    { accessorKey: 'campaign_name', header: 'Campaign', cell: ({ row }) => <div><p className="font-medium text-espresso">{row.original.campaign_name}</p><p className="text-xs text-dust-grey/70">{row.original.objective}</p></div> },
    { accessorKey: 'pic_id', header: 'PIC', cell: ({ row }) => <span className="text-espresso">{row.original.pic_id}</span> },
    { accessorKey: 'start_date', header: 'Period', cell: ({ row }) => <span className="whitespace-nowrap text-espresso">{formatDate(row.original.start_date)} - {formatDate(row.original.end_date)}</span> },
    { accessorKey: 'approved_budget', header: 'Approved Budget', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums text-espresso">{formatCurrency(row.original.approved_budget)}</span> },
    { accessorKey: 'commitment', header: 'Commitment', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums text-espresso">{formatCurrency(row.original.commitment)}</span> },
    { accessorKey: 'forecast', header: 'Forecast', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums text-espresso">{formatCurrency(row.original.forecast)}</span> },
    { accessorKey: 'remaining_budget', header: 'Remaining', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums text-espresso">{formatCurrency(row.original.remaining_budget)}</span> },
    { accessorKey: 'target_kols', header: 'KOLs (Target/Actual)', cell: ({ row }) => <span className="whitespace-nowrap tabular-nums text-espresso">{row.original.target_kols} / {row.original.actual_kols}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={getStatusVariant(row.original.status)} size="sm">{row.original.status.charAt(0).toUpperCase() + row.original.status.slice(1)}</Badge> },
    { id: 'actions', header: 'Actions', cell: ({ row }) => (<DropdownMenu trigger={<Button variant="ghost" size="sm" className="h-8 w-8 p-0"><MoreVerticalIcon size={18} /></Button>} align="right"><DropdownMenuItem icon={<EyeIcon size={14} />} onClick={() => viewCampaign(row.original)}>View</DropdownMenuItem><DropdownMenuItem icon={<EditIcon size={14} />} onClick={() => editCampaign(row.original)}>Edit</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem icon={<TrashIcon size={14} />} danger onClick={() => deleteCampaign(row.original.id)}>Archive</DropdownMenuItem></DropdownMenu>) },
  ];

  const totals = useMemo(() => filteredCampaigns.reduce((acc, c) => {
    acc.total_budget += c.approved_budget;
    acc.total_commitment += c.commitment;
    acc.total_forecast += c.forecast;
    acc.total_remaining += c.remaining_budget;
    return acc;
  }, { total_budget: 0, total_commitment: 0, total_forecast: 0, total_remaining: 0 }), [filteredCampaigns]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-espresso">Campaign Planning</h1>
          <p className="text-[#6E6760] mt-1">Objective, PIC, period, approved budget, commitment, forecast, remaining budget</p>
        </div>
        <Button onClick={() => {
          setEditingCampaign(null);
          setViewingCampaign(null);
          setCampaignName('');
          setObjective('awareness');
          setStatus('active');
          setPicId(registeredPicSelectOptions[0]?.value || 'pic-1');
          setStartDate('');
          setEndDate('');
          setApprovedBudget(0);
          setTargetKols(10);
          setIsModalOpen(true);
        }} icon={<PlusIcon size={18} />}>Add Campaign</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Total Approved Budget</p><p className="mt-1 text-xl sm:text-2xl font-bold tabular-nums text-espresso">{formatCurrency(totals.total_budget)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Total Commitment</p><p className="mt-1 text-xl sm:text-2xl font-bold tabular-nums text-blue-600">{formatCurrency(totals.total_commitment)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Total Forecast</p><p className="mt-1 text-xl sm:text-2xl font-bold tabular-nums text-amber-600">{formatCurrency(totals.total_forecast)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Total Remaining</p><p className="mt-1 text-xl sm:text-2xl font-bold tabular-nums text-green-600">{formatCurrency(totals.total_remaining)}</p></Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E877F]" /><Input placeholder="Search campaigns..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
          <div className="flex flex-wrap items-center gap-3">
            <Select placeholder="All Status" options={[{value:'',label:'All Status'},...statusOptions]} value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)} className="w-40" />
            <Select placeholder="All Objectives" options={[{value:'',label:'All Objectives'},...objectiveOptions]} value={objectiveFilter} onChange={(e)=>setObjectiveFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={18} />} onClick={() => { setSearch(''); setStatusFilter(''); setObjectiveFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <Card variant="default" padding="none">
        <DataTable columns={columns} data={filteredCampaigns} onRowClick={viewCampaign} emptyMessage="No campaigns found" />
      </Card>

      <Modal isOpen={isModalOpen} onClose={()=>{setIsModalOpen(false);setEditingCampaign(null);setViewingCampaign(null);}} title={editingCampaign?'Edit Campaign':viewingCampaign?'Campaign Details':'Add Campaign'} size="lg" footer={modalFooter}>
        {viewingCampaign && !editingCampaign ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Badge variant="info">{viewingCampaign.objective}</Badge>
              <Badge variant={getStatusVariant(viewingCampaign.status)}>{viewingCampaign.status}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-dust-grey/70">Campaign Name</p><p className="font-medium text-espresso">{viewingCampaign.campaign_name}</p></div>
              <div><p className="text-dust-grey/70">Objective</p><p className="font-medium text-espresso">{viewingCampaign.objective}</p></div>
              <div><p className="text-dust-grey/70">PIC</p><p className="font-medium text-espresso">{viewingCampaign.pic_id}</p></div>
              <div><p className="text-dust-grey/70">Period</p><p className="font-medium text-espresso">{formatDate(viewingCampaign.start_date)} - {formatDate(viewingCampaign.end_date)}</p></div>
              <div><p className="text-dust-grey/70">Approved Budget</p><p className="font-medium text-espresso">{formatCurrency(viewingCampaign.approved_budget)}</p></div>
              <div><p className="text-dust-grey/70">Commitment</p><p className="font-medium text-espresso">{formatCurrency(viewingCampaign.commitment)}</p></div>
              <div><p className="text-dust-grey/70">Forecast</p><p className="font-medium text-espresso">{formatCurrency(viewingCampaign.forecast)}</p></div>
              <div><p className="text-dust-grey/70">Remaining Budget</p><p className="font-medium text-espresso">{formatCurrency(viewingCampaign.remaining_budget)}</p></div>
              <div><p className="text-dust-grey/70">Target KOLs</p><p className="font-medium text-espresso">{viewingCampaign.target_kols}</p></div>
              <div><p className="text-dust-grey/70">Actual KOLs</p><p className="font-medium text-espresso">{viewingCampaign.actual_kols}</p></div>
              <div><p className="text-dust-grey/70">Status</p><p className="font-medium text-espresso">{viewingCampaign.status}</p></div>
            </div>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(e)=>e.preventDefault()}>
            <Input label="Campaign Name" placeholder="Holiday Campaign 2026" value={campaignName} onChange={(e) => setCampaignName(e.target.value)} required />
            <div className="grid grid-cols-2 gap-4">
              <Select label="Objective" options={objectiveOptions} value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="Select objective" required />
              <Select label="Status" options={statusOptions} value={status} onChange={(e) => setStatus(e.target.value)} placeholder="Select status" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select label="PIC" options={registeredPicSelectOptions} value={picId} onChange={(e) => setPicId(e.target.value)} placeholder="Pilih PIC terdaftar" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <DatePicker label="Start Date" value={startDate} onChange={setStartDate} />
              <DatePicker label="End Date" value={endDate} onChange={setEndDate} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <CurrencyInput label="Approved Budget" placeholder="500,000,000" value={approvedBudget} onValueChange={setApprovedBudget} required />
              <Input label="Target KOLs" type="number" placeholder="20" value={String(targetKols)} onChange={(e) => setTargetKols(Number(e.target.value) || 0)} required />
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}