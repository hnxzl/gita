import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileSpreadsheet, RefreshCw, ShieldCheck, UploadCloud } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Json, Database } from '@/types/database';
import { Badge } from '@/components/ui/Label';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { formatNumber } from '@/lib/utils';
import type { StagedWorkbookRow, WorkbookInspection, WorkbookProgress, WorkbookSheetSummary } from './xlsxStream';
import type { WorkbookWorkerResponse, WorkbookWorkerRequest } from './xlsxWorkerProtocol';

const MAX_FILE_BYTES = 60 * 1024 * 1024;
const MAX_INSERT_ROWS = 1000;
const MAX_INSERT_BYTES = 2 * 1024 * 1024;

type ImportRecord = Database['public']['Tables']['workbook_imports']['Row'];
type ImportStatus = ImportRecord['status'];
type ProgressState = {
  label: string;
  sheetsDone: number;
  sheetCount: number;
  rowsUploaded: number;
  bytesProcessed: number;
  bytesTotal: number;
};

function safeFileName(fileName: string): string {
  return fileName.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 255) || 'workbook.xlsx';
}

function getStatusVariant(status: ImportStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  if (status === 'staged' || status === 'promoted') return 'success';
  if (status === 'failed') return 'danger';
  if (status === 'processing') return 'info';
  return 'neutral';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string | null): string {
  return value ? new Date(value).toLocaleString() : '—';
}

function progressLabel(progress: WorkbookProgress): string {
  if (progress.phase === 'metadata') return 'Reading workbook structure…';
  if (progress.phase === 'shared_text') {
    if (progress.bytes_total) {
      return `Reading shared text values (${formatBytes(progress.bytes_processed ?? 0)} / ${formatBytes(progress.bytes_total)})…`;
    }
    return 'Reading shared text values…';
  }
  if (progress.phase === 'sheet') {
    return `Reading worksheet ${progress.sheets_done + 1} of ${progress.sheet_count}${progress.sheet_name ? `: ${progress.sheet_name}` : ''}…`;
  }
  if (progress.phase === 'staging') {
    return `Staging ${progress.sheet_name ? `${progress.sheet_name} — ` : ''}${formatNumber(progress.rows_processed)} rows processed…`;
  }
  return 'Preparing workbook…';
}

function toSheetSummaryJson(sheets: WorkbookSheetSummary[]): Json {
  return sheets.map(sheet => ({
    name: sheet.name,
    state: sheet.state,
    header_row: sheet.header_row,
    headers: sheet.headers.map(header => ({ key: header.key, label: header.label })),
    source_rows: sheet.source_rows,
    staged_rows: sheet.staged_rows,
    formula_cells: sheet.formula_cells,
    uncached_formula_cells: sheet.uncached_formula_cells,
    error_cells: sheet.error_cells,
    duplicate_candidates: sheet.duplicate_candidates,
    warnings: [...sheet.warnings],
  }));
}

async function loadWorkbookWorker(file: File): Promise<{ worker: Worker; checksum: string }> {
  const worker = new Worker(new URL('./xlsxImport.worker.ts', import.meta.url), { type: 'module' });
  try {
    const buffer = await file.arrayBuffer();
    const checksum = await new Promise<string>((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<WorkbookWorkerResponse>) => {
        if (event.data.type === 'hash_ready') resolve(event.data.fileSha256);
        else if (event.data.type === 'error') reject(new Error(event.data.message));
      };
      worker.onerror = event => reject(new Error(event.message || 'Could not start workbook processing.'));
      worker.postMessage({ type: 'load', buffer } satisfies WorkbookWorkerRequest, [buffer]);
    });
    return { worker, checksum };
  } catch (cause) {
    worker.terminate();
    throw cause;
  }
}

function runWorkbookWorker(
  worker: Worker,
  checksum: string,
  onRows: (rows: StagedWorkbookRow[]) => Promise<void>,
  onProgress: (progress: WorkbookProgress) => void,
): Promise<WorkbookInspection> {
  return new Promise((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<WorkbookWorkerResponse>) => {
      const message = event.data;
      if (message.type === 'progress') onProgress(message.progress);
      if (message.type === 'rows') {
        void onRows(message.rows).then(
          () => worker.postMessage({ type: 'ack', batchId: message.batchId } satisfies WorkbookWorkerRequest),
          cause => worker.postMessage({
            type: 'ack',
            batchId: message.batchId,
            error: cause instanceof Error ? cause.message : 'The staging service could not save a row batch.',
          } satisfies WorkbookWorkerRequest),
        );
      }
      if (message.type === 'done') resolve(message.inspection);
      if (message.type === 'error') reject(new Error(message.message));
    };
    worker.onerror = event => reject(new Error(event.message || 'Workbook processing stopped unexpectedly.'));
    worker.onmessageerror = () => reject(new Error('Could not receive a workbook processing result.'));
    worker.postMessage({ type: 'start', fileSha256: checksum } satisfies WorkbookWorkerRequest);
  });
}

