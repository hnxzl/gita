import { useEffect, useMemo, useState } from 'react';
import { toast } from '@/lib/alerts';
import { recordActivity } from '@/lib/activityLog';
import { fetchWorkspaceConfig, upsertWorkspaceConfig } from '@/lib/workspaceSync';
import { PlusIcon, SearchIcon, FilterIcon, EyeIcon, DownloadIcon, BarChartIcon } from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Label';
import { Card } from '@/components/ui/Card';
import { DataTable, type ColumnDef } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { computeContentMetrics, evaluateRateCard } from '@/lib/kolCalculations';
import { resolveSheetCategory, useSheetCategories } from '@/lib/sheetCategories';
import { buildReportingCsv, downloadCsvFile, type KOLReportRow } from '@/lib/reportingExport';
import type { KOLMaster as KOLMasterType } from '../types';

interface KOLContentRecord {
  id: string;
  kol_id: string;
  campaign_name: string;
  content_id: string;
  content_type: 'reel' | 'video' | 'story' | 'post';
  posted_at: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  spend: number;
  gmv: number;
}

const mockKOLs: KOLMasterType[] = [
  {
    id: '1', kol_id: 'KOL-001', name: 'Sarah Beauty', tier: 'macro', niche: 'beauty', platform: 'instagram',
    handle: '@sarahbeauty', followers: 485000, following: 420, engagement_rate: 4.8, avg_views: 125000,
    avg_likes: 23000, avg_comments: 420, avg_shares: 180, avg_saves: 850, rate_card_fee: 15000000,
    rate_card_cpv: 120, rate_card_cpe: 635, city: 'Jakarta', gender: 'female', age_group: '18-24',
    compliance_status: 'compliant', last_collaboration: '2026-11-05', total_collaborations: 6,
    created_at: '2025-05-01', updated_at: '2026-11-10',
  },
  {
    id: '2', kol_id: 'KOL-002', name: 'Glow by Nisa', tier: 'mid', niche: 'beauty', platform: 'tiktok',
    handle: '@glowbynisa', followers: 165000, following: 290, engagement_rate: 5.7, avg_views: 88000,
    avg_likes: 4600, avg_comments: 280, avg_shares: 190, avg_saves: 620, rate_card_fee: 7500000,
    rate_card_cpv: 95, rate_card_cpe: 890, city: 'Bandung', gender: 'female', age_group: '18-24',
    compliance_status: 'compliant', last_collaboration: '2026-11-12', total_collaborations: 4,
    created_at: '2025-06-15', updated_at: '2026-11-12',
  },
  {
    id: '3', kol_id: 'KOL-004', name: 'Foodie Jakarta', tier: 'micro', niche: 'food', platform: 'tiktok',
    handle: '@foodiejkt', followers: 48000, following: 510, engagement_rate: 6.2, avg_views: 34000,
    avg_likes: 2800, avg_comments: 190, avg_shares: 120, avg_saves: 410, rate_card_fee: 3500000,
    rate_card_cpv: 103, rate_card_cpe: 994, city: 'Jakarta', gender: 'mixed', age_group: '25-34',
    compliance_status: 'compliant', last_collaboration: '2026-11-01', total_collaborations: 5,
    created_at: '2025-08-20', updated_at: '2026-11-05',
  },
  {
    id: '4', kol_id: 'KOL-005', name: 'Dapur Chef Raka', tier: 'mid', niche: 'food', platform: 'instagram',
    handle: '@chefraka.id', followers: 210000, following: 340, engagement_rate: 5.1, avg_views: 96000,
    avg_likes: 4800, avg_comments: 310, avg_shares: 240, avg_saves: 790, rate_card_fee: 9000000,
    rate_card_cpv: 100, rate_card_cpe: 1120, city: 'Surabaya', gender: 'mixed', age_group: '25-34',
    compliance_status: 'compliant', last_collaboration: '2026-11-08', total_collaborations: 3,
    created_at: '2025-09-01', updated_at: '2026-11-09',
  },
  {
    id: '5', kol_id: 'KOL-003', name: 'Fashionista Maya', tier: 'macro', niche: 'fashion', platform: 'tiktok',
    handle: '@fashionmaya', followers: 620000, following: 310, engagement_rate: 3.9, avg_views: 210000,
    avg_likes: 19000, avg_comments: 290, avg_shares: 450, avg_saves: 1100, rate_card_fee: 22000000,
    rate_card_cpv: 105, rate_card_cpe: 1055, city: 'Surabaya', gender: 'female', age_group: '18-24',
    compliance_status: 'warning', last_collaboration: '2026-09-20', total_collaborations: 3,
    created_at: '2025-07-10', updated_at: '2026-10-01',
  },
];

