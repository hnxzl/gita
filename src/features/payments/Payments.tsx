import { confirmDialog, toast } from '@/lib/alerts';
import { DatePicker } from '@/components/ui/DatePicker';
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
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { CreatorMentionSelect } from '@/components/ui/MentionSelect';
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
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import { type Payment, PaymentStatus } from '@/types';

const mockPayments = [
  { id: '1', creator_id: '1', campaign_id: '1', reward_sow: 'SOW-2026-001', amount_due: 67500000, due_date: '2026-06-15', payment_status: 'paid' as PaymentStatus, submitted_at: '2026-06-01T10:00:00Z', approved_at: '2026-06-05T14:00:00Z', paid_at: '2026-06-10T09:00:00Z', finance_reference: 'FIN-2026-045', notes: 'Paid on time', updated_at: '2026-06-10T09:00:00Z' },
  { id: '2', creator_id: '2', campaign_id: '1', reward_sow: 'SOW-2026-002', amount_due: 57000000, due_date: '2026-06-20', payment_status: 'approved' as PaymentStatus, submitted_at: '2026-06-05T10:00:00Z', approved_at: '2026-06-08T11:00:00Z', paid_at: null, finance_reference: 'FIN-2026-046', notes: 'Approved, awaiting payment', updated_at: '2026-06-08T11:00:00Z' },
  { id: '3', creator_id: '3', campaign_id: '2', reward_sow: 'SOW-2026-003', amount_due: 48000000, due_date: '2026-06-25', payment_status: 'submitted' as PaymentStatus, submitted_at: '2026-06-10T10:00:00Z', approved_at: null, paid_at: null, finance_reference: null, notes: 'Under finance review', updated_at: '2026-06-10T10:00:00Z' },
  { id: '4', creator_id: '4', campaign_id: '1', reward_sow: 'SOW-2026-004', amount_due: 43500000, due_date: '2026-06-10', payment_status: 'overdue' as PaymentStatus, submitted_at: '2026-06-01T10:00:00Z', approved_at: null, paid_at: null, finance_reference: null, notes: 'Past due date', updated_at: '2026-06-10T10:00:00Z' },
  { id: '5', creator_id: '5', campaign_id: '1', reward_sow: 'SOW-2026-005', amount_due: 37500000, due_date: '2026-07-01', payment_status: 'pending' as PaymentStatus, submitted_at: null, approved_at: null, paid_at: null, finance_reference: null, notes: 'Not yet submitted', updated_at: '2026-06-10T10:00:00Z' },
];

const statusOptions = ['pending', 'submitted', 'approved', 'paid', 'rejected', 'cancelled', 'overdue'].map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }));

function getStatusVariant(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  const variants = { active: 'success', completed: 'success', approved: 'success', paid: 'success', in_progress: 'info', submitted: 'warning', pending: 'warning', planned: 'warning', scheduled: 'info', draft: 'warning', overdue: 'danger', cancelled: 'danger', rejected: 'danger', not_qualified: 'danger', finance_pending: 'warning', shipped: 'info', received: 'success', ordered: 'warning', unmapped: 'neutral', ambiguous: 'warning', not_calculable: 'neutral' };
  return variants[status] || 'neutral';
}

