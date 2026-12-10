export type Role = 'admin' | 'leader' | 'pic' | 'finance' | 'viewer';

export type Platform = 'tiktok' | 'shopee' | 'instagram' | 'other';

export type Lifecycle = 'active' | 'inactive' | 'churned' | 'onboarding';

export type CollaborationStatus = 'active' | 'paused' | 'ended' | 'pending';

export type CampaignStatus = 'draft' | 'active' | 'completed' | 'cancelled';

export type RewardType = 'fixed' | 'commission' | 'hybrid' | 'sample_only';

export type ActionStage = 'planning' | 'outreach' | 'negotiation' | 'contract' | 'content' | 'live' | 'post' | 'review' | 'payment' | 'closed';

export type ActionDecision = 'proceed' | 'revise' | 'reject' | 'hold';

export type ActionStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'overdue';

export type ContentType = 'video' | 'live' | 'post' | 'story' | 'reel' | 'short';

export type QualifiedStatus = 'qualified' | 'not_qualified' | 'pending' | 'disputed';

export type ContentStatus = 'draft' | 'scheduled' | 'posted' | 'archived';

export type SampleStatus = 'planned' | 'ordered' | 'shipped' | 'received' | 'returned' | 'cancelled';

export type COGSStatus = 'unmapped' | 'ambiguous' | 'finance_pending' | 'approved' | 'not_calculable';

export type BudgetStatus = 'planned' | 'approved' | 'in_progress' | 'completed' | 'over_budget';

export type PaymentStatus = 'pending' | 'submitted' | 'approved' | 'paid' | 'rejected' | 'cancelled' | 'overdue';

export type ImportStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'partial';

export type ValidationStatus = 'valid' | 'invalid' | 'warning' | 'duplicate';

// Type arrays for select options
export const PLATFORMS: Platform[] = ['tiktok', 'shopee', 'instagram', 'other'];
export const ROLES: Role[] = ['admin', 'leader', 'pic', 'finance', 'viewer'];
export const LIFECYCLES: Lifecycle[] = ['active', 'inactive', 'churned', 'onboarding'];
export const COLLABORATION_STATUSES: CollaborationStatus[] = ['active', 'paused', 'ended', 'pending'];
export const CAMPAIGN_STATUSES: CampaignStatus[] = ['draft', 'active', 'completed', 'cancelled'];
export const REWARD_TYPES: RewardType[] = ['fixed', 'commission', 'hybrid', 'sample_only'];
export const ACTION_STAGES: ActionStage[] = [
  'planning',
  'outreach',
  'negotiation',
  'contract',
  'content',
  'live',
  'post',
  'review',
  'payment',
  'closed',
];
export const ACTION_DECISIONS: ActionDecision[] = ['proceed', 'revise', 'reject', 'hold'];
export const ACTION_STATUSES: ActionStatus[] = ['pending', 'in_progress', 'completed', 'cancelled', 'overdue'];
export const CONTENT_TYPES: ContentType[] = ['video', 'live', 'post', 'story', 'reel', 'short'];
export const QUALIFIED_STATUSES: QualifiedStatus[] = ['qualified', 'not_qualified', 'pending', 'disputed'];
export const CONTENT_STATUSES: ContentStatus[] = ['draft', 'scheduled', 'posted', 'archived'];
export const SAMPLE_STATUSES: SampleStatus[] = ['planned', 'ordered', 'shipped', 'received', 'returned', 'cancelled'];
export const COGS_STATUSES: COGSStatus[] = ['unmapped', 'ambiguous', 'finance_pending', 'approved', 'not_calculable'];
export const BUDGET_STATUSES: BudgetStatus[] = ['planned', 'approved', 'in_progress', 'completed', 'over_budget'];
export const PAYMENT_STATUSES: PaymentStatus[] = ['pending', 'submitted', 'approved', 'paid', 'rejected', 'cancelled'];
export const IMPORT_STATUSES: ImportStatus[] = ['pending', 'processing', 'completed', 'failed', 'partial'];
export const VALIDATION_STATUSES: ValidationStatus[] = ['valid', 'invalid', 'warning', 'duplicate'];

