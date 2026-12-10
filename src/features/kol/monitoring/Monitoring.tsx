import { useState, useMemo } from 'react';
import {
  SearchIcon,
  FilterIcon,
  EditIcon,
  EyeIcon,
  MoreVerticalIcon,
  DownloadIcon,
  RefreshCwIcon,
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
import {
  DropdownMenu,
  DropdownMenuItem,
} from '@/components/ui/DropdownMenu';
import {
  formatDateTime,
  sanitizeExternalUrl,
} from '@/lib/utils';
import { MonitoringLog, KPIEvidenceLog } from '../types';

const mockMonitoring: MonitoringLog[] = [
  { id: '1', content_id: 'CONT-001', checkpoint: 'H+1', views: 52000, engagement: 2565, verification_status: 'verified', evidence_url: 'https://example.com/evidence/h1-1', evaluator_id: 'eval-1', evaluated_at: '2026-11-06T10:00:00Z', notes: 'Good initial traction', created_at: '2026-11-06T10:00:00Z', updated_at: '2026-11-06T10:00:00Z' },
  { id: '2', content_id: 'CONT-001', checkpoint: 'H+7', views: 68000, engagement: 3200, verification_status: 'verified', evidence_url: 'https://example.com/evidence/h7-1', evaluator_id: 'eval-1', evaluated_at: '2026-11-12T10:00:00Z', notes: 'Steady growth', created_at: '2026-11-12T10:00:00Z', updated_at: '2026-11-12T10:00:00Z' },
  { id: '3', content_id: 'CONT-003', checkpoint: 'H+1', views: 42000, engagement: 3620, verification_status: 'verified', evidence_url: 'https://example.com/evidence/h1-3', evaluator_id: 'eval-2', evaluated_at: '2026-11-11T10:00:00Z', notes: 'High engagement rate', created_at: '2026-11-11T10:00:00Z', updated_at: '2026-11-11T10:00:00Z' },
  { id: '4', content_id: 'CONT-004', checkpoint: 'H+1', views: 750000, engagement: 26150, verification_status: 'verified', evidence_url: 'https://example.com/evidence/h1-4', evaluator_id: 'eval-3', evaluated_at: '2026-11-16T10:00:00Z', notes: 'Viral potential', created_at: '2026-11-16T10:00:00Z', updated_at: '2026-11-16T10:00:00Z' },
  { id: '5', content_id: 'CONT-004', checkpoint: 'H+7', views: 920000, engagement: 32000, verification_status: 'verified', evidence_url: 'https://example.com/evidence/h7-4', evaluator_id: 'eval-3', evaluated_at: '2026-11-22T10:00:00Z', notes: 'Strong sustained growth', created_at: '2026-11-22T10:00:00Z', updated_at: '2026-11-22T10:00:00Z' },
  { id: '6', content_id: 'CONT-005', checkpoint: 'H+1', views: 45000, engagement: 3500, verification_status: 'pending', evidence_url: null, evaluator_id: 'eval-2', evaluated_at: null, notes: 'Awaiting verification', created_at: '2026-11-09T10:00:00Z', updated_at: '2026-11-09T10:00:00Z' },
  { id: '7', content_id: 'CONT-006', checkpoint: 'H+1', views: 28000, engagement: 2675, verification_status: 'disputed', evidence_url: 'https://example.com/evidence/dispute-6', evaluator_id: 'eval-1', evaluated_at: '2026-11-13T10:00:00Z', notes: 'View count discrepancy', created_at: '2026-11-13T10:00:00Z', updated_at: '2026-11-13T10:00:00Z' },
  { id: '8', content_id: 'CONT-002', checkpoint: 'H+1', views: 38000, engagement: 1475, verification_status: 'verified', evidence_url: 'https://example.com/evidence/h1-2', evaluator_id: 'eval-2', evaluated_at: '2026-11-07T10:00:00Z', notes: 'Normal story performance', created_at: '2026-11-07T10:00:00Z', updated_at: '2026-11-07T10:00:00Z' },
];

const mockKPIEvidence: KPIEvidenceLog[] = [
  { id: '1', specialist_id: 'spec-1', specialist_role: 'campaign_partnership', metric: 'Qualified Deals', period: '2026-11', actual: 18, target: 15, achievement: 120, status: 'exceeded', evidence_url: 'https://example.com/evidence/kpi-1', data_gate: 'validated', created_at: '2026-11-15', updated_at: '2026-11-15' },
  { id: '2', specialist_id: 'spec-1', specialist_role: 'campaign_partnership', metric: 'Publish SLA', period: '2026-11', actual: 92, target: 90, achievement: 102.2, status: 'exceeded', evidence_url: 'https://example.com/evidence/kpi-2', data_gate: 'validated', created_at: '2026-11-15', updated_at: '2026-11-15' },
  { id: '3', specialist_id: 'spec-2', specialist_role: 'monitoring_reporting', metric: 'Coverage', period: '2026-11', actual: 88, target: 85, achievement: 103.5, status: 'exceeded', evidence_url: 'https://example.com/evidence/kpi-3', data_gate: 'provisional', created_at: '2026-11-15', updated_at: '2026-11-15' },
  { id: '4', specialist_id: 'spec-2', specialist_role: 'monitoring_reporting', metric: 'Data Integrity', period: '2026-11', actual: 95, target: 95, achievement: 100, status: 'on_track', evidence_url: 'https://example.com/evidence/kpi-4', data_gate: 'validated', created_at: '2026-11-15', updated_at: '2026-11-15' },
  { id: '5', specialist_id: 'spec-2', specialist_role: 'monitoring_reporting', metric: 'Reporting SLA', period: '2026-11', actual: 82, target: 90, achievement: 91.1, status: 'at_risk', evidence_url: 'https://example.com/evidence/kpi-5', data_gate: 'estimated', created_at: '2026-11-15', updated_at: '2026-11-15' },
];

const checkpointOptions = ['H+1', 'H+7', 'H+30', 'Final'].map(c => ({ value: c, label: c }));
const verificationOptions = ['verified', 'pending', 'disputed'].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }));
const roleOptions = ['campaign_partnership', 'monitoring_reporting'].map(r => ({ value: r, label: r.replace('_', ' ') }));

