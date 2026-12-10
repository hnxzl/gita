-- Combined Supabase Deployment SQL (migrations 001..007)

-- >>> supabase/migrations/001_core_tables.sql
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

-- >>> supabase/migrations/002_rls_policies.sql
-- 002_rls_policies.sql
-- Row Level Security Policies
-- Run after 001_core_tables.sql

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sample_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_cogs_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_raw ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_creator_period ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_sales_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_identity_links ENABLE ROW LEVEL SECURITY;

-- Helper functions
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS TEXT AS $$
BEGIN
    RETURN COALESCE((
        SELECT role FROM public.profiles WHERE id = auth.uid()
    ), 'viewer');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.get_current_user_role() = 'admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_finance()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.get_current_user_role() = 'finance';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_leader_or_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.get_current_user_role() IN ('admin', 'leader');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_pic_or_above()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.get_current_user_role() IN ('admin', 'leader', 'pic');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles policies
CREATE POLICY "profiles_select_own" ON public.profiles
    FOR SELECT USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_select_all_admin" ON public.profiles
    FOR SELECT USING (public.is_admin());

CREATE POLICY "profiles_update_own" ON public.profiles
    FOR UPDATE USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_insert_admin" ON public.profiles
    FOR INSERT WITH CHECK (public.is_admin());

-- Creators policies
CREATE POLICY "creators_select_all_authenticated" ON public.creators
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "creators_insert_pic_or_above" ON public.creators
    FOR INSERT WITH CHECK (public.is_pic_or_above());

CREATE POLICY "creators_update_pic_or_above" ON public.creators
    FOR UPDATE USING (public.is_pic_or_above())
    WITH CHECK (public.is_pic_or_above());

CREATE POLICY "creators_delete_admin" ON public.creators
    FOR DELETE USING (public.is_admin());

-- Campaigns policies
CREATE POLICY "campaigns_select_all_authenticated" ON public.campaigns
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "campaigns_insert_leader_or_admin" ON public.campaigns
    FOR INSERT WITH CHECK (public.is_leader_or_admin());

CREATE POLICY "campaigns_update_leader_or_admin" ON public.campaigns
    FOR UPDATE USING (public.is_leader_or_admin())
    WITH CHECK (public.is_leader_or_admin());

CREATE POLICY "campaigns_delete_admin" ON public.campaigns
    FOR DELETE USING (public.is_admin());

-- Creator-Campaigns policies
CREATE POLICY "creator_campaigns_select_all_authenticated" ON public.creator_campaigns
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "creator_campaigns_insert_leader_or_admin" ON public.creator_campaigns
    FOR INSERT WITH CHECK (public.is_leader_or_admin());

CREATE POLICY "creator_campaigns_update_leader_or_admin" ON public.creator_campaigns
    FOR UPDATE USING (public.is_leader_or_admin())
    WITH CHECK (public.is_leader_or_admin());

CREATE POLICY "creator_campaigns_delete_admin" ON public.creator_campaigns
    FOR DELETE USING (public.is_admin());

-- Actions policies
CREATE POLICY "actions_select_all_authenticated" ON public.actions
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "actions_insert_pic_or_above" ON public.actions
    FOR INSERT WITH CHECK (public.is_pic_or_above());

CREATE POLICY "actions_update_pic_or_above" ON public.actions
    FOR UPDATE USING (public.is_pic_or_above())
    WITH CHECK (public.is_pic_or_above());

CREATE POLICY "actions_delete_admin" ON public.actions
    FOR DELETE USING (public.is_admin());

-- Content Items policies
CREATE POLICY "content_items_select_all_authenticated" ON public.content_items
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "content_items_insert_pic_or_above" ON public.content_items
    FOR INSERT WITH CHECK (public.is_pic_or_above());

CREATE POLICY "content_items_update_pic_or_above" ON public.content_items
    FOR UPDATE USING (public.is_pic_or_above())
    WITH CHECK (public.is_pic_or_above());

CREATE POLICY "content_items_delete_admin" ON public.content_items
    FOR DELETE USING (public.is_admin());

-- Sample Items policies
CREATE POLICY "sample_items_select_all_authenticated" ON public.sample_items
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "sample_items_insert_pic_or_above" ON public.sample_items
    FOR INSERT WITH CHECK (public.is_pic_or_above());

CREATE POLICY "sample_items_update_pic_or_above" ON public.sample_items
    FOR UPDATE USING (public.is_pic_or_above())
    WITH CHECK (public.is_pic_or_above());

CREATE POLICY "sample_items_delete_admin" ON public.sample_items
    FOR DELETE USING (public.is_admin());

-- Product COGS Mappings policies
CREATE POLICY "cogs_mappings_select_all_authenticated" ON public.product_cogs_mappings
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "cogs_mappings_insert_finance_or_admin" ON public.product_cogs_mappings
    FOR INSERT WITH CHECK (public.is_finance() OR public.is_admin());

CREATE POLICY "cogs_mappings_update_finance_or_admin" ON public.product_cogs_mappings
    FOR UPDATE USING (public.is_finance() OR public.is_admin())
    WITH CHECK (public.is_finance() OR public.is_admin());

CREATE POLICY "cogs_mappings_delete_admin" ON public.product_cogs_mappings
    FOR DELETE USING (public.is_admin());

