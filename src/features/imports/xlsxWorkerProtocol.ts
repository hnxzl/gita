import type { StagedWorkbookRow, WorkbookInspection, WorkbookProgress } from './xlsxStream';

export type WorkbookWorkerRequest =
  | { type: 'load'; buffer: ArrayBuffer }
  | { type: 'start'; fileSha256: string }
  | { type: 'ack'; batchId: number; error?: string };

export type WorkbookWorkerResponse =
  | { type: 'hash_ready'; fileSha256: string }
  | { type: 'progress'; progress: WorkbookProgress }
  | { type: 'rows'; batchId: number; rows: StagedWorkbookRow[] }
  | { type: 'done'; inspection: WorkbookInspection }
  | { type: 'error'; message: string };
