export const PLATFORMS = ['tiktok', 'shopee', 'instagram', 'other'] as const;
export const ROLES = ['admin', 'leader', 'pic', 'finance', 'viewer'] as const;
export const LIFECYCLES = ['active', 'inactive', 'churned', 'onboarding'] as const;
export const COLLABORATION_STATUSES = ['active', 'paused', 'ended', 'pending'] as const;
export const CAMPAIGN_STATUSES = ['draft', 'active', 'completed', 'cancelled'] as const;
export const REWARD_TYPES = ['fixed', 'commission', 'hybrid', 'sample_only'] as const;
export const ACTION_STAGES = [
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
] as const;
export const ACTION_DECISIONS = ['proceed', 'revise', 'reject', 'hold'] as const;
export const ACTION_STATUSES = ['pending', 'in_progress', 'completed', 'cancelled', 'overdue'] as const;
export const CONTENT_TYPES = ['video', 'live', 'post', 'story', 'reel', 'short'] as const;
export const QUALIFIED_STATUSES = ['qualified', 'not_qualified', 'pending', 'disputed'] as const;
export const CONTENT_STATUSES = ['draft', 'scheduled', 'posted', 'archived'] as const;
export const SAMPLE_STATUSES = ['planned', 'ordered', 'shipped', 'received', 'returned', 'cancelled'] as const;
export const COGS_STATUSES = ['unmapped', 'ambiguous', 'finance_pending', 'approved', 'not_calculable'] as const;
export const BUDGET_STATUSES = ['planned', 'approved', 'in_progress', 'completed', 'over_budget'] as const;
export const PAYMENT_STATUSES = ['pending', 'submitted', 'approved', 'paid', 'rejected', 'cancelled'] as const;
export const IMPORT_STATUSES = ['pending', 'processing', 'completed', 'failed', 'partial'] as const;
export const VALIDATION_STATUSES = ['valid', 'invalid', 'warning', 'duplicate'] as const;

export const CURRENCY = 'IDR';
export const LOCALE = 'id-ID';
export const TIMEZONE = 'Asia/Jakarta';

export const PAGE_SIZE = 20;
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const ALLOWED_IMPORT_TYPES = ['.xlsx', '.xls', '.csv'];