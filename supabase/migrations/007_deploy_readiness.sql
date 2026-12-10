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
