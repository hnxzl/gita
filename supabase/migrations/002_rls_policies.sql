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
