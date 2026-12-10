import { confirmDialog, toast } from '@/lib/alerts';
import { DatePicker } from '@/components/ui/DatePicker';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { CreatorMentionSelect } from '@/components/ui/MentionSelect';
import { registeredPicSelectOptions } from '@/lib/masterOptions';
import { useState, useMemo } from 'react';
import {
  PlusIcon,
  SearchIcon,
  FilterIcon,
  EditIcon,
  TrashIcon,
  EyeIcon,
  MoreVerticalIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  PackageIcon,
  BarChartIcon,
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
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/DropdownMenu';
import { formatCurrency, formatNumber, formatDate, formatDateTime, cn } from '@/lib/utils';
import { type Handover, HandoverType, HandoverStatus, QualificationStatus } from '@/types';

const mockHandovers = [
  { id: '1', creator_id: '1', campaign_id: '1', handover_type: 'sample' as HandoverType, status: 'pending' as HandoverStatus, pic_id: 'pic-1', due_date: '2026-11-10', completed_at: null, qualification_status: 'waiting_data' as QualificationStatus, qualification_deadline: '2026-11-10', qualification_notes: '', performance_gmv: null, performance_orders: null, performance_views: null, performance_contents: null, sample_items_count: 0, content_items_count: 0, notes: '', created_by: 'pic-1', created_at: '2026-11-04T10:00:00Z', updated_at: '2026-11-04T10:00:00Z' },
  { id: '2', creator_id: '2', campaign_id: '1', handover_type: 'activation' as HandoverType, status: 'in_progress' as HandoverStatus, pic_id: 'pic-2', due_date: '2026-10-21', completed_at: null, qualification_status: 'pending' as QualificationStatus, qualification_deadline: '2026-10-21', qualification_notes: 'Follow-up creator masukin grup', performance_gmv: null, performance_orders: null, performance_views: null, performance_contents: null, sample_items_count: 0, content_items_count: 0, notes: '', created_by: 'pic-2', created_at: '2026-08-21T10:00:00Z', updated_at: '2026-08-21T10:00:00Z' },
  { id: '3', creator_id: '3', campaign_id: '2', handover_type: 'first_content' as HandoverType, status: 'completed' as HandoverStatus, pic_id: 'pic-1', due_date: '2026-09-14', completed_at: '2026-09-10T14:00:00Z', qualification_status: 'pass' as QualificationStatus, qualification_deadline: '2026-09-10', qualification_notes: 'Follow-up creator done', performance_gmv: 500000000, performance_orders: 1250, performance_views: 450000, performance_contents: 12, sample_items_count: 2, content_items_count: 5, notes: '', created_by: 'pic-1', created_at: '2026-09-01T10:00:00Z', updated_at: '2026-09-10T14:00:00Z' },
];

const statusOptions = ['pending', 'in_progress', 'completed', 'blocked', 'cancelled'].map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }));
const typeOptions = ['sample', 'first_content', 'first_sale', 'repeat', 'activation'].map(t => ({ value: t, label: (t === 'first_content' ? 'First Content' : t === 'first_sale' ? 'First Sale' : t.charAt(0).toUpperCase() + t.slice(1)) }));
const qualificationOptions = ['pass', 'fail', 'pending', 'waiting_data'].map(q => ({ value: q, label: q.charAt(0).toUpperCase() + q.slice(1).replace("_", " ") }));

function getStatusVariant(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  const variants = { completed: 'success', in_progress: 'info', pending: 'warning', blocked: 'danger', cancelled: 'neutral' };
  return variants[status] || 'neutral';
}

function getQualificationVariant(status: string): 'success' | 'danger' | 'warning' | 'info' {
  const variants = { pass: 'success', fail: 'danger', pending: 'warning', waiting_data: 'info' };
  return variants[status] || 'warning';
}

function isOverdue(handover: Handover): boolean {
  if (handover.status === 'completed' || !handover.due_date) return false;
  return new Date(handover.due_date) < new Date();
}


const stats = [
  { label: 'Total Handovers', value: 3, icon: <PackageIcon size={24} />, color: 'bg-espresso/10 text-espresso' },
  { label: 'Overdue', value: 1, icon: <AlertTriangleIcon size={24} />, color: 'bg-red-100 text-red-600' },
  { label: 'Due Today', value: 0, icon: <ClockIcon size={24} />, color: 'bg-amber-100 text-amber-600' },
  { label: 'Pending Qualification', value: 2, icon: <CheckCircleIcon size={24} />, color: 'bg-amber-100 text-amber-600' },
];

