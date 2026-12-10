import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  AlertTriangleIcon, XCircleIcon, AlertCircleIcon, ArrowUpRightIcon,
  PieChartIcon, RefreshCwIcon
} from '@/components/ui/Icons';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Label';
import { Button } from '@/components/ui/Button';
import { toast } from '@/lib/alerts';
import { useLanguage } from '@/lib/i18n';
import { formatCurrency } from '@/lib/utils';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell
} from 'recharts';

const monthlyData = [
  { month: 'Jan', gmv: 1800000000, commission: 270000000, creators: 980 },
  { month: 'Feb', gmv: 1950000000, commission: 292500000, creators: 1020 },
  { month: 'Mar', gmv: 2100000000, commission: 315000000, creators: 1080 },
  { month: 'Apr', gmv: 2250000000, commission: 337500000, creators: 1120 },
  { month: 'May', gmv: 2300000000, commission: 345000000, creators: 1180 },
  { month: 'Jun', gmv: 2400000000, commission: 360000000, creators: 1247 },
];

const platformData = [
  { name: 'TikTok', value: 65, color: '#651E19' },
  { name: 'Instagram', value: 25, color: '#553936' },
  { name: 'Shopee', value: 8, color: '#ef4444' },
  { name: 'Other', value: 2, color: '#968e85' },
];

const lifecycleData = [
  { stage: 'hire', count: 576, label: 'Hire', color: '#ef4444', target: 0 },
  { stage: 'activate', count: 150, label: 'Activate', color: '#f97316', target: 150 },
  { stage: 'grow', count: 0, label: 'Grow', color: '#22c55e', target: 0 },
  { stage: 'convert', count: 1, label: 'Convert', color: '#3b82f6', target: 132 },
  { stage: 'retain', count: 0, label: 'Retain', color: '#8b5cf6', target: 0 },
];

const exceptions = [
  { type: 'Valid GMV', detail: 'Finance reconciliation gate', status: 'warning', icon: AlertCircleIcon },
  { type: 'Productive creator', detail: '686 creator di bawah target', status: 'danger', icon: AlertTriangleIcon },
  { type: 'Duplicate approach', detail: '39 active record', status: 'warning', icon: XCircleIcon },
  { type: 'COGS mapping', detail: '1 varian belum mapped', status: 'info', icon: AlertCircleIcon },
];

