-- 001_core_tables.sql
-- Core tables for Affiliate Monitoring System
-- Run this first in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles (extends auth.users)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT,
    email TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'leader', 'pic', 'finance', 'viewer')),
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Creators
CREATE TABLE public.creators (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    legacy_affiliate_id TEXT UNIQUE,
    platform TEXT NOT NULL CHECK (platform IN ('tiktok', 'shopee', 'instagram', 'other')),
    external_creator_id TEXT NOT NULL,
    username TEXT NOT NULL,
    username_normalized TEXT NOT NULL,
    display_name TEXT,
    profile_url TEXT,
    whatsapp TEXT,
    email TEXT,
    pic_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'import', 'api')),
    tier TEXT CHECK (tier IN ('bronze', 'silver', 'gold', 'platinum')),
    niche TEXT,
    city TEXT,
    lifecycle TEXT NOT NULL DEFAULT 'onboarding' CHECK (lifecycle IN ('active', 'inactive', 'churned', 'onboarding')),
    collaboration_status TEXT NOT NULL DEFAULT 'pending' CHECK (collaboration_status IN ('active', 'paused', 'ended', 'pending')),
    total_gmv NUMERIC(18,2) DEFAULT 0,
    total_orders INTEGER DEFAULT 0,
    total_content INTEGER DEFAULT 0,
    total_commission NUMERIC(18,2) DEFAULT 0,
    notes TEXT,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (platform, external_creator_id)
);

-- 3. Campaigns
CREATE TABLE public.campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    platform TEXT CHECK (platform IN ('tiktok', 'shopee', 'instagram', 'other')),
    reward_type TEXT NOT NULL DEFAULT 'commission' CHECK (reward_type IN ('fixed', 'commission', 'hybrid', 'sample_only')),
    reward_rule TEXT,
    reward_budget NUMERIC(18,2),
    sample_product TEXT,
    sample_value_per_creator NUMERIC(18,2),
    target_creators INTEGER,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed', 'cancelled')),
    owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Creator-Campaigns (many-to-many with reward override)
CREATE TABLE public.creator_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES public.creators(id) ON DELETE CASCADE,
    campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
    reward_type TEXT CHECK (reward_type IN ('fixed', 'commission', 'hybrid', 'sample_only')),
    reward_rule TEXT,
    reward_budget NUMERIC(18,2),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'ended', 'pending')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (creator_id, campaign_id)
);

-- 5. Actions (workflow steps per creator per campaign)
CREATE TABLE public.actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES public.creators(id) ON DELETE CASCADE,
    campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
    creator_campaign_id UUID REFERENCES public.creator_campaigns(id) ON DELETE SET NULL,
    stage TEXT NOT NULL DEFAULT 'planning' CHECK (stage IN ('planning', 'outreach', 'negotiation', 'contract', 'content', 'live', 'post', 'review', 'payment', 'closed')),
    decision TEXT CHECK (decision IN ('proceed', 'revise', 'reject', 'hold')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled', 'overdue')),
    assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    due_date DATE,
    completed_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Content Items
CREATE TABLE public.content_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES public.creators(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
    creator_campaign_id UUID REFERENCES public.creator_campaigns(id) ON DELETE SET NULL,
    content_type TEXT NOT NULL CHECK (content_type IN ('video', 'live', 'post', 'story', 'reel', 'short')),
    content_url TEXT NOT NULL,
    posted_at TIMESTAMPTZ,
    gmv NUMERIC(18,2),
    commission NUMERIC(18,2),
    commission_rate NUMERIC(5,2),
    qualified_status TEXT NOT NULL DEFAULT 'pending' CHECK (qualified_status IN ('qualified', 'not_qualified', 'pending', 'disputed')),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'posted', 'archived')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Product COGS Mappings (must be before sample_items)
CREATE TABLE public.product_cogs_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_alias TEXT NOT NULL,
    normalized_alias TEXT NOT NULL,
    cogs_per_unit NUMERIC(18,2) NOT NULL,
    unit_type TEXT NOT NULL DEFAULT 'pcs',
    status TEXT NOT NULL DEFAULT 'finance_pending' CHECK (status IN ('unmapped', 'ambiguous', 'finance_pending', 'approved', 'not_calculable')),
    source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'import', 'api')),
    last_synced_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (normalized_alias)
);

