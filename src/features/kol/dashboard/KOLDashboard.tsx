import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/lib/alerts';
import { useLanguage } from '@/lib/i18n';
import { downloadCsvFile } from '@/lib/reportingExport';
import {
  TrendingUpIcon,
  UsersIcon,
  DollarSignIcon,
  TargetIcon,
  BarChartIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowUpRightIcon,
  ActivityIcon,
  RefreshCwIcon,
  EyeIcon,
  DownloadIcon,
} from '@/components/ui/Icons';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Label';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { cn, formatCurrency, formatNumber } from '@/lib/utils';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  KOLMaster,
  CampaignPlan,
  CampaignPipeline,
  CAMPAIGN_STAGES,
} from '../types';

const periodOptions = ['2026-11', '2026-10', '2026-09', '2026-08', '2026-07', '2026-06'].map(p => ({ value: p, label: p.replace('-', '/') }));

const mockKOLs: KOLMaster[] = [
  { id: '1', kol_id: 'KOL-001', name: 'Sarah Beauty', tier: 'macro', niche: 'beauty', platform: 'instagram', handle: '@sarahbeauty', followers: 250000, following: 1200, engagement_rate: 4.2, avg_views: 45000, avg_likes: 1800, avg_comments: 120, avg_shares: 80, avg_saves: 200, rate_card_fee: 15000000, rate_card_cpv: 15, rate_card_cpe: 250, city: 'Jakarta', gender: 'female', age_group: '25-34', compliance_status: 'compliant', last_collaboration: '2026-10-15', total_collaborations: 12, created_at: '2025-01-15', updated_at: '2026-10-15' },
  { id: '2', kol_id: 'KOL-002', name: 'Tech Guru Budi', tier: 'mid', niche: 'tech', platform: 'youtube', handle: '@techgurubudi', followers: 85000, following: 500, engagement_rate: 5.8, avg_views: 32000, avg_likes: 2100, avg_comments: 340, avg_shares: 150, avg_saves: 180, rate_card_fee: 8000000, rate_card_cpv: 12, rate_card_cpe: 180, city: 'Bandung', gender: 'male', age_group: '25-34', compliance_status: 'compliant', last_collaboration: '2026-11-01', total_collaborations: 8, created_at: '2025-03-20', updated_at: '2026-11-01' },
  { id: '3', kol_id: 'KOL-003', name: 'Fashionista Maya', tier: 'macro', niche: 'fashion', platform: 'tiktok', handle: '@fashionistamaya', followers: 420000, following: 800, engagement_rate: 3.5, avg_views: 680000, avg_likes: 18500, avg_comments: 890, avg_shares: 2100, avg_saves: 3200, rate_card_fee: 25000000, rate_card_cpv: 10, rate_card_cpe: 300, city: 'Surabaya', gender: 'female', age_group: '18-24', compliance_status: 'compliant', last_collaboration: '2026-10-28', total_collaborations: 15, created_at: '2024-11-01', updated_at: '2026-10-28' },
  { id: '4', kol_id: 'KOL-004', name: 'Foodie Jakarta', tier: 'mid', niche: 'food', platform: 'instagram', handle: '@foodiejakarta', followers: 72000, following: 1500, engagement_rate: 6.1, avg_views: 28000, avg_likes: 1900, avg_comments: 280, avg_shares: 120, avg_saves: 450, rate_card_fee: 6000000, rate_card_cpv: 18, rate_card_cpe: 220, city: 'Jakarta', gender: 'mixed', age_group: '25-34', compliance_status: 'warning', last_collaboration: '2026-09-20', total_collaborations: 6, created_at: '2025-06-10', updated_at: '2026-09-20' },
  { id: '5', kol_id: 'KOL-005', name: 'Travel Buddy', tier: 'micro', niche: 'travel', platform: 'youtube', handle: '@travelbuddy', followers: 35000, following: 300, engagement_rate: 7.2, avg_views: 18000, avg_likes: 1400, avg_comments: 220, avg_shares: 90, avg_saves: 160, rate_card_fee: 3500000, rate_card_cpv: 20, rate_card_cpe: 150, city: 'Medan', gender: 'male', age_group: '25-34', compliance_status: 'compliant', last_collaboration: '2026-11-10', total_collaborations: 4, created_at: '2025-08-01', updated_at: '2026-11-10' },
];

