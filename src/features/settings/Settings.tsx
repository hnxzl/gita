import { useEffect, useState } from 'react';
import { toast } from '@/lib/alerts';
import { useLanguage } from '@/lib/i18n';
import { fetchWorkspaceConfig, upsertWorkspaceConfig } from '@/lib/workspaceSync';
import {
  SearchIcon, FilterIcon, TargetIcon, UsersIcon, CalendarIcon, CalculatorIcon,
  SettingsIcon, FileTextIcon, BarChartIcon, StarIcon, PlusIcon, TrashIcon,
} from '@/components/ui/Icons';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { Badge } from '@/components/ui/Label';
import { useSheetCategories } from '@/lib/sheetCategories';
import { CANONICAL_SCORECARD_WEIGHTS } from '@/lib/kolCalculations';
import { registeredPics } from '@/lib/masterOptions';
import { recordActivity, useActivityAndNotifications } from '@/lib/activityLog';

const settingsCategories = [
  { id: 'campaign', label: 'Campaign & Sheet Output', description: 'Pisah sheet creator (F&B, Beauty) & tambah campaign baru', icon: <CalendarIcon size={20} /> },
  { id: 'users', label: 'User & Role', description: 'Nama PIC, tambah/nonaktifkan user, role dan hak akses', icon: <UsersIcon size={20} /> },
  { id: 'kpi', label: 'KPI', description: 'Target, bobot, periode efektif dan approval sesuai KPI Master', icon: <TargetIcon size={20} /> },
  { id: 'logs', label: 'Audit & Notification Log', description: 'Riwayat siapa yang mengubah data, apa yang diubah, dan log notifikasi', icon: <FileTextIcon size={20} /> },
  { id: 'assignment', label: 'Assignment', description: 'PIC, ownership, handover dan approval authority', icon: <StarIcon size={20} /> },
  { id: 'workflow', label: 'Workflow', description: 'Tahapan, deadline, SLA dan approval sesuai kontrol existing', icon: <FileTextIcon size={20} /> },
  { id: 'creator_rules', label: 'Creator Rules', description: 'Kategori, qualification dan scoring parameters', icon: <CalculatorIcon size={20} /> },
  { id: 'dashboard', label: 'Dashboard & Reporting', description: 'Filter, periode, metrik yang ditampilkan dan format report', icon: <BarChartIcon size={20} /> },
  { id: 'calculation', label: 'Calculation', description: 'Parameter tervalidasi; perubahan formula inti melalui review dan approval', icon: <SettingsIcon size={20} /> },
];