const mockContentLogs: KOLContentRecord[] = [
  { id: 'c1', kol_id: 'KOL-001', campaign_name: 'Beauty Glow Launch', content_id: 'CONT-B01', content_type: 'reel', posted_at: '2026-11-05', views: 142000, likes: 18500, comments: 480, shares: 290, saves: 1120, spend: 9000000, gmv: 85000000 },
  { id: 'c2', kol_id: 'KOL-001', campaign_name: 'Holiday Beauty Box', content_id: 'CONT-B02', content_type: 'story', posted_at: '2026-11-10', views: 64000, likes: 4200, comments: 110, shares: 95, saves: 310, spend: 6000000, gmv: 42000000 },
  { id: 'c3', kol_id: 'KOL-002', campaign_name: 'Beauty Glow Launch', content_id: 'CONT-B03', content_type: 'video', posted_at: '2026-11-12', views: 98000, likes: 6200, comments: 340, shares: 260, saves: 840, spend: 7500000, gmv: 54000000 },
  { id: 'c4', kol_id: 'KOL-004', campaign_name: 'F&B Snack Feast', content_id: 'CONT-F01', content_type: 'video', posted_at: '2026-11-01', views: 54000, likes: 3400, comments: 230, shares: 185, saves: 520, spend: 3500000, gmv: 35000000 },
  { id: 'c5', kol_id: 'KOL-005', campaign_name: 'F&B Snack Feast', content_id: 'CONT-F02', content_type: 'reel', posted_at: '2026-11-08', views: 112000, likes: 6900, comments: 410, shares: 310, saves: 980, spend: 9000000, gmv: 69000000 },
  { id: 'c6', kol_id: 'KOL-003', campaign_name: 'Year End Style', content_id: 'CONT-O01', content_type: 'video', posted_at: '2026-09-20', views: 195000, likes: 14200, comments: 310, shares: 420, saves: 910, spend: 22000000, gmv: 92000000 },
];

const tierOptions = ['nano', 'micro', 'mid', 'macro', 'mega'].map(t => ({ value: t, label: t.toUpperCase() }));
const platformOptions = ['instagram', 'tiktok', 'youtube'].map(p => ({ value: p, label: p.charAt(0).toUpperCase() + p.slice(1) }));

function computeKOLMetrics(kol: KOLMasterType, logs: KOLContentRecord[]) {
  const kolLogs = logs.filter(l => l.kol_id === kol.kol_id);
  const totalSpend = kolLogs.reduce((s, l) => s + l.spend, 0) || kol.rate_card_fee;
  const totalViews = kolLogs.reduce((s, l) => s + l.views, 0);
  const totalLikes = kolLogs.reduce((s, l) => s + l.likes, 0);
  const totalComments = kolLogs.reduce((s, l) => s + l.comments, 0);
  const totalShares = kolLogs.reduce((s, l) => s + l.shares, 0);
  const totalSaves = kolLogs.reduce((s, l) => s + l.saves, 0);
  const totalGmv = kolLogs.reduce((s, l) => s + l.gmv, 0);

  const computed = computeContentMetrics({
    views: totalViews,
    impressions: Math.round(totalViews * 1.15),
    reach: Math.round(totalViews * 0.88),
    likes: totalLikes,
    comments: totalComments,
    shares: totalShares,
    saves: totalSaves,
    spend: totalSpend,
    gmv: totalGmv,
  });

  return {
    kolLogs,
    totalSpend,
    totalViews,
    totalEngagement: computed.engagement,
    totalGmv,
    actualCpv: computed.cpv,
    actualCpe: computed.cpe,
    cpmViews: computed.cpmViews,
    cpmImpressions: computed.cpmImpressions,
    cpr: computed.cpr,
    erPct: computed.erPct,
    roas: computed.roas,
  };
}

const KOL_STORAGE_KEY = 'gita:kol-master:profiles-v1';
const LOG_STORAGE_KEY = 'gita:kol-master:logs-v1';

function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