export function Payments() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [viewingPayment, setViewingPayment] = useState<Payment | null>(null);

  const viewPayment = (p: Payment) => { setViewingPayment(p); setIsModalOpen(true); };
  const editPayment = (p: Payment) => { setEditingPayment(p); setIsModalOpen(true); };
  const deletePayment = async (id: string) => {
    if (await confirmDialog({ title: 'Delete this payment?', icon: 'warning', confirmButtonText: 'Delete' })) {
      toast.info(`Delete: (${id})`);
    }
  };

  const filteredPayments = useMemo(() => mockPayments.filter(p => {
    const matchesSearch = p.creator_id.toLowerCase().includes(search.toLowerCase()) || (p.reward_sow || '').toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || p.payment_status === statusFilter;
    return matchesSearch && matchesStatus;
  }), [search, statusFilter]);

  const totals = useMemo(() => filteredPayments.reduce((acc, p) => {
    acc.total += p.amount_due;
    if (p.payment_status === 'paid') acc.paid += p.amount_due;
    if (p.payment_status === 'overdue') acc.overdue += p.amount_due;
    if (p.payment_status === 'pending' || p.payment_status === 'submitted') acc.pending += p.amount_due;
    return acc;
  }, { total: 0, paid: 0, pending: 0, overdue: 0 }), [filteredPayments]);

  const saveButtonText = editingPayment ? 'Save Changes' : 'Create Payment';

  const modalFooter = [
    <Button key="cancel" variant="ghost" onClick={() => { setIsModalOpen(false); setEditingPayment(null); setViewingPayment(null); }}>Cancel</Button>,
    (editingPayment || !viewingPayment) && <Button key="save" onClick={() => { setIsModalOpen(false); setEditingPayment(null); }}>{saveButtonText}</Button>,
  ];

  const columns = [
    { accessorKey: 'creator_id', header: 'Creator', cell: ({ row }) => <span className="font-medium text-espresso">@{row.original.creator_id}</span> },
    { accessorKey: 'campaign_id', header: 'Campaign', cell: ({ row }) => <span className="text-espresso">{row.original.campaign_id || '-'}</span> },
    { accessorKey: 'reward_sow', header: 'SOW', cell: ({ row }) => <span className="font-mono text-sm text-espresso">{row.original.reward_sow || '-'}</span> },
    { accessorKey: 'amount_due', header: 'Amount Due', cell: ({ row }) => <span className="font-mono font-medium text-right w-full inline-block text-espresso">{formatCurrency(row.original.amount_due)}</span> },
    { accessorKey: 'due_date', header: 'Due Date', cell: ({ row }) => <span className={row.original.payment_status === 'overdue' ? 'text-red-600 font-medium' : 'text-espresso'}>{formatDate(row.original.due_date)}</span> },
    { accessorKey: 'payment_status', header: 'Status', cell: ({ row }) => <Badge variant={getStatusVariant(row.original.payment_status)} size="sm">{row.original.payment_status}</Badge> },
    { accessorKey: 'finance_reference', header: 'Finance Ref', cell: ({ row }) => <span className="font-mono text-sm text-espresso">{row.original.finance_reference || '-'}</span> },
    { id: 'actions', header: 'Actions', cell: ({ row }) => (<DropdownMenu trigger={<Button variant="ghost" size="sm" className="h-8 w-8 p-0"><MoreVerticalIcon size={18} /></Button>} align="right"><DropdownMenuItem icon={<EyeIcon size={14} />} onClick={() => viewPayment(row.original)}>View</DropdownMenuItem><DropdownMenuItem icon={<EditIcon size={14} />} onClick={() => editPayment(row.original)}>Edit</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem icon={<TrashIcon size={14} />} danger onClick={() => deletePayment(row.original.id)}>Delete</DropdownMenuItem></DropdownMenu>) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Payments</h1>
          <p className="text-dust-grey/70 mt-1">Track creator payments and finance status</p>
        </div>
        <Button onClick={() => { setEditingPayment(null); setIsModalOpen(true); }} icon={<PlusIcon size={18} />}>Add Payment</Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Total Due</p><p className="text-2xl font-bold text-espresso">{formatCurrency(totals.total)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Paid</p><p className="text-2xl font-bold text-green-600">{formatCurrency(totals.paid)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Pending</p><p className="text-2xl font-bold text-amber-600">{formatCurrency(totals.pending)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Overdue</p><p className="text-2xl font-bold text-red-600">{formatCurrency(totals.overdue)}</p></Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" /><Input placeholder="Search payments..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
          <div className="flex flex-wrap gap-3">
            <Select placeholder="All Status" options={[{value:'',label:'All Status'},...statusOptions]} value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={18} />} onClick={() => { setSearch(''); setStatusFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <Card variant="default" padding="none">
        <DataTable columns={columns} data={filteredPayments} onRowClick={viewPayment} emptyMessage="No payments found" />
      </Card>

      <Modal isOpen={isModalOpen} onClose={()=>{setIsModalOpen(false);setEditingPayment(null);setViewingPayment(null);}} title={editingPayment?'Edit Payment':viewingPayment?'Payment Details':'Add Payment'} size="lg" footer={modalFooter}>
        {viewingPayment && !editingPayment ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3"><Badge variant={getStatusVariant(viewingPayment.payment_status)}>{viewingPayment.payment_status}</Badge></div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-dust-grey/70">Creator</p><p className="font-medium text-espresso">@{viewingPayment.creator_id}</p></div>
              <div><p className="text-dust-grey/70">Campaign</p><p className="font-medium text-espresso">{viewingPayment.campaign_id || '-'}</p></div>
              <div><p className="text-dust-grey/70">SOW</p><p className="font-medium text-espresso">{viewingPayment.reward_sow || '-'}</p></div>
              <div><p className="text-dust-grey/70">Amount Due</p><p className="font-medium text-espresso">{formatCurrency(viewingPayment.amount_due)}</p></div>
              <div><p className="text-dust-grey/70">Due Date</p><p className="font-medium text-espresso">{formatDate(viewingPayment.due_date)}</p></div>
              <div><p className="text-dust-grey/70">Finance Ref</p><p className="font-medium text-espresso">{viewingPayment.finance_reference || '-'}</p></div>
              <div><p className="text-dust-grey/70">Submitted</p><p className="font-medium text-espresso">{viewingPayment.submitted_at ? formatDateTime(viewingPayment.submitted_at) : '-'}</p></div>
              <div><p className="text-dust-grey/70">Approved</p><p className="font-medium text-espresso">{viewingPayment.approved_at ? formatDateTime(viewingPayment.approved_at) : '-'}</p></div>
              <div><p className="text-dust-grey/70">Paid</p><p className="font-medium text-espresso">{viewingPayment.paid_at ? formatDateTime(viewingPayment.paid_at) : '-'}</p></div>
            </div>
            {viewingPayment.notes && <div><p className="text-sm text-dust-grey/70">Notes</p><p className="font-medium text-espresso">{viewingPayment.notes}</p></div>}
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(e)=>e.preventDefault()}>
            <div className="grid grid-cols-2 gap-4">
              <CreatorMentionSelect label="Creator (@username)" required />
              <Input label="Campaign ID" placeholder="Campaign ID" />
            </div>
            <Input label="SOW Reference" placeholder="SOW-2026-XXX" />
            <div className="grid grid-cols-2 gap-4">
              <CurrencyInput label="Amount Due" placeholder="50,000,000" required />
              <DatePicker label="Due Date" />
            </div>
            <Select label="Status" options={statusOptions} placeholder="Select status" required />
            <Input label="Finance Reference" placeholder="FIN-2026-XXX" />
            <div className="grid grid-cols-3 gap-4">
              <DatePicker label="Submitted At" />
              <DatePicker label="Approved At" />
              <DatePicker label="Paid At" />
            </div>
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
