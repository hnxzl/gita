export type KOLTier = 'nano' | 'micro' | 'mid' | 'macro' | 'mega' | 'celebrity';
export type KOLNiche = 'beauty' | 'fashion' | 'lifestyle' | 'tech' | 'food' | 'travel' | 'health' | 'gaming' | 'parenting' | 'education' | 'finance' | 'other';
export type CampaignStage = 'planning' | 'negotiation' | 'deal' | 'shipping' | 'brief' | 'draft' | 'revision' | 'scheduled' | 'posted' | 'evaluated' | 'closed';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'revised';
export type ScorecardDecision = 'repeat' | 'test_again' | 'hold' | 'stop';
export type PaymentStatus = 'planned' | 'committed' | 'paid' | 'outstanding' | 'overdue';

export interface KOLMaster {
  id: string;
  kol_id: string;
  name: string;
  tier: KOLTier;
  niche: KOLNiche;
  platform: 'instagram' | 'tiktok' | 'youtube' | 'twitter' | 'facebook';
  handle: string;
  followers: number;
  following: number;
  engagement_rate: number;
  avg_views: number;
  avg_likes: number;
  avg_comments: number;
  avg_shares: number;
  avg_saves: number;
  rate_card_fee: number;
  rate_card_cpv: number;
  rate_card_cpe: number;
  city: string;
  gender: 'male' | 'female' | 'mixed';
  age_group: '13-17' | '18-24' | '25-34' | '35-44' | '45-54' | '55+';
  compliance_status: 'compliant' | 'warning' | 'violation';
  last_collaboration: string | null;
  total_collaborations: number;
  created_at: string;
  updated_at: string;
}

export interface CampaignPlan {
  id: string;
  campaign_name: string;
  objective: 'awareness' | 'consideration' | 'conversion' | 'loyalty';
  pic_id: string;
  start_date: string;
  end_date: string;
  approved_budget: number;
  commitment: number;
  forecast: number;
  remaining_budget: number;
  status: 'draft' | 'active' | 'completed' | 'cancelled';
  target_kols: number;
  actual_kols: number;
  created_at: string;
  updated_at: string;
}

export interface DailySelection {
  id: string;
  campaign_id: string;
  kol_id: string;
  kol_name: string;
  tier: KOLTier;
  niche: KOLNiche;
  proposed_fee: number;
  proposed_deliverables: string;
  sourcing_pic: string;
  status: ApprovalStatus;
  approval_pic: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  revision_notes: string | null;
  audit_trail: string[];
  created_at: string;
  updated_at: string;
}

export interface CampaignPipeline {
  id: string;
  campaign_id: string;
  kol_id: string;
  kol_name: string;
  stage: CampaignStage;
  deal_value: number;
  shipping_status: 'pending' | 'shipped' | 'delivered' | 'returned';
  brief_status: 'pending' | 'sent' | 'acknowledged';
  draft_submitted_at: string | null;
  revision_count: number;
  scheduled_at: string | null;
  posted_at: string | null;
  evaluated_at: string | null;
  blocker: string | null;
  reschedule_count: number;
  created_at: string;
  updated_at: string;
}