export function KOLMaster() {
  const { categories } = useSheetCategories();
  const [search, setSearch] = useState('');
  const [kols, setKols] = useState<KOLMasterType[]>(() => loadStoredJson(KOL_STORAGE_KEY, mockKOLs));
  const [contentLogs, setContentLogs] = useState<KOLContentRecord[]>(() => loadStoredJson(LOG_STORAGE_KEY, mockContentLogs));
  const [isAddLogOpen, setIsAddLogOpen] = useState(false);
  const [newLogCampaign, setNewLogCampaign] = useState('');
  const [newLogContentId, setNewLogContentId] = useState('');
  const [newLogViews, setNewLogViews] = useState<number>(0);
  const [newLogLikes, setNewLogLikes] = useState<number>(0);
  const [newLogComments, setNewLogComments] = useState<number>(0);
  const [newLogSpend, setNewLogSpend] = useState<number>(0);
  const [newLogGmv, setNewLogGmv] = useState<number>(0);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [platformFilter, setPlatformFilter] = useState('');
  const [selectedKOL, setSelectedKOL] = useState<KOLMasterType | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newKolName, setNewKolName] = useState('');
  const [newKolHandle, setNewKolHandle] = useState('');
  const [newKolPlatform, setNewKolPlatform] = useState<string>('tiktok');
  const [newKolCategoryId, setNewKolCategoryId] = useState<string>(categories[0]?.id || 'fnb');
  const [newKolTier, setNewKolTier] = useState<string>('macro');
  const [newKolRateCard, setNewKolRateCard] = useState<number | null>(null);
  const [isSheetPreviewOpen, setIsSheetPreviewOpen] = useState(false);
  const [activeSheetTab, setActiveSheetTab] = useState<string>(categories[0]?.id || 'fnb');

  useEffect(() => {
    let mounted = true;
    void fetchWorkspaceConfig<KOLMasterType[]>('kol_master_profiles').then((remote) => {
      if (!mounted || !Array.isArray(remote) || remote.length === 0) return;
      setKols(remote);
      try { window.localStorage.setItem(KOL_STORAGE_KEY, JSON.stringify(remote)); } catch { /* ignore */ }
    });
    void fetchWorkspaceConfig<KOLContentRecord[]>('kol_content_logs').then((remote) => {
      if (!mounted || !Array.isArray(remote) || remote.length === 0) return;
      setContentLogs(remote);
      try { window.localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(remote)); } catch { /* ignore */ }
    });
    return () => { mounted = false; };
  }, []);

  const updateKols = (updater: (prev: KOLMasterType[]) => KOLMasterType[]) => {
    setKols((prev) => {
      const next = updater(prev);
      void upsertWorkspaceConfig('kol_master_profiles', next);
      try {
        window.localStorage.setItem(KOL_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const updateContentLogs = (updater: (prev: KOLContentRecord[]) => KOLContentRecord[]) => {
    setContentLogs((prev) => {
      const next = updater(prev);
      void upsertWorkspaceConfig('kol_content_logs', next);
      try {
        window.localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const filtered = useMemo(() => kols.filter(k => {
    const q = search.toLowerCase();
    const matchSearch = k.name.toLowerCase().includes(q) || k.handle.toLowerCase().includes(q) || k.city.toLowerCase().includes(q);
    const matchTier = !tierFilter || k.tier === tierFilter;
    const matchPlatform = !platformFilter || k.platform === platformFilter;
    const cat = resolveSheetCategory(k.niche, categories);
    const matchCategory = !categoryFilter || cat?.id === categoryFilter;
    return matchSearch && matchTier && matchPlatform && matchCategory;
  }), [kols, search, tierFilter, platformFilter, categoryFilter, categories]);

  const allReportRows = useMemo<KOLReportRow[]>(() => {
    const rows: KOLReportRow[] = [];
    for (const kol of kols) {
      const cat = resolveSheetCategory(kol.niche, categories);
      const categoryLabel = cat?.name || kol.niche;
      const sheetName = cat?.sheetName || `KOL Reporting - ${kol.niche}`;
      const kolLogs = contentLogs.filter(l => l.kol_id === kol.kol_id);

      for (const log of kolLogs) {
        const m = computeContentMetrics({
          views: log.views,
          likes: log.likes,
          comments: log.comments,
          shares: log.shares,
          saves: log.saves,
          spend: log.spend,
          gmv: log.gmv,
        });
        rows.push({
          kolId: kol.kol_id,
          kolName: kol.name,
          handle: kol.handle,
          category: categoryLabel,
          sheetName,
          platform: kol.platform,
          campaignName: log.campaign_name,
          contentId: log.content_id,
          contentType: log.content_type,
          postedAt: log.posted_at,
          views: log.views,
          likes: log.likes,
          comments: log.comments,
          shares: log.shares,
          saves: log.saves,
          totalEngagement: m.engagement,
          spend: log.spend,
          cpv: m.cpv ?? 0,
          cpe: m.cpe ?? 0,
          erPct: m.erPct ?? 0,
          gmv: log.gmv,
          roas: m.roas ?? 0,
        });
      }
    }
    return rows;
  }, [kols, categories, contentLogs]);

  const rowsByCategory = useMemo(() => {
    const grouped: Record<string, KOLReportRow[]> = {};
    for (const cat of categories) {
      grouped[cat.id] = [];
    }
    for (const row of allReportRows) {
      const matched = categories.find(c => c.name === row.category || c.sheetName === row.sheetName);
      if (matched) {
        grouped[matched.id].push(row);
      }
    }
    return grouped;
  }, [allReportRows, categories]);

  const handleExportCategorySheet = (categoryId: string) => {
    const cat = categories.find(c => c.id === categoryId);
    if (!cat) return;
    const rows = rowsByCategory[categoryId] || [];
    if (rows.length === 0) {
      toast.info(`Belum ada data reporting untuk sheet "${cat.sheetName}".`);
      return;
    }
    const csv = buildReportingCsv(rows);
    const filename = `${cat.sheetName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    downloadCsvFile(filename, csv);
    toast.success(`Sheet "${cat.sheetName}" (${rows.length} baris) berhasil diunduh.`);
  };

  const handleExportAllSeparatedSheets = () => {
    let exportedCount = 0;
    for (const cat of categories) {
      const rows = rowsByCategory[cat.id] || [];
      if (rows.length > 0) {
        const csv = buildReportingCsv(rows);
        const filename = `${cat.sheetName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
        downloadCsvFile(filename, csv);
        exportedCount++;
      }
    }
    toast.success(`${exportedCount} file sheet terpisah berhasil diekspor (F&B, Beauty, dll.).`);
  };

  const columns: ColumnDef<KOLMasterType>[] = [
    {
      accessorKey: 'name',
      header: 'KOL',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-espresso">{row.original.name}</p>
          <p className="text-xs text-[#6E6760]">{row.original.handle} · {row.original.city}</p>
        </div>
      ),
    },
    {
      accessorKey: 'niche',
      header: 'Sheet Category',
      cell: ({ row }) => {
        const cat = resolveSheetCategory(row.original.niche, categories);
        return (
          <Badge variant={cat?.id === 'fnb' ? 'warning' : cat?.id === 'beauty' ? 'info' : 'neutral'} size="sm">
            {cat?.name || row.original.niche}
          </Badge>
        );
      },
    },
    { accessorKey: 'platform', header: 'Platform', cell: ({ row }) => <Badge variant="info" size="sm">{row.original.platform}</Badge> },
    { accessorKey: 'tier', header: 'Tier', cell: ({ row }) => <Badge variant="neutral" size="sm">{row.original.tier.toUpperCase()}</Badge> },
    {
      id: 'actual_cpv',
      header: 'Actual CPV',
      cell: ({ row }) => {
        const m = computeKOLMetrics(row.original, contentLogs);
        return <span className="font-mono whitespace-nowrap tabular-nums text-espresso">{m.actualCpv !== null ? formatCurrency(Math.round(m.actualCpv)) : 'N/A'}</span>;
      },
    },
    {
      id: 'actual_cpe',
      header: 'Actual CPE',
      cell: ({ row }) => {
        const m = computeKOLMetrics(row.original, contentLogs);
        return <span className="font-mono whitespace-nowrap tabular-nums text-espresso">{m.actualCpe !== null ? formatCurrency(Math.round(m.actualCpe)) : 'N/A'}</span>;
      },
    },
    { accessorKey: 'rate_card_fee', header: 'Rate Card', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums">{formatCurrency(row.original.rate_card_fee)}</span> },
    {
      id: 'actions',
      header: 'Reporting',
      cell: ({ row }) => (
        <Button variant="outline" size="sm" icon={<EyeIcon size={14} />} onClick={(e) => { e.stopPropagation(); setSelectedKOL(row.original); }}>
          Report
        </Button>
      ),
    },
  ];

  const selectedMetrics = useMemo(
    () => (selectedKOL ? computeKOLMetrics(selectedKOL, contentLogs) : null),
    [selectedKOL, contentLogs]
  );

  const selectedCategory = selectedKOL ? resolveSheetCategory(selectedKOL.niche, categories) : null;

  const selectedRateCardEval = useMemo(() => {
    if (!selectedKOL) return null;
    return evaluateRateCard({
      estimatedViews: selectedKOL.avg_views,
      historicalErPct: selectedKOL.engagement_rate,
      targetCpv: selectedCategory?.targetCpv ?? selectedKOL.rate_card_cpv,
      targetCpe: selectedCategory?.targetCpe ?? selectedKOL.rate_card_cpe,
      budgetLimit: selectedKOL.rate_card_fee * 1.25,
      additionalCost: 200000,
      offeringFee: selectedKOL.rate_card_fee,
    });
  }, [selectedKOL, selectedCategory]);

  const selectedContentColumns: ColumnDef<KOLContentRecord>[] = [
    { accessorKey: 'campaign_name', header: 'Campaign', cell: ({ row }) => <span className="font-medium text-espresso">{row.original.campaign_name}</span> },
    { accessorKey: 'content_id', header: 'Content', cell: ({ row }) => <span className="font-mono text-xs">{row.original.content_id} ({row.original.content_type})</span> },
    { accessorKey: 'views', header: 'Views', cell: ({ row }) => <span className="font-mono tabular-nums">{formatNumber(row.original.views)}</span> },
    {
      id: 'eng',
      header: 'Engagement',
      cell: ({ row }) => {
        const eng = row.original.likes + row.original.comments + row.original.shares + row.original.saves;
        return <span className="font-mono tabular-nums">{formatNumber(eng)}</span>;
      },
    },
    { accessorKey: 'spend', header: 'Spend', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums">{formatCurrency(row.original.spend)}</span> },
    {
      id: 'cpv',
      header: 'CPV',
      cell: ({ row }) => {
        const cpv = row.original.views > 0 ? row.original.spend / row.original.views : 0;
        return <span className="font-mono whitespace-nowrap tabular-nums font-semibold text-espresso">{formatCurrency(Math.round(cpv))}</span>;
      },
    },
    {
      id: 'cpe',
      header: 'CPE',
      cell: ({ row }) => {
        const eng = row.original.likes + row.original.comments + row.original.shares + row.original.saves;
        const cpe = eng > 0 ? row.original.spend / eng : 0;
        return <span className="font-mono whitespace-nowrap tabular-nums font-semibold text-espresso">{formatCurrency(Math.round(cpe))}</span>;
      },
    },
    { accessorKey: 'gmv', header: 'GMV', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums text-green-700">{formatCurrency(row.original.gmv)}</span> },
  ];

  const sheetPreviewColumns: ColumnDef<KOLReportRow & { id: string }>[] = [
    { accessorKey: 'kolName', header: 'KOL', cell: ({ row }) => <div><p className="font-medium text-espresso">{row.original.kolName}</p><p className="text-xs text-[#6E6760]">{row.original.handle}</p></div> },
    { accessorKey: 'campaignName', header: 'Campaign', cell: ({ row }) => <span>{row.original.campaignName}</span> },
    { accessorKey: 'contentId', header: 'Content', cell: ({ row }) => <span className="font-mono text-xs">{row.original.contentId}</span> },
    { accessorKey: 'views', header: 'Views', cell: ({ row }) => <span className="font-mono tabular-nums">{formatNumber(row.original.views)}</span> },
    { accessorKey: 'totalEngagement', header: 'Engagement', cell: ({ row }) => <span className="font-mono tabular-nums">{formatNumber(row.original.totalEngagement)}</span> },
    { accessorKey: 'spend', header: 'Spend', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums">{formatCurrency(row.original.spend)}</span> },
    { accessorKey: 'cpv', header: 'CPV', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums font-semibold">{formatCurrency(Math.round(row.original.cpv))}</span> },
    { accessorKey: 'cpe', header: 'CPE', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums font-semibold">{formatCurrency(Math.round(row.original.cpe))}</span> },
    { accessorKey: 'gmv', header: 'GMV', cell: ({ row }) => <span className="font-mono whitespace-nowrap tabular-nums text-green-700">{formatCurrency(row.original.gmv)}</span> },
  ];

  const totalFollowers = filtered.reduce((s, k) => s + k.followers, 0);
  const cpvValues = filtered.map(k => computeKOLMetrics(k, contentLogs).actualCpv).filter((v): v is number => v !== null);
  const cpeValues = filtered.map(k => computeKOLMetrics(k, contentLogs).actualCpe).filter((v): v is number => v !== null);
  const avgActualCpv = cpvValues.length ? cpvValues.reduce((a, b) => a + b, 0) / cpvValues.length : null;
  const avgActualCpe = cpeValues.length ? cpeValues.reduce((a, b) => a + b, 0) / cpeValues.length : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-espresso">KOL Master & Audience</h1>
          <p className="text-[#6E6760] mt-1">Database profil KOL, hasil reporting CPV/CPE, dan output sheet terpisah per kategori (F&amp;B, Beauty, dll.).</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" icon={<BarChartIcon size={16} />} onClick={() => { setActiveSheetTab(categories[0]?.id || 'fnb'); setIsSheetPreviewOpen(true); }}>
            Sheet Output (F&amp;B / Beauty)
          </Button>
          <Button icon={<PlusIcon size={18} />} onClick={() => setIsAddOpen(true)}>Add KOL</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Total KOL</p><p className="mt-1 text-2xl font-bold tabular-nums text-espresso">{filtered.length}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Combined Reach</p><p className="mt-1 text-2xl font-bold tabular-nums text-espresso">{formatNumber(totalFollowers)}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Avg Actual CPV</p><p className="mt-1 text-2xl font-bold tabular-nums text-espresso">{avgActualCpv !== null ? formatCurrency(Math.round(avgActualCpv)) : 'N/A'}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Avg Actual CPE</p><p className="mt-1 text-2xl font-bold tabular-nums text-espresso">{avgActualCpe !== null ? formatCurrency(Math.round(avgActualCpe)) : 'N/A'}</p></Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E877F]" />
            <Input placeholder="Search KOL name, handle, city..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Select
              placeholder="All Categories"
              options={[{ value: '', label: 'All Categories' }, ...categories.map(c => ({ value: c.id, label: c.name }))]}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-40"
            />
            <Select placeholder="All Tiers" options={[{ value: '', label: 'All Tiers' }, ...tierOptions]} value={tierFilter} onChange={(e) => setTierFilter(e.target.value)} className="w-36" />
            <Select placeholder="All Platforms" options={[{ value: '', label: 'All Platforms' }, ...platformOptions]} value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={16} />} onClick={() => { setSearch(''); setCategoryFilter(''); setTierFilter(''); setPlatformFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <DataTable columns={columns} data={filtered} onRowClick={setSelectedKOL} emptyMessage="No KOL profiles found" />

      {/* Detail View: Data Reporting KOL dengan hasil CPV & CPE */}
      <Modal
        isOpen={!!selectedKOL}
        onClose={() => setSelectedKOL(null)}
        title={selectedKOL ? `${selectedKOL.name} — Data Reporting` : 'KOL Reporting'}
        description={selectedKOL ? `${selectedKOL.handle} · ${selectedKOL.platform.toUpperCase()} · Sheet: ${selectedCategory?.sheetName || selectedKOL.niche}` : undefined}
        size="xl"
        footer={
          selectedKOL && selectedMetrics ? (
            <>
              <Button variant="ghost" onClick={() => setSelectedKOL(null)}>Close</Button>
              <Button variant="outline" icon={<PlusIcon size={16} />} onClick={() => setIsAddLogOpen(true)}>
                Input Content Log
              </Button>
              <Button
                variant="outline"
                icon={<DownloadIcon size={16} />}
                onClick={() => {
                  const rows = allReportRows.filter(r => r.kolId === selectedKOL.kol_id);
                  const csv = buildReportingCsv(rows);
                  downloadCsvFile(`kol-report-${selectedKOL.handle.replace('@', '')}.csv`, csv);
                  toast.success(`Report ${selectedKOL.name} berhasil diunduh.`);
                }}
              >
                Export KOL Report
              </Button>
            </>
          ) : undefined
        }
      >
        {selectedKOL && selectedMetrics && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={selectedCategory?.id === 'fnb' ? 'warning' : 'info'} size="sm">
                Sheet: {selectedCategory?.sheetName || selectedKOL.niche}
              </Badge>
              <Badge variant="neutral" size="sm">Tier: {selectedKOL.tier.toUpperCase()}</Badge>
              <Badge variant="neutral" size="sm">Audience: {selectedKOL.age_group} ({selectedKOL.gender})</Badge>
              <Badge variant={selectedKOL.compliance_status === 'compliant' ? 'success' : 'warning'} size="sm">
                {selectedKOL.compliance_status}
              </Badge>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <Card variant="outlined" padding="sm">
                <p className="text-xs text-[#6E6760]">Total Spend</p>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-espresso">{formatCurrency(selectedMetrics.totalSpend)}</p>
                <p className="mt-0.5 text-[11px] text-[#7A736B]">Rate Card: {formatCurrency(selectedKOL.rate_card_fee)}</p>
              </Card>
              <Card variant="outlined" padding="sm">
                <p className="text-xs text-[#6E6760]">Total Views</p>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-espresso">{formatNumber(selectedMetrics.totalViews)}</p>
                <p className="mt-0.5 text-[11px] text-[#7A736B]">ER: {selectedMetrics.erPct !== null ? `${selectedMetrics.erPct.toFixed(2)}%` : 'N/A'}</p>
              </Card>
              <Card variant="outlined" padding="sm">
                <p className="text-xs text-[#6E6760]">Total Engagement</p>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-espresso">{formatNumber(selectedMetrics.totalEngagement)}</p>
                <p className="mt-0.5 text-[11px] text-[#7A736B]">Likes + Comments + Shares + Saves</p>
              </Card>
              <Card variant="outlined" padding="sm" className="border-l-4 border-l-espresso">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#6E6760]">Actual CPV</p>
                  {selectedMetrics.actualCpv !== null && (
                    <Badge variant={selectedMetrics.actualCpv <= selectedKOL.rate_card_cpv ? 'success' : 'warning'} size="sm">
                      {selectedMetrics.actualCpv <= selectedKOL.rate_card_cpv ? 'Efficient' : 'Above Est.'}
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-xl font-bold font-mono tabular-nums text-espresso">
                  {selectedMetrics.actualCpv !== null ? formatCurrency(Math.round(selectedMetrics.actualCpv)) : 'N/A'}
                </p>
                <p className="mt-0.5 text-[11px] text-[#7A736B]">
                  Est. CPV: {formatCurrency(selectedKOL.rate_card_cpv)} · CPM (Views): {selectedMetrics.cpmViews !== null ? formatCurrency(Math.round(selectedMetrics.cpmViews)) : 'N/A'}
                </p>
              </Card>
              <Card variant="outlined" padding="sm" className="border-l-4 border-l-espresso">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#6E6760]">Actual CPE</p>
                  {selectedMetrics.actualCpe !== null && (
                    <Badge variant={selectedMetrics.actualCpe <= selectedKOL.rate_card_cpe ? 'success' : 'warning'} size="sm">
                      {selectedMetrics.actualCpe <= selectedKOL.rate_card_cpe ? 'Efficient' : 'Above Est.'}
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-xl font-bold font-mono tabular-nums text-espresso">
                  {selectedMetrics.actualCpe !== null ? formatCurrency(Math.round(selectedMetrics.actualCpe)) : 'N/A'}
                </p>
                <p className="mt-0.5 text-[11px] text-[#7A736B]">
                  Est. CPE: {formatCurrency(selectedKOL.rate_card_cpe)} · CPM (Impr.): {selectedMetrics.cpmImpressions !== null ? formatCurrency(Math.round(selectedMetrics.cpmImpressions)) : 'N/A'}
                </p>
              </Card>
              <Card variant="outlined" padding="sm" className="border-l-4 border-l-green-500">
                <p className="text-xs font-medium text-[#6E6760]">Attributed GMV / ROAS</p>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-green-700">{formatCurrency(selectedMetrics.totalGmv)}</p>
                <p className="mt-0.5 text-[11px] text-[#7A736B]">
                  ROAS: {selectedMetrics.roas !== null ? `${selectedMetrics.roas.toFixed(2)}x` : 'N/A'} · CPR: {selectedMetrics.cpr !== null ? formatCurrency(Math.round(selectedMetrics.cpr)) : 'N/A'}
                </p>
              </Card>
            </div>

            {selectedRateCardEval && (
              <div className="rounded-xl border border-[#DCD7D0] bg-[#FAF8F5] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-espresso">Rate Card Evaluator (Max Fee vs Offering)</span>
                  <Badge variant={selectedRateCardEval.infeasible ? 'danger' : selectedRateCardEval.negotiationGap <= 0 ? 'success' : 'warning'} size="sm">
                    {selectedRateCardEval.infeasible ? 'Infeasible' : selectedRateCardEval.negotiationGap <= 0 ? 'Within Target' : `Gap: ${formatCurrency(Math.round(selectedRateCardEval.negotiationGap))}`}
                  </Badge>
                </div>
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[#6E6760]">
                  <div>Est. Engagement: <span className="font-mono font-medium text-espresso">{formatNumber(selectedRateCardEval.estimatedEngagement)}</span></div>
                  <div>Max Investment: <span className="font-mono font-medium text-espresso">{formatCurrency(Math.round(selectedRateCardEval.maxInvestment))}</span></div>
                  <div>Max Fee: <span className="font-mono font-medium text-espresso">{formatCurrency(Math.round(selectedRateCardEval.maxFee))}</span></div>
                  <div>Offering: <span className="font-mono font-medium text-espresso">{formatCurrency(selectedKOL.rate_card_fee)}</span></div>
                </div>
              </div>
            )}

            <div>
              <h3 className="text-sm font-semibold text-espresso mb-2.5">Content &amp; Campaign Breakdown</h3>
              <DataTable
                columns={selectedContentColumns}
                data={selectedMetrics.kolLogs}
                emptyMessage="Belum ada log konten untuk KOL ini"
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Preview & Export Sheet Terpisah (F&B vs Beauty vs Custom Campaigns dari Settings) */}
      <Modal
        isOpen={isSheetPreviewOpen}
        onClose={() => setIsSheetPreviewOpen(false)}
        title="Separated Sheet Output Reporting"
        description="Creator F&B dan Beauty dipisah ke sheet masing-masing. Kategori/campaign baru bisa ditambahkan di Settings → Campaign."
        size="xl"
        footer={
          <>
            <Button variant="ghost" onClick={() => setIsSheetPreviewOpen(false)}>Close</Button>
            <Button variant="outline" icon={<DownloadIcon size={16} />} onClick={() => handleExportCategorySheet(activeSheetTab)}>
              Download Sheet Ini
            </Button>
            <Button icon={<DownloadIcon size={16} />} onClick={handleExportAllSeparatedSheets}>
              Download Semua Sheet Terpisah
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 border-b border-[#DCD7D0] pb-3">
            {categories.map((cat) => {
              const count = rowsByCategory[cat.id]?.length || 0;
              const isSelected = activeSheetTab === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveSheetTab(cat.id)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                    isSelected
                      ? 'bg-espresso text-white border-espresso shadow-tactile'
                      : 'bg-[#F4F1EC] text-espresso border-[#D5D0C9] hover:bg-[#EAE5DD]'
                  }`}
                >
                  <span>{cat.sheetName}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${isSelected ? 'bg-white/20 text-white' : 'bg-white text-[#6E6760]'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <DataTable
            columns={sheetPreviewColumns}
            data={(rowsByCategory[activeSheetTab] || []).map((r, i) => ({ ...r, id: `${r.contentId}-${i}` }))}
            emptyMessage="Belum ada creator/reporting pada sheet kategori ini. Tambahkan atau mapping niche di Settings."
          />
        </div>
      </Modal>

      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add KOL Profile"
        footer={
          <>
            <Button variant="ghost" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                const name = newKolName.trim();
                const rawHandle = newKolHandle.trim();
                if (!name || !rawHandle) {
                  toast.error('KOL Name dan Handle wajib diisi.');
                  return;
                }
                const handle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;
                const matchedCat = categories.find(c => c.id === newKolCategoryId) || categories[0];
                const niche = matchedCat?.nicheKeys[0] || matchedCat?.name || 'Beauty';
                const now = new Date().toISOString();
                const rateCardFee = newKolRateCard ?? 0;
                const newProfile: KOLMasterType = {
                  id: `kol-local-${Date.now()}`,
                  kol_id: `KOL-${String(Date.now()).slice(-4)}`,
                  name,
                  handle,
                  platform: (newKolPlatform.toLowerCase() as KOLMasterType['platform']) || 'tiktok',
                  niche: niche as KOLMasterType['niche'],
                  city: 'Jakarta',
                  tier: (newKolTier.toLowerCase() as KOLMasterType['tier']) || 'macro',
                  followers: 50000,
                  following: 500,
                  avg_views: 15000,
                  avg_likes: 600,
                  avg_comments: 45,
                  avg_shares: 20,
                  avg_saves: 35,
                  engagement_rate: 4.0,
                  rate_card_fee: rateCardFee,
                  rate_card_cpv: rateCardFee > 0 ? Math.round(rateCardFee / 15000) : 0,
                  rate_card_cpe: rateCardFee > 0 ? Math.round(rateCardFee / 700) : 0,
                  gender: 'female',
                  age_group: '18-24',
                  compliance_status: 'compliant',
                  last_collaboration: null,
                  total_collaborations: 0,
                  created_at: now,
                  updated_at: now,
                };
                updateKols(prev => [newProfile, ...prev]);
                void recordActivity({
                  section: 'KOL Master',
                  action: 'create',
                  summary: `Added KOL "${name}" (${handle}, ${matchedCat?.name || niche})`,
                  notifyTitleEn: `New KOL added: ${name} (${handle})`,
                  notifyTitleId: `KOL baru ditambahkan: ${name} (${handle})`,
                  notifyRoute: '/kol/kol-master',
                });
                toast.success(`Profil KOL "${name}" berhasil disimpan.`);
                setNewKolName('');
                setNewKolHandle('');
                setNewKolRateCard(null);
                setIsAddOpen(false);
              }}
            >
              Save Profile
            </Button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <Input label="KOL Name" placeholder="Sarah Beauty" value={newKolName} onChange={(e) => setNewKolName(e.target.value)} required />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Handle" placeholder="@sarahbeauty" value={newKolHandle} onChange={(e) => setNewKolHandle(e.target.value)} required />
            <Select label="Platform" options={platformOptions} value={newKolPlatform} onChange={(e) => setNewKolPlatform(e.target.value)} placeholder="Select platform" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select label="Sheet Category" options={categories.map(c => ({ value: c.id, label: c.name }))} value={newKolCategoryId} onChange={(e) => setNewKolCategoryId(e.target.value)} placeholder="Select category" />
            <Select label="Tier" options={tierOptions} value={newKolTier} onChange={(e) => setNewKolTier(e.target.value)} placeholder="Select tier" />
          </div>
          <CurrencyInput label="Rate Card Fee" placeholder="15,000,000" value={newKolRateCard} onValueChange={setNewKolRateCard} />
        </form>
      </Modal>

      <Modal
        isOpen={isAddLogOpen && !!selectedKOL}
        onClose={() => setIsAddLogOpen(false)}
        title={`Input Content Reporting — ${selectedKOL?.name || ''}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setIsAddLogOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                if (!selectedKOL || !newLogCampaign.trim() || !newLogContentId.trim()) {
                  toast.error('Campaign Name dan Content ID wajib diisi.');
                  return;
                }
                updateContentLogs(prev => [
                  ...prev,
                  {
                    id: `c-${Date.now()}`,
                    kol_id: selectedKOL.kol_id,
                    campaign_name: newLogCampaign.trim(),
                    content_id: newLogContentId.trim(),
                    content_type: 'reel',
                    posted_at: new Date().toISOString().slice(0, 10),
                    views: newLogViews,
                    likes: newLogLikes,
                    comments: newLogComments,
                    shares: 0,
                    saves: 0,
                    spend: newLogSpend,
                    gmv: newLogGmv,
                  },
                ]);
                toast.success('Content reporting ditambahkan & CPV/CPE dihitung ulang.');
                void recordActivity({
                  section: 'KOL Content Log',
                  action: 'create',
                  summary: `Logged content ${newLogContentId.trim()} for ${selectedKOL.name} (${newLogCampaign.trim()})`,
                });
                setIsAddLogOpen(false);
                setNewLogCampaign('');
                setNewLogContentId('');
              }}
            >
              Simpan &amp; Hitung CPV/CPE
            </Button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Campaign Name" placeholder="Beauty Glow Launch" value={newLogCampaign} onChange={(e) => setNewLogCampaign(e.target.value)} required />
            <Input label="Content ID" placeholder="CONT-B09" value={newLogContentId} onChange={(e) => setNewLogContentId(e.target.value)} required />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <Input label="Views" type="number" value={newLogViews || ''} onChange={(e) => setNewLogViews(Number(e.target.value) || 0)} />
            <Input label="Likes" type="number" value={newLogLikes || ''} onChange={(e) => setNewLogLikes(Number(e.target.value) || 0)} />
            <Input label="Comments" type="number" value={newLogComments || ''} onChange={(e) => setNewLogComments(Number(e.target.value) || 0)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <CurrencyInput label="Allocated Spend" value={newLogSpend} onValueChange={setNewLogSpend} />
            <CurrencyInput label="Attributed GMV" value={newLogGmv} onValueChange={setNewLogGmv} />
          </div>
        </form>
      </Modal>
    </div>
  );
}
