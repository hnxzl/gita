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