export function Settings() {
  const { t } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<string>('campaign');
  const [search, setSearch] = useState('');
  const { categories, addCategory, removeCategory } = useSheetCategories();

  const [newCampaignName, setNewCampaignName] = useState('');
  const [newSheetName, setNewSheetName] = useState('');
  const [newNicheKeys, setNewNicheKeys] = useState('');
  const [newTargetCpv, setNewTargetCpv] = useState<number>(115);
  const [newTargetCpe, setNewTargetCpe] = useState<number>(950);

  const [kpiWeights, setKpiWeights] = useState<Record<string, number>>(() => {
    try {
      const saved = window.localStorage.getItem('gita:kpi-weights-v1');
      return saved ? (JSON.parse(saved) as Record<string, number>) : { ...CANONICAL_SCORECARD_WEIGHTS };
    } catch {
      return { ...CANONICAL_SCORECARD_WEIGHTS };
    }
  });
  const [workspacePrefs, setWorkspacePrefs] = useState({
    defaultPicId: registeredPics[0]?.id || 'pic-1',
    approvalAuthority: 'admin_manager',
    autoAssignPic: true,
    slaDraftReviewHours: 48,
    slaPaymentDays: 7,
    requireContentApproval: true,
    autoFlagOverdue: true,
    minEngagementRate: 2.5,
    minFollowersNano: 1000,
    maxRateCardGapPct: 20,
    requireComplianceCheck: true,
    defaultPeriod: '2026-11',
    defaultExportFormat: 'separated_csv',
    showFinanceGateNotice: true,
    benchmarkCpv: 115,
    benchmarkCpe: 950,
  });
  const {
    logs: auditLogs,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    clearReadNotifications,
  } = useActivityAndNotifications();

  const totalKpiWeight = Object.values(kpiWeights).reduce((s, v) => s + v, 0);

  useEffect(() => {
    let mounted = true;
    try {
      const rawPrefs = window.localStorage.getItem('gita:workspace-prefs-v1');
      if (rawPrefs) {
        setWorkspacePrefs((prev) => ({ ...prev, ...(JSON.parse(rawPrefs) as Partial<typeof prev>) }));
      }
    } catch { /* ignore */ }
    void fetchWorkspaceConfig<Record<string, number>>('kpi_weights').then((remote) => {
      if (!mounted || !remote || typeof remote !== 'object') return;
      setKpiWeights(remote);
      try { window.localStorage.setItem('gita:kpi-weights-v1', JSON.stringify(remote)); } catch { /* ignore */ }
    });
    void fetchWorkspaceConfig<Record<string, unknown>>('workspace_prefs').then((remote) => {
      if (!mounted || !remote || typeof remote !== 'object') return;
      setWorkspacePrefs((prev) => {
        const merged = { ...prev, ...(remote as Partial<typeof prev>) };
        try { window.localStorage.setItem('gita:workspace-prefs-v1', JSON.stringify(merged)); } catch { /* ignore */ }
        return merged;
      });
    });
    return () => { mounted = false; };
  }, []);

  const saveWorkspacePrefs = (sectionLabel: string, summary: string) => {
    try {
      window.localStorage.setItem('gita:workspace-prefs-v1', JSON.stringify(workspacePrefs));
    } catch { /* ignore */ }
    void upsertWorkspaceConfig('workspace_prefs', workspacePrefs);
    appendAudit(sectionLabel, summary);
    toast.success(`Pengaturan ${sectionLabel} berhasil disimpan.`);
  };

  const appendAudit = (section: string, summary: string, action = 'update') => {
    void recordActivity({
      section,
      action,
      summary,
      notifyTitleEn: `${section}: ${summary}`,
      notifyTitleId: `${section}: ${summary}`,
      notifyRoute: '/settings',
    });
  };

  const visibleSettings = settingsCategories.filter(
    (c) => c.label.toLowerCase().includes(search.toLowerCase()) || c.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddCampaignCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampaignName.trim()) return;
    addCategory({
      name: newCampaignName,
      sheetName: newSheetName || `KOL Reporting - ${newCampaignName.trim()}`,
      nicheKeys: newNicheKeys ? newNicheKeys.split(',') : [newCampaignName.trim()],
      targetCpv: newTargetCpv,
      targetCpe: newTargetCpe,
    });
    toast.success(`Kategori sheet "${newCampaignName.trim()}" berhasil ditambahkan.`);
    appendAudit('Campaign & Sheet Output', `Added sheet "${newSheetName || `KOL Reporting - ${newCampaignName.trim()}`}"`);
    setNewCampaignName('');
    setNewSheetName('');
    setNewNicheKeys('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-espresso">{t('Settings', 'Pengaturan')}</h1>
          <p className="text-[#6E6760] mt-1">{t('Manage campaign/creator sheet separation and workspace configuration.', 'Kelola pemisahan sheet campaign/kategori creator dan konfigurasi workspace.')}</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E877F]" />
          <Input placeholder={t('Search settings...', 'Cari pengaturan...')} value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" icon={<FilterIcon size={18} />} onClick={() => setSearch('')}>{t('Reset', 'Atur Ulang')}</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <nav className="space-y-1">
            {visibleSettings.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategory(category.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm font-medium transition-colors
                  ${activeCategory === category.id
                    ? 'bg-espresso/10 text-espresso border-l-4 border-l-espresso'
                    : 'border-transparent text-[#6E6760] hover:text-espresso hover:bg-[#F4F1EC]'}
                `}
              >
                <div className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center ${activeCategory === category.id ? 'bg-espresso text-white' : 'bg-[#EFECE6] text-[#6E6760]'}`}>
                  {category.icon}
                </div>
                <div className="min-w-0">
                  <div className="font-medium truncate">{category.label}</div>
                  <div className="text-xs text-[#7A736B] truncate">{category.description}</div>
                </div>
              </button>
            ))}
          </nav>
        </div>

        <div className="lg:col-span-3">
          {activeCategory === 'campaign' ? (
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>Separated Campaign &amp; Creator Sheet Categories</CardTitle>
                <CardDescription>
                  Creator F&amp;B dan Beauty otomatis dipisah ke sheet reporting masing-masing. Tambahkan campaign atau kategori baru di sini agar otomatis tersedia di KOL Master &amp; Export Sheet.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {categories.map((cat) => (
                    <div key={cat.id} className="flex items-start justify-between gap-3 rounded-xl border border-[#DCD7D0] bg-[#FAF8F5] p-4">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-espresso">{cat.name}</span>
                          <Badge variant={cat.isDefault ? 'info' : 'success'} size="sm">
                            {cat.isDefault ? 'Default' : 'Custom'}
                          </Badge>
                        </div>
                        <p className="text-xs font-mono text-[#6E6760] truncate">Sheet: {cat.sheetName}</p>
                        <p className="text-xs text-[#7A736B]">
                          Niche tags: {cat.nicheKeys.join(', ')}
                          {cat.targetCpv ? ` · Target CPV Rp ${cat.targetCpv}` : ''}
                          {cat.targetCpe ? ` · Target CPE Rp ${cat.targetCpe}` : ''}
                        </p>
                      </div>
                      {!cat.isDefault && (
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<TrashIcon size={14} />}
                          onClick={() => {
                            removeCategory(cat.id);
                            toast.info(`Kategori "${cat.name}" dihapus.`);
                          }}
                          aria-label={`Delete ${cat.name}`}
                        />
                      )}
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddCampaignCategory} className="rounded-xl border border-[#DCD7D0] bg-white p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-espresso">Tambah Campaign / Sheet Kategori Baru</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Nama Campaign / Kategori"
                      placeholder="Contoh: Ramadan Glow / Mom & Baby"
                      value={newCampaignName}
                      onChange={(e) => setNewCampaignName(e.target.value)}
                      required
                    />
                    <Input
                      label="Nama Tab Sheet Output"
                      placeholder="Contoh: KOL Reporting - Ramadan Glow"
                      value={newSheetName}
                      onChange={(e) => setNewSheetName(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Input
                      label="Niche Tags (pisahkan koma)"
                      placeholder="parenting, lifestyle"
                      value={newNicheKeys}
                      onChange={(e) => setNewNicheKeys(e.target.value)}
                    />
                    <CurrencyInput
                      label="Target CPV"
                      value={newTargetCpv}
                      onValueChange={setNewTargetCpv}
                    />
                    <CurrencyInput
                      label="Target CPE"
                      value={newTargetCpe}
                      onValueChange={setNewTargetCpe}
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" icon={<PlusIcon size={16} />}>
                      Tambah Campaign Sheet
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : activeCategory === 'kpi' ? (
            <Card variant="default" padding="lg">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>Scorecard &amp; KPI Weights</CardTitle>
                    <CardDescription>Total bobot scorecard wajib tepat 100% sebelum disimpan.</CardDescription>
                  </div>
                  <Badge variant={totalKpiWeight === 100 ? 'success' : 'danger'} size="sm">
                    Total Bobot: {totalKpiWeight}%
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {Object.entries(kpiWeights).map(([key, val]) => (
                    <Input
                      key={key}
                      label={`${key} (%)`}
                      type="number"
                      min={0}
                      max={100}
                      value={val}
                      onChange={(e) => setKpiWeights((prev) => ({ ...prev, [key]: Number(e.target.value) || 0 }))}
                    />
                  ))}
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      const reset = { ...CANONICAL_SCORECARD_WEIGHTS };
                      setKpiWeights(reset);
                      void upsertWorkspaceConfig('kpi_weights', reset);
                      try { window.localStorage.setItem('gita:kpi-weights-v1', JSON.stringify(reset)); } catch { /* ignore */ }
                      toast.info('Bobot KPI dikembalikan ke nilai kanonik.');
                    }}
                  >
                    Reset Kanonik
                  </Button>
                  <Button
                    disabled={totalKpiWeight !== 100}
                    onClick={() => {
                      void upsertWorkspaceConfig('kpi_weights', kpiWeights);
                      try { window.localStorage.setItem('gita:kpi-weights-v1', JSON.stringify(kpiWeights)); } catch { /* ignore */ }
                      appendAudit('KPI Weights', `Updated scorecard weights (total ${totalKpiWeight}%)`);
                      toast.success('Bobot KPI divalidasi (100%) dan disimpan.');
                    }}
                  >
                    Save KPI Weights
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : activeCategory === 'users' ? (
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>User, PIC &amp; Role Directory</CardTitle>
                <CardDescription>Daftar PIC aktif yang otomatis muncul pada form assignment di seluruh modul.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {registeredPics.map((pic) => (
                    <div key={pic.id} className="flex items-center justify-between rounded-xl border border-[#DCD7D0] bg-[#FAF8F5] p-3.5">
                      <div>
                        <p className="font-medium text-espresso">{pic.name}</p>
                        <p className="text-xs text-[#6E6760]">{pic.id} · {pic.role}</p>
                      </div>
                      <Badge variant="success" size="sm">Active</Badge>
                    </div>
                  ))}
                </div>
                <div className="border-t border-[#DCD7D0] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6760] mb-2">Configuration Audit Trail</p>
                  <ul className="space-y-1.5 text-xs text-[#524D47]">
                    {auditLogs.slice(0, 8).map((log) => (
                      <li key={log.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#F4F1EC] px-3 py-2">
                        <span>
                          <strong className="text-espresso">{log.actor}</strong> · <strong className="text-espresso">{log.section}:</strong> {log.summary}
                        </span>
                        <span className="shrink-0 font-mono text-[#7A736B]">{log.changedAt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ) : activeCategory === 'logs' ? (
            <div className="space-y-6">
              <Card variant="default" padding="lg">
                <CardHeader>
                  <CardTitle>Audit Log Perubahan</CardTitle>
                  <CardDescription>Mencatat siapa yang melakukan perubahan, bagian yang diubah, dan waktunya.</CardDescription>
                </CardHeader>
                <CardContent>
                  {auditLogs.length === 0 ? (
                    <p className="text-sm text-[#6E6760]">Belum ada riwayat perubahan.</p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {auditLogs.map((log) => (
                        <li key={log.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[#DCD7D0] bg-[#FAF8F5] px-3.5 py-2.5">
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="neutral" size="sm">{log.section}</Badge>
                              <span className="font-semibold text-espresso">{log.actor}</span>
                            </div>
                            <p className="text-[#524D47]">{log.summary}</p>
                          </div>
                          <span className="shrink-0 font-mono text-[#7A736B]">{log.changedAt}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              <Card variant="default" padding="lg">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle>Log Notifikasi ({notifications.length})</CardTitle>
                      <CardDescription>Riwayat notifikasi sistem &amp; status baca ({unreadCount} belum dibaca).</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <Button variant="outline" size="sm" onClick={() => markAllNotificationsRead()}>
                          Mark all read
                        </Button>
                      )}
                      {notifications.some((n) => !n.unread) && (
                        <Button variant="ghost" size="sm" onClick={() => clearReadNotifications()}>
                          Clear read
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {notifications.length === 0 ? (
                    <p className="text-sm text-[#6E6760]">Tidak ada log notifikasi.</p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {notifications.map((notif) => (
                        <li key={notif.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[#DCD7D0] bg-[#FAF8F5] px-3.5 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <Badge variant={notif.unread ? 'warning' : 'success'} size="sm">
                              {notif.unread ? 'Unread' : 'Read'}
                            </Badge>
                            <span className="font-medium text-espresso">{notif.titleId}</span>
                          </div>
                          <span className="shrink-0 font-mono text-[#7A736B]">
                            {notif.createdAt}{notif.readAt ? ` · dibaca ${notif.readAt}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : activeCategory === 'assignment' ? (
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>Assignment Settings</CardTitle>
                <CardDescription>PIC default, ownership handover, dan otoritas approval.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-espresso mb-1.5">Default PIC Handover</label>
                    <select
                      value={workspacePrefs.defaultPicId}
                      onChange={(e) => setWorkspacePrefs((p) => ({ ...p, defaultPicId: e.target.value }))}
                      className="w-full rounded-lg border border-[#CCC6BE] bg-white px-3 py-2 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-espresso"
                    >
                      {registeredPics.map((pic) => (
                        <option key={pic.id} value={pic.id}>{pic.name} ({pic.role})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-espresso mb-1.5">Approval Authority</label>
                    <select
                      value={workspacePrefs.approvalAuthority}
                      onChange={(e) => setWorkspacePrefs((p) => ({ ...p, approvalAuthority: e.target.value }))}
                      className="w-full rounded-lg border border-[#CCC6BE] bg-white px-3 py-2 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-espresso"
                    >
                      <option value="admin_only">Admin Only</option>
                      <option value="admin_manager">Admin &amp; Manager</option>
                    </select>
                  </div>
                </div>
                <label className="flex items-center gap-2.5 text-sm text-espresso cursor-pointer">
                  <input
                    type="checkbox"
                    checked={workspacePrefs.autoAssignPic}
                    onChange={(e) => setWorkspacePrefs((p) => ({ ...p, autoAssignPic: e.target.checked }))}
                    className="h-4 w-4 rounded border-[#CCC6BE] accent-espresso"
                  />
                  <span>Otomatis tetapkan PIC default saat campaign baru dibuat</span>
                </label>
                <div className="flex justify-end">
                  <Button onClick={() => saveWorkspacePrefs('Assignment', `Updated PIC default (${workspacePrefs.defaultPicId}) & authority (${workspacePrefs.approvalAuthority})`)}>
                    Simpan Pengaturan Assignment
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : activeCategory === 'workflow' ? (
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>Workflow Settings</CardTitle>
                <CardDescription>Tahapan, deadline, SLA, dan aturan approval konten.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="SLA Review Draft Konten (Jam)"
                    type="number"
                    min={1}
                    value={String(workspacePrefs.slaDraftReviewHours)}
                    onChange={(e) => setWorkspacePrefs((p) => ({ ...p, slaDraftReviewHours: Number(e.target.value) || 24 }))}
                  />
                  <Input
                    label="SLA Settlement Pembayaran (Hari)"
                    type="number"
                    min={1}
                    value={String(workspacePrefs.slaPaymentDays)}
                    onChange={(e) => setWorkspacePrefs((p) => ({ ...p, slaPaymentDays: Number(e.target.value) || 7 }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="flex items-center gap-2.5 text-sm text-espresso cursor-pointer">
                    <input
                      type="checkbox"
                      checked={workspacePrefs.requireContentApproval}
                      onChange={(e) => setWorkspacePrefs((p) => ({ ...p, requireContentApproval: e.target.checked }))}
                      className="h-4 w-4 rounded border-[#CCC6BE] accent-espresso"
                    />
                    <span>Wajib approval draft konten sebelum status Posted</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-sm text-espresso cursor-pointer">
                    <input
                      type="checkbox"
                      checked={workspacePrefs.autoFlagOverdue}
                      onChange={(e) => setWorkspacePrefs((p) => ({ ...p, autoFlagOverdue: e.target.checked }))}
                      className="h-4 w-4 rounded border-[#CCC6BE] accent-espresso"
                    />
                    <span>Tandai action otomatis menjadi Overdue jika melewati tenggat</span>
                  </label>
                </div>
                <div className="flex justify-end">
                  <Button onClick={() => saveWorkspacePrefs('Workflow', `Updated SLA (draft ${workspacePrefs.slaDraftReviewHours}h, payment ${workspacePrefs.slaPaymentDays}d)`)}>
                    Simpan Pengaturan Workflow
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : activeCategory === 'creator_rules' ? (
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>Creator Rules Settings</CardTitle>
                <CardDescription>Parameter kualifikasi, minimum ER, dan batas selisih Rate Card.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input
                    label="Min Engagement Rate (%)"
                    type="number"
                    step="0.1"
                    value={String(workspacePrefs.minEngagementRate)}
                    onChange={(e) => setWorkspacePrefs((p) => ({ ...p, minEngagementRate: Number(e.target.value) || 0 }))}
                  />
                  <Input
                    label="Min Followers (Nano)"
                    type="number"
                    value={String(workspacePrefs.minFollowersNano)}
                    onChange={(e) => setWorkspacePrefs((p) => ({ ...p, minFollowersNano: Number(e.target.value) || 0 }))}
                  />
                  <Input
                    label="Batas Warning Rate Card Gap (%)"
                    type="number"
                    value={String(workspacePrefs.maxRateCardGapPct)}
                    onChange={(e) => setWorkspacePrefs((p) => ({ ...p, maxRateCardGapPct: Number(e.target.value) || 0 }))}
                  />
                </div>
                <label className="flex items-center gap-2.5 text-sm text-espresso cursor-pointer">
                  <input
                    type="checkbox"
                    checked={workspacePrefs.requireComplianceCheck}
                    onChange={(e) => setWorkspacePrefs((p) => ({ ...p, requireComplianceCheck: e.target.checked }))}
                    className="h-4 w-4 rounded border-[#CCC6BE] accent-espresso"
                  />
                  <span>Wajib lolos pemeriksaan compliance sebelum deal</span>
                </label>
                <div className="flex justify-end">
                  <Button onClick={() => saveWorkspacePrefs('Creator Rules', `Updated min ER ${workspacePrefs.minEngagementRate}% & gap warning ${workspacePrefs.maxRateCardGapPct}%`)}>
                    Simpan Creator Rules
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : activeCategory === 'dashboard' ? (
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>Dashboard &amp; Reporting Settings</CardTitle>
                <CardDescription>Periode default, format ekspor sheet, dan tampilan gate.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Periode Default Reporting"
                    value={workspacePrefs.defaultPeriod}
                    onChange={(e) => setWorkspacePrefs((p) => ({ ...p, defaultPeriod: e.target.value }))}
                    placeholder="2026-11"
                  />
                  <div>
                    <label className="block text-sm font-medium text-espresso mb-1.5">Format Ekspor Default</label>
                    <select
                      value={workspacePrefs.defaultExportFormat}
                      onChange={(e) => setWorkspacePrefs((p) => ({ ...p, defaultExportFormat: e.target.value }))}
                      className="w-full rounded-lg border border-[#CCC6BE] bg-white px-3 py-2 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-espresso"
                    >
                      <option value="separated_csv">Separated Category CSV (F&amp;B / Beauty)</option>
                      <option value="combined_csv">Combined Master CSV</option>
                    </select>
                  </div>
                </div>
                <label className="flex items-center gap-2.5 text-sm text-espresso cursor-pointer">
                  <input
                    type="checkbox"
                    checked={workspacePrefs.showFinanceGateNotice}
                    onChange={(e) => setWorkspacePrefs((p) => ({ ...p, showFinanceGateNotice: e.target.checked }))}
                    className="h-4 w-4 rounded border-[#CCC6BE] accent-espresso"
                  />
                  <span>Tampilkan disclaimer DATA GATE &amp; FINANCE GATE di Dashboard</span>
                </label>
                <div className="flex justify-end">
                  <Button onClick={() => saveWorkspacePrefs('Dashboard & Reporting', `Updated default period (${workspacePrefs.defaultPeriod}) & export (${workspacePrefs.defaultExportFormat})`)}>
                    Simpan Pengaturan Reporting
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>Calculation Settings</CardTitle>
                <CardDescription>Benchmark CPV/CPE default dan aturan pembagi nol kanonik.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <CurrencyInput
                    label="Benchmark Default CPV (Rp)"
                    value={workspacePrefs.benchmarkCpv}
                    onValueChange={(v) => setWorkspacePrefs((p) => ({ ...p, benchmarkCpv: v }))}
                  />
                  <CurrencyInput
                    label="Benchmark Default CPE (Rp)"
                    value={workspacePrefs.benchmarkCpe}
                    onValueChange={(v) => setWorkspacePrefs((p) => ({ ...p, benchmarkCpe: v }))}
                  />
                </div>
                <div className="rounded-xl border border-[#DCD7D0] bg-[#FAF8F5] p-3.5 text-xs text-[#524D47]">
                  <strong className="text-espresso">Aturan Kanonik:</strong> Pembagi nol (Views = 0 atau Engagement = 0) otomatis menghasilkan <code className="font-mono text-espresso">N/A</code> (tidak dianggap nol) sesuai standar audit reporting.
                </div>
                <div className="flex justify-end">
                  <Button onClick={() => saveWorkspacePrefs('Calculation', `Updated default benchmark CPV Rp ${workspacePrefs.benchmarkCpv} / CPE Rp ${workspacePrefs.benchmarkCpe}`)}>
                    Simpan Parameter Kalkulasi
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
