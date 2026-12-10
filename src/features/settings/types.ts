export type Role = 'admin' | 'leader' | 'pic' | 'finance' | 'viewer';
export type ModuleType = 'kol' | 'affiliate';
export type SettingCategory = 'users' | 'kpi' | 'assignment' | 'campaign' | 'workflow' | 'creator_rules' | 'dashboard' | 'calculation';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  module_access: ModuleType[];
  pic_code: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string;
}

export interface KPIConfig {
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
  min_threshold: number | null;
  max_threshold: number | null;
  benchmark_per_tier: Record<string, number> | null;
  benchmark_per_niche: Record<string, number> | null;
  benchmark_per_platform: Record<string, number> | null;
  approval_required: boolean;
  approved_by: string | null;
  approved_at: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface AssignmentRule {
  id: string;
  module: ModuleType;
  rule_type: 'pic' | 'ownership' | 'handover' | 'approval';
  condition: string;
  assignee_role: Role | null;
  assignee_user_id: string | null;
  is_active: boolean;
  effective_from: string;
  effective_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface CampaignConfig {
  id: string;
  module: ModuleType;
  campaign_id: string | null;
  name: string;
  period: string;
  budget: number | null;
  target_kols: number | null;
  target_gmv: number | null;
  target_roas: number | null;
  status: 'draft' | 'active' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
}

export interface WorkflowStage {
  id: string;
  module: ModuleType;
  stage_key: string;
  label: string;
  order: number;
  sla_hours: number | null;
  approval_required: boolean;
  approval_role: Role | null;
  is_active: boolean;
  effective_from: string;
  effective_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreatorRule {
  id: string;
  module: ModuleType;
  rule_type: 'category' | 'qualification' | 'scoring';
  rule_key: string;
  label: string;
  parameters: Record<string, unknown>;
  is_active: boolean;
  effective_from: string;
  effective_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardConfig {
  id: string;
  module: ModuleType;
  user_role: Role;
  layout: Record<string, unknown>;
  default_filters: Record<string, unknown>;
  visible_metrics: string[];
  chart_configs: Record<string, unknown>;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface CalculationConfig {
  id: string;
  module: ModuleType;
  formula_key: string;
  label: string;
  parameters: Record<string, unknown>;
  version: string;
  requires_approval: boolean;
  approved_by: string | null;
  approved_at: string | null;
  effective_from: string;
  effective_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string;
  actor_name: string;
  actor_role: Role;
  action: 'create' | 'update' | 'delete' | 'activate' | 'deactivate';
  entity_type: SettingCategory;
  entity_id: string;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  sync_status: 'pending' | 'synced' | 'failed';
  created_at: string;
}

export interface SettingsState {
  users: User[];
  kpiConfigs: KPIConfig[];
  assignmentRules: AssignmentRule[];
  campaignConfigs: CampaignConfig[];
  workflowStages: WorkflowStage[];
  creatorRules: CreatorRule[];
  dashboardConfigs: DashboardConfig[];
  calculationConfigs: CalculationConfig[];
  auditLogs: AuditLog[];
}

export const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'leader', label: 'Leader' },
  { value: 'pic', label: 'PIC' },
  { value: 'finance', label: 'Finance' },
  { value: 'viewer', label: 'Viewer' },
];

export const MODULE_OPTIONS = [
  { value: 'kol', label: 'KOL Reporting' },
  { value: 'affiliate', label: 'Affiliate Reporting' },
];

export const SETTING_CATEGORIES: { value: SettingCategory; label: string; description: string; icon: string }[] = [
  { value: 'users', label: 'User & Role', description: 'Nama PIC, tambah/nonaktifkan user, role dan hak akses', icon: 'UsersIcon' },
  { value: 'kpi', label: 'KPI', description: 'Target, bobot, periode efektif dan approval sesuai KPI Master', icon: 'TargetIcon' },
  { value: 'assignment', label: 'Assignment', description: 'PIC, ownership, handover dan approval authority', icon: 'UserPlusIcon' },
  { value: 'campaign', label: 'Campaign', description: 'Nama, periode, budget dan target campaign', icon: 'TargetIcon' },
  { value: 'workflow', label: 'Workflow', description: 'Tahapan, deadline, SLA dan approval sesuai kontrol existing', icon: 'RefreshCwIcon' },
  { value: 'creator_rules', label: 'Creator Rules', description: 'Kategori, qualification dan scoring parameters', icon: 'AwardIcon' },
  { value: 'dashboard', label: 'Dashboard & Reporting', description: 'Filter, periode, metrik yang ditampilkan dan format report', icon: 'BarChartIcon' },
  { value: 'calculation', label: 'Calculation', description: 'Parameter tervalidasi; perubahan formula inti melalui review dan approval', icon: 'CalculatorIcon' },
];