-- Budgets policies
CREATE POLICY "budgets_select_all_authenticated" ON public.budgets
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "budgets_insert_finance_or_leader_or_admin" ON public.budgets
    FOR INSERT WITH CHECK (public.is_finance() OR public.is_leader_or_admin());

CREATE POLICY "budgets_update_finance_or_leader_or_admin" ON public.budgets
    FOR UPDATE USING (public.is_finance() OR public.is_leader_or_admin())
    WITH CHECK (public.is_finance() OR public.is_leader_or_admin());

CREATE POLICY "budgets_delete_admin" ON public.budgets
    FOR DELETE USING (public.is_admin());

-- Payments policies
CREATE POLICY "payments_select_finance_or_leader_or_admin" ON public.payments
    FOR SELECT USING (public.is_finance() OR public.is_leader_or_admin());

CREATE POLICY "payments_insert_finance_or_leader_or_admin" ON public.payments
    FOR INSERT WITH CHECK (public.is_finance() OR public.is_leader_or_admin());

CREATE POLICY "payments_update_finance_or_leader_or_admin" ON public.payments
    FOR UPDATE USING (public.is_finance() OR public.is_leader_or_admin())
    WITH CHECK (public.is_finance() OR public.is_leader_or_admin());

CREATE POLICY "payments_delete_admin" ON public.payments
    FOR DELETE USING (public.is_admin());

-- KPI Definitions policies
CREATE POLICY "kpi_definitions_select_all_authenticated" ON public.kpi_definitions
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "kpi_definitions_insert_admin" ON public.kpi_definitions
    FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "kpi_definitions_update_admin" ON public.kpi_definitions
    FOR UPDATE USING (public.is_admin())
    WITH CHECK (public.is_admin());

CREATE POLICY "kpi_definitions_delete_admin" ON public.kpi_definitions
    FOR DELETE USING (public.is_admin());

-- KPI Results policies
CREATE POLICY "kpi_results_select_all_authenticated" ON public.kpi_results
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "kpi_results_insert_admin" ON public.kpi_results
    FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "kpi_results_update_admin" ON public.kpi_results
    FOR UPDATE USING (public.is_admin())
    WITH CHECK (public.is_admin());

CREATE POLICY "kpi_results_delete_admin" ON public.kpi_results
    FOR DELETE USING (public.is_admin());

-- Import Runs policies
CREATE POLICY "import_runs_select_admin" ON public.import_runs
    FOR SELECT USING (public.is_admin());

CREATE POLICY "import_runs_insert_admin" ON public.import_runs
    FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "import_runs_update_admin" ON public.import_runs
    FOR UPDATE USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Import Rows policies
CREATE POLICY "import_rows_select_admin" ON public.import_rows
    FOR SELECT USING (public.is_admin());

CREATE POLICY "import_rows_insert_admin" ON public.import_rows
    FOR INSERT WITH CHECK (public.is_admin());

-- Audit Logs policies
CREATE POLICY "audit_logs_select_admin" ON public.audit_logs
    FOR SELECT USING (public.is_admin());

CREATE POLICY "audit_logs_insert_admin" ON public.audit_logs
    FOR INSERT WITH CHECK (public.is_admin());

-- Performance Raw policies
CREATE POLICY "performance_raw_select_all_authenticated" ON public.performance_raw
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "performance_raw_insert_admin" ON public.performance_raw
    FOR INSERT WITH CHECK (public.is_admin());

-- Performance Creator Period policies
CREATE POLICY "performance_creator_period_select_all_authenticated" ON public.performance_creator_period
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "performance_creator_period_insert_admin" ON public.performance_creator_period
    FOR INSERT WITH CHECK (public.is_admin());

-- Product Sales Lines policies
CREATE POLICY "product_sales_lines_select_finance_or_leader_or_admin" ON public.product_sales_lines
    FOR SELECT USING (public.is_finance() OR public.is_leader_or_admin());

CREATE POLICY "product_sales_lines_insert_admin" ON public.product_sales_lines
    FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "product_sales_lines_update_finance_or_admin" ON public.product_sales_lines
    FOR UPDATE USING (public.is_finance() OR public.is_admin())
    WITH CHECK (public.is_finance() OR public.is_admin());

-- Creator Identity Links policies
CREATE POLICY "identity_links_select_admin" ON public.creator_identity_links
    FOR SELECT USING (public.is_admin());

CREATE POLICY "identity_links_insert_admin" ON public.creator_identity_links
    FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "identity_links_update_admin" ON public.creator_identity_links
    FOR UPDATE USING (public.is_admin())
    WITH CHECK (public.is_admin());
-- Handovers RLS Policies
ALTER TABLE public.handovers ENABLE ROW LEVEL SECURITY;

-- Admin & Leader: full access
CREATE POLICY handovers_admin_leader_all ON public.handovers FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'leader'))
);

-- PIC: can view/edit own handovers
CREATE POLICY handovers_pic_own ON public.handovers FOR ALL TO authenticated USING (
    pic_id = auth.uid()
);

-- Finance: can view handovers
CREATE POLICY handovers_finance_read ON public.handovers FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'finance')
);

-- Viewer: read only
CREATE POLICY handovers_viewer_read ON public.handovers FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'viewer')
);

