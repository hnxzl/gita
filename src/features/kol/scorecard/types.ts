export type ScorecardDecision = 'repeat' | 'test_again' | 'hold' | 'stop';

export interface Scorecard {
  id: string;
  kol_id: string;
  kol_name: string;
  campaign_id: string | null;
  period: string;
  views_score: number;
  er_score: number;
  cpv_score: number;
  cpe_score: number;
  on_time_score: number;
  revision_score: number;
  quality_score: number;
  communication_score: number;
  weighted_score: number;
  decision: ScorecardDecision;
  coverage: number;
  reliability: number;
  evidence: string;
  recommendation: string;
  created_at: string;
  updated_at: string;
}