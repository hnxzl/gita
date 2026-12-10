import {
  useState,
} from 'react';
import {
  SearchIcon,
  FilterIcon,
  EditIcon,
  BarChartIcon,
  DownloadIcon,
  TrendingUpIcon,
  DollarSignIcon,
  UsersIcon,
  AlertTriangleIcon,
  LightbulbIcon,
} from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  Select,
} from '@/components/ui/Select';
import { Badge } from '@/components/ui/Label';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import {
  DataTable,
} from '@/components/ui/Table';
import { formatCurrency, formatNumber, formatDate } from '@/lib/utils';
import {
  LeaderStrategistData,
} from '../types';

const mockLeaderData: LeaderStrategistData = {
  campaign_comparison: [
    { campaign_id: '1', campaign_name: 'Holiday Campaign 2026', total_spend: 320000000, total_views: 24500000, total_engagement: 1150000, avg_cpv: 13.1, avg_cpe: 278, avg_er: 4.7, roas: 11.4, budget_utilization: 94 },
    { campaign_id: '2', campaign_name: 'New Year Launch', total_spend: 180000000, total_views: 12800000, total_engagement: 580000, avg_cpv: 14.1, avg_cpe: 310, avg_er: 4.5, roas: 10.2, budget_utilization: 60 },
    { campaign_id: '3', campaign_name: 'Back to School', total_spend: 245000000, total_views: 18200000, total_engagement: 850000, avg_cpv: 13.5, avg_cpe: 288, avg_er: 4.7, roas: 11.5, budget_utilization: 98 },
  ],
  budget_efficiency: [
    { campaign_id: '1', campaign_name: 'Holiday Campaign 2026', approved_budget: 500000000, actual_spend: 320000000, utilization: 64, efficiency_score: 92 },
    { campaign_id: '2', campaign_name: 'New Year Launch', approved_budget: 300000000, actual_spend: 180000000, utilization: 60, efficiency_score: 88 },
    { campaign_id: '3', campaign_name: 'Back to School', approved_budget: 250000000, actual_spend: 245000000, utilization: 98, efficiency_score: 95 },
  ],
  ranking: [
    { kol_id: '1', kol_name: 'Sarah Beauty', tier: 'macro', total_campaigns: 5, avg_score: 88.5, best_metric: 'CPV', worst_metric: 'Revision', trend: 'improving' },
    { kol_id: '2', kol_name: 'Tech Guru Budi', tier: 'mid', total_campaigns: 4, avg_score: 87.2, best_metric: 'ER', worst_metric: 'Views', trend: 'stable' },
    { kol_id: '3', kol_name: 'Fashionista Maya', tier: 'macro', total_campaigns: 6, avg_score: 82.1, best_metric: 'Views', worst_metric: 'On-Time', trend: 'declining' },
    { kol_id: '4', kol_name: 'Foodie Jakarta', tier: 'mid', total_campaigns: 3, avg_score: 85.8, best_metric: 'ER', worst_metric: 'CPV', trend: 'improving' },
    { kol_id: '5', kol_name: 'Travel Buddy', tier: 'micro', total_campaigns: 2, avg_score: 86.8, best_metric: 'CPE', worst_metric: 'Views', trend: 'stable' },
  ],
  team_kpi: [
    { specialist_id: 'spec-1', specialist_name: 'Andi Pratama', role: 'Campaign & Partnership', qualified_deals: 18, publish_sla: 92, shared_awareness: 115, coverage: 90, data_integrity: 95, reporting_sla: 94, evaluation: 90 },
    { specialist_id: 'spec-2', specialist_name: 'Siti Rahma', role: 'Monitoring & Reporting', qualified_deals: 0, publish_sla: 0, shared_awareness: 95, coverage: 88, data_integrity: 95, reporting_sla: 82, evaluation: 88 },
    { specialist_id: 'spec-3', specialist_name: 'Budi Santoso', role: 'Campaign & Partnership', qualified_deals: 12, publish_sla: 88, shared_awareness: 105, coverage: 85, data_integrity: 90, reporting_sla: 88, evaluation: 85 },
  ],
  issues: [
    { id: '1', campaign_id: '2', severity: 'high', description: 'New Year Launch budget utilization only 60% - need more KOL activation', status: 'open', assignee: 'spec-1', created_at: '2026-11-20' },
    { id: '2', campaign_id: '2', severity: 'medium', description: 'Fashionista Maya on-time publishing below SLA', status: 'in_progress', assignee: 'spec-1', created_at: '2026-11-18' },
    { id: '3', campaign_id: '1', severity: 'low', description: 'Tech Guru Budi revision efficiency could improve', status: 'resolved', assignee: 'spec-3', created_at: '2026-11-15' },
    { id: '4', campaign_id: '1', severity: 'critical', description: 'Content verification dispute for CONT-006', status: 'open', assignee: 'spec-2', created_at: '2026-11-22' },
  ],
  recommendations: [
    { id: '1', type: 'budget', description: 'Reallocate 20% of New Year Launch budget to high-performing Holiday Campaign KOLs', impact: 'high', effort: 'low', priority: 1 },
    { id: '2', type: 'kol_selection', description: 'Prioritize mid-tier KOLs with high ER for better CPV efficiency', impact: 'high', effort: 'medium', priority: 2 },
    { id: '3', type: 'timing', description: 'Schedule content posting during peak hours 7-9 PM for 15% ER boost', impact: 'medium', effort: 'low', priority: 3 },
    { id: '4', type: 'content', description: 'Increase Reels/Shorts ratio to 60% for better algorithmic reach', impact: 'high', effort: 'medium', priority: 4 },
    { id: '5', type: 'process', description: 'Implement automated draft review to reduce revision cycles by 30%', impact: 'medium', effort: 'high', priority: 5 },
  ],
};