-- >>> supabase/migrations/003_auth_profile_hardening.sql
-- Provision profiles without granting users control over their own role.
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS pic_code TEXT,
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, display_name, role, is_active)
    VALUES (
        NEW.id,
        COALESCE(NEW.email, ''),
        NULLIF(NEW.raw_user_meta_data->>'display_name', ''),
        'viewer',
        false
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
    SELECT COALESCE((
        SELECT role
        FROM public.profiles
        WHERE id = auth.uid()
          AND is_active = true
    ), 'disabled');
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
    SELECT public.get_current_user_role() = 'admin';
$$;

CREATE OR REPLACE FUNCTION public.is_finance()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
    SELECT public.get_current_user_role() = 'finance';
$$;

CREATE OR REPLACE FUNCTION public.is_leader_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
    SELECT public.get_current_user_role() IN ('admin', 'leader');
$$;

CREATE OR REPLACE FUNCTION public.is_pic_or_above()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
    SELECT public.get_current_user_role() IN ('admin', 'leader', 'pic');
$$;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND is_active = true
    );
$$;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_all_admin" ON public.profiles;
CREATE POLICY profiles_select_active ON public.profiles
    FOR SELECT TO authenticated
    USING (public.is_active_user() AND (id = auth.uid() OR public.is_admin()));

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
    FOR UPDATE TO authenticated
    USING (public.is_active_user() AND id = auth.uid())
    WITH CHECK (public.is_active_user() AND id = auth.uid());

-- Role and activation changes must be performed by a trusted administrator,
-- never through a user's browser session.
REVOKE INSERT, DELETE, UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (display_name, avatar_url) ON public.profiles TO authenticated;

DROP POLICY IF EXISTS creators_select_all_authenticated ON public.creators;
CREATE POLICY creators_select_all_authenticated ON public.creators
    FOR SELECT TO authenticated USING (public.is_active_user());

DROP POLICY IF EXISTS campaigns_select_all_authenticated ON public.campaigns;
CREATE POLICY campaigns_select_all_authenticated ON public.campaigns
    FOR SELECT TO authenticated USING (public.is_active_user());

DROP POLICY IF EXISTS creator_campaigns_select_all_authenticated ON public.creator_campaigns;
CREATE POLICY creator_campaigns_select_all_authenticated ON public.creator_campaigns
    FOR SELECT TO authenticated USING (public.is_active_user());

DROP POLICY IF EXISTS actions_select_all_authenticated ON public.actions;
CREATE POLICY actions_select_all_authenticated ON public.actions
    FOR SELECT TO authenticated USING (public.is_active_user());

DROP POLICY IF EXISTS content_items_select_all_authenticated ON public.content_items;
CREATE POLICY content_items_select_all_authenticated ON public.content_items
    FOR SELECT TO authenticated USING (public.is_active_user());

DROP POLICY IF EXISTS sample_items_select_all_authenticated ON public.sample_items;
CREATE POLICY sample_items_select_all_authenticated ON public.sample_items
    FOR SELECT TO authenticated USING (public.is_active_user());

DROP POLICY IF EXISTS cogs_mappings_select_all_authenticated ON public.product_cogs_mappings;
CREATE POLICY cogs_mappings_select_all_authenticated ON public.product_cogs_mappings
    FOR SELECT TO authenticated USING (public.is_active_user());

DROP POLICY IF EXISTS budgets_select_all_authenticated ON public.budgets;
CREATE POLICY budgets_select_all_authenticated ON public.budgets
    FOR SELECT TO authenticated USING (public.is_active_user());

DROP POLICY IF EXISTS kpi_definitions_select_all_authenticated ON public.kpi_definitions;
CREATE POLICY kpi_definitions_select_all_authenticated ON public.kpi_definitions
    FOR SELECT TO authenticated USING (public.is_active_user());

DROP POLICY IF EXISTS kpi_results_select_all_authenticated ON public.kpi_results;
CREATE POLICY kpi_results_select_all_authenticated ON public.kpi_results
    FOR SELECT TO authenticated USING (public.is_active_user());

DROP POLICY IF EXISTS performance_raw_select_all_authenticated ON public.performance_raw;
CREATE POLICY performance_raw_select_all_authenticated ON public.performance_raw
    FOR SELECT TO authenticated USING (public.is_active_user());

DROP POLICY IF EXISTS performance_creator_period_select_all_authenticated ON public.performance_creator_period;
CREATE POLICY performance_creator_period_select_all_authenticated ON public.performance_creator_period
    FOR SELECT TO authenticated USING (public.is_active_user());

DROP POLICY IF EXISTS handovers_admin_leader_all ON public.handovers;
CREATE POLICY handovers_admin_leader_all ON public.handovers
    FOR ALL TO authenticated
    USING (public.is_active_user() AND public.is_leader_or_admin())
    WITH CHECK (public.is_active_user() AND public.is_leader_or_admin());

DROP POLICY IF EXISTS handovers_pic_own ON public.handovers;
CREATE POLICY handovers_pic_own ON public.handovers
    FOR ALL TO authenticated
    USING (public.is_active_user() AND pic_id = auth.uid())
    WITH CHECK (public.is_active_user() AND pic_id = auth.uid());

DROP POLICY IF EXISTS handovers_finance_read ON public.handovers;
CREATE POLICY handovers_finance_read ON public.handovers
    FOR SELECT TO authenticated
    USING (public.is_active_user() AND public.is_finance());

