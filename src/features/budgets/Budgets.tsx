import { confirmDialog, toast } from '@/lib/alerts';
import { recordActivity } from '@/lib/activityLog';
import { fetchWorkspaceConfig, upsertWorkspaceConfig } from '@/lib/workspaceSync';
import { useEffect, useState, useMemo } from 'react';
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
import { registeredPicSelectOptions } from '@/lib/masterOptions';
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
import { formatCurrency, formatNumber } from '@/lib/utils';
import { type Budget, Platform, BudgetStatus } from '@/types';

const mockBudgets = [
  { id: '1', period: '2026-06', pic_id: 'pic-1', platform: 'tiktok' as Platform, campaign_id: '1', cost_type: 'Sample Products', planned_amount: 200000000, quantity_planned: 100, unit_value: 50000, quantity_used: 85, actual_amount: 170000000, status: 'in_progress' as BudgetStatus, evidence_url: '', notes: '', created_at: '2026-05-01T10:00:00Z', updated_at: '2026-06-10T10:00:00Z' },
  { id: '2', period: '2026-06', pic_id: 'pic-2', platform: 'instagram' as Platform, campaign_id: '1', cost_type: 'Shipping', planned_amount: 50000000, quantity_planned: 100, unit_value: 15000, quantity_used: 80, actual_amount: 40000000, status: 'in_progress' as BudgetStatus, evidence_url: '', notes: '', created_at: '2026-05-01T10:00:00Z', updated_at: '2026-06-10T10:00:00Z' },
  { id: '3', period: '2026-06', pic_id: 'pic-1', platform: 'tiktok' as Platform, campaign_id: '2', cost_type: 'Rewards', planned_amount: 100000000, quantity_planned: 50, unit_value: 500000, quantity_used: 30, actual_amount: 60000000, status: 'in_progress' as BudgetStatus, evidence_url: '', notes: '', created_at: '2026-05-15T10:00:00Z', updated_at: '2026-06-10T10:00:00Z' },
  { id: '4', period: '2026-05', pic_id: 'pic-2', platform: 'shopee' as Platform, campaign_id: '3', cost_type: 'Ads Boost', planned_amount: 50000000, quantity_planned: 10, unit_value: 5000000, quantity_used: 10, actual_amount: 50000000, status: 'completed' as BudgetStatus, evidence_url: '', notes: '', created_at: '2026-04-01T10:00:00Z', updated_at: '2026-05-31T10:00:00Z' },
];

const statusOptions = ['planned', 'approved', 'in_progress', 'completed', 'over_budget'].map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1).replace('_', ' ') }));
const platformOptions = ['tiktok', 'shopee', 'instagram', 'other'].map(p => ({ value: p, label: p.charAt(0).toUpperCase() + p.slice(1) }));
const periodOptions = ['2026-06', '2026-05', '2026-04', '2026-03', '2026-02', '2026-01'].map(p => ({ value: p, label: p }));

function getStatusVariant(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  const variants = { active: 'success', completed: 'success', approved: 'success', paid: 'success', in_progress: 'info', submitted: 'warning', pending: 'warning', planned: 'warning', scheduled: 'info', draft: 'warning', overdue: 'danger', cancelled: 'danger', rejected: 'danger', not_qualified: 'danger', finance_pending: 'warning', shipped: 'info', received: 'success', ordered: 'warning', unmapped: 'neutral', ambiguous: 'warning', not_calculable: 'neutral' };
  return variants[status] || 'neutral';
}

const BUDGETS_STORAGE_KEY = 'gita:budgets:items-v1';

function loadBudgets(): Budget[] {
  try {
    const raw = window.localStorage.getItem(BUDGETS_STORAGE_KEY);
    if (!raw) return mockBudgets;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as Budget[]) : mockBudgets;
  } catch {
    return mockBudgets;
  }
}