const severityOptions = ['critical', 'high', 'medium', 'low'].map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }));
const statusOptions = ['open', 'in_progress', 'resolved'].map(s => ({ value: s, label: s.replace('_', ' ') }));
const typeOptions = ['budget', 'kol_selection', 'timing', 'content', 'process'].map(t => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1).replace('_', ' ') }));

function getSeverityVariant(severity: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  return severity === 'critical' ? 'danger' : severity === 'high' ? 'warning' : severity === 'medium' ? 'info' : 'success';
}

function getStatusVariant(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  return status === 'resolved' ? 'success' : status === 'in_progress' ? 'info' : 'warning';
}

function getTrendVariant(trend: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  return trend === 'improving' ? 'success' : trend === 'stable' ? 'info' : 'danger';
}

export function LeaderStrategist() {
  const [activeTab, setActiveTab] = useState<'comparison' | 'efficiency' | 'ranking' | 'team' | 'issues' | 'recommendations'>('comparison');
  const [search, setSearch] = useState('');

  const tabs = [
    { id: 'comparison', label: 'Campaign Comparison', icon: <BarChartIcon size={16} /> },
    { id: 'efficiency', label: 'Budget Efficiency', icon: <DollarSignIcon size={16} /> },
    { id: 'ranking', label: 'KOL Ranking', icon: <TrendingUpIcon size={16} /> },
    { id: 'team', label: 'Team KPI', icon: <UsersIcon size={16} /> },
    { id: 'issues', label: 'Issues', icon: <AlertTriangleIcon size={16} /> },
    { id: 'recommendations', label: 'Recommendations', icon: <LightbulbIcon size={16} /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Leader & Strategist</h1>
          <p className="text-dust-grey/70 mt-1">Campaign comparison, budget efficiency, ranking, team KPI, issues and recommendations</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" icon={<DownloadIcon size={16} />}>Export Report</Button>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto pb-2 border-b border-dust-grey/30">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`px-4 py-2 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${activeTab === tab.id ? 'border-espresso text-espresso' : 'border-transparent text-dust-grey/60 hover:text-espresso'}`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'comparison' && (
        <Card variant="default" padding="md">
          <CardHeader>
            <CardTitle>Campaign Comparison</CardTitle>
            <CardDescription>Side-by-side campaign performance metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={[
                { accessorKey: 'campaign_name', header: 'Campaign', cell: ({ row }) => <span className="font-medium text-espresso">{row.original.campaign_name}</span> },
                { accessorKey: 'total_spend', header: 'Total Spend', cell: ({ row }) => <span className="font-mono text-right text-espresso">{formatCurrency(row.original.total_spend)}</span> },
                { accessorKey: 'total_views', header: 'Total Views', cell: ({ row }) => <span className="font-mono text-right text-espresso">{formatNumber(row.original.total_views)}</span> },
                { accessorKey: 'total_engagement', header: 'Total Engagement', cell: ({ row }) => <span className="font-mono text-right text-espresso">{formatNumber(row.original.total_engagement)}</span> },
                { accessorKey: 'avg_cpv', header: 'Avg CPV', cell: ({ row }) => <span className="font-mono text-right text-espresso">{formatCurrency(row.original.avg_cpv)}</span> },
                { accessorKey: 'avg_cpe', header: 'Avg CPE', cell: ({ row }) => <span className="font-mono text-right text-espresso">{formatCurrency(row.original.avg_cpe)}</span> },
                { accessorKey: 'avg_er', header: 'Avg ER %', cell: ({ row }) => <span className="font-mono text-right text-espresso">{row.original.avg_er.toFixed(1)}%</span> },
                { accessorKey: 'roas', header: 'ROAS', cell: ({ row }) => <span className="font-mono text-right text-espresso">{row.original.roas.toFixed(1)}x</span> },
                { accessorKey: 'budget_utilization', header: 'Budget Util %', cell: ({ row }) => <span className="font-mono text-right text-espresso">{row.original.budget_utilization}%</span> },
              ]}
              data={mockLeaderData.campaign_comparison}
              getRowId={(row) => row.campaign_id}
              emptyMessage="No campaigns"
            />
          </CardContent>
        </Card>
      )}

      {activeTab === 'efficiency' && (
        <Card variant="default" padding="md">
          <CardHeader>
            <CardTitle>Budget Efficiency</CardTitle>
            <CardDescription>Approved vs actual spend with efficiency scoring</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={[
                { accessorKey: 'campaign_name', header: 'Campaign', cell: ({ row }) => <span className="font-medium text-espresso">{row.original.campaign_name}</span> },
                { accessorKey: 'approved_budget', header: 'Approved Budget', cell: ({ row }) => <span className="font-mono text-right text-espresso">{formatCurrency(row.original.approved_budget)}</span> },
                { accessorKey: 'actual_spend', header: 'Actual Spend', cell: ({ row }) => <span className="font-mono text-right text-espresso">{formatCurrency(row.original.actual_spend)}</span> },
                { accessorKey: 'utilization', header: 'Utilization %', cell: ({ row }) => <span className="font-mono text-right text-espresso">{row.original.utilization}%</span> },
                { accessorKey: 'efficiency_score', header: 'Efficiency Score', cell: ({ row }) => <span className="font-mono text-right text-espresso">{row.original.efficiency_score}</span> },
              ]}
              data={mockLeaderData.budget_efficiency}
              getRowId={(row) => row.campaign_id}
              emptyMessage="No budget data"
            />
          </CardContent>
        </Card>
      )}

      {activeTab === 'ranking' && (
        <Card variant="default" padding="md">
          <CardHeader>
            <CardTitle>KOL Ranking</CardTitle>
            <CardDescription>Ranked by average scorecard performance</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={[
                { accessorKey: 'kol_name', header: 'KOL', cell: ({ row }) => <span className="font-medium text-espresso">{row.original.kol_name}</span> },
                { accessorKey: 'tier', header: 'Tier', cell: ({ row }) => <Badge variant="neutral" size="sm">{row.original.tier}</Badge> },
                { accessorKey: 'total_campaigns', header: 'Campaigns', cell: ({ row }) => <span className="text-center text-espresso">{row.original.total_campaigns}</span> },
                { accessorKey: 'avg_score', header: 'Avg Score', cell: ({ row }) => <span className="font-mono text-right text-espresso">{row.original.avg_score.toFixed(1)}</span> },
                { accessorKey: 'best_metric', header: 'Best Metric', cell: ({ row }) => <Badge variant="success" size="sm">{row.original.best_metric}</Badge> },
                { accessorKey: 'worst_metric', header: 'Worst Metric', cell: ({ row }) => <Badge variant="danger" size="sm">{row.original.worst_metric}</Badge> },
                { accessorKey: 'trend', header: 'Trend', cell: ({ row }) => <Badge variant={getTrendVariant(row.original.trend)} size="sm">{row.original.trend}</Badge> },
              ]}
              data={mockLeaderData.ranking}
              getRowId={(row) => row.kol_id}
              emptyMessage="No KOL ranking data"
            />
          </CardContent>
        </Card>
      )}

      {activeTab === 'team' && (
        <Card variant="default" padding="md">
          <CardHeader>
            <CardTitle>Team KPI</CardTitle>
            <CardDescription>Specialist performance against KPI targets</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={[
                { accessorKey: 'specialist_name', header: 'Specialist', cell: ({ row }) => <span className="font-medium text-espresso">{row.original.specialist_name}</span> },
                { accessorKey: 'role', header: 'Role', cell: ({ row }) => <Badge variant="info" size="sm">{row.original.role}</Badge> },
                { accessorKey: 'qualified_deals', header: 'Qualified Deals', cell: ({ row }) => <span className="text-center text-espresso">{row.original.qualified_deals}</span> },
                { accessorKey: 'publish_sla', header: 'Publish SLA %', cell: ({ row }) => <span className="text-center text-espresso">{row.original.publish_sla}%</span> },
                { accessorKey: 'shared_awareness', header: 'Shared Awareness %', cell: ({ row }) => <span className="text-center text-espresso">{row.original.shared_awareness}%</span> },
                { accessorKey: 'coverage', header: 'Coverage %', cell: ({ row }) => <span className="text-center text-espresso">{row.original.coverage}%</span> },
                { accessorKey: 'data_integrity', header: 'Data Integrity %', cell: ({ row }) => <span className="text-center text-espresso">{row.original.data_integrity}%</span> },
                { accessorKey: 'reporting_sla', header: 'Reporting SLA %', cell: ({ row }) => <span className="text-center text-espresso">{row.original.reporting_sla}%</span> },
                { accessorKey: 'evaluation', header: 'Evaluation %', cell: ({ row }) => <span className="text-center text-espresso">{row.original.evaluation}%</span> },
              ]}
              data={mockLeaderData.team_kpi}
              getRowId={(row) => row.specialist_id}
              emptyMessage="No team KPI data"
            />
          </CardContent>
        </Card>
      )}

      {activeTab === 'issues' && (
        <>
          <Card variant="default" padding="md">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-4">
              <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E877F]" /><Input placeholder="Search issues..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
              <div className="flex flex-wrap items-center gap-3">
                <Select placeholder="All Severity" options={[{value:'',label:'All Severity'},...severityOptions]} value="" onChange={()=>{}} className="w-36" />
                <Select placeholder="All Status" options={[{value:'',label:'All Status'},...statusOptions]} value="" onChange={()=>{}} className="w-36" />
                <Button variant="outline" icon={<FilterIcon size={18} />}>Filters</Button>
              </div>
            </div>
            <DataTable
              columns={[
                { accessorKey: 'id', header: 'ID', cell: ({ row }) => <span className="font-mono text-sm text-espresso">{row.original.id}</span> },
                { accessorKey: 'campaign_id', header: 'Campaign', cell: ({ row }) => <span className="text-espresso">{row.original.campaign_id}</span> },
                { accessorKey: 'severity', header: 'Severity', cell: ({ row }) => <Badge variant={getSeverityVariant(row.original.severity)} size="sm">{row.original.severity}</Badge> },
                { accessorKey: 'description', header: 'Description', cell: ({ row }) => <span className="text-espresso max-w-md truncate block">{row.original.description}</span> },
                { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={getStatusVariant(row.original.status)} size="sm">{row.original.status}</Badge> },
                { accessorKey: 'assignee', header: 'Assignee', cell: ({ row }) => <span className="text-espresso">{row.original.assignee}</span> },
                { accessorKey: 'created_at', header: 'Created', cell: ({ row }) => <span className="text-espresso">{formatDate(row.original.created_at)}</span> },
              ]}
              data={mockLeaderData.issues}
              emptyMessage="No issues"
            />
          </Card>
        </>
      )}

      {activeTab === 'recommendations' && (
        <>
          <Card variant="default" padding="md">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-4">
              <div className="relative flex-1 max-w-md"><SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E877F]" /><Input placeholder="Search recommendations..." value={search} onChange={(e)=>setSearch(e.target.value)} className="pl-10" /></div>
            </div>
            <div className="space-y-3">
              {mockLeaderData.recommendations.map((rec, i) => (
                <div key={i} className="p-4 border border-dust-grey/30 rounded-xl bg-white">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="info" size="sm">{typeOptions.find(t => t.value === rec.type)?.label || rec.type}</Badge>
                        <Badge variant={rec.impact === 'high' ? 'danger' : rec.impact === 'medium' ? 'warning' : 'success'} size="sm">Impact: {rec.impact}</Badge>
                        <Badge variant={rec.effort === 'high' ? 'danger' : rec.effort === 'medium' ? 'warning' : 'success'} size="sm">Effort: {rec.effort}</Badge>
                        <Badge variant="neutral" size="sm">Priority: {rec.priority}</Badge>
                      </div>
                      <p className="text-espresso">{rec.description}</p>
                    </div>
                    <Button variant="ghost" size="sm" icon={<EditIcon size={14} />}>Edit</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
