import { useMemo, useState } from 'react';
import { SearchIcon, FilterIcon } from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Label';
import { Card } from '@/components/ui/Card';
import { DataTable, type ColumnDef } from '@/components/ui/Table';
import { CANONICAL_SCORECARD_WEIGHTS, evaluateScorecardGate } from '@/lib/kolCalculations';
import type { Scorecard as ScorecardType } from '../types';

const rawScorecards: Array<ScorecardType & { content_count: number; has_critical_violation?: boolean }> = [
  { id: '1', kol_id: 'KOL-001', kol_name: 'Sarah Beauty', campaign_id: '1', period: '2026-11', views_score: 90, er_score: 85, cpv_score: 95, cpe_score: 80, on_time_score: 100, revision_score: 80, quality_score: 90, communication_score: 90, weighted_score: 89.0, decision: 'repeat', coverage: 95, reliability: 85, evidence: 'CONT-B01, CONT-B02', recommendation: 'Strong performer, recommend for repeat collaboration', content_count: 2, created_at: '2026-11-15', updated_at: '2026-11-15' },
  { id: '2', kol_id: 'KOL-002', kol_name: 'Glow by Nisa', campaign_id: '1', period: '2026-11', views_score: 82, er_score: 90, cpv_score: 88, cpe_score: 86, on_time_score: 100, revision_score: 95, quality_score: 88, communication_score: 95, weighted_score: 88.2, decision: 'repeat', coverage: 88, reliability: 90, evidence: 'CONT-B03, CONT-B04', recommendation: 'High engagement efficiency in Beauty vertical', content_count: 2, created_at: '2026-11-15', updated_at: '2026-11-15' },
  { id: '3', kol_id: 'KOL-004', kol_name: 'Foodie Jakarta', campaign_id: '2', period: '2026-11', views_score: 78, er_score: 84, cpv_score: 85, cpe_score: 80, on_time_score: 80, revision_score: 70, quality_score: 75, communication_score: 85, weighted_score: 80.5, decision: 'test_again', coverage: 75, reliability: 72, evidence: 'CONT-F01', recommendation: 'Need 2nd content sample before Repeat gate', content_count: 1, created_at: '2026-11-10', updated_at: '2026-11-10' },
  { id: '4', kol_id: 'KOL-003', kol_name: 'Fashionista Maya', campaign_id: '3', period: '2026-09', views_score: 65, er_score: 55, cpv_score: 60, cpe_score: 58, on_time_score: 60, revision_score: 50, quality_score: 60, communication_score: 70, weighted_score: 60.5, decision: 'hold', coverage: 75, reliability: 65, evidence: 'CONT-O01', recommendation: 'Hold pending rate renegotiation', content_count: 1, created_at: '2026-09-20', updated_at: '2026-09-20' },
];

const decisionOptions = [
  { value: 'repeat', label: 'Repeat' },
  { value: 'test_again', label: 'Test Again' },
  { value: 'hold', label: 'Hold' },
  { value: 'stop', label: 'Stop' },
];