const mockCampaigns: CampaignPlan[] = [
  { id: '1', campaign_name: 'Holiday Campaign 2026', objective: 'awareness', pic_id: 'pic-1', start_date: '2026-11-01', end_date: '2026-12-31', approved_budget: 500000000, commitment: 380000000, forecast: 480000000, remaining_budget: 120000000, status: 'active', target_kols: 20, actual_kols: 15, created_at: '2026-10-01', updated_at: '2026-11-01' },
  { id: '2', campaign_name: 'New Year Launch', objective: 'conversion', pic_id: 'pic-2', start_date: '2026-12-15', end_date: '2027-01-31', approved_budget: 300000000, commitment: 150000000, forecast: 280000000, remaining_budget: 150000000, status: 'draft', target_kols: 12, actual_kols: 5, created_at: '2026-11-01', updated_at: '2026-11-15' },
  { id: '3', campaign_name: 'Back to School', objective: 'awareness', pic_id: 'pic-1', start_date: '2026-07-01', end_date: '2026-08-31', approved_budget: 250000000, commitment: 245000000, forecast: 245000000, remaining_budget: 5000000, status: 'completed', target_kols: 10, actual_kols: 10, created_at: '2026-06-01', updated_at: '2026-09-01' },
];

const mockPipeline: CampaignPipeline[] = [
  { id: '1', campaign_id: '1', kol_id: '1', kol_name: 'Sarah Beauty', stage: 'posted', deal_value: 15000000, shipping_status: 'delivered', brief_status: 'acknowledged', draft_submitted_at: '2026-10-25', revision_count: 1, scheduled_at: '2026-11-05', posted_at: '2026-11-05', evaluated_at: '2026-11-12', blocker: null, reschedule_count: 0, created_at: '2026-10-20', updated_at: '2026-11-12' },
  { id: '2', campaign_id: '1', kol_id: '2', kol_name: 'Tech Guru Budi', stage: 'draft', deal_value: 8000000, shipping_status: 'delivered', brief_status: 'acknowledged', draft_submitted_at: '2026-11-10', revision_count: 0, scheduled_at: '2026-11-20', posted_at: null, evaluated_at: null, blocker: null, reschedule_count: 0, created_at: '2026-10-25', updated_at: '2026-11-10' },
  { id: '3', campaign_id: '2', kol_id: '3', kol_name: 'Fashionista Maya', stage: 'negotiation', deal_value: 25000000, shipping_status: 'pending', brief_status: 'pending', draft_submitted_at: null, revision_count: 0, scheduled_at: null, posted_at: null, evaluated_at: null, blocker: 'Rate negotiation', reschedule_count: 0, created_at: '2026-11-15', updated_at: '2026-11-15' },
];

const monthlyData = [
  { month: 'Jun', total_kols: 45, published_content: 180, total_spend: 180000000, total_views: 12500000, total_engagement: 580000, avg_er: 4.6, avg_cpv: 14.4, avg_cpe: 310, gmv: 2100000000, roas: 11.7, budget_util: 72 },
  { month: 'Jul', total_kols: 52, published_content: 210, total_spend: 220000000, total_views: 15200000, total_engagement: 720000, avg_er: 4.7, avg_cpv: 14.5, avg_cpe: 305, gmv: 2450000000, roas: 11.1, budget_util: 88 },
  { month: 'Aug', total_kols: 48, published_content: 195, total_spend: 200000000, total_views: 14800000, total_engagement: 690000, avg_er: 4.7, avg_cpv: 13.5, avg_cpe: 290, gmv: 2300000000, roas: 11.5, budget_util: 80 },
  { month: 'Sep', total_kols: 55, published_content: 225, total_spend: 250000000, total_views: 18500000, total_engagement: 850000, avg_er: 4.6, avg_cpv: 13.5, avg_cpe: 294, gmv: 2800000000, roas: 11.2, budget_util: 92 },
  { month: 'Oct', total_kols: 60, published_content: 240, total_spend: 280000000, total_views: 21000000, total_engagement: 980000, avg_er: 4.7, avg_cpv: 13.3, avg_cpe: 286, gmv: 3100000000, roas: 11.1, budget_util: 95 },
  { month: 'Nov', total_kols: 65, published_content: 260, total_spend: 320000000, total_views: 24500000, total_engagement: 1150000, avg_er: 4.7, avg_cpv: 13.1, avg_cpe: 278, gmv: 3650000000, roas: 11.4, budget_util: 94 },
];

const tierData = [
  { name: 'Nano', value: 12, color: '#9ca3af' },
  { name: 'Micro', value: 18, color: '#6b7280' },
  { name: 'Mid', value: 15, color: '#3b82f6' },
  { name: 'Macro', value: 12, color: '#8b5cf6' },
  { name: 'Mega', value: 6, color: '#ec4899' },
  { name: 'Celebrity', value: 2, color: '#ef4444' },
];

