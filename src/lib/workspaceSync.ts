import { supabase } from '@/lib/supabase';

interface WorkspaceConfigRow {
  config_key: string;
  config_value: unknown;
  updated_by?: string | null;
  updated_at?: string;
}

interface WorkspaceConfigQuery {
  select: (columns: string) => {
    eq: (col: string, val: string) => {
      maybeSingle: () => Promise<{ data: WorkspaceConfigRow | null; error: unknown }>;
    };
  };
  upsert: (row: WorkspaceConfigRow, options: { onConflict: string }) => Promise<{ error: unknown }>;
}

function getWorkspaceConfigsTable(): WorkspaceConfigQuery {
  return (supabase as unknown as { from: (table: string) => WorkspaceConfigQuery }).from('workspace_configs');
}

/**
 * Fetch a shared JSON config from Supabase `workspace_configs` when an
 * authenticated session is active. Returns null on unauthenticated/offline states.
 */
export async function fetchWorkspaceConfig<T>(configKey: string): Promise<T | null> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData?.session) return null;

    const { data, error } = await getWorkspaceConfigsTable()
      .select('config_value')
      .eq('config_key', configKey)
      .maybeSingle();

    if (error || !data?.config_value) return null;
    return data.config_value as T;
  } catch {
    return null;
  }
}

/**
 * Persist a shared JSON config to Supabase `workspace_configs` when an
 * authenticated session is active. Silently no-ops in offline/test mode.
 */
export async function upsertWorkspaceConfig<T>(configKey: string, value: T): Promise<void> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData?.session?.user?.id;
    if (!userId) return;

    await getWorkspaceConfigsTable().upsert(
      {
        config_key: configKey,
        config_value: value,
        updated_by: userId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'config_key' }
    );
  } catch {
    // Keep localStorage cache intact when offline or unprivileged
  }
}
