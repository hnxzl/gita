import { confirmDialog, toast } from '@/lib/alerts';
import { recordActivity } from '@/lib/activityLog';
import { useEffect, useState, useMemo } from 'react';
import { PlusIcon, SearchIcon, FilterIcon, EditIcon, TrashIcon, EyeIcon, MoreVerticalIcon } from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { DatePicker } from '@/components/ui/DatePicker';
import { CreatorMentionSelect } from '@/components/ui/MentionSelect';
import { registeredCreators, registeredPicSelectOptions } from '@/lib/masterOptions';
import { fetchWorkspaceConfig, upsertWorkspaceConfig } from '@/lib/workspaceSync';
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
import { formatDate, formatDateTime } from '@/lib/utils';
import { type Action, ActionStage, ActionStatus, ActionDecision } from '@/types';

const mockActions = [
  { id: '1', creator_id: '1', campaign_id: '1', pic_id: 'pic-1', stage: 'content' as ActionStage, decision: 'proceed' as ActionDecision, bottleneck: 'Waiting for creator approval', action: 'Follow up on content draft', expected_impact: 'Launch on schedule', due_at: '2026-06-15T23:59:00Z', status: 'in_progress' as ActionStatus, completed_at: null, result: null, notes: 'Creator confirmed availability', created_at: '2026-06-01T10:00:00Z', updated_at: '2026-06-10T10:00:00Z' },
  { id: '2', creator_id: '2', campaign_id: '1', pic_id: 'pic-2', stage: 'negotiation' as ActionStage, decision: 'hold' as ActionDecision, bottleneck: 'Rate negotiation', action: 'Negotiate commission rate', expected_impact: 'Secure creator within budget', due_at: '2026-06-10T23:59:00Z', status: 'overdue' as ActionStatus, completed_at: null, result: null, notes: 'Creator requested higher rate', created_at: '2026-06-05T10:00:00Z', updated_at: '2026-06-10T10:00:00Z' },
  { id: '3', creator_id: '3', campaign_id: '2', pic_id: 'pic-1', stage: 'contract' as ActionStage, decision: 'proceed' as ActionDecision, bottleneck: null, action: 'Send contract for signature', expected_impact: 'Formalize partnership', due_at: '2026-06-20T23:59:00Z', status: 'pending' as ActionStatus, completed_at: null, result: null, notes: 'Contract drafted', created_at: '2026-06-08T10:00:00Z', updated_at: '2026-06-08T10:00:00Z' },
  { id: '4', creator_id: '1', campaign_id: '1', pic_id: 'pic-1', stage: 'review' as ActionStage, decision: 'proceed' as ActionDecision, bottleneck: null, action: 'Review content performance', expected_impact: 'Optimize future campaigns', due_at: '2026-06-25T23:59:00Z', status: 'completed' as ActionStatus, completed_at: '2026-06-12T14:00:00Z', result: 'Exceeded targets by 15%', notes: 'Great engagement', created_at: '2026-06-10T10:00:00Z', updated_at: '2026-06-12T14:00:00Z' },
];

const stageOptions = ['planning', 'outreach', 'negotiation', 'contract', 'content', 'live', 'post', 'review', 'payment', 'closed'].map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }));
const statusOptions = ['pending', 'in_progress', 'completed', 'cancelled', 'overdue'].map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1).replace('_', ' ') }));
const decisionOptions = ['proceed', 'revise', 'reject', 'hold'].map(d => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) }));

function getStatusVariant(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  const variants = { active: 'success', completed: 'success', approved: 'success', paid: 'success', in_progress: 'info', submitted: 'warning', pending: 'warning', planned: 'warning', scheduled: 'info', draft: 'warning', overdue: 'danger', cancelled: 'danger', rejected: 'danger', not_qualified: 'danger', finance_pending: 'warning', shipped: 'info', received: 'success', ordered: 'warning', unmapped: 'neutral', ambiguous: 'warning', not_calculable: 'neutral' };
  return variants[status] || 'neutral';
}

const ACTIONS_STORAGE_KEY = 'gita:actions:items-v1';

function loadActions(): Action[] {
  try {
    const raw = window.localStorage.getItem(ACTIONS_STORAGE_KEY);
    if (!raw) return mockActions;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as Action[]) : mockActions;
  } catch {
    return mockActions;
  }
}