function getVerificationVariant(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  return status === 'verified' ? 'success' : status === 'pending' ? 'warning' : 'danger';
}

function getKPIStatusVariant(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  return status === 'exceeded' ? 'success' : status === 'on_track' ? 'info' : 'danger';
}

function getDataGateVariant(gate: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  return gate === 'validated' ? 'success' : gate === 'provisional' ? 'warning' : 'info';
}

export function Monitoring() {
  const [activeTab, setActiveTab] = useState<'monitoring' | 'kpi'>('monitoring');
  const [search, setSearch] = useState('');
  const [checkpointFilter, setCheckpointFilter] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('');
  const [evaluatorFilter, setEvaluatorFilter] = useState('');
  const [kpiRoleFilter, setKpiRoleFilter] = useState('');
  const [kpiStatusFilter, setKpiStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingMonitoring, setViewingMonitoring] = useState<MonitoringLog | null>(null);
  const [editingMonitoring, setEditingMonitoring] = useState<MonitoringLog | null>(null);

  const viewMonitoring = (m: MonitoringLog) => { setViewingMonitoring(m); setIsModalOpen(true); };
  const editMonitoring = (m: MonitoringLog) => { setEditingMonitoring(m); setIsModalOpen(true); };

  const filteredMonitoring = useMemo(() => mockMonitoring.filter(m => {
    const matchesSearch = m.content_id.toLowerCase().includes(search.toLowerCase()) || m.evaluator_id.toLowerCase().includes(search.toLowerCase());
    const matchesCheckpoint = !checkpointFilter || m.checkpoint === checkpointFilter;
    const matchesVerification = !verificationFilter || m.verification_status === verificationFilter;
    const matchesEvaluator = !evaluatorFilter || m.evaluator_id === evaluatorFilter;
    return matchesSearch && matchesCheckpoint && matchesVerification && matchesEvaluator;
  }), [search, checkpointFilter, verificationFilter, evaluatorFilter]);

  const evaluators = useMemo(() => [...new Set(mockMonitoring.map(m => m.evaluator_id))], []);

  const filteredKPI = useMemo(() => mockKPIEvidence.filter(k => {
    const matchesRole = !kpiRoleFilter || k.specialist_role === kpiRoleFilter;
    const matchesStatus = !kpiStatusFilter || k.status === kpiStatusFilter;
    return matchesRole && matchesStatus;
  }), [kpiRoleFilter, kpiStatusFilter]);

  const monitoringColumns = [
    { accessorKey: 'content_id', header: 'Content ID', cell: ({ row }) => <span className="font-mono text-sm text-espresso">{row.original.content_id}</span> },
    { accessorKey: 'checkpoint', header: 'Checkpoint', cell: ({ row }) => <Badge variant="info" size="sm">{row.original.checkpoint}</Badge> },
    { accessorKey: 'views', header: 'Views', cell: ({ row }) => <span className="font-mono text-right text-espresso">{row.original.views.toLocaleString()}</span> },
    { accessorKey: 'engagement', header: 'Engagement', cell: ({ row }) => <span className="font-mono text-right text-espresso">{row.original.engagement.toLocaleString()}</span> },
    { accessorKey: 'verification_status', header: 'Verification', cell: ({ row }) => <Badge variant={getVerificationVariant(row.original.verification_status)} size="sm">{row.original.verification_status}</Badge> },
    { accessorKey: 'evidence_url', header: 'Evidence', cell: ({ row }) => { const safeUrl = sanitizeExternalUrl(row.original.evidence_url); return safeUrl ? <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => window.open(safeUrl, '_blank', 'noopener,noreferrer')}>📄</Button> : <span className="text-dust-grey/50">-</span>; } },
    { accessorKey: 'evaluator_id', header: 'Evaluator', cell: ({ row }) => <span className="text-espresso">{row.original.evaluator_id}</span> },
    { accessorKey: 'evaluated_at', header: 'Evaluated At', cell: ({ row }) => <span className="text-espresso">{row.original.evaluated_at ? formatDateTime(row.original.evaluated_at) : '-'}</span> },
    { accessorKey: 'notes', header: 'Notes', cell: ({ row }) => <span className="text-espresso max-w-xs truncate block">{row.original.notes || '-'}</span> },
    { id: 'actions', header: 'Actions', cell: ({ row }) => (<DropdownMenu trigger={<Button variant="ghost" size="sm" className="h-8 w-8 p-0"><MoreVerticalIcon size={18} /></Button>} align="right"><DropdownMenuItem icon={<EyeIcon size={14} />} onClick={() => viewMonitoring(row.original)}>View</DropdownMenuItem><DropdownMenuItem icon={<EditIcon size={14} />} onClick={() => editMonitoring(row.original)}>Edit</DropdownMenuItem></DropdownMenu>) },
  ];

  const kpiColumns = [
    { accessorKey: 'specialist_id', header: 'Specialist', cell: ({ row }) => <span className="font-medium text-espresso">{row.original.specialist_id}</span> },
    { accessorKey: 'specialist_role', header: 'Role', cell: ({ row }) => <Badge variant="info" size="sm">{row.original.specialist_role.replace('_', ' ')}</Badge> },
    { accessorKey: 'metric', header: 'Metric', cell: ({ row }) => <span className="font-medium text-espresso">{row.original.metric}</span> },
    { accessorKey: 'period', header: 'Period', cell: ({ row }) => <span className="text-espresso">{row.original.period}</span> },
    { accessorKey: 'actual', header: 'Actual', cell: ({ row }) => <span className="font-mono text-right text-espresso">{row.original.actual}</span> },
    { accessorKey: 'target', header: 'Target', cell: ({ row }) => <span className="font-mono text-right text-espresso">{row.original.target}</span> },
    { accessorKey: 'achievement', header: 'Achievement %', cell: ({ row }) => <span className="font-mono text-right text-espresso">{row.original.achievement.toFixed(1)}%</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={getKPIStatusVariant(row.original.status)} size="sm">{row.original.status}</Badge> },
    { accessorKey: 'data_gate', header: 'Data Gate', cell: ({ row }) => <Badge variant={getDataGateVariant(row.original.data_gate)} size="sm">{row.original.data_gate}</Badge> },
    { accessorKey: 'evidence_url', header: 'Evidence', cell: ({ row }) => { const safeUrl = sanitizeExternalUrl(row.original.evidence_url); return safeUrl ? <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => window.open(safeUrl, '_blank', 'noopener,noreferrer')}>📄</Button> : <span className="text-dust-grey/50">-</span>; } },
  ];

  const monitoringStats = useMemo(() => {
    const total = filteredMonitoring.length;
    const verified = filteredMonitoring.filter(m => m.verification_status === 'verified').length;
    const pending = filteredMonitoring.filter(m => m.verification_status === 'pending').length;
    const disputed = filteredMonitoring.filter(m => m.verification_status === 'disputed').length;
    return { total, verified, pending, disputed };
  }, [filteredMonitoring]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Monitoring & KPI Evidence</h1>
          <p className="text-dust-grey/70 mt-1">H+1/H+7/H+30 snapshots, verification, evidence, evaluation</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" icon={<DownloadIcon size={16} />}>Export</Button>
          <Button variant="outline" icon={<RefreshCwIcon size={16} />}>Refresh</Button>
        </div>
      </div>

      <div className="flex gap-2 border-b border-dust-grey/30">
        <button
          onClick={() => setActiveTab('monitoring')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'monitoring' ? 'border-espresso text-espresso' : 'border-transparent text-dust-grey/60 hover:text-espresso'}`}
        >
          Content Monitoring
        </button>
        <button
          onClick={() => setActiveTab('kpi')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'kpi' ? 'border-espresso text-espresso' : 'border-transparent text-dust-grey/60 hover:text-espresso'}`}
        >
          KPI Evidence Log
        </button>
      </div>

      {activeTab === 'monitoring' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Total Records</p><p className="text-2xl font-bold text-espresso">{monitoringStats.total}</p></Card>
            <Card variant="default" padding="md" className="border-l-4 border-l-green-500"><p className="text-sm text-dust-grey/70">Verified</p><p className="text-2xl font-bold text-green-600">{monitoringStats.verified}</p></Card>
            <Card variant="default" padding="md" className="border-l-4 border-l-amber-500"><p className="text-sm text-dust-grey/70">Pending</p><p className="text-2xl font-bold text-amber-600">{monitoringStats.pending}</p></Card>
            <Card variant="default" padding="md" className="border-l-4 border-l-red-500"><p className="text-sm text-dust-grey/70">Disputed</p><p className="text-2xl font-bold text-red-600">{monitoringStats.disputed}</p></Card>
          </div>

          <Card variant="default" padding="md">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" /><Input placeholder="Search monitoring..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
              <div className="flex flex-wrap gap-3">
                <Select placeholder="All Checkpoints" options={[{value:'',label:'All Checkpoints'},...checkpointOptions]} value={checkpointFilter} onChange={(e)=>setCheckpointFilter(e.target.value)} className="w-36" />
                <Select placeholder="All Verification" options={[{value:'',label:'All Verification'},...verificationOptions]} value={verificationFilter} onChange={(e)=>setVerificationFilter(e.target.value)} className="w-36" />
                <Select placeholder="All Evaluators" options={[{value:'',label:'All Evaluators'},...evaluators.map(e => ({value:e,label:e}))]} value={evaluatorFilter} onChange={(e)=>setEvaluatorFilter(e.target.value)} className="w-36" />
                <Button variant="outline" icon={<FilterIcon size={18} />}>Filters</Button>
              </div>
            </div>
          </Card>

          <Card variant="default" padding="none">
            <DataTable columns={monitoringColumns} data={filteredMonitoring} onRowClick={viewMonitoring} emptyMessage="No monitoring records found" />
          </Card>
        </>
      )}

      {activeTab === 'kpi' && (
        <>
          <Card variant="default" padding="md">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dust-grey/60" /><Input placeholder="Search KPI evidence..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
              <div className="flex flex-wrap gap-3">
                <Select placeholder="All Roles" options={[{value:'',label:'All Roles'},...roleOptions]} value={kpiRoleFilter} onChange={(e)=>setKpiRoleFilter(e.target.value)} className="w-48" />
                <Select placeholder="All Status" options={[{value:'',label:'All Status'},{value:'exceeded',label:'Exceeded'},{value:'on_track',label:'On Track'},{value:'at_risk',label:'At Risk'}]} value={kpiStatusFilter} onChange={(e)=>setKpiStatusFilter(e.target.value)} className="w-36" />
                <Button variant="outline" icon={<FilterIcon size={18} />}>Filters</Button>
              </div>
            </div>
          </Card>

          <Card variant="default" padding="none">
            <DataTable columns={kpiColumns} data={filteredKPI} emptyMessage="No KPI evidence records found" />
          </Card>
        </>
      )}

      <Modal isOpen={isModalOpen} onClose={()=>{setIsModalOpen(false);setEditingMonitoring(null);setViewingMonitoring(null);}} title={editingMonitoring?'Edit Monitoring':viewingMonitoring?'Monitoring Details':'Monitoring Details'} size="lg" footer={[
        <Button key="cancel" variant="ghost" onClick={() => { setIsModalOpen(false); setEditingMonitoring(null); setViewingMonitoring(null); }}>Cancel</Button>,
        (editingMonitoring || !viewingMonitoring) && <Button key="save" onClick={() => { setIsModalOpen(false); setEditingMonitoring(null); }}>Save</Button>,
      ]}>
        {viewingMonitoring && !editingMonitoring ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Badge variant="info">{viewingMonitoring.checkpoint}</Badge>
              <Badge variant={getVerificationVariant(viewingMonitoring.verification_status)}>{viewingMonitoring.verification_status}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-dust-grey/70">Content ID</p><p className="font-medium text-espresso">{viewingMonitoring.content_id}</p></div>
              <div><p className="text-dust-grey/70">Views</p><p className="font-medium text-espresso">{viewingMonitoring.views.toLocaleString()}</p></div>
              <div><p className="text-dust-grey/70">Engagement</p><p className="font-medium text-espresso">{viewingMonitoring.engagement.toLocaleString()}</p></div>
              <div><p className="text-dust-grey/70">ER %</p><p className="font-medium text-espresso">{(viewingMonitoring.views > 0 ? (viewingMonitoring.engagement / viewingMonitoring.views * 100).toFixed(2) : 0)}%</p></div>
              <div><p className="text-dust-grey/70">Verification</p><p className="font-medium text-espresso">{viewingMonitoring.verification_status}</p></div>
              <div><p className="text-dust-grey/70">Evaluator</p><p className="font-medium text-espresso">{viewingMonitoring.evaluator_id}</p></div>
              <div><p className="text-dust-grey/70">Evaluated At</p><p className="font-medium text-espresso">{viewingMonitoring.evaluated_at ? formatDateTime(viewingMonitoring.evaluated_at) : 'Not evaluated'}</p></div>
              {sanitizeExternalUrl(viewingMonitoring.evidence_url) && (
                <div className="col-span-2"><p className="text-dust-grey/70">Evidence</p><a href={sanitizeExternalUrl(viewingMonitoring.evidence_url)!} target="_blank" rel="noopener noreferrer" className="text-espresso hover:underline">{viewingMonitoring.evidence_url}</a></div>
              )}
              {viewingMonitoring.notes && (
                <div className="col-span-2"><p className="text-dust-grey/70">Notes</p><p className="font-medium text-espresso">{viewingMonitoring.notes}</p></div>
              )}
            </div>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(e)=>e.preventDefault()}>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Content ID" placeholder="CONT-001" required />
              <Select label="Checkpoint" options={checkpointOptions} placeholder="Select checkpoint" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Views" type="number" placeholder="50000" required />
              <Input label="Engagement" type="number" placeholder="2500" required />
            </div>
            <Select label="Verification Status" options={verificationOptions} placeholder="Select status" required />
            <Input label="Evaluator ID" placeholder="eval-1" required />
            <Input label="Evidence URL" placeholder="https://..." />
            <div>
              <label className="block text-sm font-medium text-espresso mb-1.5">Notes</label>
              <textarea className="w-full px-3 py-2 border border-dust-grey/40 rounded-lg text-sm min-h-[80px] focus:outline-none focus:ring-2 focus:ring-espresso" placeholder="Notes..." />
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}