export function Budgets() {
  const [budgets, setBudgets] = useState<Budget[]>(loadBudgets);
  const [search, setSearch] = useState('');
  const [periodFilter, setPeriodFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [viewingBudget, setViewingBudget] = useState<Budget | null>(null);

  const [period, setPeriod] = useState('2026-06');
  const [picId, setPicId] = useState(registeredPicSelectOptions[0]?.value || 'pic-1');
  const [platform, setPlatform] = useState('tiktok');
  const [campaignId, setCampaignId] = useState('');
  const [costType, setCostType] = useState('');
  const [plannedAmount, setPlannedAmount] = useState<number | null>(null);
  const [quantityPlanned, setQuantityPlanned] = useState<number>(0);
  const [unitValue, setUnitValue] = useState<number | null>(null);
  const [quantityUsed, setQuantityUsed] = useState<number>(0);
  const [actualAmount, setActualAmount] = useState<number | null>(null);
  const [status, setStatus] = useState('planned');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    let mounted = true;
    void fetchWorkspaceConfig<Budget[]>('budgets_items').then((remote) => {
      if (!mounted || !Array.isArray(remote) || remote.length === 0) return;
      setBudgets(remote);
      try { window.localStorage.setItem(BUDGETS_STORAGE_KEY, JSON.stringify(remote)); } catch { /* ignore */ }
    });
    return () => { mounted = false; };
  }, []);

  const updateBudgets = (updater: (prev: Budget[]) => Budget[]) => {
    setBudgets((prev) => {
      const next = updater(prev);
      void upsertWorkspaceConfig('budgets_items', next);
      try { window.localStorage.setItem(BUDGETS_STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const viewBudget = (b: Budget) => { setViewingBudget(b); setEditingBudget(null); setIsModalOpen(true); };
  const editBudget = (b: Budget) => {
    setEditingBudget(b);
    setViewingBudget(null);
    setPeriod(b.period);
    setPicId(b.pic_id || registeredPicSelectOptions[0]?.value || 'pic-1');
    setPlatform(b.platform || 'tiktok');
    setCampaignId(b.campaign_id || '');
    setCostType(b.cost_type);
    setPlannedAmount(b.planned_amount);
    setQuantityPlanned(b.quantity_planned || 0);
    setUnitValue(b.unit_value ?? null);
    setQuantityUsed(b.quantity_used || 0);
    setActualAmount(b.actual_amount ?? null);
    setStatus(b.status);
    setEvidenceUrl(b.evidence_url || '');
    setNotes(b.notes || '');
    setIsModalOpen(true);
  };
  const deleteBudget = async (id: string) => {
    if (await confirmDialog({ title: 'Delete this budget?', icon: 'warning', confirmButtonText: 'Delete' })) {
      updateBudgets((prev) => prev.filter((b) => b.id !== id));
      void recordActivity({ section: 'Budgets', action: 'delete', summary: `Deleted budget ${id}` });
      toast.success(`Budget ${id} dihapus.`);
    }
  };

  const filteredBudgets = useMemo(() => budgets.filter(b => {
    const matchesSearch = b.cost_type.toLowerCase().includes(search.toLowerCase()) || (b.pic_id || '').toLowerCase().includes(search.toLowerCase());
    const matchesPeriod = !periodFilter || b.period === periodFilter;
    const matchesStatus = !statusFilter || b.status === statusFilter;
    return matchesSearch && matchesPeriod && matchesStatus;
  }), [budgets, search, periodFilter, statusFilter]);

  const totals = useMemo(() => filteredBudgets.reduce((acc, b) => ({ planned: acc.planned + b.planned_amount, actual: acc.actual + (b.actual_amount || 0) }), { planned: 0, actual: 0 }), [filteredBudgets]);

  const saveButtonText = editingBudget ? 'Save Changes' : 'Create Budget';

  const handleSaveBudget = () => {
    if (!costType.trim()) {
      toast.error('Cost Type wajib diisi.');
      return;
    }
    const now = new Date().toISOString();
    const planned = plannedAmount ?? 0;
    const actual = actualAmount ?? 0;
    if (editingBudget) {
      updateBudgets((prev) =>
        prev.map((b) =>
          b.id === editingBudget.id
            ? {
                ...b,
                period,
                pic_id: picId,
                platform: platform as Platform,
                campaign_id: campaignId.trim() || null,
                cost_type: costType.trim(),
                planned_amount: planned,
                quantity_planned: quantityPlanned,
                unit_value: unitValue ?? 0,
                quantity_used: quantityUsed,
                actual_amount: actual,
                status: status as BudgetStatus,
                evidence_url: evidenceUrl.trim() || null,
                notes: notes.trim() || null,
                updated_at: now,
              }
            : b
        )
      );
      void recordActivity({ section: 'Budgets', action: 'update', summary: `Updated budget "${costType.trim()}"` });
      toast.success('Budget diperbarui.');
    } else {
      const newBudget: Budget = {
        id: `bdg-${Date.now()}`,
        period,
        pic_id: picId,
        platform: platform as Platform,
        campaign_id: campaignId.trim() || null,
        cost_type: costType.trim(),
        planned_amount: planned,
        quantity_planned: quantityPlanned,
        unit_value: unitValue ?? 0,
        quantity_used: quantityUsed,
        actual_amount: actual,
        status: status as BudgetStatus,
        evidence_url: evidenceUrl.trim() || null,
        notes: notes.trim() || null,
        created_at: now,
        updated_at: now,
      };
      updateBudgets((prev) => [newBudget, ...prev]);
      void recordActivity({ section: 'Budgets', action: 'create', summary: `Created budget "${costType.trim()}" (${formatCurrency(planned)})` });
      toast.success('Budget baru dibuat.');
    }
    setIsModalOpen(false);
    setEditingBudget(null);
  };

  const modalFooter = [
    <Button key="cancel" variant="ghost" onClick={() => { setIsModalOpen(false); setEditingBudget(null); setViewingBudget(null); }}>Cancel</Button>,
    (editingBudget || !viewingBudget) && <Button key="save" onClick={handleSaveBudget}>{saveButtonText}</Button>,
  ];

  const columns = [
    { accessorKey: 'period', header: 'Period', cell: ({ row }) => <span className="text-espresso">{row.original.period}</span> },
    { accessorKey: 'pic_id', header: 'PIC', cell: ({ row }) => <span className="text-espresso">{row.original.pic_id || '-'}</span> },
    { accessorKey: 'platform', header: 'Platform', cell: ({ row }) => row.original.platform ? <Badge variant="info" size="sm">{row.original.platform}</Badge> : <span className="text-dust-grey/50">-</span> },
    { accessorKey: 'campaign_id', header: 'Campaign', cell: ({ row }) => <span className="text-espresso">{row.original.campaign_id || '-'}</span> },
    { accessorKey: 'cost_type', header: 'Cost Type', cell: ({ row }) => <span className="font-medium text-espresso">{row.original.cost_type}</span> },
    { accessorKey: 'planned_amount', header: 'Planned', cell: ({ row }) => <span className="font-mono text-right w-full inline-block text-espresso">{formatCurrency(row.original.planned_amount)}</span> },
    { accessorKey: 'actual_amount', header: 'Actual', cell: ({ row }) => <span className="font-mono font-medium text-right w-full inline-block text-espresso">{formatCurrency(row.original.actual_amount)}</span> },
    { accessorKey: 'quantity_used', header: 'Utilization', cell: ({ row }) => { const pct = row.original.quantity_planned ? ((row.original.quantity_used || 0) / row.original.quantity_planned * 100).toFixed(0) : '0'; return <div className="flex items-center gap-2"><span className="text-right font-mono w-16 text-espresso">{pct}%</span><div className="flex-1 h-2 bg-dust-grey/30 rounded-full overflow-hidden"><div className="h-full bg-espresso rounded-full" style={{width: pct + '%'}} /></div></div>; } },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={getStatusVariant(row.original.status)} size="sm">{row.original.status.replace('_', ' ')}</Badge> },
    { id: 'actions', header: 'Actions', cell: ({ row }) => (<DropdownMenu trigger={<Button variant="ghost" size="sm" className="h-8 w-8 p-0"><MoreVerticalIcon size={18} /></Button>} align="right"><DropdownMenuItem icon={<EyeIcon size={14} />} onClick={() => viewBudget(row.original)}>View</DropdownMenuItem><DropdownMenuItem icon={<EditIcon size={14} />} onClick={() => editBudget(row.original)}>Edit</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem icon={<TrashIcon size={14} />} danger onClick={() => deleteBudget(row.original.id)}>Delete</DropdownMenuItem></DropdownMenu>) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Budgets</h1>
          <p className="text-dust-grey/70 mt-1">Track budget planning vs realization</p>
        </div>
        <Button onClick={() => {
          setEditingBudget(null);
          setViewingBudget(null);
          setPeriod('2026-06');
          setPicId(registeredPicSelectOptions[0]?.value || 'pic-1');
          setPlatform('tiktok');
          setCampaignId('');
          setCostType('');
          setPlannedAmount(null);
          setQuantityPlanned(0);
          setUnitValue(null);
          setQuantityUsed(0);
          setActualAmount(null);
          setStatus('planned');
          setEvidenceUrl('');
          setNotes('');
          setIsModalOpen(true);
        }} icon={<PlusIcon size={18} />}>Add Budget</Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Total Planned</p><p className="text-2xl font-bold text-espresso">{formatCurrency(totals.planned)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Total Actual</p><p className="text-2xl font-bold text-espresso">{formatCurrency(totals.actual)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Variance</p><p className={`text-2xl font-bold ${totals.actual > totals.planned ? 'text-red-600' : 'text-green-600'}`}>{formatCurrency(totals.actual - totals.planned)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Utilization</p><p className="text-2xl font-bold text-espresso">{totals.planned > 0 ? ((totals.actual / totals.planned) * 100).toFixed(1) + '%' : '0%'}</p></Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" /><Input placeholder="Search budgets..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
          <div className="flex flex-wrap gap-3">
            <Select placeholder="All Periods" options={[{value:'',label:'All Periods'},...periodOptions]} value={periodFilter} onChange={(e)=>setPeriodFilter(e.target.value)} className="w-40" />
            <Select placeholder="All Status" options={[{value:'',label:'All Status'},...statusOptions]} value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={18} />} onClick={() => { setSearch(''); setPeriodFilter(''); setStatusFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <Card variant="default" padding="none">
        <DataTable columns={columns} data={filteredBudgets} onRowClick={viewBudget} emptyMessage="No budgets found" />
      </Card>

      <Modal isOpen={isModalOpen} onClose={()=>{setIsModalOpen(false);setEditingBudget(null);setViewingBudget(null);}} title={editingBudget?'Edit Budget':viewingBudget?'Budget Details':'Add Budget'} size="lg" footer={modalFooter}>
        {viewingBudget && !editingBudget ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3"><Badge variant={getStatusVariant(viewingBudget.status)}>{viewingBudget.status.replace('_',' ')}</Badge></div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-dust-grey/70">Period</p><p className="font-medium text-espresso">{viewingBudget.period}</p></div>
              <div><p className="text-dust-grey/70">PIC</p><p className="font-medium text-espresso">{viewingBudget.pic_id || '-'}</p></div>
              <div><p className="text-dust-grey/70">Platform</p><p className="font-medium text-espresso">{viewingBudget.platform || '-'}</p></div>
              <div><p className="text-dust-grey/70">Campaign</p><p className="font-medium text-espresso">{viewingBudget.campaign_id || '-'}</p></div>
              <div><p className="text-dust-grey/70">Cost Type</p><p className="font-medium text-espresso">{viewingBudget.cost_type}</p></div>
              <div><p className="text-dust-grey/70">Planned</p><p className="font-medium text-espresso">{formatCurrency(viewingBudget.planned_amount)}</p></div>
              <div><p className="text-dust-grey/70">Actual</p><p className="font-medium text-espresso">{formatCurrency(viewingBudget.actual_amount)}</p></div>
              <div><p className="text-dust-grey/70">Qty Planned</p><p className="font-medium text-espresso">{formatNumber(viewingBudget.quantity_planned)}</p></div>
              <div><p className="text-dust-grey/70">Qty Used</p><p className="font-medium text-espresso">{formatNumber(viewingBudget.quantity_used)}</p></div>
            </div>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(e)=>e.preventDefault()}>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Period" options={periodOptions} value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="Select period" required />
              <Select label="PIC" options={registeredPicSelectOptions} value={picId} onChange={(e) => setPicId(e.target.value)} placeholder="Pilih PIC terdaftar" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Platform" options={platformOptions} value={platform} onChange={(e) => setPlatform(e.target.value)} placeholder="Select platform" />
              <Input label="Campaign ID" placeholder="Campaign ID" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} />
            </div>
            <Input label="Cost Type" placeholder="Sample Products, Shipping, Rewards..." value={costType} onChange={(e) => setCostType(e.target.value)} required />
            <div className="grid grid-cols-3 gap-4">
              <CurrencyInput label="Planned Amount" placeholder="200.000.000" value={plannedAmount} onValueChange={setPlannedAmount} required />
              <Input label="Quantity Planned" type="number" placeholder="100" value={String(quantityPlanned)} onChange={(e) => setQuantityPlanned(Number(e.target.value) || 0)} />
              <CurrencyInput label="Unit Value" placeholder="50.000" value={unitValue} onValueChange={setUnitValue} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Quantity Used" type="number" placeholder="0" value={String(quantityUsed)} onChange={(e) => setQuantityUsed(Number(e.target.value) || 0)} />
              <CurrencyInput label="Actual Amount" placeholder="0" value={actualAmount} onValueChange={setActualAmount} />
            </div>
            <Select label="Status" options={statusOptions} value={status} onChange={(e) => setStatus(e.target.value)} placeholder="Select status" required />
            <Input label="Evidence URL" placeholder="https://..." value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} />
            <div>
              <label className="block text-sm font-medium text-espresso mb-1.5">Notes</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 border border-dust-grey/40 rounded-lg text-sm min-h-[80px] focus:outline-none focus:ring-2 focus:ring-espresso" placeholder="Additional notes..." />
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