DROP POLICY IF EXISTS handovers_viewer_read ON public.handovers;
CREATE POLICY handovers_viewer_read ON public.handovers
    FOR SELECT TO authenticated
    USING (public.is_active_user() AND public.get_current_user_role() = 'viewer');

-- >>> supabase/migrations/004_workbook_import_staging.sql
CREATE TABLE public.workbook_imports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_name TEXT NOT NULL CHECK (length(file_name) BETWEEN 1 AND 255),
    file_sha256 TEXT NOT NULL CHECK (file_sha256 ~ '^[0-9a-f]{64}$'),
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes BETWEEN 1 AND 62914560),
    status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'staged', 'failed', 'promoted')),
    sheet_count INTEGER NOT NULL DEFAULT 0 CHECK (sheet_count >= 0),
    source_row_count INTEGER NOT NULL DEFAULT 0 CHECK (source_row_count >= 0),
    staged_row_count INTEGER NOT NULL DEFAULT 0 CHECK (staged_row_count >= 0),
    formula_cell_count INTEGER NOT NULL DEFAULT 0 CHECK (formula_cell_count >= 0),
    duplicate_candidate_count INTEGER NOT NULL DEFAULT 0 CHECK (duplicate_candidate_count >= 0),
    sheet_summary JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(sheet_summary) = 'array'),
    error_message TEXT CHECK (error_message IS NULL OR length(error_message) <= 2000),
    imported_by UUID NOT NULL REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX workbook_imports_active_checksum_idx
    ON public.workbook_imports (file_sha256)
    WHERE status IN ('processing', 'staged', 'promoted');

CREATE INDEX workbook_imports_created_at_idx
    ON public.workbook_imports (created_at DESC);

CREATE TABLE public.workbook_import_rows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    import_id UUID NOT NULL REFERENCES public.workbook_imports(id) ON DELETE CASCADE,
    sheet_name TEXT NOT NULL CHECK (length(sheet_name) BETWEEN 1 AND 128),
    source_row INTEGER NOT NULL CHECK (source_row > 0),
    row_hash TEXT NOT NULL CHECK (row_hash ~ '^[0-9a-f]{64}$'),
    row_data JSONB NOT NULL CHECK (
        jsonb_typeof(row_data) = 'object'
        AND pg_column_size(row_data) <= 1048576
    ),
    quality_flags TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (import_id, sheet_name, source_row)
);

CREATE INDEX workbook_import_rows_hash_idx
    ON public.workbook_import_rows (import_id, row_hash);

CREATE INDEX workbook_import_rows_sheet_idx
    ON public.workbook_import_rows (import_id, sheet_name, source_row);

ALTER TABLE public.workbook_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workbook_import_rows ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.workbook_imports TO authenticated;
GRANT SELECT, INSERT ON public.workbook_import_rows TO authenticated;

CREATE POLICY workbook_imports_admin_select ON public.workbook_imports
    FOR SELECT TO authenticated
    USING (public.is_active_user() AND public.is_admin());

CREATE POLICY workbook_imports_admin_insert ON public.workbook_imports
    FOR INSERT TO authenticated
    WITH CHECK (
        public.is_active_user()
        AND public.is_admin()
        AND imported_by = auth.uid()
        AND status = 'processing'
    );

CREATE POLICY workbook_imports_admin_update ON public.workbook_imports
    FOR UPDATE TO authenticated
    USING (
        public.is_active_user()
        AND public.is_admin()
        AND imported_by = auth.uid()
    )
    WITH CHECK (
        public.is_active_user()
        AND public.is_admin()
        AND imported_by = auth.uid()
    );

CREATE POLICY workbook_import_rows_admin_select ON public.workbook_import_rows
    FOR SELECT TO authenticated
    USING (public.is_active_user() AND public.is_admin());

CREATE POLICY workbook_import_rows_admin_insert ON public.workbook_import_rows
    FOR INSERT TO authenticated
    WITH CHECK (
        public.is_active_user()
        AND public.is_admin()
        AND EXISTS (
            SELECT 1
            FROM public.workbook_imports
            WHERE id = import_id
              AND imported_by = auth.uid()
              AND status = 'processing'
        )
    );

CREATE TRIGGER update_workbook_imports_updated_at
    BEFORE UPDATE ON public.workbook_imports
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- >>> supabase/migrations/005_workbook_staging_privileges.sql
REVOKE ALL ON public.workbook_imports, public.workbook_import_rows FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.workbook_imports TO authenticated;
GRANT SELECT, INSERT ON public.workbook_import_rows TO authenticated;

-- >>> supabase/migrations/006_multi_campaign_architecture.sql
-- 006_multi_campaign_architecture.sql
-- Multi-campaign architecture with Google Sheets integration
-- Run after 005_workbook_staging_privileges.sql

-- ============================================================
-- 1. EXTEND CAMPAIGNS TABLE FOR MULTI-CAMPAIGN SUPPORT
-- ============================================================