function ObservedGMVCard({ onOpenFinance }: { onOpenFinance: () => void }) {
  return (
    <Card variant="default" padding="md" className="flex h-full flex-col justify-between border-l-4 border-l-red-500">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Valid Affiliate GMV</CardTitle>
          <Badge variant="danger" size="sm">FINANCE GATE</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-start gap-3">
          <div>
            <p className="text-2xl font-bold tracking-tight tabular-nums text-espresso sm:text-[28px] leading-tight">
              Observed Rp 4.634.746.569
            </p>
            <Badge variant="danger" size="sm" className="mt-2.5">DATA GATE</Badge>
          </div>
          <Button variant="ghost" size="sm" className="-ml-2" icon={<RefreshCwIcon size={14} />} onClick={onOpenFinance}>Sumber Finance →</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function GMVAchievementCard() {
  return (
    <Card variant="default" padding="md" className="flex h-full flex-col justify-between border-l-4 border-l-green-500">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>GMV Achievement</CardTitle>
          <Badge variant="success" size="sm">DATA GATE</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div>
          <p className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-green-600">120%</p>
          <p className="mt-2 text-sm text-[#6E6760] tabular-nums">Gap Rp 0 · projected Rp 4.634.746.569</p>
        </div>
      </CardContent>
    </Card>
  );
}

function CMAfterMarketingCard() {
  return (
    <Card variant="default" padding="md" className="flex h-full flex-col justify-between border-l-4 border-l-blue-500">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>CM After Marketing</CardTitle>
          <Badge variant="info" size="sm">FINANCE GATE</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-3xl font-bold tabular-nums text-espresso">—</p>
            <p className="mt-1 text-sm text-[#6E6760]">Target 10%</p>
          </div>
          <div className="text-right text-xs leading-relaxed text-[#6E6760]">
            <p>Gross margin/COGS sold</p>
            <p>dan attributable affiliate cost</p>
            <p>belum seluruhnya direkonsiliasi Finance.</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ActiveProductiveCard() {
  return (
    <Card variant="default" padding="md" className="flex h-full flex-col justify-between border-l-4 border-l-green-500">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Active → Productive</CardTitle>
          <Badge variant="success" size="sm">MONITOR</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div>
          <p className="text-3xl font-bold tracking-tight tabular-nums text-green-600">2.7%</p>
          <p className="mt-1.5 text-sm text-[#6E6760] tabular-nums">83 dari 3.076 active</p>
        </div>
      </CardContent>
    </Card>
  );
}

function QualifiedCreatorCard() {
  return (
    <Card variant="default" padding="md" className="flex h-full flex-col justify-between border-l-4 border-l-amber-500">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Qualified Creator</CardTitle>
          <Badge variant="warning" size="sm">ACTION REQUIRED</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-3xl sm:text-4xl font-bold tabular-nums text-espresso">0</p>
            <p className="mt-1 text-sm text-[#6E6760]">Target 150 · sisa 150</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium uppercase tracking-wide text-[#6E6760]">Qualified Requirement</p>
            <p className="text-lg font-bold tabular-nums text-amber-600">184 · CONSTRAINT</p>
          </div>
        </div>
        <div className="h-2 bg-[#EAE6DF] rounded-full overflow-hidden shadow-[inset_0_1px_2px_rgba(85,57,54,0.08)]">
          <div className="h-full bg-amber-500 rounded-full" style={{ width: '0%' }} />
        </div>
        <p className="text-xs text-[#7A736B] mt-2">Qualified requirement: 184 · CONSTRAINT (Productive gap 46)</p>
      </CardContent>
    </Card>
  );
}

function ProductiveRetentionCard() {
  return (
    <Card variant="default" padding="md" className="flex h-full flex-col justify-between border-l-4 border-l-purple-500">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Productive Retention</CardTitle>
          <Badge variant="info" size="sm">MONITOR</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-3xl font-bold tabular-nums text-espresso">—</p>
            <p className="mt-1 text-sm text-[#6E6760]">Cohort 0</p>
          </div>
          <div className="text-right">
            <span className="inline-block rounded-md bg-[#F4F1EC] px-2.5 py-1 text-xs font-medium text-[#6E6760] border border-[#DCD7D0]">
              WAITING DATA
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ExceptionsList() {
  return (
    <Card variant="default" padding="md">
      <CardHeader>
        <CardTitle>Management Exceptions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2.5">
          {exceptions.map((exc, i) => (
            <div key={i} className="flex items-center gap-3.5 p-3.5 bg-[#F6F4F0] border border-[#E4DFD7] rounded-xl transition-colors hover:bg-[#F1EEE8]">
              <div className={"w-9 h-9 shrink-0 rounded-full flex items-center justify-center " + (exc.status === 'danger' ? 'bg-red-100 text-red-600' : exc.status === 'warning' ? 'bg-amber-100 text-amber-600' : exc.status === 'info' ? 'bg-blue-100 text-blue-600' : 'bg-green-100 text-green-600')}>
                <exc.icon size={17} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-espresso">{exc.type}</p>
                <p className="text-sm text-[#6E6760]">{exc.detail}</p>
              </div>
              <Badge variant={exc.status === 'danger' ? 'danger' : exc.status === 'warning' ? 'warning' : exc.status === 'info' ? 'info' : 'success'} size="sm">
                {exc.status === 'danger' ? 'Critical' : exc.status === 'warning' ? 'Warning' : exc.status === 'info' ? 'Info' : 'OK'}
              </Badge>
            </div>
          ))}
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
            <CardTitle>GMV & Commission Trend</CardTitle>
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
                <linearGradient id="commissionGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#dcdad8" vertical={false} />
              <XAxis dataKey="month" stroke="#968e85" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#968e85" fontSize={12} tickLine={false} axisLine={false} 
                tickFormatter={(value) => value >= 1e9 ? "Rp " + (value/1e9).toFixed(1) + "B" : "Rp " + (value/1e6).toFixed(0) + "M"} />
              <Tooltip 
                formatter={(value: number) => [formatCurrency(value), '']}
                labelFormatter={(label) => "Month: " + label}
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #dcdad8', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Area type="monotone" dataKey="gmv" stroke="#651E19" strokeWidth={2} fillOpacity={1} fill="url(#gmvGradient)" />
              <Area type="monotone" dataKey="commission" stroke="#22c55e" strokeWidth={2} fillOpacity={1} fill="url(#commissionGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function PlatformDistribution() {
  return (
    <Card variant="default" padding="md">
      <CardHeader>
        <CardTitle>GMV by Platform</CardTitle>
        <CardDescription>Current month distribution</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={platformData}
                cx="50%"
                cy="50%"
                innerRadius={80}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
              >
                {platformData.map((entry, index) => (
                  <Cell key={"cell-" + index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => [value + "%", '']} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="mt-4 grid grid-cols-1 gap-y-2 text-sm sm:grid-cols-2 sm:gap-x-4">
          {platformData.map((entry) => (
            <li key={entry.name} className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="min-w-0 truncate text-neutral-700">{entry.name}</span>
              <span className="ml-auto shrink-0 font-medium text-espresso">{entry.value}%</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function LifecycleFunnel() {
  const total = lifecycleData.reduce((sum, d) => sum + d.count, 0);
  
  return (
    <Card variant="default" padding="md">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Creator Lifecycle / Operational Stage</CardTitle>
            <CardDescription>Target GMV Rp 330.000.000 · Ref productivity Rp 2.500.000/productive</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="info" size="sm">MONITOR</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3.5">
          {lifecycleData.map((stage) => (
            <div key={stage.stage} className="group">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: stage.color }} />
                  <span className="font-medium text-espresso capitalize">{stage.label}</span>
                  {stage.target > 0 && <Badge variant="info" size="sm">Target: {stage.target}</Badge>}
                </div>
                <span className="font-mono text-base font-semibold tabular-nums text-espresso">{stage.count}</span>
              </div>
              <div className="h-2.5 bg-[#EAE6DF] rounded-full overflow-hidden shadow-[inset_0_1px_2px_rgba(85,57,54,0.08)]">
                <div 
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: total > 0 ? ((stage.count / total) * 100) + "%" : "0%", backgroundColor: stage.color }}
                />
              </div>
            </div>
          ))}
        </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-5 border-t border-[#E4DFD7]">
            <div>
              <p className="text-sm text-dust-grey/70">Required Productive</p>
              <p className="text-2xl font-bold text-espresso">132</p>
            </div>
            <div>
              <p className="text-sm text-dust-grey/70">Expected Retained</p>
              <p className="text-2xl font-bold text-espresso">0</p>
            </div>
            <div>
              <p className="text-sm text-dust-grey/70">Reactivated Current</p>
              <p className="text-2xl font-bold text-espresso">86</p>
            </div>
            <div>
              <p className="text-sm text-dust-grey/70">Productive Gap</p>
              <p className="text-2xl font-bold text-red-600">46</p>
            </div>
          </div>
        </CardContent>
    </Card>
  );
}

export function Dashboard() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [lastRefreshed, setLastRefreshed] = useState<string>('1371 ms server');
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

  const handleRefresh = () => {
    setLastRefreshed(`${t('Updated', 'Diperbarui')} ${new Date().toLocaleTimeString('id-ID')}`);
    toast.success(t('Executive Overview refreshed.', 'Tampilan Executive Overview diperbarui.'));
  };

  const handleOpenFinance = () => navigate('/budgets');

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-espresso">{t('Executive Overview', 'Ringkasan Eksekutif')}</h1>
          <p className="text-dust-grey/70 mt-1">{t(`Period 2026-11 · ${lastRefreshed} · missing is not treated as zero.`, `Periode 2026-11 · ${lastRefreshed} · missing tidak dianggap nol.`)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" icon={<RefreshCwIcon size={16} />} onClick={handleRefresh}>{t('Refresh View', 'Refresh Tampilan')}</Button>
          <Button variant="outline" icon={<ArrowUpRightIcon size={16} />} onClick={() => navigate('/kol/kol-master')}>{t('Open Sheet →', 'Buka Sheet →')}</Button>
          <Button icon={<PieChartIcon size={16} />} onClick={() => navigate('/imports')}>{t('Sync Source', 'Sinkronkan Sumber')}</Button>
        </div>
      </div>

      {/* Alert Banner */}
      {showFinanceGate && (
        <Card variant="outlined" padding="sm" className="border-amber-300/90 bg-amber-50/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <AlertTriangleIcon size={18} className="shrink-0 text-amber-600" />
              <span className="text-sm text-espresso">{t('DATA GATE · FINANCE GATE: Observed GMV is shown for monitoring; official Valid GMV and CM are not actual until Finance reconciliation.', 'DATA GATE · FINANCE GATE: Observed GMV ditampilkan untuk monitoring; official Valid GMV dan CM belum boleh dinyatakan actual sebelum rekonsiliasi Finance.')}</span>
            </div>
            <Button variant="ghost" size="sm" className="shrink-0" icon={<ArrowUpRightIcon size={14} />} onClick={handleOpenFinance}>{t('Finance Source →', 'Sumber Finance →')}</Button>
          </div>
        </Card>
      )}

      {/* Row 1: Main KPIs */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
        <ObservedGMVCard onOpenFinance={handleOpenFinance} />
        <GMVAchievementCard />
        <CMAfterMarketingCard />
      </div>

      {/* Row 2: Conversion & Qualified */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
        <ActiveProductiveCard />
        <QualifiedCreatorCard />
        <ProductiveRetentionCard />
      </div>

      {/* Row 3: Lifecycle Funnel */}
      <LifecycleFunnel />

      {/* Row 4: Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GMVChart />
        <PlatformDistribution />
      </div>

      {/* Row 5: Exceptions */}
      <ExceptionsList />

      {/* Footer Disclaimer */}
      <Card variant="outlined" padding="sm" className="text-xs text-dust-grey/60">
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
          <span>
            Observed GMV ditampilkan untuk monitoring; official Valid GMV dan CM belum boleh dinyatakan actual sebelum rekonsiliasi Finance.
          </span>
          <Button variant="ghost" size="sm" className="sm:ml-2" icon={<ArrowUpRightIcon size={10} />} onClick={handleOpenFinance}>Sumber Finance →</Button>
        </div>
      </Card>
    </div>
  );
}