-- 8. Sample Items
CREATE TABLE public.sample_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES public.creators(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
    pic_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    product_alias TEXT NOT NULL,
    normalized_alias TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 0),
    unit_value NUMERIC(18,2),
    shipping_cost NUMERIC(18,2),
    sample_status TEXT NOT NULL DEFAULT 'planned' CHECK (sample_status IN ('planned', 'ordered', 'shipped', 'received', 'returned', 'cancelled')),
    tracking_number TEXT,
    shipped_at TIMESTAMPTZ,
    received_at TIMESTAMPTZ,
    notes TEXT,
    cogs_mapping_id UUID REFERENCES public.product_cogs_mappings(id) ON DELETE SET NULL,
    cogs_unit_snapshot NUMERIC(18,2),
    sample_cogs NUMERIC(18,2),
    cogs_status TEXT NOT NULL DEFAULT 'unmapped' CHECK (cogs_status IN ('unmapped', 'ambiguous', 'finance_pending', 'approved', 'not_calculable')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Budgets
CREATE TABLE public.budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    allocated NUMERIC(18,2) NOT NULL,
    spent NUMERIC(18,2) DEFAULT 0,
    committed NUMERIC(18,2) DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'approved', 'in_progress', 'completed', 'over_budget')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (campaign_id, period_start, period_end)
);

-- 10. Payments
CREATE TABLE public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES public.creators(id) ON DELETE CASCADE,
    campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
    creator_campaign_id UUID REFERENCES public.creator_campaigns(id) ON DELETE SET NULL,
    reward_sow TEXT,
    amount_due NUMERIC(18,2) NOT NULL,
    due_date DATE NOT NULL,
    payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'submitted', 'approved', 'paid', 'rejected', 'cancelled', 'overdue')),
    submitted_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    paid_at TIMESTAMPTZ,
    finance_reference TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. KPI Definitions
CREATE TABLE public.kpi_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    formula TEXT,
    unit TEXT,
    target_value NUMERIC(18,2),
    period_type TEXT NOT NULL DEFAULT 'monthly' CHECK (period_type IN ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. KPI Results
CREATE TABLE public.kpi_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kpi_id UUID NOT NULL REFERENCES public.kpi_definitions(id) ON DELETE CASCADE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    actual_value NUMERIC(18,2),
    target_value NUMERIC(18,2),
    variance NUMERIC(18,2),
    variance_pct NUMERIC(5,2),
    status TEXT NOT NULL DEFAULT 'on_track' CHECK (status IN ('on_track', 'at_risk', 'off_track', 'exceeded')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (kpi_id, period_start, period_end)
);

-- 13. Import Runs
CREATE TABLE public.import_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    import_type TEXT NOT NULL CHECK (import_type IN ('creators', 'campaigns', 'actions', 'content', 'samples', 'payments', 'kpis', 'cogs_mappings')),
    file_name TEXT NOT NULL,
    file_size BIGINT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'partial')),
    total_rows INTEGER DEFAULT 0,
    success_rows INTEGER DEFAULT 0,
    failed_rows INTEGER DEFAULT 0,
    error_log JSONB,
    imported_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Import Rows
CREATE TABLE public.import_rows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    import_run_id UUID NOT NULL REFERENCES public.import_runs(id) ON DELETE CASCADE,
    row_number INTEGER NOT NULL,
    raw_data JSONB NOT NULL,
    parsed_data JSONB,
    status TEXT NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'invalid', 'warning', 'duplicate')),
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Audit Logs
CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_name TEXT NOT NULL,
    record_id UUID NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    old_data JSONB,
    new_data JSONB,
    changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Performance Raw (for large imports, partitioned by period)