-- Add new columns to campaigns for multi-campaign features
ALTER TABLE public.campaigns
    ADD COLUMN IF NOT EXISTS objective TEXT,
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS period_start DATE,
    ADD COLUMN IF NOT EXISTS period_end DATE,
    ADD COLUMN IF NOT EXISTS total_budget NUMERIC(18,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS total_spent NUMERIC(18,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS google_sheets_id TEXT,
    ADD COLUMN IF NOT EXISTS google_sheets_url TEXT,
    ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Add index for active campaigns
CREATE INDEX IF NOT EXISTS idx_campaigns_active ON public.campaigns(is_active);
CREATE INDEX IF NOT EXISTS idx_campaigns_created_by ON public.campaigns(created_by);

-- ============================================================
-- 2. CAMPAIGN GOOGLE SHEETS SYNC TRACKING
-- ============================================================

CREATE TABLE public.campaign_google_sheets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
    sheets_id TEXT NOT NULL, -- Google Sheets file ID
    sheets_url TEXT NOT NULL,
    sync_status TEXT NOT NULL DEFAULT 'pending' CHECK (sync_status IN ('pending', 'syncing', 'synced', 'failed', 'disabled')),
    sync_direction TEXT NOT NULL DEFAULT 'bidirectional' CHECK (sync_direction IN ('to_sheets', 'from_sheets', 'bidirectional')),
    last_synced_at TIMESTAMPTZ,
    last_sync_error TEXT,
    sheet_mappings JSONB DEFAULT '{}'::jsonb, -- Maps table names to sheet names/ranges
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (campaign_id)
);

ALTER TABLE public.campaign_google_sheets ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 3. CAMPAIGN KPI RESULTS (campaign-specific KPI tracking)
-- ============================================================

CREATE TABLE public.campaign_kpi_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
    kpi_definition_id UUID NOT NULL REFERENCES public.kpi_definitions(id) ON DELETE CASCADE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    actual_value NUMERIC(18,2),
    target_value NUMERIC(18,2),
    variance NUMERIC(18,2),
    variance_pct NUMERIC(5,2),
    status TEXT NOT NULL DEFAULT 'on_track' CHECK (status IN ('on_track', 'at_risk', 'off_track', 'exceeded')),
    -- CPV/CPE specific fields
    cpv NUMERIC(18,2), -- Cost per View
    cpe NUMERIC(18,2), -- Cost per Engagement
    total_views BIGINT DEFAULT 0,
    total_engagements BIGINT DEFAULT 0,
    total_cost NUMERIC(18,2) DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (campaign_id, kpi_definition_id, period_start, period_end)
);

ALTER TABLE public.campaign_kpi_results ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 4. CAMPAIGN CREATORS (explicit campaign-creator assignments)
-- ============================================================

-- This extends creator_campaigns with more campaign-specific fields
ALTER TABLE public.creator_campaigns
    ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ DEFAULT NOW(),
    ADD COLUMN IF NOT EXISTS assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS sow_text TEXT, -- Scope of Work specific to this creator in this campaign
    ADD COLUMN IF NOT EXISTS performance_views BIGINT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS performance_engagements BIGINT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS performance_gmv NUMERIC(18,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS performance_commission NUMERIC(18,2) DEFAULT 0;

-- ============================================================
-- 5. CONTENT PERFORMANCE METRICS (for CPV/CPE calculation)
-- ============================================================

ALTER TABLE public.content_items
    ADD COLUMN IF NOT EXISTS views BIGINT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS likes BIGINT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS comments BIGINT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS shares BIGINT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS saves BIGINT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS clicks BIGINT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS reach BIGINT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS engagement_rate NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS cost_per_view NUMERIC(18,2), -- CPV for this content
    ADD COLUMN IF NOT EXISTS cost_per_engagement NUMERIC(18,2), -- CPE for this content
    ADD COLUMN IF NOT EXISTS allocated_cost NUMERIC(18,2) DEFAULT 0; -- Portion of campaign budget allocated to this content

-- Index for performance queries
CREATE INDEX IF NOT EXISTS idx_content_items_views ON public.content_items(views);
CREATE INDEX IF NOT EXISTS idx_content_items_engagements ON public.content_items((likes + comments + shares));

-- ============================================================
-- 6. CAMPAIGN BUDGET TRACKING (extended)
-- ============================================================

ALTER TABLE public.budgets
    ADD COLUMN IF NOT EXISTS budget_category TEXT CHECK (budget_category IN ('creator_fees', 'sample_products', 'shipping', 'ads_boost', 'platform_fees', 'miscellaneous')),
    ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT false;

-- ============================================================
-- 7. CAMPAIGN SETTINGS / CONFIGURATION
-- ============================================================

CREATE TABLE public.campaign_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
    setting_key TEXT NOT NULL,
    setting_value JSONB NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (campaign_id, setting_key)
);

ALTER TABLE public.campaign_settings ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 8. RLS POLICIES FOR NEW TABLES
-- ============================================================

-- campaign_google_sheets policies
CREATE POLICY campaign_google_sheets_select ON public.campaign_google_sheets
    FOR SELECT TO authenticated
    USING (
        public.is_active_user() AND (
            public.is_admin()
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = campaign_google_sheets.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid())
            )
        )
    );

CREATE POLICY campaign_google_sheets_insert ON public.campaign_google_sheets
    FOR INSERT TO authenticated
    WITH CHECK (
        public.is_active_user() AND public.is_admin()
        AND EXISTS (
            SELECT 1 FROM public.campaigns c
            WHERE c.id = campaign_google_sheets.campaign_id
            AND (c.owner_id = auth.uid() OR c.created_by = auth.uid())
        )
    );