export function ImportWizard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'history' | 'wizard'>('history');
  const [imports, setImports] = useState<ImportRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ImportStatus>('all');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressState>({
    label: 'Preparing workbook…',
    sheetsDone: 0,
    sheetCount: 0,
    rowsUploaded: 0,
    bytesProcessed: 0,
    bytesTotal: 0,
  });
  const [completedInspection, setCompletedInspection] = useState<{
    fileName: string;
    sheetCount: number;
    rowCount: number;
    duplicateCount: number;
    formulaCount: number;
    sheets: WorkbookSheetSummary[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshHistory = useCallback(async () => {
    if (user?.role !== 'admin') {
      setImports([]);
      setHistoryLoading(false);
      return;
    }
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const { data, error } = await supabase
        .from('workbook_imports')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw new Error(`Could not load import history: ${error.message}`);
      setImports(data ?? []);
    } catch (cause) {
      setHistoryError(cause instanceof Error ? cause.message : 'Could not load import history.');
    } finally {
      setHistoryLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    void refreshHistory();
  }, [refreshHistory]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setErrorMessage(null);
    setCompletedInspection(null);
    setConfirmed(false);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!/\.xlsx$/i.test(file.name) || /\.xlsm$/i.test(file.name)) {
      setSelectedFile(null);
      setErrorMessage('Only .xlsx workbooks are supported. Macro-enabled .xlsm and legacy .xls files are not accepted.');
      event.target.value = '';
      return;
    }
    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      setSelectedFile(null);
      setErrorMessage(file.size === 0 ? 'The selected file is empty.' : 'The selected workbook exceeds the 60 MB upload limit.');
      event.target.value = '';
      return;
    }
    setSelectedFile(file);
  };

  const handleProgress = (next: WorkbookProgress) => {
    setProgress(current => ({
      ...current,
      label: progressLabel(next),
      sheetsDone: next.sheets_done,
      sheetCount: next.sheet_count,
      bytesProcessed: next.bytes_processed ?? current.bytesProcessed,
      bytesTotal: next.bytes_total ?? current.bytesTotal,
    }));
  };

  const startImport = async () => {
    if (user?.role !== 'admin') {
      setErrorMessage('Only an active administrator can stage workbook data.');
      return;
    }
    if (!selectedFile || !confirmed || isProcessing) {
      setErrorMessage('Choose a valid workbook and confirm restricted staging before continuing.');
      return;
    }

    setErrorMessage(null);
    setCompletedInspection(null);
    setIsProcessing(true);
    setProgress({
      label: 'Reading workbook file…',
      sheetsDone: 0,
      sheetCount: 0,
      rowsUploaded: 0,
      bytesProcessed: 0,
      bytesTotal: 0,
    });

    let importId: string | null = null;
    let worker: Worker | null = null;
    let uploadedRows = 0;
    try {
      setProgress(current => ({ ...current, label: 'Reading and hashing workbook locally…' }));
      const loadedWorker = await loadWorkbookWorker(selectedFile);
      const activeWorker = loadedWorker.worker;
      worker = activeWorker;
      const checksum = loadedWorker.checksum;
      setProgress(current => ({ ...current, label: 'Checking for an existing import…' }));

      const { data: existingImport, error: duplicateCheckError } = await supabase
        .from('workbook_imports')
        .select('id, status')
        .eq('file_sha256', checksum)
        .in('status', ['processing', 'staged', 'promoted'])
        .limit(1)
        .maybeSingle();
      if (duplicateCheckError) {
        throw new Error('Could not verify whether this workbook was already staged. No import was started.');
      }
      if (existingImport) {
        throw new Error(`This exact workbook is already ${existingImport.status === 'processing' ? 'being imported' : 'in staging'}. Check Import History before retrying.`);
      }

      const { data: createdImport, error: createError } = await supabase
        .from('workbook_imports')
        .insert({
          file_name: safeFileName(selectedFile.name),
          file_sha256: checksum,
          file_size_bytes: selectedFile.size,
          status: 'processing',
          sheet_count: 0,
          source_row_count: 0,
          staged_row_count: 0,
          formula_cell_count: 0,
          duplicate_candidate_count: 0,
          sheet_summary: [],
          imported_by: user.id,
        })
        .select('id')
        .single();
      if (createError) {
        if (createError.code === '23505') {
          throw new Error('This exact workbook is already being imported or has already been staged.');
        }
        throw new Error('Could not create a restricted staging batch. No workbook rows were uploaded.');
      }
      if (!createdImport) throw new Error('Could not create a restricted staging batch.');
      const activeImportId = createdImport.id;
      importId = activeImportId;

      const pending: Array<{
        import_id: string;
        sheet_name: string;
        source_row: number;
        row_hash: string;
        row_data: Json;
        quality_flags: string[];
      }> = [];
      const encoder = new TextEncoder();
      let pendingBytes = 2;
      const uploadPending = async () => {
        if (pending.length === 0) return;
        const { error } = await supabase.from('workbook_import_rows').insert(pending);
        if (error) throw new Error('The staging service could not save a row batch.');
        uploadedRows += pending.length;
        setProgress(current => ({
          ...current,
          rowsUploaded: uploadedRows,
          label: `Uploaded ${formatNumber(uploadedRows)} rows to restricted staging…`,
        }));
        pending.length = 0;
        pendingBytes = 2;
      };
      const appendRows = async (rows: StagedWorkbookRow[]) => {
        for (const row of rows) {
          const record = {
            import_id: activeImportId,
            sheet_name: row.sheet_name,
            source_row: row.source_row,
            row_hash: row.row_hash,
            row_data: row.row_data,
            quality_flags: row.quality_flags,
          };
          const recordBytes = encoder.encode(JSON.stringify(record)).byteLength + 1;
          if (pending.length > 0 && (
            pending.length >= MAX_INSERT_ROWS
            || pendingBytes + recordBytes > MAX_INSERT_BYTES
          )) {
            await uploadPending();
          }
          pending.push(record);
          pendingBytes += recordBytes;
        }
        if (pending.length >= MAX_INSERT_ROWS || pendingBytes >= MAX_INSERT_BYTES) {
          await uploadPending();
        }
      };

      const inspection = await runWorkbookWorker(
        activeWorker,
        checksum,
        appendRows,
        handleProgress,
      );
      await uploadPending();

      const { data: stagedImport, error: finishError } = await supabase
        .from('workbook_imports')
        .update({
          status: 'staged',
          sheet_count: inspection.sheets.length,
          source_row_count: inspection.source_row_count,
          staged_row_count: inspection.staged_row_count,
          formula_cell_count: inspection.formula_cell_count,
          duplicate_candidate_count: inspection.duplicate_candidate_count,
          sheet_summary: toSheetSummaryJson(inspection.sheets),
          error_message: null,
          completed_at: new Date().toISOString(),
        })
        .eq('id', activeImportId)
        .eq('status', 'processing')
        .select('id')
        .single();
      if (finishError || !stagedImport) {
        throw new Error('Workbook rows were uploaded, but the batch could not be marked as staged. Contact an administrator before retrying.');
      }

      setCompletedInspection({
        fileName: safeFileName(selectedFile.name),
        sheetCount: inspection.sheets.length,
        rowCount: inspection.staged_row_count,
        duplicateCount: inspection.duplicate_candidate_count,
        formulaCount: inspection.formula_cell_count,
        sheets: inspection.sheets,
      });
      setSelectedFile(null);
      setConfirmed(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setProgress(current => ({
        ...current,
        label: `Staging complete — ${formatNumber(inspection.staged_row_count)} rows stored.`,
        rowsUploaded: inspection.staged_row_count,
        sheetsDone: inspection.sheets.length,
        sheetCount: inspection.sheets.length,
      }));
      await refreshHistory();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Workbook staging failed unexpectedly.';
      setErrorMessage(message);
      if (importId) {
        try {
          const { error: failUpdateError } = await supabase
            .from('workbook_imports')
            .update({
              status: 'failed',
              staged_row_count: uploadedRows,
              error_message: message.slice(0, 2000),
              completed_at: new Date().toISOString(),
            })
            .eq('id', importId)
            .eq('status', 'processing');
          if (failUpdateError) {
            setErrorMessage(`${message} The batch failure status could not be saved; contact an administrator before retrying.`);
          }
        } catch {
          setErrorMessage(`${message} The batch failure status could not be saved; contact an administrator before retrying.`);
        }
        await refreshHistory();
      }
      setProgress(current => ({ ...current, label: 'Staging failed.' }));
    } finally {
      worker?.terminate();
      setIsProcessing(false);
    }
  };

  const visibleImports = imports.filter(item => {
    const matchesSearch = item.file_name.toLowerCase().includes(search.trim().toLowerCase());
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (user?.role !== 'admin') {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-espresso">Data Import</h1>
        <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-900">
          Workbook imports are restricted to active administrators. No import data is available to this account.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-espresso">Data Import</h1>
        <p className="mt-1 text-dust-grey/70">
          Stage Excel workbooks securely for review. Staging does not change dashboards or operational records.
        </p>
      </div>

      <div className="flex gap-1 border-b border-dust-grey/30">
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`border-b-2 px-4 py-2 text-sm font-medium ${activeTab === 'history' ? 'border-espresso text-espresso' : 'border-transparent text-dust-grey/60 hover:text-espresso'}`}
        >
          Import History
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('wizard')}
          className={`border-b-2 px-4 py-2 text-sm font-medium ${activeTab === 'wizard' ? 'border-espresso text-espresso' : 'border-transparent text-dust-grey/60 hover:text-espresso'}`}
        >
          Import Wizard
        </button>
      </div>

      {activeTab === 'history' && (
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <CardTitle>Recent workbook imports</CardTitle>
                <CardDescription>Showing the latest 20 staging batches. Row data is not displayed here.</CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={<RefreshCw size={15} />}
                loading={historyLoading}
                onClick={() => void refreshHistory()}
              >
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row">
              <label className="flex-1">
                <span className="sr-only">Search imports</span>
                <input
                  type="search"
                  placeholder="Search imports..."
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  className="h-10 w-full rounded-lg border border-neutral-300 px-3 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                />
              </label>
              <label>
                <span className="sr-only">Filter by status</span>
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={event => setStatusFilter(event.target.value as 'all' | ImportStatus)}
                  className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-sm"
                >
                  <option value="all">All statuses</option>
                  <option value="processing">Processing</option>
                  <option value="staged">Staged</option>
                  <option value="failed">Failed</option>
                  <option value="promoted">Promoted</option>
                </select>
              </label>
            </div>

            {historyError && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{historyError}</p>}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-neutral-500">
                    <th scope="col" className="px-3 py-3 font-medium">Workbook</th>
                    <th scope="col" className="px-3 py-3 font-medium">Status</th>
                    <th scope="col" className="px-3 py-3 font-medium">Sheets</th>
                    <th scope="col" className="px-3 py-3 font-medium">Rows staged</th>
                    <th scope="col" className="px-3 py-3 font-medium">Imported</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleImports.map(item => (
                    <tr key={item.id} className="border-b border-neutral-100 align-top">
                      <td className="max-w-[280px] px-3 py-3">
                        <div className="truncate font-medium text-espresso" title={item.file_name}>{item.file_name}</div>
                        {item.error_message && <div className="mt-1 text-xs text-red-700">{item.error_message}</div>}
                      </td>
                      <td className="px-3 py-3"><Badge variant={getStatusVariant(item.status)} size="sm">{item.status}</Badge></td>
                      <td className="px-3 py-3">{formatNumber(item.sheet_count)}</td>
                      <td className="px-3 py-3">{formatNumber(item.staged_row_count)}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-neutral-600">{formatDate(item.created_at)}</td>
                    </tr>
                  ))}
                  {!historyLoading && visibleImports.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-3 py-10 text-center text-neutral-500">
                        {search || statusFilter !== 'all' ? 'No imports match this filter.' : 'No workbook imports yet.'}
                      </td>
                    </tr>
                  )}
                  {historyLoading && (
                    <tr><td colSpan={5} className="px-3 py-10 text-center text-neutral-500">Loading import history…</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'wizard' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Stage a workbook</CardTitle>
              <CardDescription>All detected sheets, including hidden sheets, are retained in a restricted staging area.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
                <div className="flex gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Staging only — no operational changes</p>
                    <p className="mt-1">
                      Workbook rows will not appear in reports or dashboards until a separate, validated promotion workflow exists.
                      Duplicates are retained and flagged for review; no rows are silently removed.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="workbook-file" className="mb-2 block text-sm font-medium text-espresso">Excel workbook (.xlsx)</label>
                <input
                  ref={fileInputRef}
                  id="workbook-file"
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  disabled={isProcessing}
                  onChange={handleFileChange}
                  className="block w-full max-w-xl rounded-lg border border-neutral-300 bg-white p-2 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-neutral-100 file:px-3 file:py-2 file:text-sm file:font-medium"
                />
                <p className="mt-2 text-xs text-neutral-500">Maximum file size: 60 MB. Macro-enabled and legacy Excel files are not accepted.</p>
                {selectedFile && (
                  <div className="mt-3 flex items-center gap-2 text-sm text-neutral-700">
                    <FileSpreadsheet size={16} aria-hidden="true" />
                    <span>{safeFileName(selectedFile.name)} · {formatBytes(selectedFile.size)}</span>
                  </div>
                )}
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 p-4 text-sm">
                <input
                  type="checkbox"
                  checked={confirmed}
                  disabled={!selectedFile || isProcessing}
                  onChange={event => setConfirmed(event.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-neutral-300"
                />
                <span>
                  I confirm this workbook belongs to this workspace and authorize copying every readable sheet into restricted staging.
                  I understand this will not update operational data.
                </span>
              </label>

              {errorMessage && (
                <div role="alert" className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {isProcessing && (
                <div role="status" aria-live="polite" className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                  <div className="mb-3 flex items-center gap-2 text-sm font-medium text-espresso">
                    <UploadCloud size={18} aria-hidden="true" />
                    {progress.label}
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-neutral-200">
                    <div className="h-full w-1/3 animate-pulse rounded-full bg-primary-600" />
                  </div>
                  <p className="mt-2 text-xs text-neutral-500">
                    {formatNumber(progress.rowsUploaded)} rows uploaded
                    {progress.sheetCount > 0 ? ` · ${progress.sheetsDone} of ${progress.sheetCount} sheets` : ''}
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  type="button"
                  loading={isProcessing}
                  disabled={!selectedFile || !confirmed || isProcessing}
                  icon={<UploadCloud size={16} />}
                  onClick={() => void startImport()}
                >
                  Stage workbook
                </Button>
              </div>
            </CardContent>
          </Card>

          {completedInspection && (
            <Card>
              <CardHeader>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-1 h-5 w-5 text-green-600" aria-hidden="true" />
                  <div>
                    <CardTitle>Workbook staged successfully</CardTitle>
                    <CardDescription>{completedInspection.fileName} · {completedInspection.sheetCount} sheets · {formatNumber(completedInspection.rowCount)} rows</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-neutral-50 p-3 text-sm"><span className="text-neutral-500">Duplicate candidates</span><div className="font-semibold">{formatNumber(completedInspection.duplicateCount)}</div></div>
                  <div className="rounded-lg bg-neutral-50 p-3 text-sm"><span className="text-neutral-500">Formula cells</span><div className="font-semibold">{formatNumber(completedInspection.formulaCount)}</div></div>
                  <div className="rounded-lg bg-neutral-50 p-3 text-sm"><span className="text-neutral-500">Operational records changed</span><div className="font-semibold">0</div></div>
                </div>
                <div className="max-h-80 overflow-auto rounded-lg border border-neutral-200">
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 bg-neutral-50">
                      <tr>
                        <th scope="col" className="px-3 py-2 font-medium">Worksheet</th>
                        <th scope="col" className="px-3 py-2 font-medium">Visibility</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Rows staged</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Review flags</th>
                      </tr>
                    </thead>
                    <tbody>
                      {completedInspection.sheets.map(sheet => (
                        <tr key={sheet.name} className="border-t border-neutral-100">
                          <td className="px-3 py-2">{sheet.name}</td>
                          <td className="px-3 py-2 text-neutral-600">{sheet.state}</td>
                          <td className="px-3 py-2 text-right">{formatNumber(sheet.staged_rows)}</td>
                          <td className="px-3 py-2 text-right">{formatNumber(sheet.duplicate_candidates + sheet.formula_cells + sheet.error_cells)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-xs text-neutral-500">Review flags include duplicate candidates, formula cells, and Excel error cells; inspect the staging batch before any future promotion.</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
