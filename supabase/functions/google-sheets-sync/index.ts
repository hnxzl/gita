import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

// Google Sheets API configuration
const GOOGLE_SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

interface SyncRequest {
  campaignId: string;
  action: 'sync_to_sheets' | 'sync_from_sheets' | 'create_sheets' | 'test_connection';
  direction?: 'to_sheets' | 'from_sheets' | 'bidirectional';
  sheetMappings?: Record<string, { sheetName: string; range: string }>;
}

interface CampaignData {
  id: string;
  name: string;
  objective: string;
  start_date: string;
  end_date: string;
  period_start: string;
  period_end: string;
  platform: string;
  reward_type: string;
  reward_budget: number;
  total_budget: number;
  sample_product: string;
  sample_value_per_creator: number;
  target_creators: number;
  status: string;
  google_sheets_id: string;
  google_sheets_url: string;
  owner_id: string;
  created_by: string;
  settings: Record<string, unknown>;
}

interface SheetMapping {
  tableName: string;
  sheetName: string;
  range: string;
  columns: string[];
  filterColumn?: string;
  filterValue?: string;
}

// Default sheet mappings for a campaign (supports separated vertical sheets like F&B vs Beauty)
const DEFAULT_SHEET_MAPPINGS: SheetMapping[] = [
  {
    tableName: 'campaigns',
    sheetName: 'Campaign',
    range: 'A1',
    columns: ['id', 'name', 'objective', 'start_date', 'end_date', 'period_start', 'period_end', 'platform', 'reward_type', 'reward_budget', 'total_budget', 'sample_product', 'sample_value_per_creator', 'target_creators', 'status', 'owner_id', 'created_by'],
  },
  {
    tableName: 'creator_campaigns',
    sheetName: 'KOL Reporting - F&B',
    range: 'A1',
    columns: ['creator_id', 'campaign_id', 'reward_type', 'reward_rule', 'reward_budget', 'status', 'joined_at', 'sow_text'],
    filterColumn: 'campaign_id',
  },
  {
    tableName: 'creator_campaigns',
    sheetName: 'KOL Reporting - Beauty',
    range: 'A1',
    columns: ['creator_id', 'campaign_id', 'reward_type', 'reward_rule', 'reward_budget', 'status', 'joined_at', 'sow_text'],
    filterColumn: 'campaign_id',
  },
  {
    tableName: 'content_items',
    sheetName: 'Content',
    range: 'A1',
    columns: ['id', 'creator_id', 'campaign_id', 'content_type', 'content_url', 'posted_at', 'views', 'likes', 'comments', 'shares', 'saves', 'clicks', 'reach', 'engagement_rate', 'cost_per_view', 'cost_per_engagement', 'allocated_cost', 'gmv', 'commission', 'commission_rate', 'qualified_status', 'status'],
    filterColumn: 'campaign_id',
  },
  {
    tableName: 'budgets',
    sheetName: 'Budgets',
    range: 'A1',
    columns: ['id', 'campaign_id', 'period_start', 'period_end', 'allocated', 'spent', 'committed', 'status', 'budget_category', 'is_recurring'],
    filterColumn: 'campaign_id',
  },
  {
    tableName: 'payments',
    sheetName: 'Payments',
    range: 'A1',
    columns: ['id', 'creator_id', 'campaign_id', 'reward_sow', 'amount_due', 'due_date', 'payment_status', 'submitted_at', 'approved_at', 'paid_at', 'finance_reference'],
    filterColumn: 'campaign_id',
  },
  {
    tableName: 'campaign_kpi_results',
    sheetName: 'KPIs',
    range: 'A1',
    columns: ['id', 'campaign_id', 'kpi_definition_id', 'period_start', 'period_end', 'actual_value', 'target_value', 'variance', 'variance_pct', 'status', 'cpv', 'cpe', 'total_views', 'total_engagements', 'total_cost'],
    filterColumn: 'campaign_id',
  },
];

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get user from auth header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Parse request body
    const body: SyncRequest = await req.json();
    const { campaignId, action, direction = 'bidirectional', sheetMappings } = body;

    // Verify user has access to this campaign
    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .select('*')
      .eq('id', campaignId)
      .single();

    if (campaignError || !campaign) {
      return new Response(JSON.stringify({ error: 'Campaign not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check permissions - only campaign owner, creator, or admin can sync
    const isOwner = campaign.owner_id === user.id;
    const isCreator = campaign.created_by === user.id;

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    const isAdmin = profile?.role === 'admin';

    if (!isOwner && !isCreator && !isAdmin) {
      return new Response(JSON.stringify({ error: 'Insufficient permissions' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get Google credentials from environment
    const googleServiceAccount = Deno.env.get('GOOGLE_SERVICE_ACCOUNT_JSON');
    if (!googleServiceAccount) {
      return new Response(JSON.stringify({
        error: 'Google service account not configured',
        message: 'Set GOOGLE_SERVICE_ACCOUNT_JSON in Supabase Edge Function secrets'
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const credentials = JSON.parse(googleServiceAccount);

    // Get or create Google Sheets client
    const accessToken = await getGoogleAccessToken(credentials);

    // Handle different actions
    switch (action) {
      case 'create_sheets':
        return await handleCreateSheets(req, supabase, campaign, accessToken, credentials);
      case 'sync_to_sheets':
        return await handleSyncToSheets(req, supabase, campaign, accessToken, credentials, sheetMappings);
      case 'sync_from_sheets':
        return await handleSyncFromSheets(req, supabase, campaign, accessToken, credentials, sheetMappings);
      case 'test_connection':
        return await handleTestConnection(accessToken, credentials);
      default:
        return new Response(JSON.stringify({ error: 'Invalid action' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
  } catch (error) {
    console.error('Error in google-sheets-sync:', error);
    return new Response(JSON.stringify({
      error: 'Internal server error',
      message: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

// Get Google OAuth2 access token using service account
async function getGoogleAccessToken(credentials: any): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = {
    alg: 'RS256',
    typ: 'JWT'
  };
  const payload = {
    iss: credentials.client_email,
    scope: 'https://www.googleapis.com/auth/spreadsheets',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now
  };

  const encodedHeader = btoa(JSON.stringify(header));
  const encodedPayload = btoa(JSON.stringify(payload));
  const signatureInput = `${encodedHeader}.${encodedPayload}`;

  // Import private key for signing
  const privateKey = await crypto.subtle.importKey(
    'pkcs8',
    base64ToArrayBuffer(credentials.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\n/g, '')),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    privateKey,
    new TextEncoder().encode(signatureInput)
  );

  const encodedSignature = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');

  const jwt = `${signatureInput}.${encodedSignature}`;

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt
    })
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(`Failed to get access token: ${data.error_description}`);
  }

  return data.access_token;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

async function handleCreateSheets(
  req: Request,
  supabase: any,
  campaign: CampaignData,
  accessToken: string,
  credentials: any
) {
  // Create a new Google Spreadsheet
  const createResponse = await fetch(`${GOOGLE_SHEETS_API_BASE}`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: {
        title: `Campaign: ${campaign.name} (${campaign.id.slice(0, 8)})`,
        locale: 'en_US',
        timeZone: 'Asia/Jakarta'
      },
      sheets: DEFAULT_SHEET_MAPPINGS.map(mapping => ({
        properties: {
          title: mapping.sheetName,
          gridProperties: {
            rowCount: 1000,
            columnCount: mapping.columns.length
          }
        }
      }))
    })
  });

  if (!createResponse.ok) {
    const error = await createResponse.json();
    throw new Error(`Failed to create spreadsheet: ${error.error?.message}`);
  }

  const spreadsheet = await createResponse.json();
  const spreadsheetId = spreadsheet.spreadsheetId;
  const spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

  // Initialize headers in each sheet
  for (const mapping of DEFAULT_SHEET_MAPPINGS) {
    const range = `${mapping.sheetName}!A1:${String.fromCharCode(65 + mapping.columns.length - 1)}1`;
    const values = [mapping.columns];

    await fetch(`${GOOGLE_SHEETS_API_BASE}/${spreadsheetId}/values/${range}?valueInputOption=RAW`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ values })
    });
  }

  // Save to campaign_google_sheets table
  const { error: insertError } = await supabase
    .from('campaign_google_sheets')
    .insert({
      campaign_id: campaign.id,
      sheets_id: spreadsheetId,
      sheets_url: spreadsheetUrl,
      sync_status: 'synced',
      sync_direction: 'bidirectional',
      sheet_mappings: DEFAULT_SHEET_MAPPINGS.reduce((acc, m) => {
        acc[m.tableName] = { sheetName: m.sheetName, range: 'A1' };
        return acc;
      }, {}),
      last_synced_at: new Date().toISOString(),
      created_by: (await supabase.auth.getUser()).data.user?.id
    });

  if (insertError) {
    console.error('Failed to save sheet mapping:', insertError);
  }

  // Update campaign with Google Sheets info
  await supabase
    .from('campaigns')
    .update({
      google_sheets_id: spreadsheetId,
      google_sheets_url: spreadsheetUrl
    })
    .eq('id', campaign.id);

  return new Response(JSON.stringify({
    success: true,
    message: 'Google Sheets created successfully',
    spreadsheetId,
    spreadsheetUrl,
    sheets: DEFAULT_SHEET_MAPPINGS.map(m => m.sheetName)
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

async function handleSyncToSheets(
  req: Request,
  supabase: any,
  campaign: CampaignData,
  accessToken: string,
  credentials: any,
  customMappings?: Record<string, { sheetName: string; range: string }>
) {
  if (!campaign.google_sheets_id) {
    return new Response(JSON.stringify({
      error: 'No Google Sheets linked',
      message: 'Run create_sheets action first'
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  const results = [];

  for (const mapping of DEFAULT_SHEET_MAPPINGS) {
    const sheetName = customMappings?.[mapping.tableName]?.sheetName || mapping.sheetName;
    const range = customMappings?.[mapping.tableName]?.range || 'A2';

    // Fetch data from Supabase
    let query = supabase
      .from(mapping.tableName)
      .select(mapping.columns.join(','));

    if (mapping.filterColumn) {
      query = query.eq(mapping.filterColumn, campaign.id);
    }

    const { data, error } = await query;

    if (error) {
      results.push({ table: mapping.tableName, success: false, error: error.message });
      continue;
    }

    // Format data for Google Sheets
    const values = data?.map(row => mapping.columns.map(col => row[col] ?? '')) || [];

    if (values.length === 0) {
      results.push({ table: mapping.tableName, success: true, rowsSynced: 0 });
      continue;
    }

    // Write to Google Sheets
    const writeResponse = await fetch(
      `${GOOGLE_SHEETS_API_BASE}/${campaign.google_sheets_id}/values/${sheetName}!${range}?valueInputOption=RAW`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ values })
      }
    );

    if (!writeResponse.ok) {
      const error = await writeResponse.json();
      results.push({ table: mapping.tableName, success: false, error: error.error?.message });
    } else {
      results.push({ table: mapping.tableName, success: true, rowsSynced: values.length });
    }
  }

  // Update sync status
  await supabase
    .from('campaign_google_sheets')
    .update({
      sync_status: results.every(r => r.success) ? 'synced' : 'failed',
      last_synced_at: new Date().toISOString(),
      last_sync_error: results.filter(r => !r.success).map(r => r.error).join('; ')
    })
    .eq('campaign_id', campaign.id);

  return new Response(JSON.stringify({
    success: results.every(r => r.success),
    message: `Synced ${results.filter(r => r.success).length} tables`,
    details: results
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

async function handleSyncFromSheets(
  req: Request,
  supabase: any,
  campaign: CampaignData,
  accessToken: string,
  credentials: any,
  customMappings?: Record<string, { sheetName: string; range: string }>
) {
  if (!campaign.google_sheets_id) {
    return new Response(JSON.stringify({
      error: 'No Google Sheets linked',
      message: 'Run create_sheets action first'
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  // This is more complex - would need to read from sheets and upsert to Supabase
  // For now, return a placeholder
  return new Response(JSON.stringify({
    success: true,
    message: 'Sync from sheets not fully implemented yet',
    note: 'This would read from Google Sheets and upsert to Supabase tables'
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

async function handleTestConnection(accessToken: string, credentials: any) {
  // Test by listing spreadsheets
  const response = await fetch('https://www.googleapis.com/drive/v3/files?q=mimeType%3D%27application%2Fvnd.google-apps.spreadsheet%27&pageSize=5', {
    headers: { 'Authorization': `Bearer ${accessToken}` }
  });

  if (!response.ok) {
    return new Response(JSON.stringify({
      success: false,
      error: 'Failed to connect to Google Drive'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({
    success: true,
    message: 'Google Sheets API connection successful',
    serviceAccount: credentials.client_email
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}