CREATE POLICY campaign_google_sheets_update ON public.campaign_google_sheets
    FOR UPDATE TO authenticated
    USING (
        public.is_active_user() AND public.is_admin()
        AND EXISTS (
            SELECT 1 FROM public.campaigns c
            WHERE c.id = campaign_google_sheets.campaign_id
            AND (c.owner_id = auth.uid() OR c.created_by = auth.uid())
        )
    )
    WITH CHECK (
        public.is_active_user() AND public.is_admin()
        AND EXISTS (
            SELECT 1 FROM public.campaigns c
            WHERE c.id = campaign_google_sheets.campaign_id
            AND (c.owner_id = auth.uid() OR c.created_by = auth.uid())
        )
    );

-- campaign_kpi_results policies
CREATE POLICY campaign_kpi_results_select ON public.campaign_kpi_results
    FOR SELECT TO authenticated
    USING (
        public.is_active_user() AND (
            public.is_admin()
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = campaign_kpi_results.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid() OR public.is_pic_or_above())
            )
        )
    );

CREATE POLICY campaign_kpi_results_insert ON public.campaign_kpi_results
    FOR INSERT TO authenticated
    WITH CHECK (
        public.is_active_user() AND (
            public.is_admin()
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = campaign_kpi_results.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid())
            )
        )
    );

CREATE POLICY campaign_kpi_results_update ON public.campaign_kpi_results
    FOR UPDATE TO authenticated
    USING (
        public.is_active_user() AND (
            public.is_admin()
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = campaign_kpi_results.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid())
            )
        )
    )
    WITH CHECK (
        public.is_active_user() AND (
            public.is_admin()
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = campaign_kpi_results.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid())
            )
        )
    );

-- campaign_settings policies
CREATE POLICY campaign_settings_select ON public.campaign_settings
    FOR SELECT TO authenticated
    USING (
        public.is_active_user() AND (
            public.is_admin()
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = campaign_settings.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid() OR public.is_pic_or_above())
            )
        )
    );

CREATE POLICY campaign_settings_insert ON public.campaign_settings
    FOR INSERT TO authenticated
    WITH CHECK (
        public.is_active_user() AND (
            public.is_admin()
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = campaign_settings.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid())
            )
        )
    );

CREATE POLICY campaign_settings_update ON public.campaign_settings
    FOR UPDATE TO authenticated
    USING (
        public.is_active_user() AND (
            public.is_admin()
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = campaign_settings.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid())
            )
        )
    )
    WITH CHECK (
        public.is_active_user() AND (
            public.is_admin()
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = campaign_settings.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid())
            )
        )
    );

-- ============================================================
-- 9. UPDATE EXISTING TABLES RLS FOR CAMPAIGN ISOLATION
-- ============================================================

-- Update creators: restrict to campaign-specific access
DROP POLICY IF EXISTS creators_select_all_authenticated ON public.creators;
CREATE POLICY creators_select_campaign ON public.creators
    FOR SELECT TO authenticated
    USING (
        public.is_active_user() AND (
            public.is_admin()
            OR EXISTS (
                SELECT 1 FROM public.creator_campaigns cc
                JOIN public.campaigns c ON c.id = cc.campaign_id
                WHERE cc.creator_id = creators.id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid() OR public.is_pic_or_above())
            )
            OR NOT EXISTS (SELECT 1 FROM public.creator_campaigns WHERE creator_id = creators.id)
        )
    );

-- Update content_items: campaign isolation
DROP POLICY IF EXISTS content_items_select_all_authenticated ON public.content_items;
CREATE POLICY content_items_select_campaign ON public.content_items
    FOR SELECT TO authenticated
    USING (
        public.is_active_user() AND (
            public.is_admin()
            OR campaign_id IS NULL
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = content_items.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid() OR public.is_pic_or_above())
            )
        )
    );

-- Update actions: campaign isolation
DROP POLICY IF EXISTS actions_select_all_authenticated ON public.actions;
CREATE POLICY actions_select_campaign ON public.actions
    FOR SELECT TO authenticated
    USING (
        public.is_active_user() AND (
            public.is_admin()
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = actions.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid() OR public.is_pic_or_above())
            )
        )
    );

-- Update sample_items: campaign isolation
DROP POLICY IF EXISTS sample_items_select_all_authenticated ON public.sample_items;
CREATE POLICY sample_items_select_campaign ON public.sample_items
    FOR SELECT TO authenticated
    USING (
        public.is_active_user() AND (
            public.is_admin()
            OR campaign_id IS NULL
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = sample_items.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid() OR public.is_pic_or_above())
            )
        )
    );

-- Update payments: campaign isolation
DROP POLICY IF EXISTS payments_select_finance_or_leader_or_admin ON public.payments;
CREATE POLICY payments_select_campaign ON public.payments
    FOR SELECT TO authenticated
    USING (
        public.is_active_user() AND (
            public.is_admin()
            OR public.is_finance()
            OR public.is_leader_or_admin()
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = payments.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid())
            )
        )
    );

-- Update budgets: campaign isolation
DROP POLICY IF EXISTS budgets_select_all_authenticated ON public.budgets;
CREATE POLICY budgets_select_campaign ON public.budgets
    FOR SELECT TO authenticated
    USING (
        public.is_active_user() AND (
            public.is_admin()
            OR public.is_finance()
            OR public.is_leader_or_admin()
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = budgets.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid())
            )
        )
    );

