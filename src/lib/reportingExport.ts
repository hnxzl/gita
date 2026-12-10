export interface KOLReportRow {
  kolId: string;
  kolName: string;
  handle: string;
  category: string;
  sheetName: string;
  platform: string;
  campaignName: string;
  contentId: string;
  contentType: string;
  postedAt: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  totalEngagement: number;
  spend: number;
  cpv: number;
  cpe: number;
  erPct: number;
  gmv: number;
  roas: number;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildReportingCsv(rows: KOLReportRow[]): string {
  const headers = [
    'Sheet / Campaign Category',
    'KOL ID',
    'KOL Name',
    'Handle',
    'Platform',
    'Campaign',
    'Content ID',
    'Format',
    'Posted At',
    'Views',
    'Likes',
    'Comments',
    'Shares',
    'Saves',
    'Total Engagement',
    'Spend (IDR)',
    'Actual CPV (IDR)',
    'Actual CPE (IDR)',
    'ER (%)',
    'Attributed GMV (IDR)',
    'ROAS (x)',
  ];

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) =>
      [
        r.sheetName,
        r.kolId,
        r.kolName,
        r.handle,
        r.platform,
        r.campaignName,
        r.contentId,
        r.contentType,
        r.postedAt,
        r.views,
        r.likes,
        r.comments,
        r.shares,
        r.saves,
        r.totalEngagement,
        r.spend,
        Math.round(r.cpv),
        Math.round(r.cpe),
        r.erPct.toFixed(2),
        r.gmv,
        r.roas.toFixed(2),
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  return lines.join('\n');
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
