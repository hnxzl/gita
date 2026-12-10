export type ImportSourceType = 'tiktok_shop' | 'shopee' | 'instagram' | 'manual';
export type ImportReportType = 'creator' | 'video' | 'product' | 'live_session' | 'settlement' | 'order';
export type ImportStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'partial';
export type ValidationStatus = 'valid' | 'invalid' | 'warning' | 'duplicate';

export interface ImportRun {
  id: string;
  source_type: ImportSourceType;
  report_type: ImportReportType;
  period: string;
  source_filename: string;
  checksum: string;
  status: ImportStatus;
  started_at: string;
  completed_at: string | null;
  created_by: string;
  summary: {
    total_rows: number;
    accepted: number;
    rejected: number;
    duplicates: number;
    warnings: number;
    error?: string;
  } | null;
  mapping_version: string;
  file_size: number;
  columns_mapped: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface ImportRow {
  id: string;
  import_run_id: string;
  worksheet: string;
  source_row: number;
  entity_type: string;
  source_key: string | null;
  raw_data: Record<string, unknown>;
  normalized_data: Record<string, unknown> | null;
  validation_status: ValidationStatus;
  error_messages: string[] | null;
  committed_entity_id: string | null;
}

export interface ColumnMapping {
  source_column: string;
  target_field: string;
  required: boolean;
  transform?: 'trim' | 'lowercase' | 'number' | 'date' | 'currency' | 'normalize_username' | 'normalize_alias';
  default_value?: unknown;
}

export interface ImportConfig {
  source_type: ImportSourceType;
  report_type: ImportReportType;
  period: string;
  start_date: string;
  end_date: string;
  replace_data: boolean;
  column_mappings: ColumnMapping[];
  file: File | null;
}

export interface ImportPreview {
  headers: string[];
  sample_rows: Record<string, unknown>[];
  total_rows: number;
  detected_mappings: ColumnMapping[];
  validation_summary: {
    valid: number;
    invalid: number;
    warnings: number;
    duplicates: number;
  };
}

export const IMPORT_SOURCE_TYPES = [
  { value: 'tiktok_shop', label: 'TikTok Shop' },
  { value: 'shopee', label: 'Shopee' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'manual', label: 'Manual Upload' },
];

export const IMPORT_REPORT_TYPES = [
  { value: 'creator', label: 'Creator Level Data', description: 'GMV, orders, commission per creator' },
  { value: 'video', label: 'Video Level Data', description: 'Views, engagement, GMV per video' },
  { value: 'product', label: 'Product Level Data', description: 'SKU, quantity, GMV, COGS per product' },
  { value: 'live_session', label: 'Live Session Data', description: 'Live GMV, hours, orders, peak viewers' },
  { value: 'settlement', label: 'Settlement Data', description: 'Net GMV, refunds, commission, fees' },
  { value: 'order', label: 'Order Level Data', description: 'Order details, AOV, CTR, CVR' },
];

export const GRAIN_TYPES = [
  { value: 'creator', label: 'Creator', description: 'One row per creator per period' },
  { value: 'video', label: 'Video', description: 'One row per video per period' },
  { value: 'product', label: 'Product', description: 'One row per product per creator per period' },
  { value: 'live_session', label: 'Live Session', description: 'One row per live session per creator per period' },
];

export const TARGET_FIELDS = {
  creator: [
    { value: 'creator_id', label: 'Creator ID', required: true },
    { value: 'external_creator_id', label: 'External Creator ID', required: true },
    { value: 'username', label: 'Username', required: true },
    { value: 'platform', label: 'Platform', required: true },
    { value: 'gmv_gross', label: 'Gross GMV', required: false },
    { value: 'refund', label: 'Refund', required: false },
    { value: 'net_gmv', label: 'Net GMV', required: true },
    { value: 'orders', label: 'Orders', required: true },
    { value: 'products_count', label: 'Products Count', required: false },
    { value: 'video_gmv', label: 'Video GMV', required: false },
    { value: 'live_gmv', label: 'Live GMV', required: false },
    { value: 'showcase_gmv', label: 'Showcase GMV', required: false },
    { value: 'clicks', label: 'Clicks', required: false },
    { value: 'ctr', label: 'CTR %', required: false },
    { value: 'commission', label: 'Commission', required: false },
  ],
  video: [
    { value: 'video_id', label: 'Video ID', required: true },
    { value: 'creator_id', label: 'Creator ID', required: true },
    { value: 'gmv', label: 'GMV', required: true },
    { value: 'views', label: 'Views', required: true },
    { value: 'likes', label: 'Likes', required: false },
    { value: 'comments', label: 'Comments', required: false },
    { value: 'shares', label: 'Shares', required: false },
    { value: 'saves', label: 'Saves', required: false },
    { value: 'ctr', label: 'CTR %', required: false },
    { value: 'cvr', label: 'CVR %', required: false },
    { value: 'aov', label: 'AOV', required: false },
    { value: 'content_type', label: 'Content Type', required: false },
  ],
  product: [
    { value: 'product_id', label: 'Product ID', required: true },
    { value: 'creator_id', label: 'Creator ID', required: true },
    { value: 'sku', label: 'SKU', required: true },
    { value: 'product_name', label: 'Product Name', required: false },
    { value: 'sold_quantity', label: 'Sold Quantity', required: true },
    { value: 'gmv', label: 'GMV', required: true },
    { value: 'cogs', label: 'COGS', required: false },
    { value: 'commission_rate', label: 'Commission Rate %', required: false },
  ],
  live_session: [
    { value: 'session_id', label: 'Session ID', required: true },
    { value: 'creator_id', label: 'Creator ID', required: true },
    { value: 'start_time', label: 'Start Time', required: true },
    { value: 'end_time', label: 'End Time', required: true },
    { value: 'duration_hours', label: 'Duration (Hours)', required: true },
    { value: 'gmv', label: 'GMV', required: true },
    { value: 'orders', label: 'Orders', required: true },
    { value: 'peak_viewers', label: 'Peak Viewers', required: false },
    { value: 'avg_viewers', label: 'Avg Viewers', required: false },
    { value: 'ads_gmv', label: 'Ads GMV', required: false },
    { value: 'ads_spend', label: 'Ads Spend', required: false },
  ],
  settlement: [
    { value: 'period', label: 'Period', required: true },
    { value: 'creator_id', label: 'Creator ID', required: true },
    { value: 'gross_gmv', label: 'Gross GMV', required: true },
    { value: 'refund_gmv', label: 'Refund GMV', required: true },
    { value: 'net_gmv', label: 'Net GMV', required: true },
    { value: 'commission', label: 'Commission', required: true },
    { value: 'platform_fee', label: 'Platform Fee', required: false },
    { value: 'settlement_amount', label: 'Settlement Amount', required: true },
  ],
  order: [
    { value: 'order_id', label: 'Order ID', required: true },
    { value: 'creator_id', label: 'Creator ID', required: true },
    { value: 'product_id', label: 'Product ID', required: true },
    { value: 'gmv', label: 'GMV', required: true },
    { value: 'quantity', label: 'Quantity', required: true },
    { value: 'order_time', label: 'Order Time', required: true },
    { value: 'status', label: 'Order Status', required: true },
  ],
};