-- Update handovers: campaign isolation
DROP POLICY IF EXISTS handovers_admin_leader_all ON public.handovers;
DROP POLICY IF EXISTS handovers_pic_own ON public.handovers;
DROP POLICY IF EXISTS handovers_finance_read ON public.handovers;
DROP POLICY IF EXISTS handovers_viewer_read ON public.handovers;

CREATE POLICY handovers_select_campaign ON public.handovers
    FOR SELECT TO authenticated
    USING (
        public.is_active_user() AND (
            public.is_admin()
            OR public.is_leader_or_admin()
            OR public.is_finance()
            OR public.get_current_user_role() = 'viewer'
            OR (pic_id = auth.uid())
            OR EXISTS (
                SELECT 1 FROM public.campaigns c
                WHERE c.id = handovers.campaign_id
                AND (c.owner_id = auth.uid() OR c.created_by = auth.uid())
            )
        )
    );

-- ============================================================
-- 10. UPDATED_AT TRIGGERS FOR NEW TABLES
-- ============================================================

CREATE TRIGGER update_campaign_google_sheets_updated_at
    BEFORE UPDATE ON public.campaign_google_sheets
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_campaign_kpi_results_updated_at
    BEFORE UPDATE ON public.campaign_kpi_results
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_campaign_settings_updated_at
    BEFORE UPDATE ON public.campaign_settings
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- 11. HELPER FUNCTIONS FOR CPV/CPE CALCULATION
-- ============================================================

-- Function to calculate CPV for a campaign
CREATE OR REPLACE FUNCTION public.calculate_campaign_cpv(campaign_uuid UUID)
RETURNS NUMERIC(18,2) AS $$
DECLARE
    total_cost NUMERIC(18,2);
    total_views BIGINT;
BEGIN
    -- Sum all spent budgets for this campaign
    SELECT COALESCE(SUM(spent), 0) INTO total_cost
    FROM public.budgets
    WHERE campaign_id = campaign_uuid;

    -- Sum all views from content items in this campaign
    SELECT COALESCE(SUM(views), 0) INTO total_views
    FROM public.content_items
    WHERE campaign_id = campaign_uuid AND status = 'posted';

    IF total_views > 0 THEN
        RETURN ROUND(total_cost / total_views, 2);
    ELSE
        RETURN NULL;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate CPE for a campaign
CREATE OR REPLACE FUNCTION public.calculate_campaign_cpe(campaign_uuid UUID)
RETURNS NUMERIC(18,2) AS $$
DECLARE
    total_cost NUMERIC(18,2);
    total_engagements BIGINT;
BEGIN
    -- Sum all spent budgets for this campaign
    SELECT COALESCE(SUM(spent), 0) INTO total_cost
    FROM public.budgets
    WHERE campaign_id = campaign_uuid;

    -- Sum all engagements (likes + comments + shares) from content items in this campaign
    SELECT COALESCE(SUM(likes + comments + shares), 0) INTO total_engagements
    FROM public.content_items
    WHERE campaign_id = campaign_uuid AND status = 'posted';

    IF total_engagements > 0 THEN
        RETURN ROUND(total_cost / total_engagements, 2);
    ELSE
        RETURN NULL;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate CPV for a single content item
CREATE OR REPLACE FUNCTION public.calculate_content_cpv(content_uuid UUID)
RETURNS NUMERIC(18,2) AS $$
DECLARE
    allocated_cost NUMERIC(18,2);
    views BIGINT;
BEGIN
    SELECT allocated_cost, views INTO allocated_cost, views
    FROM public.content_items
    WHERE id = content_uuid;

    IF views > 0 AND allocated_cost IS NOT NULL THEN
        RETURN ROUND(allocated_cost / views, 2);
    ELSE
        RETURN NULL;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate CPE for a single content item
CREATE OR REPLACE FUNCTION public.calculate_content_cpe(content_uuid UUID)
RETURNS NUMERIC(18,2) AS $$
DECLARE
    allocated_cost NUMERIC(18,2);
    engagements BIGINT;
BEGIN
    SELECT allocated_cost, (likes + comments + shares) INTO allocated_cost, engagements
    FROM public.content_items
    WHERE id = content_uuid;

    IF engagements > 0 AND allocated_cost IS NOT NULL THEN
        RETURN ROUND(allocated_cost / engagements, 2);
    ELSE
        RETURN NULL;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to auto-allocate budget to content items based on views proportion
CREATE OR REPLACE FUNCTION public.auto_allocate_content_costs(campaign_uuid UUID)
RETURNS VOID AS $$
DECLARE
    total_campaign_cost NUMERIC(18,2);
    total_campaign_views BIGINT;
    content_record RECORD;
BEGIN
    -- Get total campaign cost
    SELECT COALESCE(SUM(spent), 0) INTO total_campaign_cost
    FROM public.budgets
    WHERE campaign_id = campaign_uuid;

    -- Get total views across all posted content
    SELECT COALESCE(SUM(views), 0) INTO total_campaign_views
    FROM public.content_items
    WHERE campaign_id = campaign_uuid AND status = 'posted';

    IF total_campaign_cost > 0 AND total_campaign_views > 0 THEN
        FOR content_record IN
            SELECT id, views FROM public.content_items
            WHERE campaign_id = campaign_uuid AND status = 'posted'
        LOOP
            UPDATE public.content_items
            SET allocated_cost = ROUND(total_campaign_cost * content_record.views / total_campaign_views, 2)
            WHERE id = content_record.id;
        END LOOP;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get campaign summary with CPV/CPE