export function Handover() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHandover, setEditingHandover] = useState<Handover | null>(null);
  const [viewingHandover, setViewingHandover] = useState<Handover | null>(null);

  const viewHandover = (h: Handover) => { setViewingHandover(h); setIsModalOpen(true); };
  const editHandover = (h: Handover) => { setEditingHandover(h); setIsModalOpen(true); };
  const deleteHandover = async (id: string) => {
    if (await confirmDialog({ title: 'Delete this handover?', icon: 'warning', confirmButtonText: 'Delete' })) {
      toast.info(`Delete: (${id})`);
    }
  };
  const openSamples = (id: string) => toast.info(`${'Open samples for:'} (${id})`);
  const openPerformance = (id: string) => toast.info(`${'Open performance for:'} (${id})`);

  const filteredHandovers = useMemo(() => mockHandovers.filter(h => {
    const matchesSearch = h.creator_id.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || h.status === statusFilter;
    const matchesType = !typeFilter || h.handover_type === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  }), [search, statusFilter, typeFilter]);

  const columns = [
    { accessorKey: 'creator_id', header: 'Creator', cell: ({ row }) => <span className="font-medium text-espresso">@{row.original.creator_id}</span> },
    { accessorKey: 'handover_type', header: 'Type', cell: ({ row }) => <Badge variant="info" size="sm">{row.original.handover_type.replace('_', ' ')}</Badge> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => { const status = row.original.status; const isDue = isOverdue(row.original); return <Badge variant={isDue ? 'danger' : getStatusVariant(status)} size="sm">{status}{isDue ? ' · Overdue' : ''}</Badge>; } },
    { accessorKey: 'qualification_status', header: 'Qualification', cell: ({ row }) => row.original.qualification_status ? <Badge variant={getQualificationVariant(row.original.qualification_status)} size="sm">{row.original.qualification_status.replace('_', ' ')}</Badge> : <span className="text-dust-grey/50">-</span> },
    { accessorKey: 'due_date', header: 'Due Date', cell: ({ row }) => { const due = row.original.due_date; const isDue = isOverdue(row.original); return <span className={cn(isDue ? 'text-red-600 font-medium' : 'text-espresso')}>{due ? formatDate(due) : '-'}</span>; } },
    { accessorKey: 'performance_gmv', header: 'GMV', cell: ({ row }) => row.original.performance_gmv ? <span className="font-mono text-right w-full inline-block text-espresso">{formatCurrency(row.original.performance_gmv)}</span> : <span className="text-dust-grey/50">WAITING DATA</span> },
    { accessorKey: 'performance_orders', header: 'Orders', cell: ({ row }) => row.original.performance_orders ? <span className="font-mono text-right w-full inline-block text-espresso">{formatNumber(row.original.performance_orders)}</span> : <span className="text-dust-grey/50">WAITING DATA</span> },
    { accessorKey: 'performance_views', header: 'Views', cell: ({ row }) => row.original.performance_views ? <span className="font-mono text-right w-full inline-block text-espresso">{formatNumber(row.original.performance_views)}</span> : <span className="text-dust-grey/50">WAITING DATA</span> },
    { accessorKey: 'sample_items_count', header: 'Samples', cell: ({ row }) => <span className="text-center font-medium text-espresso">{row.original.sample_items_count}</span> },
    { accessorKey: 'content_items_count', header: 'Content', cell: ({ row }) => <span className="text-center font-medium text-espresso">{row.original.content_items_count}</span> },
    { id: 'actions', header: 'Actions', cell: ({ row }) => (<DropdownMenu trigger={<Button variant="ghost" size="sm" className="h-8 w-8 p-0"><MoreVerticalIcon size={18} /></Button>} align="right"><DropdownMenuItem icon={<EyeIcon size={14} />} onClick={() => viewHandover(row.original)}>View Details</DropdownMenuItem><DropdownMenuItem icon={<EditIcon size={14} />} onClick={() => editHandover(row.original)}>Edit</DropdownMenuItem><DropdownMenuItem icon={<PackageIcon size={14} />} onClick={() => openSamples(row.original.id)}>Samples</DropdownMenuItem><DropdownMenuItem icon={<BarChartIcon size={14} />} onClick={() => openPerformance(row.original.id)}>Performance</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem icon={<TrashIcon size={14} />} danger onClick={() => deleteHandover(row.original.id)}>Delete</DropdownMenuItem></DropdownMenu>) },
  ];

  const saveButtonText = editingHandover ? 'Save Changes' : 'Create Handover';

  const modalFooter = [
    <Button key="cancel" variant="ghost" onClick={() => { setIsModalOpen(false); setEditingHandover(null); setViewingHandover(null); }}>Cancel</Button>,
    (editingHandover || !viewingHandover) && <Button key="save" onClick={() => { setIsModalOpen(false); setEditingHandover(null); }}>{saveButtonText}</Button>,
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Handover Tracker</h1>
          <p className="text-dust-grey/70 mt-1">Kelola handover sample, content, first sale & activation</p>
        </div>
        <Button onClick={() => { setEditingHandover(null); setIsModalOpen(true); }} icon={<PlusIcon size={18} />}>Input Handover</Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Card key={i} variant="default" padding="md" className="card-hover">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-dust-grey/70">{stat.label}</p>
                <p className="text-2xl font-bold text-espresso">{stat.value}</p>
              </div>
              <div className={cn('p-3 rounded-xl', stat.color)}>{stat.icon}</div>
            </div>
          </Card>
        ))}
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" /><Input placeholder="Cari creator..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
          <div className="flex flex-wrap gap-3">
            <Select placeholder="Semua Status" options={[{value:'',label:'Semua Status'},...statusOptions]} value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)} className="w-40" />
            <Select placeholder="Semua Tipe" options={[{value:'',label:'Semua Tipe'},...typeOptions]} value={typeFilter} onChange={(e)=>setTypeFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={18} />} onClick={() => { setSearch(''); setStatusFilter(''); setTypeFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <Card variant="default" padding="none">
        <DataTable columns={columns} data={filteredHandovers} onRowClick={viewHandover} emptyMessage="Tidak ada handover ditemukan" />
      </Card>

      <Modal isOpen={isModalOpen} onClose={()=>{setIsModalOpen(false);setEditingHandover(null);setViewingHandover(null);}} title={editingHandover?'Edit Handover':viewingHandover?'Detail Handover':'Input Handover'} size="xl" footer={modalFooter}>
        {viewingHandover && !editingHandover ? (
          <div className="space-y-6">
            <div className="flex items-center gap-3 flex-wrap">
              <Badge variant={isOverdue(viewingHandover) ? 'danger' : getStatusVariant(viewingHandover.status)}>{viewingHandover.status}{isOverdue(viewingHandover) ? ' · Overdue' : ''}</Badge>
              <Badge variant="info">{viewingHandover.handover_type.replace('_', ' ')}</Badge>
              {viewingHandover.qualification_status && <Badge variant={getQualificationVariant(viewingHandover.qualification_status)}>{viewingHandover.qualification_status.replace('_', ' ')}</Badge>}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div><p className="text-dust-grey/70">Creator</p><p className="font-medium text-espresso">@{viewingHandover.creator_id}</p></div>
              <div><p className="text-dust-grey/70">Campaign</p><p className="font-medium text-espresso">{viewingHandover.campaign_id || '-'}</p></div>
              <div><p className="text-dust-grey/70">PIC</p><p className="font-medium text-espresso">{viewingHandover.pic_id || '-'}</p></div>
              <div><p className="text-dust-grey/70">Tipe Handover</p><p className="font-medium text-espresso">{viewingHandover.handover_type.replace('_', ' ')}</p></div>
              <div><p className="text-dust-grey/70">Tenggat</p><p className={isOverdue(viewingHandover) ? 'font-medium text-red-600' : 'font-medium text-espresso'}>{viewingHandover.due_date ? formatDate(viewingHandover.due_date) : '-'}</p></div>
              <div><p className="text-dust-grey/70">Selesai</p><p className="font-medium text-espresso">{viewingHandover.completed_at ? formatDateTime(viewingHandover.completed_at) : '-'}</p></div>
              <div><p className="text-dust-grey/70">Kelayakan</p><p className="font-medium text-espresso">{viewingHandover.qualification_status ? viewingHandover.qualification_status.replace('_', ' ') : '-'}</p></div>
              <div><p className="text-dust-grey/70">Deadline Kelayakan</p><p className="font-medium text-espresso">{viewingHandover.qualification_deadline ? formatDate(viewingHandover.qualification_deadline) : '-'}</p></div>
            </div>

            <div className="border-t border-dust-grey/30 pt-4">
              <h4 className="font-medium text-espresso mb-3">Performa (Seller Center Import)</h4>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                <div><p className="text-dust-grey/70">GMV</p><p className="font-mono font-medium text-espresso">{viewingHandover.performance_gmv ? formatCurrency(viewingHandover.performance_gmv) : 'WAITING DATA'}</p></div>
                <div><p className="text-dust-grey/70">Order</p><p className="font-mono font-medium text-espresso">{viewingHandover.performance_orders ? formatNumber(viewingHandover.performance_orders) : 'WAITING DATA'}</p></div>
                <div><p className="text-dust-grey/70">Views</p><p className="font-mono font-medium text-espresso">{viewingHandover.performance_views ? formatNumber(viewingHandover.performance_views) : 'WAITING DATA'}</p></div>
                <div><p className="text-dust-grey/70">Konten</p><p className="font-mono font-medium text-espresso">{viewingHandover.performance_contents ? formatNumber(viewingHandover.performance_contents) : 'WAITING DATA'}</p></div>
              </div>
            </div>

            <div className="border-t border-dust-grey/30 pt-4">
              <h4 className="font-medium text-espresso mb-3">Sample & Content</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-dust-grey/70">Sample Items</p><p className="font-bold text-espresso">{viewingHandover.sample_items_count}</p></div>
                <div><p className="text-dust-grey/70">Content Items</p><p className="font-bold text-espresso">{viewingHandover.content_items_count}</p></div>
              </div>
            </div>

            {viewingHandover.qualification_notes && (
              <div className="border-t border-dust-grey/30 pt-4">
                <h4 className="font-medium text-espresso mb-3">Catatan Kelayakan</h4>
                <p className="text-espresso">{viewingHandover.qualification_notes}</p>
              </div>
            )}
            {viewingHandover.notes && (
              <div className="border-t border-dust-grey/30 pt-4">
                <h4 className="font-medium text-espresso mb-3">Catatan</h4>
                <p className="text-espresso">{viewingHandover.notes}</p>
              </div>
            )}
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(e)=>e.preventDefault()}>
            <div className="grid grid-cols-2 gap-4">
              <CreatorMentionSelect label="Creator (@username)" required />
              <Select label="Campaign" options={[{value:'',label:'Pilih Campaign'},{value:'1',label:'Campaign 1'},{value:'2',label:'Campaign 2'}]} placeholder="Pilih Campaign" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Tipe Handover" options={typeOptions} placeholder="Pilih tipe" required />
              <Select label="Status" options={statusOptions} placeholder="Pilih status" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select label="PIC" options={registeredPicSelectOptions} placeholder="Pilih PIC terdaftar" />
              <DatePicker label="Tenggat" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Kelayakan" options={qualificationOptions} placeholder="Pilih status kelayakan" />
              <DatePicker label="Deadline Kelayakan" />
            </div>
            <div className="grid grid-cols-4 gap-4">
              <CurrencyInput label="GMV" placeholder="0" />
              <Input label="Order" type="number" placeholder="0" />
              <Input label="Views" type="number" placeholder="0" />
              <Input label="Konten" type="number" placeholder="0" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Jumlah Sample" type="number" placeholder="0" />
              <Input label="Jumlah Content" type="number" placeholder="0" />
            </div>
            <div>
              <label className="block text-sm font-medium text-espresso mb-1.5">Catatan Kelayakan</label>
              <textarea className="w-full px-3 py-2 border border-dust-grey/40 rounded-lg text-sm min-h-[80px] focus:outline-none focus:ring-2 focus:ring-espresso" placeholder="Catatan kelayakan..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-espresso mb-1.5">Catatan</label>
              <textarea className="w-full px-3 py-2 border border-dust-grey/40 rounded-lg text-sm min-h-[80px] focus:outline-none focus:ring-2 focus:ring-espresso" placeholder="Catatan tambahan..." />
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
