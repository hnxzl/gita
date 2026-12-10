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
import { DatePicker } from '@/components/ui/DatePicker';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { CreatorMentionSelect } from '@/components/ui/MentionSelect';
import { registeredPicSelectOptions } from '@/lib/masterOptions';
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
import {
  formatCurrency,
  formatDateTime,
} from '@/lib/utils';
import { type SampleItem, SampleStatus, COGSStatus } from '@/types';

const mockSamples = [
  { id: '1', creator_id: '1', campaign_id: '1', pic_id: 'pic-1', product_alias: 'Bite Cheese', normalized_alias: 'bite cheese', quantity: 2, unit_value: 50000, shipping_cost: 15000, sample_status: 'received' as SampleStatus, tracking_number: 'TRK123456', shipped_at: '2026-06-01T10:00:00Z', received_at: '2026-06-03T14:00:00Z', notes: '', cogs_mapping_id: 'map-1', cogs_unit_snapshot: 13536, sample_cogs: 27072, cogs_status: 'finance_pending' as COGSStatus, created_at: '2026-05-28T10:00:00Z', updated_at: '2026-06-03T14:00:00Z' },
  { id: '2', creator_id: '2', campaign_id: '1', pic_id: 'pic-2', product_alias: 'Bite Chocolate', normalized_alias: 'bite chocolate', quantity: 3, unit_value: 45000, shipping_cost: 15000, sample_status: 'shipped' as SampleStatus, tracking_number: 'TRK123457', shipped_at: '2026-06-05T10:00:00Z', received_at: null, notes: '', cogs_mapping_id: 'map-2', cogs_unit_snapshot: 12800, sample_cogs: 38400, cogs_status: 'finance_pending' as COGSStatus, created_at: '2026-06-01T10:00:00Z', updated_at: '2026-06-05T10:00:00Z' },
  { id: '3', creator_id: '3', campaign_id: '2', pic_id: 'pic-1', product_alias: 'Unknown Product', normalized_alias: 'unknown product', quantity: 1, unit_value: 60000, shipping_cost: 20000, sample_status: 'planned' as SampleStatus, tracking_number: null, shipped_at: null, received_at: null, notes: '', cogs_mapping_id: null, cogs_unit_snapshot: null, sample_cogs: null, cogs_status: 'unmapped' as COGSStatus, created_at: '2026-06-10T10:00:00Z', updated_at: '2026-06-10T10:00:00Z' },
  { id: '4', creator_id: '4', campaign_id: '1', pic_id: 'pic-3', product_alias: 'Bite Cheese', normalized_alias: 'bite cheese', quantity: 5, unit_value: 50000, shipping_cost: 25000, sample_status: 'ordered' as SampleStatus, tracking_number: null, shipped_at: null, received_at: null, notes: '', cogs_mapping_id: 'map-1', cogs_unit_snapshot: 13536, sample_cogs: 67680, cogs_status: 'finance_pending' as COGSStatus, created_at: '2026-06-08T10:00:00Z', updated_at: '2026-06-08T10:00:00Z' },
];

const statusOptions = ['planned', 'ordered', 'shipped', 'received', 'returned', 'cancelled'].map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }));
const cogsStatusOptions = ['unmapped', 'ambiguous', 'finance_pending', 'approved', 'not_calculable'].map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1).replace('_', ' ') }));

function getStatusVariant(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  const variants = { active: 'success', completed: 'success', approved: 'success', paid: 'success', in_progress: 'info', submitted: 'warning', pending: 'warning', planned: 'warning', scheduled: 'info', draft: 'warning', overdue: 'danger', cancelled: 'danger', rejected: 'danger', not_qualified: 'danger', finance_pending: 'warning', shipped: 'info', received: 'success', ordered: 'warning', unmapped: 'neutral', ambiguous: 'warning', not_calculable: 'neutral' };
  return variants[status] || 'neutral';
}