CREATE OR REPLACE FUNCTION public.get_campaign_performance_summary(campaign_uuid UUID)
RETURNS TABLE(
    campaign_id UUID,
    campaign_name TEXT,
    total_budget NUMERIC(18,2),
    total_spent NUMERIC(18,2),
    total_views BIGINT,
    total_engagements BIGINT,
    cpv NUMERIC(18,2),
    cpe NUMERIC(18,2),
    content_count BIGINT,
    creator_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        c.id,
        c.name,
        COALESCE(SUM(b.allocated), 0) as total_budget,
        COALESCE(SUM(b.spent), 0) as total_spent,
        COALESCE(SUM(ci.views), 0) as total_views,
        COALESCE(SUM(ci.likes + ci.comments + ci.shares), 0) as total_engagements,
        public.calculate_campaign_cpv(c.id) as cpv,
        public.calculate_campaign_cpe(c.id) as cpe,
        COUNT(DISTINCT ci.id) as content_count,
        COUNT(DISTINCT cc.creator_id) as creator_count
    FROM public.campaigns c
    LEFT JOIN public.budgets b ON b.campaign_id = c.id
    LEFT JOIN public.content_items ci ON ci.campaign_id = c.id AND ci.status = 'posted'
    LEFT JOIN public.creator_campaigns cc ON cc.campaign_id = c.id
    WHERE c.id = campaign_uuid
    GROUP BY c.id, c.name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- 12. VIEW FOR MASTER DASHBOARD (cross-campaign analytics)
-- ============================================================

CREATE OR REPLACE VIEW public.master_dashboard_campaigns AS
SELECT
    c.id,
    c.name,
    c.objective,
    c.start_date,
    c.end_date,
    c.status,
    c.is_active,
    c.platform,
    c.owner_id,
    c.created_by,
    c.total_budget,
    c.total_spent,
    p.display_name as owner_name,
    -- Performance metrics
    COALESCE(SUM(b.spent), 0) as actual_spent,
    COALESCE(SUM(b.allocated), 0) as actual_allocated,
    COALESCE(SUM(ci.views), 0) as total_views,
    COALESCE(SUM(ci.likes + ci.comments + ci.shares), 0) as total_engagements,
    public.calculate_campaign_cpv(c.id) as cpv,
    public.calculate_campaign_cpe(c.id) as cpe,
    COUNT(DISTINCT ci.id) as content_count,
    COUNT(DISTINCT cc.creator_id) as creator_count,
    COUNT(DISTINCT h.id) as handover_count,
    -- Budget realization %
    CASE WHEN COALESCE(SUM(b.allocated), 0) > 0
        THEN ROUND(COALESCE(SUM(b.spent), 0) / SUM(b.allocated) * 100, 2)
        ELSE 0 END as budget_realization_pct
FROM public.campaigns c
LEFT JOIN public.profiles p ON p.id = c.owner_id
LEFT JOIN public.budgets b ON b.campaign_id = c.id
LEFT JOIN public.content_items ci ON ci.campaign_id = c.id AND ci.status = 'posted'
LEFT JOIN public.creator_campaigns cc ON cc.campaign_id = c.id
LEFT JOIN public.handovers h ON h.campaign_id = c.id
GROUP BY c.id, c.name, c.objective, c.start_date, c.end_date, c.status, c.is_active, c.platform, c.owner_id, c.created_by, c.total_budget, c.total_spent, p.display_name;
-- >>> supabase/migrations/007_deploy_readiness.sql
-- ============================================================
-- 007: Deploy Readiness (Auto-Profile Trigger & Shared Workspace Configs)
-- ============================================================

-- 1. Automatically create public.profiles row when a user is added in auth.users.
-- The very first user on a fresh database is promoted to 'admin' automatically
-- so initial deployment login works immediately without manual SQL inserts.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assigned_role TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles LIMIT 1) THEN
    assigned_role := 'admin';
  ELSE
    assigned_role := 'viewer';
  END IF;

  INSERT INTO public.profiles (id, email, display_name, role, is_active)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(
      NULLIF(NEW.raw_user_meta_data ->> 'display_name', ''),
      NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''),
      SPLIT_PART(COALESCE(NEW.email, 'User'), '@', 1)
    ),
    assigned_role,
    true
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- 2. Shared workspace configs table for sheet categories, KPI weights, and KOL reporting state
CREATE TABLE IF NOT EXISTS public.workspace_configs (
  config_key TEXT PRIMARY KEY,
  config_value JSONB NOT NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.workspace_configs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read workspace configs" ON public.workspace_configs;
CREATE POLICY "Authenticated users can read workspace configs"
  ON public.workspace_configs
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Staff can upsert workspace configs" ON public.workspace_configs;
CREATE POLICY "Staff can upsert workspace configs"
  ON public.workspace_configs
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.is_active = true
        AND p.role IN ('admin', 'manager', 'editor')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.is_active = true
        AND p.role IN ('admin', 'manager', 'editor')
    )
  );