const objectiveData = [
  { name: 'Awareness', value: 45, color: '#3b82f6' },
  { name: 'Conversion', value: 30, color: '#22c55e' },
  { name: 'Consideration', value: 15, color: '#f59e0b' },
  { name: 'Loyalty', value: 10, color: '#8b5cf6' },
];

function KPICard({ label, value, change, unit = '', icon, trend = 'up', status = 'normal' }: {
  label: string; value: string | number; change?: string; unit?: string; icon: React.ReactNode; trend?: 'up' | 'down' | 'neutral'; status?: 'normal' | 'warning' | 'danger' | 'success'
}) {
  const statusColors = {
    normal: 'border-l-4 border-l-espresso',
    success: 'border-l-4 border-l-green-500',
    warning: 'border-l-4 border-l-amber-500',
    danger: 'border-l-4 border-l-red-500',
  };
  const changeColors = {
    up: 'text-green-700 bg-green-50 border-green-200/80',
    down: 'text-red-700 bg-red-50 border-red-200/80',
    neutral: 'text-[#6E6760] bg-[#F4F1EC] border-[#DCD7D0]',
  };
  const ChangeIcon = trend === 'up' ? TrendingUpIcon : trend === 'down' ? AlertTriangleIcon : ActivityIcon;

  return (
    <Card variant="default" padding="md" className={cn('flex h-full flex-col justify-between overflow-hidden', statusColors[status])}>
      <CardHeader className="mb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-medium text-[#6E6760] truncate">{label}</CardTitle>
          <div className="w-8 h-8 shrink-0 rounded-lg bg-espresso/10 border border-espresso/15 flex items-center justify-center text-espresso">
            {icon}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-2">
          <span className="min-w-0 text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-espresso">
            {value}
            {unit && <span className="text-sm font-medium text-[#6E6760] ml-1">{unit}</span>}
          </span>
          {change && (
            <span className={cn('inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold tabular-nums', changeColors[trend])}>
              <ChangeIcon size={12} />
              {change}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function GMVChart() {
  return (
    <Card variant="default" padding="md">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>GMV & Spend Trend</CardTitle>
            <CardDescription>Last 6 months performance overview</CardDescription>
          </div>
          <Badge variant="info" size="sm">DATA GATE</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="gmvGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#651E19" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#651E19" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#dcdad8" vertical={false} />
              <XAxis dataKey="month" stroke="#968e85" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#968e85" fontSize={12} tickLine={false} axisLine={false}
                tickFormatter={(value) => value >= 1e9 ? "Rp " + (value/1e9).toFixed(1) + "B" : value >= 1e6 ? "Rp " + (value/1e6).toFixed(0) + "M" : "Rp " + value} />
              <Tooltip
                formatter={(value: number, name: string) => [name === 'gmv' ? formatCurrency(value) : name === 'total_spend' ? formatCurrency(value) : formatNumber(value), '']}
                labelFormatter={(label) => "Month: " + label}
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #dcdad8', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Area type="monotone" dataKey="gmv" stroke="#651E19" strokeWidth={2} fillOpacity={1} fill="url(#gmvGradient)" name="GMV" />
              <Area type="monotone" dataKey="total_spend" stroke="#f59e0b" strokeWidth={2} fillOpacity={1} fill="url(#spendGradient)" name="Spend" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function TierDistribution() {
  return (
    <Card variant="default" padding="md">
      <CardHeader>
        <CardTitle>KOL Distribution by Tier</CardTitle>
        <CardDescription>Current active KOL portfolio</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={tierData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={2}
                dataKey="value"
                label={({ name, percent }) => name + " " + (percent * 100).toFixed(0) + "%"}
                labelLine={false}
              >
                {tierData.map((entry, index) => (
                  <Cell key={"cell-" + index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => [value + " KOLs", '']} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-dust-grey/30">
          {tierData.map((tier) => (
            <div key={tier.name} className="text-center">
              <p className="text-2xl font-bold text-espresso">{tier.value}</p>
              <p className="text-xs text-dust-grey/60">{tier.name}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ObjectiveDistribution() {
  return (
    <Card variant="default" padding="md">
      <CardHeader>
        <CardTitle>Campaigns by Objective</CardTitle>
        <CardDescription>Current period campaign mix</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={objectiveData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={2}
                dataKey="value"
                label={({ name, percent }) => name + " " + percent.toFixed(0) + "%"}
                labelLine={false}
              >
                {objectiveData.map((entry, index) => (
                  <Cell key={"cell-" + index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => [value + "%", '']} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function PipelineFunnel() {
  const stageData = CAMPAIGN_STAGES.map(stage => {
    const count = mockPipeline.filter(p => p.stage === stage.value).length;
    return { ...stage, count };
  });

  const maxCount = Math.max(...stageData.map(s => s.count), 1);

  return (
    <Card variant="default" padding="md">
      <CardHeader>
        <CardTitle>Campaign Pipeline Funnel</CardTitle>
        <CardDescription>KOL progression through campaign stages</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {stageData.map((stage) => (
            <div key={stage.value} className="group">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-espresso" />
                  <span className="font-medium text-espresso capitalize">{stage.label}</span>
                </div>
                <span className="font-mono text-lg text-espresso">{stage.count}</span>
              </div>
              <div className="h-2 bg-dust-grey/30 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 group-hover:shadow-md"
                  style={{ width: (stage.count / maxCount) * 100 + "%", backgroundColor: stage.order <= 3 ? '#3b82f6' : stage.order <= 6 ? '#f59e0b' : stage.order <= 9 ? '#8b5cf6' : '#22c55e' }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function RecentActivity() {
  const activities = [
    { type: 'selection_approved', message: 'Sarah Beauty approved for Holiday Campaign', time: '2 hours ago', status: 'success' },
    { type: 'content_posted', message: 'Tech Guru Budi posted YouTube video', time: '4 hours ago', status: 'info' },
    { type: 'payment_paid', message: 'Rp 15M paid to Sarah Beauty', time: '6 hours ago', status: 'success' },
    { type: 'scorecard_completed', message: 'Scorecard generated for Fashionista Maya', time: '1 day ago', status: 'warning' },
    { type: 'monitoring_h7', message: 'H+7 monitoring completed for CONT-001', time: '1 day ago', status: 'info' },
    { type: 'selection_rejected', message: 'Fashionista Maya rejected - budget exceeded', time: '2 days ago', status: 'danger' },
  ];

  return (
    <Card variant="default" padding="md">
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {activities.map((activity, i) => (
            <div key={i} className="flex items-start gap-3 p-3 bg-dust-grey/20 rounded-lg">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${activity.status === 'success' ? 'bg-green-100 text-green-600' : activity.status === 'warning' ? 'bg-amber-100 text-amber-600' : activity.status === 'danger' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                {activity.type === 'selection_approved' && <CheckCircleIcon size={16} />}
                {activity.type === 'content_posted' && <EyeIcon size={16} />}
                {activity.type === 'payment_paid' && <DollarSignIcon size={16} />}
                {activity.type === 'scorecard_completed' && <BarChartIcon size={16} />}
                {activity.type === 'monitoring_h7' && <ActivityIcon size={16} />}
                {activity.type === 'selection_rejected' && <XCircleIcon size={16} />}
              </div>
              <div className="flex-1">
                <p className="font-medium text-espresso">{activity.message}</p>
                <p className="text-xs text-dust-grey/60">{activity.time}</p>
              </div>
              <Badge variant={activity.status === 'success' ? 'success' : activity.status === 'warning' ? 'warning' : activity.status === 'danger' ? 'danger' : 'info'} size="sm">
                {activity.status}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function KOLDashboard() {
  const [periodFilter, setPeriodFilter] = useState('2026-11');

  const totalKOLs = mockKOLs.length;
  const activeCampaigns = mockCampaigns.filter(c => c.status === 'active').length;
  const totalSpend = monthlyData[monthlyData.length - 1].total_spend;
  const totalViews = monthlyData[monthlyData.length - 1].total_views;
  const totalEngagement = monthlyData[monthlyData.length - 1].total_engagement;
  const avgER = monthlyData[monthlyData.length - 1].avg_er;
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [lastSyncLabel, setLastSyncLabel] = useState('1371 ms server');
  const showFinanceGate = (() => {
    try {
      const raw = window.localStorage.getItem('gita:workspace-prefs-v1');
      if (!raw) return true;
      const parsed = JSON.parse(raw) as { showFinanceGateNotice?: boolean };
      return parsed.showFinanceGateNotice !== false;
    } catch {
      return true;
    }
  })();
  const avgCPV = monthlyData[monthlyData.length - 1].avg_cpv;
  const avgCPE = monthlyData[monthlyData.length - 1].avg_cpe;
  const totalGMV = monthlyData[monthlyData.length - 1].gmv;
  const avgROAS = monthlyData[monthlyData.length - 1].roas;

  const handleExportSummary = () => {
    const csv = [
      'Metric,Value',
      `Total KOL,${totalKOLs}`,
      `Active Campaigns,${activeCampaigns}`,
      `Total Spend,${totalSpend}`,
      `Total Views,${totalViews}`,
      `Total Engagement,${totalEngagement}`,
      `Avg ER (%),${avgER.toFixed(1)}`,
      `Avg CPV,${avgCPV}`,
      `Avg CPE,${avgCPE}`,
      `Total GMV,${totalGMV}`,
      `Avg ROAS,${avgROAS.toFixed(1)}x`,
    ].join('\n');
    downloadCsvFile(`kol-executive-overview-${periodFilter || 'all'}.csv`, csv);
    toast.success('Ringkasan KOL Executive Overview berhasil diekspor.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-espresso">{t('KOL Executive Overview', 'Ringkasan Eksekutif KOL')}</h1>
          <p className="text-[#6E6760] mt-1">{t(`Period ${periodFilter.replace('-', '/')} · ${lastSyncLabel} · missing is not treated as zero.`, `Periode ${periodFilter.replace('-', '/')} · ${lastSyncLabel} · missing tidak dianggap nol.`)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select placeholder={t('Period', 'Periode')} options={[{value:'',label:t('All Periods', 'Semua Periode')},...periodOptions]} value={periodFilter} onChange={(e)=>setPeriodFilter(e.target.value)} className="w-40" />
          <Button
            variant="outline"
            icon={<RefreshCwIcon size={16} />}
            onClick={() => {
              setLastSyncLabel(`${t('Refreshed', 'Diperbarui')} ${new Date().toLocaleTimeString('id-ID')}`);
              toast.success(t('KOL Executive Overview refreshed.', 'KOL Executive Overview diperbarui.'));
            }}
          >
            {t('Refresh', 'Segarkan')}
          </Button>
          <Button variant="outline" icon={<DownloadIcon size={16} />} onClick={handleExportSummary}>{t('Export', 'Ekspor')}</Button>
        </div>
      </div>

      {showFinanceGate && (
        <Card variant="outlined" padding="sm" className="border-amber-300/90 bg-amber-50/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <AlertTriangleIcon size={18} className="shrink-0 text-amber-600" />
              <span className="text-sm text-espresso">{t('DATA GATE: Observed metrics displayed for monitoring; official validated metrics require Finance reconciliation.', 'DATA GATE: Metrik observed ditampilkan untuk monitoring; metrik valid resmi memerlukan rekonsiliasi Finance.')}</span>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <KPICard label="Total KOL" value={totalKOLs} icon={<UsersIcon size={20} />} status="normal" />
        <KPICard label="Active Campaigns" value={activeCampaigns} icon={<TargetIcon size={20} />} status="normal" />
        <KPICard label="Total Spend" value={formatCurrency(totalSpend)} icon={<DollarSignIcon size={20} />} change="+14.3%" trend="up" status="normal" />
        <KPICard label="Total Views" value={formatNumber(totalViews)} icon={<TrendingUpIcon size={20} />} change="+12.5%" trend="up" status="success" />
        <KPICard label="Total Engagement" value={formatNumber(totalEngagement)} icon={<ActivityIcon size={20} />} change="+17.3%" trend="up" status="success" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <KPICard label="Avg ER" value={avgER.toFixed(1)} unit="%" icon={<ActivityIcon size={20} />} change="+0.1%" trend="up" status="success" />
        <KPICard label="Avg CPV" value={formatCurrency(avgCPV)} icon={<DollarSignIcon size={20} />} change="-1.5%" trend="down" status="success" />
        <KPICard label="Avg CPE" value={formatCurrency(avgCPE)} icon={<DollarSignIcon size={20} />} change="-2.8%" trend="down" status="success" />
        <KPICard label="Total GMV" value={formatCurrency(totalGMV)} icon={<TrendingUpIcon size={20} />} change="+17.7%" trend="up" status="success" />
        <KPICard label="Avg ROAS" value={avgROAS.toFixed(1)} unit="x" icon={<TrendingUpIcon size={20} />} change="+0.3x" trend="up" status="success" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GMVChart />
        <div className="grid grid-cols-1 gap-6">
          <TierDistribution />
          <ObjectiveDistribution />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PipelineFunnel />
        <RecentActivity />
      </div>

      <Card variant="outlined" padding="sm" className="text-xs text-dust-grey/60">
        {t('Observed metrics displayed for monitoring; official validated metrics require Finance reconciliation.', 'Metrik observed ditampilkan untuk monitoring; metrik valid resmi memerlukan rekonsiliasi Finance.')}
        <Button variant="ghost" size="sm" className="ml-2" icon={<ArrowUpRightIcon size={10} />} onClick={() => navigate('/kol/budget-payment')}>{t('Finance Source →', 'Sumber Finance →')}</Button>
      </Card>
    </div>
  );
}