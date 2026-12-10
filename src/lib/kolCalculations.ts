export interface ContentMetricsInput {
  views: number;
  impressions?: number;
  reach?: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  spend: number;
  gmv?: number;
  orders?: number;
}

export interface ComputedContentMetrics {
  engagement: number;
  erPct: number | null;
  cpv: number | null;
  cpe: number | null;
  cpr: number | null;
  cpmViews: number | null;
  cpmImpressions: number | null;
  cpo: number | null;
  roas: number | null;
}

/**
 * Canonical KOL metrics from Web_Reporting_System_Final.md (Section 3 & 15).
 * Zero denominators return null so callers render "N/A" rather than 0.
 */
export function computeContentMetrics(input: ContentMetricsInput): ComputedContentMetrics {
  const engagement = input.likes + input.comments + input.shares + input.saves;
  const erPct = input.views > 0 ? (engagement / input.views) * 100 : null;
  const cpv = input.views > 0 ? input.spend / input.views : null;
  const cpe = engagement > 0 ? input.spend / engagement : null;
  const cpr = input.reach && input.reach > 0 ? input.spend / input.reach : null;
  const cpmViews = input.views > 0 ? (input.spend / input.views) * 1000 : null;
  const cpmImpressions = input.impressions && input.impressions > 0 ? (input.spend / input.impressions) * 1000 : null;
  const cpo = input.orders && input.orders > 0 ? input.spend / input.orders : null;
  const roas = input.spend > 0 && input.gmv !== undefined ? input.gmv / input.spend : null;

  return {
    engagement,
    erPct,
    cpv,
    cpe,
    cpr,
    cpmViews,
    cpmImpressions,
    cpo,
    roas,
  };
}

export interface RateCardEvaluationInput {
  estimatedViews: number;
  historicalErPct: number;
  targetCpv: number;
  targetCpe: number;
  budgetLimit: number;
  additionalCost: number;
  offeringFee: number;
}

export interface RateCardEvaluationResult {
  estimatedEngagement: number;
  maxInvestment: number;
  maxFee: number;
  negotiationGap: number;
  infeasible: boolean;
}

/**
 * Rate card max fee & negotiation gap (Section 16).
 */
export function evaluateRateCard(input: RateCardEvaluationInput): RateCardEvaluationResult {
  const estimatedEngagement = Math.round(input.estimatedViews * (input.historicalErPct / 100));
  const cpvCap = input.estimatedViews * input.targetCpv;
  const cpeCap = estimatedEngagement * input.targetCpe;
  const maxInvestment = Math.min(cpvCap, cpeCap, input.budgetLimit);
  const infeasible = input.additionalCost > maxInvestment;
  const maxFee = Math.max(0, maxInvestment - input.additionalCost);
  const negotiationGap = input.offeringFee - maxFee;

  return {
    estimatedEngagement,
    maxInvestment,
    maxFee,
    negotiationGap,
    infeasible,
  };
}

export interface ScorecardScoresInput {
  viewsScore: number;
  erScore: number;
  cpvScore: number;
  cpeScore: number;
  onTimeScore: number;
  revisionScore: number;
  qualityScore: number;
  communicationScore: number;
  coverage: number;
  contentCount: number;
  reliability: number;
  hasCriticalViolation?: boolean;
}

export const CANONICAL_SCORECARD_WEIGHTS = {
  views: 25,
  er: 15,
  cpv: 15,
  cpe: 15,
  onTime: 10,
  revision: 5,
  quality: 10,
  communication: 5,
} as const;

export function evaluateScorecardGate(input: ScorecardScoresInput): {
  weightedScore: number;
  decision: 'repeat' | 'test_again' | 'hold' | 'stop';
  reason: string;
} {
  const w = CANONICAL_SCORECARD_WEIGHTS;
  const weightedScore =
    (input.viewsScore * w.views +
      input.erScore * w.er +
      input.cpvScore * w.cpv +
      input.cpeScore * w.cpe +
      input.onTimeScore * w.onTime +
      input.revisionScore * w.revision +
      input.qualityScore * w.quality +
      input.communicationScore * w.communication) /
    100;

  if (input.hasCriticalViolation) {
    return { weightedScore, decision: 'stop', reason: 'Critical compliance/SLA violation' };
  }
  if (
    weightedScore >= 80 &&
    input.coverage >= 85 &&
    input.contentCount >= 2 &&
    input.reliability >= 70
  ) {
    return { weightedScore, decision: 'repeat', reason: 'Meets all Repeat gates (score ≥80, coverage ≥85%, ≥2 konten, reliability ≥70%)' };
  }
  if (weightedScore >= 65 && input.coverage >= 50) {
    return { weightedScore, decision: 'test_again', reason: 'Score ≥65 namun belum memenuhi seluruh gate Repeat' };
  }
  if (weightedScore >= 50 || input.coverage < 50) {
    return { weightedScore, decision: 'hold', reason: input.coverage < 50 ? 'Data coverage belum cukup (<50%)' : 'Score 50–64.9 (Hold)' };
  }
  return { weightedScore, decision: 'stop', reason: 'Score <50 dengan data cukup' };
}