export function Samples() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [cogsFilter, setCogsFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSample, setEditingSample] = useState<SampleItem | null>(null);
  const [viewingSample, setViewingSample] = useState<SampleItem | null>(null);
  
  const filteredSamples = useMemo(() => mockSamples.filter(s => {
    const matchesSearch = s.product_alias.toLowerCase().includes(search.toLowerCase()) || s.creator_id.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || s.sample_status === statusFilter;
    const matchesCogs = !cogsFilter || s.cogs_status === cogsFilter;
    return matchesSearch && matchesStatus && matchesCogs;
  }), [search, statusFilter, cogsFilter]);

  const totals = useMemo(() => filteredSamples.reduce((acc, s) => ({
    qty: acc.qty + s.quantity,
    value: acc.value + (s.unit_value || 0) * s.quantity,
    shipping: acc.shipping + (s.shipping_cost || 0),
    cogs: acc.cogs + (s.sample_cogs || 0),
  }), { qty: 0, value: 0, shipping: 0, cogs: 0 }), [filteredSamples]);

  const viewSample = (s: SampleItem) => { setViewingSample(s); setIsModalOpen(true); };
  const editSample = (s: SampleItem) => { setEditingSample(s); setIsModalOpen(true); };
  const deleteSample = async (id: string) => {
    if (await confirmDialog({ title: 'Delete this sample?', icon: 'warning', confirmButtonText: 'Delete' })) {
      toast.info(`Delete: (${id})`);
    }
  };

  const saveButtonText = editingSample ? 'Save Changes' : 'Create Sample';

  const modalFooter = [
    <Button key="cancel" variant="ghost" onClick={() => { setIsModalOpen(false); setEditingSample(null); setViewingSample(null); }}>Cancel</Button>,
    (editingSample || !viewingSample) && <Button key="save" onClick={() => { setIsModalOpen(false); setEditingSample(null); }}>{saveButtonText}</Button>,
  ];

  const columns = [
    { accessorKey: 'product_alias', header: 'Product', cell: ({ row }) => <div><p className="font-medium text-espresso">{row.original.product_alias}</p><p className="text-xs text-dust-grey/70">Qty: {row.original.quantity}</p></div> },
    { accessorKey: 'creator_id', header: 'Creator', cell: ({ row }) => <span className="font-medium text-espresso">@{row.original.creator_id}</span> },
    { accessorKey: 'campaign_id', header: 'Campaign', cell: ({ row }) => <span className="text-espresso">{row.original.campaign_id || '-'}</span> },
    { accessorKey: 'sample_status', header: 'Status', cell: ({ row }) => <Badge variant={getStatusVariant(row.original.sample_status)} size="sm">{row.original.sample_status}</Badge> },
    { accessorKey: 'unit_value', header: 'Unit Value', cell: ({ row }) => <span className="font-mono text-espresso">{formatCurrency(row.original.unit_value)}</span> },
    { accessorKey: 'shipping_cost', header: 'Shipping', cell: ({ row }) => <span className="font-mono text-espresso">{formatCurrency(row.original.shipping_cost)}</span> },
    { accessorKey: 'cogs_status', header: 'COGS Status', cell: ({ row }) => <Badge variant={getStatusVariant(row.original.cogs_status)} size="sm">{row.original.cogs_status.replace('_', ' ')}</Badge> },
    { accessorKey: 'sample_cogs', header: 'Sample COGS', cell: ({ row }) => <span className="font-mono font-medium text-espresso">{row.original.sample_cogs ? formatCurrency(row.original.sample_cogs) : '-'}</span> },
    { id: 'actions', header: 'Actions', cell: ({ row }) => (<DropdownMenu trigger={<Button variant="ghost" size="sm" className="h-8 w-8 p-0"><MoreVerticalIcon size={18} /></Button>} align="right"><DropdownMenuItem icon={<EyeIcon size={14} />} onClick={() => viewSample(row.original)}>View</DropdownMenuItem><DropdownMenuItem icon={<EditIcon size={14} />} onClick={() => editSample(row.original)}>Edit</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem icon={<TrashIcon size={14} />} danger onClick={() => deleteSample(row.original.id)}>Delete</DropdownMenuItem></DropdownMenu>) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Samples</h1>
          <p className="text-dust-grey/70 mt-1">Track sample shipments and COGS</p>
        </div>
        <Button onClick={() => { setEditingSample(null); setIsModalOpen(true); }} icon={<PlusIcon size={18} />}>Add Sample</Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Total Quantity</p><p className="text-2xl font-bold text-espresso">{totals.qty}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Total Value</p><p className="text-2xl font-bold text-espresso">{formatCurrency(totals.value)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Total Shipping</p><p className="text-2xl font-bold text-espresso">{formatCurrency(totals.shipping)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Sample COGS</p><p className="text-2xl font-bold text-amber-600">{formatCurrency(totals.cogs)} <Badge variant="warning" size="sm" className="ml-2">Pending</Badge></p></Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" /><Input placeholder="Search samples..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
          <div className="flex flex-wrap gap-3">
            <Select placeholder="All Status" options={[{value:'',label:'All Status'},...statusOptions]} value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)} className="w-40" />
            <Select placeholder="COGS Status" options={[{value:'',label:'COGS Status'},...cogsStatusOptions]} value={cogsFilter} onChange={(e)=>setCogsFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={18} />} onClick={() => { setSearch(''); setStatusFilter(''); setCogsFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <Card variant="default" padding="none">
        <DataTable columns={columns} data={filteredSamples} onRowClick={viewSample} emptyMessage="No samples found" />
      </Card>

      <Modal isOpen={isModalOpen} onClose={()=>{setIsModalOpen(false);setEditingSample(null);setViewingSample(null);}} title={editingSample?'Edit Sample':viewingSample?'Sample Details':'Add Sample'} size="lg" footer={modalFooter}>
        {viewingSample && !editingSample ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Badge variant={getStatusVariant(viewingSample.sample_status)}>{viewingSample.sample_status}</Badge>
              <Badge variant={getStatusVariant(viewingSample.cogs_status)}>{viewingSample.cogs_status.replace('_',' ')}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-dust-grey/70">Product</p><p className="font-medium text-espresso">{viewingSample.product_alias}</p></div>
              <div><p className="text-dust-grey/70">Creator</p><p className="font-medium text-espresso">@{viewingSample.creator_id}</p></div>
              <div><p className="text-dust-grey/70">Campaign</p><p className="font-medium text-espresso">{viewingSample.campaign_id || '-'}</p></div>
              <div><p className="text-dust-grey/70">Quantity</p><p className="font-medium text-espresso">{viewingSample.quantity}</p></div>
              <div><p className="text-dust-grey/70">Unit Value</p><p className="font-medium text-espresso">{formatCurrency(viewingSample.unit_value)}</p></div>
              <div><p className="text-dust-grey/70">Shipping</p><p className="font-medium text-espresso">{formatCurrency(viewingSample.shipping_cost)}</p></div>
              <div><p className="text-dust-grey/70">Sample COGS</p><p className="font-medium text-amber-600">{viewingSample.sample_cogs ? formatCurrency(viewingSample.sample_cogs) : 'Not calculated'}</p></div>
              <div><p className="text-dust-grey/70">COGS/Unit</p><p className="font-medium text-espresso">{viewingSample.cogs_unit_snapshot ? formatCurrency(viewingSample.cogs_unit_snapshot) : '-'}</p></div>
              <div><p className="text-dust-grey/70">Tracking</p><p className="font-medium text-espresso">{viewingSample.tracking_number || '-'}</p></div>
              <div><p className="text-dust-grey/70">Shipped</p><p className="font-medium text-espresso">{viewingSample.shipped_at ? formatDateTime(viewingSample.shipped_at) : '-'}</p></div>
              <div><p className="text-dust-grey/70">Received</p><p className="font-medium text-espresso">{viewingSample.received_at ? formatDateTime(viewingSample.received_at) : '-'}</p></div>
            </div>
            {viewingSample.notes && <div><p className="text-sm text-dust-grey/70">Notes</p><p className="font-medium text-espresso">{viewingSample.notes}</p></div>}
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(e)=>e.preventDefault()}>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Product Alias" placeholder="Bite Cheese" required />
              <CreatorMentionSelect label="Creator (@username)" required />
            </div>
            <Input label="Campaign ID" placeholder="Campaign ID" />
            <div className="grid grid-cols-3 gap-4">
              <Input label="Quantity" type="number" placeholder="1" required />
              <CurrencyInput label="Unit Value" placeholder="50,000" />
              <CurrencyInput label="Shipping Cost" placeholder="15,000" />
            </div>
            <Select label="Status" options={statusOptions} placeholder="Select status" required />
            <Input label="Tracking Number" placeholder="TRK123456" />
            <div className="grid grid-cols-2 gap-4">
              <DatePicker label="Shipped At" />
              <DatePicker label="Received At" />
            </div>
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