CREATE TABLE public.performance_raw (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES public.creators(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
    period DATE NOT NULL,
    platform TEXT,
    gmv NUMERIC(18,2) DEFAULT 0,
    orders INTEGER DEFAULT 0,
    commission NUMERIC(18,2) DEFAULT 0,
    content_count INTEGER DEFAULT 0,
    source TEXT NOT NULL DEFAULT 'import',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. Performance Creator Period (aggregated)
CREATE TABLE public.performance_creator_period (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES public.creators(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
    period DATE NOT NULL,
    gmv NUMERIC(18,2) DEFAULT 0,
    orders INTEGER DEFAULT 0,
    commission NUMERIC(18,2) DEFAULT 0,
    content_count INTEGER DEFAULT 0,
    sample_count INTEGER DEFAULT 0,
    sample_cogs NUMERIC(18,2) DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (creator_id, campaign_id, period)
);

-- 18. Product Sales Lines (for COGS reconciliation)
CREATE TABLE public.product_sales_lines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES public.creators(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
    product_alias TEXT NOT NULL,
    normalized_alias TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price NUMERIC(18,2),
    line_total NUMERIC(18,2),
    sale_date DATE NOT NULL,
    mapping_id UUID REFERENCES public.product_cogs_mappings(id) ON DELETE SET NULL,
    cogs_unit_snapshot NUMERIC(18,2),
    line_cogs NUMERIC(18,2),
    cogs_status TEXT NOT NULL DEFAULT 'unmapped' CHECK (cogs_status IN ('unmapped', 'ambiguous', 'finance_pending', 'approved', 'not_calculable')),
    source TEXT NOT NULL DEFAULT 'import',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. Creator Identity Links (for cross-platform deduplication)
CREATE TABLE public.creator_identity_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    primary_creator_id UUID NOT NULL REFERENCES public.creators(id) ON DELETE CASCADE,
    linked_creator_id UUID NOT NULL REFERENCES public.creators(id) ON DELETE CASCADE,
    match_confidence NUMERIC(3,2) CHECK (match_confidence BETWEEN 0 AND 1),
    match_fields TEXT[],
    status TEXT NOT NULL DEFAULT 'suggested' CHECK (status IN ('suggested', 'confirmed', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    UNIQUE (primary_creator_id, linked_creator_id)
);


-- 20. Handovers (qualification tracking)
CREATE TABLE public.handovers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES public.creators(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
    handover_type TEXT NOT NULL CHECK (handover_type IN ('sample', 'first_content', 'first_sale', 'repeat', 'activation')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'blocked', 'cancelled')),
    pic_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    due_date DATE,
    completed_at TIMESTAMPTZ,
    qualification_status TEXT CHECK (qualification_status IN ('pass', 'fail', 'pending', 'waiting_data')),
    qualification_deadline DATE,
    qualification_notes TEXT,
    performance_gmv NUMERIC(18,2),
    performance_orders INTEGER,
    performance_views INTEGER,
    performance_contents INTEGER,
    sample_items_count INTEGER DEFAULT 0,
    content_items_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_creators_platform ON public.creators(platform);
CREATE INDEX idx_creators_lifecycle ON public.creators(lifecycle);
CREATE INDEX idx_creators_pic ON public.creators(pic_id);
CREATE INDEX idx_campaigns_status ON public.campaigns(status);
CREATE INDEX idx_campaigns_owner ON public.campaigns(owner_id);
CREATE INDEX idx_creator_campaigns_creator ON public.creator_campaigns(creator_id);
CREATE INDEX idx_creator_campaigns_campaign ON public.creator_campaigns(campaign_id);
CREATE INDEX idx_actions_creator ON public.actions(creator_id);
CREATE INDEX idx_actions_campaign ON public.actions(campaign_id);
CREATE INDEX idx_actions_stage ON public.actions(stage);
CREATE INDEX idx_actions_status ON public.actions(status);
CREATE INDEX idx_actions_due ON public.actions(due_date);
CREATE INDEX idx_content_creator ON public.content_items(creator_id);
CREATE INDEX idx_content_campaign ON public.content_items(campaign_id);
CREATE INDEX idx_content_posted ON public.content_items(posted_at);
CREATE INDEX idx_samples_creator ON public.sample_items(creator_id);
CREATE INDEX idx_samples_campaign ON public.sample_items(campaign_id);
CREATE INDEX idx_samples_cogs_status ON public.sample_items(cogs_status);
CREATE INDEX idx_cogs_normalized_alias ON public.product_cogs_mappings(normalized_alias);
CREATE INDEX idx_budgets_campaign ON public.budgets(campaign_id);
CREATE INDEX idx_budgets_period ON public.budgets(period_start, period_end);
CREATE INDEX idx_payments_creator ON public.payments(creator_id);
CREATE INDEX idx_payments_campaign ON public.payments(campaign_id);
CREATE INDEX idx_payments_status ON public.payments(payment_status);
CREATE INDEX idx_payments_due ON public.payments(due_date);
CREATE INDEX idx_kpi_results_period ON public.kpi_results(period_start, period_end);
CREATE INDEX idx_import_runs_type ON public.import_runs(import_type);
CREATE INDEX idx_import_rows_run ON public.import_rows(import_run_id);
CREATE INDEX idx_audit_table_record ON public.audit_logs(table_name, record_id);
CREATE INDEX idx_perf_raw_creator_period ON public.performance_raw(creator_id, period);
CREATE INDEX idx_perf_raw_campaign ON public.performance_raw(campaign_id);
CREATE INDEX idx_perf_agg_creator_period ON public.performance_creator_period(creator_id, period);
CREATE INDEX idx_sales_creator_period ON public.product_sales_lines(creator_id, sale_date);
CREATE INDEX idx_sales_campaign ON public.product_sales_lines(campaign_id);
CREATE INDEX idx_sales_mapping ON public.product_sales_lines(mapping_id);
CREATE INDEX idx_identity_primary ON public.creator_identity_links(primary_creator_id);
CREATE INDEX idx_identity_linked ON public.creator_identity_links(linked_creator_id);
CREATE INDEX idx_handovers_creator ON public.handovers(creator_id);
CREATE INDEX idx_handovers_campaign ON public.handovers(campaign_id);
CREATE INDEX idx_handovers_status ON public.handovers(status);
CREATE INDEX idx_handovers_due ON public.handovers(due_date);

-- Updated at triggers
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_creators_updated_at BEFORE UPDATE ON public.creators FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_campaigns_updated_at BEFORE UPDATE ON public.campaigns FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_creator_campaigns_updated_at BEFORE UPDATE ON public.creator_campaigns FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_actions_updated_at BEFORE UPDATE ON public.actions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_content_items_updated_at BEFORE UPDATE ON public.content_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_sample_items_updated_at BEFORE UPDATE ON public.sample_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_budgets_updated_at BEFORE UPDATE ON public.budgets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_kpi_definitions_updated_at BEFORE UPDATE ON public.kpi_definitions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_kpi_results_updated_at BEFORE UPDATE ON public.kpi_results FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_import_runs_updated_at BEFORE UPDATE ON public.import_runs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_cogs_mappings_updated_at BEFORE UPDATE ON public.product_cogs_mappings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_handovers_updated_at BEFORE UPDATE ON public.handovers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Creator aggregate columns
ALTER TABLE public.creators ADD COLUMN IF NOT EXISTS sample_items_count INTEGER DEFAULT 0;
ALTER TABLE public.creators ADD COLUMN IF NOT EXISTS sample_cogs_total NUMERIC(18,2) DEFAULT 0;