export const CURRENCY = 'IDR';
export const LOCALE = 'id-ID';
export const TIMEZONE = 'Asia/Jakarta';

export const PAGE_SIZE = 20;
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const ALLOWED_IMPORT_TYPES = ['.xlsx', '.xls', '.csv'];

export interface Profile {
  id: string;
  display_name: string | null;
  email: string;
  role: Role;
  pic_code: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Creator {
  id: string;
  legacy_affiliate_id: string | null;
  platform: Platform;
  external_creator_id: string | null;
  username: string;
  username_normalized: string;
  display_name: string | null;
  profile_url: string | null;
  whatsapp: string | null;
  pic_id: string | null;
  source: string | null;
  tier: string | null;
  niche: string | null;
  city: string | null;
  lifecycle: Lifecycle;
  collaboration_status: CollaborationStatus;
  notes: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Campaign {
  id: string;
  name: string;
  description: string | null;
  objective?: string | null;
  start_date: string;
  end_date: string;
  period_start?: string | null;
  period_end?: string | null;
  platform: Platform | null;
  reward_type: RewardType | null;
  reward_rule: string | null;
  reward_budget: number | null;
  total_budget?: number | null;
  sample_product: string | null;
  sample_value_per_creator: number | null;
  target_creators: number | null;
  status: CampaignStatus;
  owner_id: string | null;
  created_by?: string | null;
  google_sheets_id: string | null;
  google_sheets_url: string | null;
  settings?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface CreatorCampaign {
  id: string;
  creator_id: string;
  campaign_id: string;
  participation_status: string;
  reward_allocation: number | null;
  joined_at: string | null;
  ended_at: string | null;
  created_at: string;
}

export interface Action {
  id: string;
  creator_id: string | null;
  campaign_id: string | null;
  pic_id: string | null;
  stage: ActionStage;
  decision: ActionDecision | null;
  bottleneck: string | null;
  action: string | null;
  expected_impact: string | null;
  due_at: string | null;
  status: ActionStatus;
  completed_at: string | null;
  result: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContentItem {
  id: string;
  creator_id: string;
  campaign_id: string | null;
  pic_id: string | null;
  content_type: ContentType;
  content_url: string;
  posted_at: string | null;
  qualified_status: QualifiedStatus;
  status: ContentStatus;
  notes: string | null;
  // CPV/CPE metrics
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  clicks: number | null;
  reach: number | null;
  allocated_cost: number | null;
  cost_per_view: number | null;
  cost_per_engagement: number | null;
  created_at: string;
  updated_at: string;
}

export interface SampleItem {
  id: string;
  creator_id: string;
  campaign_id: string | null;
  pic_id: string | null;
  product_alias: string;
  normalized_alias: string;
  quantity: number;
  unit_value: number | null;
  shipping_cost: number | null;
  sample_status: SampleStatus;
  tracking_number: string | null;
  shipped_at: string | null;
  received_at: string | null;
  notes: string | null;
  cogs_mapping_id: string | null;
  cogs_unit_snapshot: number | null;
  sample_cogs: number | null;
  cogs_status: COGSStatus;
  created_at: string;
  updated_at: string;
}

export interface COGSMapping {
  id: string;
  alias: string;
  normalized_alias: string;
  canonical_product: string;
  cogs_per_unit: number;
  source_file_id: string | null;
  source_tab: string | null;
  approval_status: 'pending' | 'approved' | 'rejected';
  effective_from: string;
  effective_to: string | null;
  approved_by: string | null;
  approved_at: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface Budget {
  id: string;
  period: string;
  pic_id: string | null;
  platform: Platform | null;
  campaign_id: string | null;
  cost_type: string;
  planned_amount: number;
  quantity_planned: number | null;
  unit_value: number | null;
  quantity_used: number | null;
  actual_amount: number | null;
  status: BudgetStatus;
  evidence_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  creator_id: string;
  campaign_id: string | null;
  reward_sow: string | null;
  amount_due: number;
  due_date: string;
  payment_status: PaymentStatus;
  submitted_at: string | null;
  approved_at: string | null;
  paid_at: string | null;
  finance_reference: string | null;
  notes: string | null;
  updated_at: string;
}

export interface KPIResult {
  id: string;
  metric_code: string;
  period: string;
  actual: number | null;
  target: number | null;
  gap: number | null;
  achievement: number | null;
  status: string;
  data_status: string;
  numerator: number | null;
  denominator: number | null;
  source_description: string | null;
  evidence: string | null;
  calculation_version: string | null;
  generated_at: string;
}

export interface ImportRun {
  id: string;
  source_type: string;
  source_filename: string;
  checksum: string;
  status: ImportStatus;
  started_at: string;
  completed_at: string | null;
  created_by: string;
  summary: Record<string, unknown> | null;
}

export interface ImportRow {
  id: string;
  import_run_id: string;
  worksheet: string;
  source_row: number;
  entity_type: string;
  source_key: string | null;
  raw_data: Record<string, unknown>;
  normalized_data: Record<string, unknown> | null;
  validation_status: ValidationStatus;
  error_messages: string[] | null;
  committed_entity_id: string | null;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  source_run_id: string | null;
  created_at: string;
}

export interface PerformanceRaw {
  id: string;
  import_run_id: string;
  period: string;
  platform: Platform;
  external_creator_id: string;
  username: string;
  username_normalized: string;
  gmv_gross: number;
  refund: number;
  net_gmv: number;
  orders: number;
  products_count: number;
  video_gmv: number | null;
  live_gmv: number | null;
  showcase_gmv: number | null;
  clicks: number | null;
  ctr: number | null;
  commission: number | null;
  source_row: number;
  raw_payload: Record<string, unknown>;
}

export interface PerformanceCreatorPeriod {
  id: string;
  period: string;
  platform: Platform;
  creator_id: string;
  net_gmv: number;
  orders: number;
  products_count: number;
  commission: number | null;
  source_run_id: string;
  data_status: string;
  created_at: string;
}

export interface ProductSalesLine {
  id: string;
  period: string;
  platform: Platform;
  creator_id: string;
  campaign_id: string | null;
  product_identifier: string;
  product_alias: string;
  sold_quantity: number;
  source_run_id: string | null;
  source_row: number | null;
  mapping_id: string | null;
  cogs_unit_snapshot: number | null;
  sales_cogs: number | null;
  cogs_status: COGSStatus;
}

export interface KPIDefinition {
  id: string;
  metric_code: string;
  label: string;
  unit: string;
  formula_key: string | null;
  target: number | null;
  weight: number | null;
  role: Role | null;
  effective_period: string;
  is_active: boolean;
}


export type HandoverType = 'sample' | 'first_content' | 'first_sale' | 'repeat' | 'activation';
export type HandoverStatus = 'pending' | 'in_progress' | 'completed' | 'blocked' | 'cancelled';
export type QualificationStatus = 'pass' | 'fail' | 'pending' | 'waiting_data';

export interface Handover {
  id: string;
  creator_id: string;
  campaign_id: string | null;
  handover_type: HandoverType;
  status: HandoverStatus;
  pic_id: string | null;
  due_date: string | null;
  completed_at: string | null;
  qualification_status: QualificationStatus | null;
  qualification_deadline: string | null;
  qualification_notes: string | null;
  performance_gmv: number | null;
  performance_orders: number | null;
  performance_views: number | null;
  performance_contents: number | null;
  sample_items_count: number;
  content_items_count: number;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface HandoverWithRelations extends Handover {
  creator?: Creator;
  campaign?: Campaign;
  pic?: Profile;
}

export interface CreatorIdentityLink {
  id: string;
  creator_id: string;
  source_system: string;
  source_identifier: string;
  confidence: number;
  reviewed_by: string | null;
  reviewed_at: string | null;
}