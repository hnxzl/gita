import { supabase } from '@/lib/supabase';
import { type Campaign as CampaignType, Platform, RewardType, CampaignStatus } from '@/types';

export interface CampaignCreateInput {
  name: string;
  objective?: string | null;
  start_date: string;
  end_date: string;
  period_start?: string | null;
  period_end?: string | null;
  platform?: Platform;
  reward_type?: RewardType;
  reward_rule?: string | null;
  reward_budget?: number | null;
  total_budget?: number | null;
  sample_product?: string | null;
  sample_value_per_creator?: number | null;
  target_creators?: number | null;
  owner_id?: string | null;
}

export interface CampaignUpdateInput {
  name?: string;
  objective?: string | null;
  start_date?: string;
  end_date?: string;
  period_start?: string | null;
  period_end?: string | null;
  platform?: Platform;
  reward_type?: RewardType;
  reward_rule?: string | null;
  reward_budget?: number | null;
  total_budget?: number | null;
  sample_product?: string | null;
  sample_value_per_creator?: number | null;
  target_creators?: number | null;
  status?: CampaignStatus;
  owner_id?: string | null;
}

export type Campaign = CampaignType;

export interface GoogleSheetsSyncResult {
  success: boolean;
  message: string;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
  details?: Array<{ table: string; success: boolean; rowsSynced?: number; error?: string }>;
}

export interface CreateCampaignWithSheetsResult {
  campaign: CampaignType;
  sheets?: {
    spreadsheetId: string;
    spreadsheetUrl: string;
    sheets: string[];
  };
}

// Create a new campaign and optionally provision Google Sheets
export async function createCampaign(input: CampaignCreateInput, createSheets = false): Promise<CreateCampaignWithSheetsResult> {
  const { data: { user } } = await supabase.auth.getUser();

  const campaignData = {
    ...input,
    created_by: user?.id,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  } as any;

  const { data: campaign, error } = await supabase
    .from('campaigns')
    .insert(campaignData)
    .select()
    .single();

  if (error) throw error;

  // If requested, create Google Sheets
  if (createSheets && campaign) {
    const sheetsResult = await syncCampaignToSheets(campaign.id, 'create_sheets');
    if (sheetsResult.success) {
      return {
        campaign: campaign as CampaignType,
        sheets: {
          spreadsheetId: sheetsResult.spreadsheetId!,
          spreadsheetUrl: sheetsResult.spreadsheetUrl!,
          sheets: sheetsResult.details?.map(d => d.table) || [],
        }
      };
    }
  }

  return { campaign: campaign as CampaignType };
}

// Update an existing campaign
export async function updateCampaign(campaignId: string, input: CampaignUpdateInput): Promise<CampaignType> {
  const updateData = {
    ...input,
    updated_at: new Date().toISOString(),
  } as any;

  const { data: campaign, error } = await supabase
    .from('campaigns')
    .update(updateData)
    .eq('id', campaignId)
    .select()
    .single();

  if (error) throw error;
  return campaign as CampaignType;
}

// Get a single campaign by ID
export async function getCampaign(campaignId: string): Promise<CampaignType | null> {
  const { data: campaign, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('id', campaignId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw error;
  }
  return campaign as CampaignType | null;
}

// Get all campaigns for the current user
export async function getCampaigns(): Promise<CampaignType[]> {
  const { data: { user } } = await supabase.auth.getUser();

  const { data: campaigns, error } = await supabase
    .from('campaigns')
    .select('*')
    .or(`owner_id.eq.${user?.id},created_by.eq.${user?.id}`)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (campaigns || []) as CampaignType[];
}

// Sync campaign data to Google Sheets via Edge Function
export async function syncCampaignToSheets(
  campaignId: string,
  action: 'create_sheets' | 'sync_to_sheets' | 'sync_from_sheets' | 'test_connection' = 'sync_to_sheets'
): Promise<GoogleSheetsSyncResult> {
  const { data: { session } } = await supabase.auth.getSession();

  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/google-sheets-sync`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${session?.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      campaignId,
      action,
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || 'Failed to sync with Google Sheets');
  }

  return result;
}