export function Scorecard() {
  const [search, setSearch] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('');

  const evaluated = useMemo(() => rawScorecards.map((item) => {
    const gate = evaluateScorecardGate({
      viewsScore: item.views_score,
      erScore: item.er_score,
      cpvScore: item.cpv_score,
      cpeScore: item.cpe_score,
      onTimeScore: item.on_time_score,
      revisionScore: item.revision_score,
      qualityScore: item.quality_score,
      communicationScore: item.communication_score,
      coverage: item.coverage,
      contentCount: item.content_count,
      reliability: item.reliability,
      hasCriticalViolation: item.has_critical_violation,
    });
    return {
      ...item,
      weighted_score: Number(gate.weightedScore.toFixed(1)),
      decision: gate.decision,
      gate_reason: gate.reason,
    };
  }), []);

  const filtered = useMemo(() => evaluated.filter(s => {
    const matchSearch = s.kol_name.toLowerCase().includes(search.toLowerCase()) || s.gate_reason.toLowerCase().includes(search.toLowerCase());
    const matchDecision = !decisionFilter || s.decision === decisionFilter;
    return matchSearch && matchDecision;
  }), [evaluated, search, decisionFilter]);

  const avgScore = filtered.length ? (filtered.reduce((s, x) => s + x.weighted_score, 0) / filtered.length).toFixed(1) : 'N/A';

  type EvaluatedRow = (typeof evaluated)[number];
  const columns: ColumnDef<EvaluatedRow>[] = [
    { accessorKey: 'kol_name', header: 'KOL', cell: ({ row }) => <div><p className="font-medium text-espresso">{row.original.kol_name}</p><p className="text-xs text-[#6E6760]">{row.original.period} · {row.original.content_count} konten</p></div> },
    { accessorKey: 'weighted_score', header: 'Weighted Score', cell: ({ row }) => <span className="font-mono font-bold tabular-nums text-espresso">{row.original.weighted_score.toFixed(1)}</span> },
    { accessorKey: 'coverage', header: 'Coverage', cell: ({ row }) => <span className="font-mono tabular-nums">{row.original.coverage}%</span> },
    { accessorKey: 'reliability', header: 'Reliability', cell: ({ row }) => <span className="font-mono tabular-nums">{row.original.reliability}%</span> },
    {
      accessorKey: 'decision',
      header: 'Gate Decision',
      cell: ({ row }) => (
        <Badge variant={row.original.decision === 'repeat' ? 'success' : row.original.decision === 'test_again' ? 'info' : row.original.decision === 'hold' ? 'warning' : 'danger'} size="sm">
          {row.original.decision.replace('_', ' ')}
        </Badge>
      ),
    },
    { accessorKey: 'gate_reason', header: 'Gate Rationale & Evidence', cell: ({ row }) => <div><p className="text-sm text-[#524D47]">{row.original.gate_reason}</p><p className="text-xs text-[#7A736B]">Evidence: {row.original.evidence}</p></div> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-espresso">Scorecard</h1>
        <p className="text-[#6E6760] mt-1">
          Bobot kanonik: Views {CANONICAL_SCORECARD_WEIGHTS.views}% · ER {CANONICAL_SCORECARD_WEIGHTS.er}% · CPV {CANONICAL_SCORECARD_WEIGHTS.cpv}% · CPE {CANONICAL_SCORECARD_WEIGHTS.cpe}% · On-Time {CANONICAL_SCORECARD_WEIGHTS.onTime}% · Revision {CANONICAL_SCORECARD_WEIGHTS.revision}% · Quality {CANONICAL_SCORECARD_WEIGHTS.quality}% · Comm {CANONICAL_SCORECARD_WEIGHTS.communication}%
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Evaluated KOLs</p><p className="mt-1 text-2xl font-bold tabular-nums text-espresso">{filtered.length}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Avg Weighted Score</p><p className="mt-1 text-2xl font-bold tabular-nums text-espresso">{avgScore}</p></Card>
        <Card variant="default" padding="md"><p className="text-sm text-[#6E6760]">Repeat Recommended</p><p className="mt-1 text-2xl font-bold tabular-nums text-green-600">{filtered.filter(s => s.decision === 'repeat').length}</p></Card>
      </div>

      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8E877F]" />
            <Input placeholder="Search KOL or gate rationale..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Select placeholder="All Decisions" options={[{ value: '', label: 'All Decisions' }, ...decisionOptions]} value={decisionFilter} onChange={(e) => setDecisionFilter(e.target.value)} className="w-40" />
            <Button variant="outline" icon={<FilterIcon size={16} />} onClick={() => { setSearch(''); setDecisionFilter(''); }}>Reset</Button>
          </div>
        </div>
      </Card>

      <DataTable columns={columns} data={filtered} emptyMessage="No scorecards found" />
    </div>
  );
}