export function Actions() {
  const [actions, setActions] = useState<Action[]>(loadActions);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAction, setEditingAction] = useState<Action | null>(null);
  const [viewingAction, setViewingAction] = useState<Action | null>(null);

  const [stage, setStage] = useState<string>('content');
  const [status, setStatus] = useState<string>('pending');
  const [creatorId, setCreatorId] = useState<string>('');
  const [campaignId, setCampaignId] = useState<string>('');
  const [actionText, setActionText] = useState<string>('');
  const [expectedImpact, setExpectedImpact] = useState<string>('');
  const [bottleneck, setBottleneck] = useState<string>('');
  const [decision, setDecision] = useState<string>('proceed');
  const [dueDate, setDueDate] = useState<string>('');
  const [picId, setPicId] = useState<string>(registeredPicSelectOptions[0]?.value || 'pic-1');
  const [notes, setNotes] = useState<string>('');

  useEffect(() => {
    let mounted = true;
    void fetchWorkspaceConfig<Action[]>('actions_items').then((remote) => {
      if (!mounted || !Array.isArray(remote) || remote.length === 0) return;
      setActions(remote);
      try { window.localStorage.setItem(ACTIONS_STORAGE_KEY, JSON.stringify(remote)); } catch { /* ignore */ }
    });
    return () => { mounted = false; };
  }, []);

  const updateActions = (updater: (prev: Action[]) => Action[]) => {
    setActions((prev) => {
      const next = updater(prev);
      void upsertWorkspaceConfig('actions_items', next);
      try { window.localStorage.setItem(ACTIONS_STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const getCreatorLabel = (id: string) => {
    const clean = id.replace(/^@/, '');
    const found = registeredCreators.find((c) => c.id === id || c.username === clean);
    return found ? `@${found.username} (${found.displayName})` : `@${clean}`;
  };

  const viewAction = (a: Action) => { setViewingAction(a); setEditingAction(null); setIsModalOpen(true); };
  const editAction = (a: Action) => {
    setEditingAction(a);
    setViewingAction(null);
    setStage(a.stage);
    setStatus(a.status);
    setCreatorId(a.creator_id);
    setCampaignId(a.campaign_id || '');
    setActionText(a.action || '');
    setExpectedImpact(a.expected_impact || '');
    setBottleneck(a.bottleneck || '');
    setDecision(a.decision || 'proceed');
    setDueDate(a.due_at ? a.due_at.slice(0, 10) : '');
    setPicId(a.pic_id || registeredPicSelectOptions[0]?.value || 'pic-1');
    setNotes(a.notes || '');
    setIsModalOpen(true);
  };
  const deleteAction = async (id: string) => {
    const confirmed = await confirmDialog({
      title: 'Delete this action?',
      text: 'This action item will be removed.',
      icon: 'warning',
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
    });
    if (!confirmed) return;
    updateActions((prev) => prev.filter((a) => a.id !== id));
    toast.success('Action deleted.');
  };

  const filteredActions = useMemo(() => actions.filter(a => {
    const q = search.trim().toLowerCase().replace(/^@/, '');
    const creatorLabel = getCreatorLabel(a.creator_id).toLowerCase();
    const matchesSearch = !q
      || (a.action || '').toLowerCase().includes(q)
      || a.creator_id.toLowerCase().includes(q)
      || creatorLabel.includes(q);
    const matchesStage = !stageFilter || a.stage === stageFilter;
    const matchesStatus = !statusFilter || a.status === statusFilter;
    return matchesSearch && matchesStage && matchesStatus;
  }), [actions, search, stageFilter, statusFilter]);

  const saveButtonText = editingAction ? 'Save Changes' : 'Create Action';

  const handleSaveAction = () => {
    if (!actionText.trim() || !creatorId.trim()) {
      toast.error('Creator (@username) dan Action wajib diisi.');
      return;
    }
    const now = new Date().toISOString();
    if (editingAction) {
      updateActions((prev) =>
        prev.map((a) =>
          a.id === editingAction.id
            ? {
                ...a,
                stage: stage as ActionStage,
                status: status as ActionStatus,
                creator_id: creatorId.trim(),
                campaign_id: campaignId.trim() || null,
                action: actionText.trim(),
                expected_impact: expectedImpact.trim() || null,
                bottleneck: bottleneck.trim() || null,
                decision: decision as ActionDecision,
                due_at: dueDate ? `${dueDate}T23:59:00Z` : a.due_at,
                pic_id: picId,
                notes: notes.trim() || null,
                updated_at: now,
              }
            : a
        )
      );
      toast.success('Action updated.');
    } else {
      const newAction: Action = {
        id: `act-${Date.now()}`,
        creator_id: creatorId.trim(),
        campaign_id: campaignId.trim() || null,
        pic_id: picId,
        stage: stage as ActionStage,
        decision: decision as ActionDecision,
        bottleneck: bottleneck.trim() || null,
        action: actionText.trim(),
        expected_impact: expectedImpact.trim() || null,
        due_at: dueDate ? `${dueDate}T23:59:00Z` : now,
        status: status as ActionStatus,
        completed_at: null,
        result: null,
        notes: notes.trim() || null,
        created_at: now,
        updated_at: now,
      };
      updateActions((prev) => [newAction, ...prev]);
      void recordActivity({
        section: 'Actions',
        action: 'create',
        summary: `Created action "${actionText.trim()}" for ${getCreatorLabel(creatorId.trim())}`,
      });
      toast.success('Action created.');
    }
    setIsModalOpen(false);
    setEditingAction(null);
  };

  const modalFooter = [
    <Button key="cancel" variant="ghost" onClick={() => { setIsModalOpen(false); setEditingAction(null); setViewingAction(null); }}>Cancel</Button>,
    (editingAction || !viewingAction) && <Button key="save" onClick={handleSaveAction}>{saveButtonText}</Button>,
  ];

  const columns = [
    { accessorKey: 'stage', header: 'Stage', cell: ({ row }) => <Badge variant="info" size="sm">{row.original.stage.charAt(0).toUpperCase() + row.original.stage.slice(1)}</Badge> },
    { accessorKey: 'creator_id', header: 'Creator', cell: ({ row }) => <span className="font-medium text-espresso">{getCreatorLabel(row.original.creator_id)}</span> },
    { accessorKey: 'campaign_id', header: 'Campaign', cell: ({ row }) => <span className="text-espresso">{row.original.campaign_id || '-'}</span> },
    { accessorKey: 'action', header: 'Action', cell: ({ row }) => <span className="text-espresso max-w-xs truncate block">{row.original.action || '-'}</span> },
    { accessorKey: 'due_at', header: 'Due Date', cell: ({ row }) => <span className={row.original.status === 'overdue' ? 'text-red-600 font-medium' : 'text-espresso'}>{row.original.due_at ? formatDate(row.original.due_at) : '-'}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={getStatusVariant(row.original.status)} size="sm">{row.original.status.charAt(0).toUpperCase() + row.original.status.slice(1).replace('_', ' ')}</Badge> },
    { accessorKey: 'decision', header: 'Decision', cell: ({ row }) => row.original.decision ? <Badge variant="neutral" size="sm">{row.original.decision}</Badge> : <span className="text-dust-grey/50">-</span> },
    { id: 'actions', header: 'Actions', cell: ({ row }) => (<DropdownMenu trigger={<Button variant="ghost" size="sm" className="h-8 w-8 p-0"><MoreVerticalIcon size={18} /></Button>} align="right"><DropdownMenuItem icon={<EyeIcon size={14} />} onClick={() => viewAction(row.original)}>View</DropdownMenuItem><DropdownMenuItem icon={<EditIcon size={14} />} onClick={() => editAction(row.original)}>Edit</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem icon={<TrashIcon size={14} />} danger onClick={() => deleteAction(row.original.id)}>Delete</DropdownMenuItem></DropdownMenu>) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Actions</h1>
          <p className="text-dust-grey/70 mt-1">Track and manage action items</p>
        </div>
        <Button onClick={() => {
          setEditingAction(null);
          setViewingAction(null);
          setStage('content');
          setStatus('pending');
          setCreatorId('');
          setCampaignId('');
          setActionText('');
          setExpectedImpact('');
          setBottleneck('');
          setDecision('proceed');
          setDueDate('');
          setPicId(registeredPicSelectOptions[0]?.value || 'pic-1');
          setNotes('');
          setIsModalOpen(true);
        }} icon={<PlusIcon size={18} />}>Add Action</Button>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" /><Input placeholder="Search actions or @creator..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
          <div className="flex flex-wrap gap-3">
            <Select placeholder="All Stages" options={[{value:'',label:'All Stages'},...stageOptions]} value={stageFilter} onChange={(e)=>setStageFilter(e.target.value)} className="w-40" />
            <Select placeholder="All Status" options={[{value:'',label:'All Status'},...statusOptions]} value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={18} />} onClick={() => { setSearch(''); setStageFilter(''); setStatusFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <Card variant="default" padding="none">
        <DataTable columns={columns} data={filteredActions} onRowClick={viewAction} emptyMessage="No actions found" />
      </Card>

      <Modal isOpen={isModalOpen} onClose={()=>{setIsModalOpen(false);setEditingAction(null);setViewingAction(null);}} title={editingAction?'Edit Action':viewingAction?'Action Details':'Add Action'} size="lg" footer={modalFooter}>
        {viewingAction && !editingAction ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Badge variant="info">{viewingAction.stage}</Badge>
              <Badge variant={getStatusVariant(viewingAction.status)}>{viewingAction.status}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-dust-grey/70">Creator</p><p className="font-medium text-espresso">@{viewingAction.creator_id}</p></div>
              <div><p className="text-dust-grey/70">Campaign</p><p className="font-medium text-espresso">{viewingAction.campaign_id || '-'}</p></div>
              <div><p className="text-dust-grey/70">PIC</p><p className="font-medium text-espresso">{viewingAction.pic_id || '-'}</p></div>
              <div><p className="text-dust-grey/70">Decision</p><p className="font-medium text-espresso">{viewingAction.decision || '-'}</p></div>
              <div><p className="text-dust-grey/70">Due Date</p><p className="font-medium text-espresso">{viewingAction.due_at ? formatDateTime(viewingAction.due_at) : '-'}</p></div>
              <div><p className="text-dust-grey/70">Completed</p><p className="font-medium text-espresso">{viewingAction.completed_at ? formatDateTime(viewingAction.completed_at) : '-'}</p></div>
            </div>
            {viewingAction.bottleneck && <div><p className="text-sm text-dust-grey/70">Bottleneck</p><p className="font-medium text-espresso">{viewingAction.bottleneck}</p></div>}
            {viewingAction.expected_impact && <div><p className="text-sm text-dust-grey/70">Expected Impact</p><p className="font-medium text-espresso">{viewingAction.expected_impact}</p></div>}
            {viewingAction.result && <div><p className="text-sm text-dust-grey/70">Result</p><p className="font-medium text-espresso">{viewingAction.result}</p></div>}
            {viewingAction.notes && <div><p className="text-sm text-dust-grey/70">Notes</p><p className="font-medium text-espresso">{viewingAction.notes}</p></div>}
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(e)=>e.preventDefault()}>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Stage" options={stageOptions} value={stage} onChange={(e) => setStage(e.target.value)} placeholder="Select stage" required />
              <Select label="Status" options={statusOptions} value={status} onChange={(e) => setStatus(e.target.value)} placeholder="Select status" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <CreatorMentionSelect label="Creator (@username)" value={creatorId} onChange={setCreatorId} required />
              <Input label="Campaign ID" placeholder="Campaign ID" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} />
            </div>
            <Input label="Action" placeholder="Describe the action" value={actionText} onChange={(e) => setActionText(e.target.value)} required />
            <Input label="Expected Impact" placeholder="What is the expected impact?" value={expectedImpact} onChange={(e) => setExpectedImpact(e.target.value)} />
            <Input label="Bottleneck" placeholder="Any blockers?" value={bottleneck} onChange={(e) => setBottleneck(e.target.value)} />
            <div className="grid grid-cols-2 gap-4">
              <Select label="Decision" options={decisionOptions} value={decision} onChange={(e) => setDecision(e.target.value)} placeholder="Select decision" />
              <DatePicker label="Due Date" value={dueDate} onChange={setDueDate} />
            </div>
            <Select label="PIC" options={registeredPicSelectOptions} value={picId} onChange={(e) => setPicId(e.target.value)} placeholder="Pilih PIC terdaftar" />
            <div>
              <label className="block text-sm font-medium text-espresso mb-1.5">Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 border border-dust-grey/40 rounded-lg text-sm min-h-[80px] focus:outline-none focus:ring-2 focus:ring-espresso"
                placeholder="Additional notes..."
              />
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
