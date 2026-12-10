import { hashXlsxFile, stageXlsxWorkbook } from './xlsxStream';
import type { WorkbookWorkerRequest, WorkbookWorkerResponse } from './xlsxWorkerProtocol';

interface WorkerScope {
  addEventListener(type: 'message', listener: (event: MessageEvent<WorkbookWorkerRequest>) => void): void;
  postMessage(message: WorkbookWorkerResponse): void;
}

const workerScope = self as unknown as WorkerScope;
let workbookBytes: Uint8Array | null = null;
let fileSha256: string | null = null;
let nextBatchId = 0;
let pendingBatch: {
  id: number;
  resolve: () => void;
  reject: (error: Error) => void;
} | null = null;

function sendError(cause: unknown) {
  workerScope.postMessage({
    type: 'error',
    message: cause instanceof Error ? cause.message : 'Workbook processing failed.',
  });
}

workerScope.addEventListener('message', event => {
  const message = event.data;
  if (message.type === 'ack') {
    if (!pendingBatch || pendingBatch.id !== message.batchId) return;
    const batch = pendingBatch;
    pendingBatch = null;
    if (message.error) batch.reject(new Error(message.error));
    else batch.resolve();
    return;
  }

  if (message.type === 'load') {
    void (async () => {
      try {
        workbookBytes = new Uint8Array(message.buffer);
        fileSha256 = await hashXlsxFile(workbookBytes);
        workerScope.postMessage({ type: 'hash_ready', fileSha256 });
      } catch (cause) {
        sendError(cause);
      }
    })();
    return;
  }

  if (message.type === 'start') {
    if (!workbookBytes || !fileSha256 || message.fileSha256 !== fileSha256) {
      sendError(new Error('The workbook hash could not be verified before parsing.'));
      return;
    }

    void stageXlsxWorkbook(
      workbookBytes,
      rows => new Promise<void>((resolve, reject) => {
        const batchId = ++nextBatchId;
        pendingBatch = { id: batchId, resolve, reject };
        workerScope.postMessage({ type: 'rows', batchId, rows });
      }),
      progress => workerScope.postMessage({ type: 'progress', progress }),
      fileSha256,
    ).then(
      inspection => workerScope.postMessage({ type: 'done', inspection }),
      sendError,
    );
  }
});