export interface PaymentLog {
  id: string;
  campaign_id: string;
  kol_id: string;
  kol_name: string;
  amount: number;
  payment_type: 'fee' | 'sample' | 'shipping' | 'additional';
  status: PaymentStatus;
  evidence_url: string | null;
  paid_at: string | null;
  due_date: string;
  allocation_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface PerformanceLog {
  id: string;
  campaign_id: string;
  kol_id: string;
  kol_name: string;
  content_id: string;
  content_type: 'post' | 'story' | 'reel' | 'video' | 'live';
  posted_at: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  reach: number;
  impressions: number;
  clicks: number;
  allocated_spend: number;
  gmv: number;
  ctr: number;
  cvr: number;
  aov: number;
  created_at: string;
  updated_at: string;
}

export interface MonitoringLog {
  id: string;
  content_id: string;
  checkpoint: 'H+1' | 'H+7' | 'H+30' | 'Final';
  views: number;
  engagement: number;
  verification_status: 'verified' | 'pending' | 'disputed';
  evidence_url: string | null;
  evaluator_id: string;
  evaluated_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Scorecard {
  id: string;
  kol_id: string;
  kol_name: string;
  campaign_id: string;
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

export interface KPIEvidenceLog {
  id: string;
  specialist_id: string;
  specialist_role: 'campaign_partnership' | 'monitoring_reporting';
  metric: string;
  period: string;
  actual: number;
  target: number;
  achievement: number;
  status: 'exceeded' | 'on_track' | 'at_risk';
  evidence_url: string | null;
  data_gate: 'validated' | 'provisional' | 'estimated';
  created_at: string;
  updated_at: string;
}

export interface LeaderStrategistData {
  campaign_comparison: CampaignComparison[];
  budget_efficiency: BudgetEfficiency[];
  ranking: KOLRanking[];
  team_kpi: TeamKPI[];
  issues: Issue[];
  recommendations: Recommendation[];
}

export interface CampaignComparison {
  campaign_id: string;
  campaign_name: string;
  total_spend: number;
  total_views: number;
  total_engagement: number;
  avg_cpv: number;
  avg_cpe: number;
  avg_er: number;
  roas: number;
  budget_utilization: number;
}

export interface BudgetEfficiency {
  campaign_id: string;
  campaign_name: string;
  approved_budget: number;
  actual_spend: number;
  utilization: number;
  efficiency_score: number;
}

export interface KOLRanking {
  kol_id: string;
  kol_name: string;
  tier: KOLTier;
  total_campaigns: number;
  avg_score: number;
  best_metric: string;
  worst_metric: string;
  trend: 'improving' | 'stable' | 'declining';
}

export interface TeamKPI {
  specialist_id: string;
  specialist_name: string;
  role: string;
  qualified_deals: number;
  publish_sla: number;
  shared_awareness: number;
  coverage: number;
  data_integrity: number;
  reporting_sla: number;
  evaluation: number;
}

export interface Issue {
  id: string;
  campaign_id: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  status: 'open' | 'in_progress' | 'resolved';
  assignee: string;
  created_at: string;
}

export interface Recommendation {
  id: string;
  type: 'budget' | 'kol_selection' | 'timing' | 'content' | 'process';
  description: string;
  impact: 'high' | 'medium' | 'low';
  effort: 'high' | 'medium' | 'low';
  priority: number;
}

export const KOL_TIERS: { value: KOLTier; label: string; minFollowers: number; maxFollowers: number }[] = [
  { value: 'nano', label: 'Nano (1K-10K)', minFollowers: 1000, maxFollowers: 10000 },
  { value: 'micro', label: 'Micro (10K-50K)', minFollowers: 10000, maxFollowers: 50000 },
  { value: 'mid', label: 'Mid (50K-100K)', minFollowers: 50000, maxFollowers: 100000 },
  { value: 'macro', label: 'Macro (100K-500K)', minFollowers: 100000, maxFollowers: 500000 },
  { value: 'mega', label: 'Mega (500K-1M)', minFollowers: 500000, maxFollowers: 1000000 },
  { value: 'celebrity', label: 'Celebrity (1M+)', minFollowers: 1000000, maxFollowers: Infinity },
];

export const KOL_NICHES: { value: KOLNiche; label: string }[] = [
  { value: 'beauty', label: 'Beauty' },
  { value: 'fashion', label: 'Fashion' },
  { value: 'lifestyle', label: 'Lifestyle' },
  { value: 'tech', label: 'Tech' },
  { value: 'food', label: 'Food & Beverage' },
  { value: 'travel', label: 'Travel' },
  { value: 'health', label: 'Health & Wellness' },
  { value: 'gaming', label: 'Gaming' },
  { value: 'parenting', label: 'Parenting' },
  { value: 'education', label: 'Education' },
  { value: 'finance', label: 'Finance' },
  { value: 'other', label: 'Other' },
];

export const CAMPAIGN_STAGES: { value: CampaignStage; label: string; order: number }[] = [
  { value: 'planning', label: 'Planning', order: 1 },
  { value: 'negotiation', label: 'Negotiation', order: 2 },
  { value: 'deal', label: 'Deal Signed', order: 3 },
  { value: 'shipping', label: 'Shipping', order: 4 },
  { value: 'brief', label: 'Brief Sent', order: 5 },
  { value: 'draft', label: 'Draft Submitted', order: 6 },
  { value: 'revision', label: 'Revision', order: 7 },
  { value: 'scheduled', label: 'Scheduled', order: 8 },
  { value: 'posted', label: 'Posted', order: 9 },
  { value: 'evaluated', label: 'Evaluated', order: 10 },
  { value: 'closed', label: 'Closed', order: 11 },
];

export const SCORECARD_WEIGHTS = {
  views: 25,
  er: 15,
  cpv: 15,
  cpe: 15,
  on_time: 10,
  revision: 5,
  quality: 10,
  communication: 5,
} as const;

export const SCORECARD_THRESHOLDS = {
  repeat: 80,
  test_again: 65,
  hold: 50,
  stop: 0,
} as const;