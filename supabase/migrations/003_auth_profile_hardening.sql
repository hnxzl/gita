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
