import { Unzip, UnzipInflate, UnzipPassThrough } from 'fflate';
import { SaxesParser } from 'saxes';

const MAX_FILE_BYTES = 60 * 1024 * 1024;
const MAX_ARCHIVE_BYTES = 600 * 1024 * 1024;
const MAX_XML_ENTRY_BYTES = 50 * 1024 * 1024;
const MAX_SHARED_STRINGS_BYTES = 450 * 1024 * 1024;
const MAX_ZIP_ENTRIES = 1000;
const MAX_SHEETS = 100;
const MAX_SHARED_STRING_COUNT = 1_000_000;
const MAX_HEADER_SCAN_ROWS = 30;
const ROW_BATCH_SIZE = 200;
const XML_CHUNK_SIZE = 64 * 1024;
const EXCEL_EPOCH_1900 = Date.UTC(1899, 11, 30);
const EXCEL_EPOCH_1904 = Date.UTC(1904, 0, 1);
const BUILT_IN_DATE_FORMATS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46, 47, 50, 51, 52, 53, 54, 55, 56, 57, 58]);
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export type WorkbookValue = string | number | boolean | null;

export interface StagedWorkbookRow {
  sheet_name: string;
  source_row: number;
  row_hash: string;
  row_data: Record<string, WorkbookValue>;
  quality_flags: string[];
}

export interface WorkbookSheetSummary {
  name: string;
  state: 'visible' | 'hidden' | 'veryHidden';
  header_row: number | null;
  headers: Array<{ key: string; label: string }>;
  source_rows: number;
  staged_rows: number;
  formula_cells: number;
  uncached_formula_cells: number;
  error_cells: number;
  duplicate_candidates: number;
  warnings: string[];
}

export interface WorkbookInspection {
  sheets: WorkbookSheetSummary[];
  source_row_count: number;
  staged_row_count: number;
  formula_cell_count: number;
  duplicate_candidate_count: number;
  file_sha256: string;
}

export interface WorkbookProgress {
  phase: 'metadata' | 'references' | 'shared_text' | 'sheet' | 'staging';
  sheet_name?: string;
  sheets_done: number;
  sheet_count: number;
  rows_processed: number;
  bytes_processed?: number;
  bytes_total?: number;
}

interface SheetManifest {
  name: string;
  path: string;
  state: WorkbookSheetSummary['state'];
}

interface WorkbookManifest {
  date1904: boolean;
  sheets: SheetManifest[];
}

interface RawCell {
  value: WorkbookValue;
  formula: boolean;
  uncachedFormula: boolean;
  error: boolean;
}

interface RawRow {
  number: number;
  cells: Map<number, RawCell>;
}

interface ParsedSheet {
  rows: RawRow[];
  formulaCells: number;
  uncachedFormulaCells: number;
  errorCells: number;
}

interface SheetColumns {
  headerRow: number | null;
  columns: Array<{ key: string; label: string }>;
  duplicateHeaders: boolean;
  blankHeaders: boolean;
}

function localName(nameOrTag: string | { name: string }): string {
  const name = typeof nameOrTag === 'string' ? nameOrTag : nameOrTag.name;
  const index = name.lastIndexOf(':');
  return index < 0 ? name : name.slice(index + 1);
}

function attributes(tag: { attributes: Record<string, string> | Record<string, { value: string }> }): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(tag.attributes)) {
    result[key] = typeof value === 'string' ? value : value.value;
  }
  return result;
}

function parserForXml(): SaxesParser {
  const parser = new SaxesParser({ xmlns: false, position: false });
  parser.on('doctype', () => {
    throw new Error('Workbook contains a document type declaration and cannot be safely parsed.');
  });
  parser.on('error', (error) => {
    throw error;
  });
  return parser;
}

function asBytes(input: ArrayBuffer | Uint8Array): Uint8Array {
  return input instanceof Uint8Array ? input : new Uint8Array(input);
}

function validateInput(input: Uint8Array): void {
  if (input.byteLength > MAX_FILE_BYTES) {
    throw new Error('Workbook exceeds the 60 MB upload limit.');
  }
  if (input.byteLength < 4 || input[0] !== 0x50 || input[1] !== 0x4b) {
    throw new Error('This file is not a valid .xlsx workbook.');
  }
}

async function extractZipEntries(
  input: Uint8Array,
  requestedNames: string[],
  optionalNames: string[] = [],
): Promise<Map<string, Uint8Array>> {
  const requested = new Set(requestedNames);
  const optional = new Set(optionalNames);
  const wanted = new Set([...requested, ...optional]);
  const chunksByName = new Map<string, Uint8Array[]>();
  const bytesByName = new Map<string, Uint8Array>();
  const lengths = new Map<string, number>();
  const seen = new Set<string>();
  const completed = new Set<string>();
  const archiveNames = new Set<string>();

  await new Promise<void>((resolve, reject) => {
    let archiveSize = 0;
    let entryCount = 0;
    let settled = false;
    let inputPushed = false;

    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    const finishIfReady = () => {
      if (!inputPushed || settled) return;
      if ([...requested].some(name => !seen.has(name))) {
        fail(new Error('Workbook is missing required Excel metadata.'));
        return;
      }
      if ([...seen].every(name => completed.has(name))) {
        settled = true;
        resolve();
      }
    };

    const unzip = new Unzip((file) => {
      if (settled) return;
      entryCount += 1;
      if (entryCount > MAX_ZIP_ENTRIES) {
        fail(new Error('Workbook contains too many files to process safely.'));
        return;
      }

      const pathParts = file.name.split('/');
      if (pathParts.includes('..')) {
        fail(new Error('Workbook contains an unsafe archive path.'));
        return;
      }
      if (archiveNames.has(file.name)) {
        fail(new Error('Workbook contains duplicate archive entries.'));
        return;
      }
      archiveNames.add(file.name);

      if (file.originalSize !== undefined) {
        archiveSize += file.originalSize;
        if (archiveSize > MAX_ARCHIVE_BYTES) {
          fail(new Error('Workbook expands beyond the 600 MB safety limit.'));
          return;
        }
      }

      if (file.name.toLowerCase() === 'xl/vbaproject.bin') {
        fail(new Error('Macro-enabled workbooks are not supported. Save the file as .xlsx and retry.'));
        return;
      }
      if (!wanted.has(file.name)) return;
      if (file.compression !== 0 && file.compression !== 8) {
        fail(new Error('Workbook uses an unsupported compression format.'));
        return;
      }
      if ((file.originalSize ?? 0) > MAX_XML_ENTRY_BYTES) {
        fail(new Error('Workbook contains an XML file larger than the 50 MB safety limit.'));
        return;
      }

      seen.add(file.name);
      chunksByName.set(file.name, []);
      lengths.set(file.name, 0);
      file.ondata = (error, chunk, final) => {
        if (error) {
          fail(new Error(`Could not read workbook entry "${file.name}".`));
          return;
        }
        const nextLength = (lengths.get(file.name) ?? 0) + chunk.byteLength;
        if (nextLength > MAX_XML_ENTRY_BYTES) {
          fail(new Error('Workbook contains an XML file larger than the 50 MB safety limit.'));
          return;
        }
        chunksByName.get(file.name)?.push(chunk.slice());
        lengths.set(file.name, nextLength);
        if (!final || settled) return;

        const chunks = chunksByName.get(file.name) ?? [];
        const output = new Uint8Array(nextLength);
        let offset = 0;
        for (const part of chunks) {
          output.set(part, offset);
          offset += part.byteLength;
        }
        bytesByName.set(file.name, output);
        completed.add(file.name);
        finishIfReady();
      };
      file.start();
    });

    unzip.register(UnzipPassThrough);
    unzip.register(UnzipInflate);
    try {
      unzip.push(input, true);
    } catch {
      fail(new Error('Workbook ZIP archive is damaged or unsupported.'));
      return;
    }
    inputPushed = true;
    finishIfReady();
  });

  return bytesByName;
}

function parseManifest(workbookXml: string, relationshipsXml: string): WorkbookManifest {
  const relationships = new Map<string, string>();
  const relationshipParser = parserForXml();
  relationshipParser.on('opentag', (tag) => {
    if (localName(tag.name) !== 'Relationship') return;
    const attrs = attributes(tag);
    if (attrs.Id && attrs.Target && !attrs.TargetMode) {
      relationships.set(attrs.Id, attrs.Target);
    }
  });
  relationshipParser.write(relationshipsXml).close();

  const sheets: SheetManifest[] = [];
  let date1904 = false;
  const workbookParser = parserForXml();
  workbookParser.on('opentag', (tag) => {
    const name = localName(tag.name);
    const attrs = attributes(tag);
    if (name === 'workbookPr') {
      date1904 = attrs.date1904 === '1' || attrs.date1904 === 'true';
    }
    if (name !== 'sheet') return;

    const relationshipId = attrs['r:id'];
    const target = relationshipId ? relationships.get(relationshipId) : undefined;
    if (!attrs.name || attrs.name.length > 128 || !target) {
      throw new Error('Workbook contains a sheet with invalid metadata.');
    }
    sheets.push({
      name: attrs.name,
      path: normalizeZipPath(target),
      state: attrs.state === 'veryHidden' ? 'veryHidden' : attrs.state === 'hidden' ? 'hidden' : 'visible',
    });
  });
  workbookParser.write(workbookXml).close();

  if (sheets.length === 0 || sheets.length > MAX_SHEETS) {
    throw new Error(`Workbook must contain between 1 and ${MAX_SHEETS} worksheets.`);
  }
  return { date1904, sheets };
}

function normalizeZipPath(target: string): string {
  const segments = target.startsWith('/') ? target.slice(1).split('/') : ['xl', ...target.split('/')];
  const normalized: string[] = [];
  for (const segment of segments) {
    if (!segment || segment === '.') continue;
    if (segment === '..') {
      if (normalized.length === 0) throw new Error('Workbook contains an unsafe worksheet path.');
      normalized.pop();
    } else {
      normalized.push(segment);
    }
  }
  const path = normalized.join('/');
  if (!path.startsWith('xl/worksheets/')) {
    throw new Error('Workbook references an unsupported worksheet path.');
  }
  return path;
}

function parseDateStyles(xml: string | undefined): Set<number> {
  if (!xml) return new Set();
  const numberFormats = new Map<number, string>();
  const dateStyles = new Set<number>();
  let insideCellFormats = false;
  let styleIndex = 0;

  const parser = parserForXml();
  parser.on('opentag', (tag) => {
    const name = localName(tag.name);
    const attrs = attributes(tag);
    if (name === 'numFmt' && attrs.numFmtId && attrs.formatCode) {
      numberFormats.set(Number(attrs.numFmtId), attrs.formatCode);
    } else if (name === 'cellXfs') {
      insideCellFormats = true;
    } else if (name === 'xf' && insideCellFormats && attrs.numFmtId) {
      const formatId = Number(attrs.numFmtId);
      const customFormat = numberFormats.get(formatId) ?? '';
      const cleanedFormat = customFormat.toLowerCase().replace(/"[^"]*"|\\.|_.|\*./g, '');
      if (BUILT_IN_DATE_FORMATS.has(formatId) || /[ymd]/.test(cleanedFormat)) {
        dateStyles.add(styleIndex);
      }
      styleIndex += 1;
    }
  });
  parser.on('closetag', (name) => {
    if (localName(name) === 'cellXfs') insideCellFormats = false;
  });
  parser.write(xml).close();
  return dateStyles;
}

function parseColumnIndex(reference: string): number {
  let column = 0;
  for (const character of reference) {
    if (character < 'A' || character > 'Z') break;
    column = column * 26 + character.charCodeAt(0) - 64;
  }
  return column - 1;
}

function excelDate(serial: number, date1904: boolean): string | null {
  if (!Number.isFinite(serial)) return null;
  let days = serial;
  if (!date1904 && serial < 60) days += 1;
  const milliseconds = (date1904 ? EXCEL_EPOCH_1904 : EXCEL_EPOCH_1900) + Math.round(days * 86400000);
  const date = new Date(milliseconds);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function readCellValue(
  cellType: string | undefined,
  styleIndex: number,
  text: string,
  hasValue: boolean,
  sharedStrings: Map<number, string>,
  dateStyles: Set<number>,
  date1904: boolean,
): { value: WorkbookValue; error: boolean } {
  if (!hasValue) return { value: null, error: false };
  if (cellType === 's') {
    const index = Number(text);
    const sharedString = Number.isInteger(index) ? sharedStrings.get(index) : undefined;
    if (sharedString === undefined) {
      throw new Error('Worksheet references a missing shared text value.');
    }
    return { value: sanitizeText(sharedString), error: false };
  }
  if (cellType === 'inlineStr' || cellType === 'str') {
    return { value: sanitizeText(text), error: false };
  }
  if (cellType === 'b') return { value: text === '1' || text.toLowerCase() === 'true', error: false };
  if (cellType === 'e') return { value: null, error: true };

  const number = Number(text);
  if (!Number.isFinite(number)) return { value: null, error: false };
  if (dateStyles.has(styleIndex)) {
    return { value: excelDate(number, date1904), error: false };
  }
  return { value: number, error: false };
}

function sanitizeText(value: string): string | null {
  const cleaned = value.normalize('NFC').replace(CONTROL_CHARACTERS, '').trim();
  return cleaned.length > 0 ? cleaned : null;
}

async function parseWorksheet(
  input: Uint8Array,
  sheet: SheetManifest,
  sharedStrings: Map<number, string>,
  dateStyles: Set<number>,
  date1904: boolean,
  onProgress?: (progress: WorkbookProgress) => void,
  progressBase?: Omit<WorkbookProgress, 'rows_processed' | 'sheet_name' | 'phase'>,
): Promise<ParsedSheet> {
  const entries = await extractZipEntries(input, [sheet.path]);
  const xmlBytes = entries.get(sheet.path);
  if (!xmlBytes) throw new Error(`Could not read worksheet "${sheet.name}".`);
  const xml = new TextDecoder().decode(xmlBytes);
  const rows: RawRow[] = [];
  let row: RawRow | null = null;
  let cell: {
    column: number;
    type?: string;
    style: number;
    valueText: string;
    inlineText: string;
    inValue: boolean;
    inInlineText: boolean;
    hasValue: boolean;
    formula: boolean;
  } | null = null;
  let formulaCells = 0;
  let uncachedFormulaCells = 0;
  let errorCells = 0;
  let rowCount = 0;

  const parser = parserForXml();
  parser.on('opentag', (tag) => {
    const name = localName(tag.name);
    const attrs = attributes(tag);
    if (name === 'row') {
      const number = Number(attrs.r);
      row = { number: Number.isInteger(number) && number > 0 ? number : rows.length + 1, cells: new Map() };
    } else if (name === 'c' && row) {
      cell = {
        column: parseColumnIndex(attrs.r ?? ''),
        type: attrs.t,
        style: Number(attrs.s ?? 0),
        valueText: '',
        inlineText: '',
        inValue: false,
        inInlineText: false,
        hasValue: false,
        formula: false,
      };
    } else if (name === 'f' && cell) {
      cell.formula = true;
    } else if (name === 'v' && cell) {
      cell.inValue = true;
      cell.valueText = '';
    } else if (name === 't' && cell?.type === 'inlineStr') {
      cell.inInlineText = true;
    }
  });
  parser.on('text', (text) => {
    if (!cell) return;
    if (cell.inValue) {
      cell.valueText += text;
      cell.hasValue = true;
    } else if (cell.inInlineText) {
      cell.inlineText += text;
      cell.hasValue = true;
    }
  });
  parser.on('closetag', (name) => {
    const tagName = localName(name);
    if (tagName === 'v' && cell) {
      cell.inValue = false;
    } else if (tagName === 't' && cell) {
      cell.inInlineText = false;
    } else if (tagName === 'c' && row && cell) {
      const valueText = cell.type === 'inlineStr' ? cell.inlineText : cell.valueText;
      const parsed = readCellValue(cell.type, cell.style, valueText, cell.hasValue, sharedStrings, dateStyles, date1904);
      const uncachedFormula = cell.formula && !cell.hasValue;
      if (cell.formula) formulaCells += 1;
      if (uncachedFormula) uncachedFormulaCells += 1;
      if (parsed.error) errorCells += 1;
      if (cell.column >= 0 && (parsed.value !== null || cell.formula || parsed.error)) {
        row.cells.set(cell.column, {
          value: parsed.value,
          formula: cell.formula,
          uncachedFormula,
          error: parsed.error,
        });
      }
      cell = null;
    } else if (tagName === 'row' && row) {
      if (row.cells.size > 0) rows.push(row);
      row = null;
      rowCount += 1;
    }
  });

  for (let offset = 0; offset < xml.length; offset += XML_CHUNK_SIZE) {
    parser.write(xml.slice(offset, offset + XML_CHUNK_SIZE));
    if (onProgress && offset > 0) {
      onProgress({
        phase: 'sheet',
        sheet_name: sheet.name,
        sheets_done: progressBase?.sheets_done ?? 0,
        sheet_count: progressBase?.sheet_count ?? 0,
        rows_processed: rowCount,
      });
    }
    await new Promise<void>(resolve => setTimeout(resolve, 0));
  }
  parser.close();

  return { rows, formulaCells, uncachedFormulaCells, errorCells };
}

function chooseHeaderRow(rows: RawRow[]): number | null {
  const candidates = rows.slice(0, MAX_HEADER_SCAN_ROWS);
  let best: { row: number; score: number } | null = null;

  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = candidates[index];
    const values = [...candidate.cells.values()].map(cell => cell.value).filter(value => value !== null);
    const textValues = values.filter((value): value is string => typeof value === 'string');
    const uniqueValues = new Set(textValues.map(value => value.toLocaleLowerCase()));
    const stringRatio = textValues.length / Math.max(1, values.length);
    const uniqueRatio = uniqueValues.size / Math.max(1, textValues.length);
    if (values.length < 3 || textValues.length < 3 || stringRatio < 0.6 || uniqueRatio < 0.65) continue;

    const headerLikeValues = textValues.filter(value =>
      value.length <= 80
      && !/^[@=]/.test(value)
      && !/^https?:\/\//i.test(value)
      && !/^\d{4}-\d{2}-\d{2}T/.test(value)
      && /[A-Z_]/.test(value),
    ).length;
    const dataLikeValues = textValues.filter(value =>
      /^[@=]/.test(value)
      || /^https?:\/\//i.test(value)
      || /^\d{4}-\d{2}-\d{2}T/.test(value),
    ).length;
    const nextRows = candidates.slice(index + 1, index + 4);
    const overlappingRows = nextRows.filter(next => {
      let overlap = 0;
      for (const column of candidate.cells.keys()) {
        if (next.cells.has(column)) overlap += 1;
      }
      return overlap >= Math.min(3, candidate.cells.size);
    }).length;
    const meaningfulLabels = textValues.filter(value => /[a-z]/i.test(value)).length;
    const score = Math.min(values.length, 40)
      + uniqueRatio * 10
      + stringRatio * 5
      + overlappingRows * 3
      + meaningfulLabels * 0.2
      + headerLikeValues * 4
      - dataLikeValues * 8;
    if (!best || score > best.score) best = { row: candidate.number, score };
  }

  return best?.row ?? null;
}

function buildColumns(header: RawRow | undefined): SheetColumns {
  if (!header) return { headerRow: null, columns: [], duplicateHeaders: false, blankHeaders: false };
  const maximumColumn = Math.max(-1, ...header.cells.keys());
  const usedKeys = new Set<string>();
  const columns: SheetColumns['columns'] = [];
  let duplicateHeaders = false;
  let blankHeaders = false;

  for (let index = 0; index <= maximumColumn; index += 1) {
    const original = header.cells.get(index)?.value;
    const label = typeof original === 'string' ? original : '';
    let key = label
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    if (!key) {
      key = `column_${index + 1}`;
      blankHeaders = true;
    }
    const baseKey = key;
    let suffix = 2;
    while (usedKeys.has(key)) {
      key = `${baseKey}_${suffix}`;
      suffix += 1;
      duplicateHeaders = true;
    }
    usedKeys.add(key);
    columns.push({ key, label: label || `Column ${index + 1}` });
  }

  return { headerRow: header.number, columns, duplicateHeaders, blankHeaders };
}

function rowObject(row: RawRow, columns: SheetColumns, isPreamble: boolean): Record<string, WorkbookValue> {
  const resultEntries: Array<[string, WorkbookValue]> = [];
  const cells = [...row.cells.entries()].sort(([left], [right]) => left - right);
  const keys = columns.columns;

  if (isPreamble || keys.length === 0) {
    for (const [column, cell] of cells) {
      resultEntries.push([`column_${column + 1}`, cell.value]);
    }
    return Object.fromEntries(resultEntries);
  }

  for (let index = 0; index < keys.length; index += 1) {
    resultEntries.push([keys[index].key, row.cells.get(index)?.value ?? null]);
  }
  for (const [column, cell] of cells) {
    if (column >= keys.length) resultEntries.push([`column_${column + 1}`, cell.value]);
  }
  return Object.fromEntries(resultEntries);
}

function canonicalJson(value: Record<string, WorkbookValue>): string {
  const sorted = Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
  return JSON.stringify(sorted);
}

async function sha256Hex(value: string | Uint8Array): Promise<string> {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value;
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure hashing is unavailable in this browser context. Open the app over HTTPS or localhost.');
  }
  const digestInput = new Uint8Array(bytes.byteLength);
  digestInput.set(bytes);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', digestInput.buffer);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

async function readManifest(input: Uint8Array): Promise<{
  manifest: WorkbookManifest;
  dateStyles: Set<number>;
}> {
  const entries = await extractZipEntries(
    input,
    ['xl/workbook.xml', 'xl/_rels/workbook.xml.rels'],
    ['xl/styles.xml'],
  );
  const workbookXml = entries.get('xl/workbook.xml');
  const relationshipsXml = entries.get('xl/_rels/workbook.xml.rels');
  if (!workbookXml || !relationshipsXml) {
    throw new Error('Workbook is missing its worksheet index.');
  }
  const manifest = parseManifest(new TextDecoder().decode(workbookXml), new TextDecoder().decode(relationshipsXml));
  return {
    manifest,
    dateStyles: parseDateStyles(entries.has('xl/styles.xml') ? new TextDecoder().decode(entries.get('xl/styles.xml')) : undefined),
  };
}

function decodeXmlText(text: string): string {
  if (text.includes('<!')) {
    throw new Error('Workbook shared text contains unsupported markup.');
  }
  return text.replace(/&([^;]+);/g, (_match, entity: string) => {
    if (entity === 'amp') return '&';
    if (entity === 'lt') return '<';
    if (entity === 'gt') return '>';
    if (entity === 'quot') return '"';
    if (entity === 'apos') return '\'';
    const hexadecimal = entity.match(/^#x([0-9a-f]+)$/i);
    const decimal = entity.match(/^#([0-9]+)$/);
    const codePoint = hexadecimal ? Number.parseInt(hexadecimal[1], 16) : decimal ? Number.parseInt(decimal[1], 10) : NaN;
    if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
      throw new Error('Workbook shared text contains an invalid XML entity.');
    }
    return String.fromCodePoint(codePoint);
  });
}

async function readSharedStrings(
  input: Uint8Array,
  onProgress?: (progress: WorkbookProgress) => void,
): Promise<Map<number, string>> {
  const sharedStrings = new Map<number, string>();
  const internedStrings = new Map<string, string>();

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    let found = false;
    let archiveSize = 0;
    let entryCount = 0;
    let decompressedBytes = 0;
    let lastReportedBytes = 0;
    let stringIndex = 0;
    let textBuffer = '';
    let sawRoot = false;
    let sawEnd = false;
    const decoder = new TextDecoder();

    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };

    const scanText = (text: string, final: boolean) => {
      if (/<sst(?:\s|>)/.test(text)) sawRoot = true;
      if (text.includes('</sst>')) sawEnd = true;
      textBuffer += text;

      while (true) {
        let start = textBuffer.indexOf('<si');
        while (start >= 0 && !/[\s>]/.test(textBuffer[start + 3] ?? '')) {
          start = textBuffer.indexOf('<si', start + 3);
        }
        if (start < 0) {
          textBuffer = final ? '' : textBuffer.slice(-3);
          break;
        }
        if (start > 0) textBuffer = textBuffer.slice(start);
        const openingEnd = textBuffer.indexOf('>');
        if (openingEnd < 0) break;
        const closingStart = textBuffer.indexOf('</si>', openingEnd + 1);
        if (closingStart < 0) break;

        const entry = textBuffer.slice(openingEnd + 1, closingStart);
        const textTags = entry.match(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t\s*>/g) ?? [];
        const openingTags = entry.match(/<t(?:\s|>)/g) ?? [];
        if (textTags.length !== openingTags.length) {
          throw new Error('Workbook contains malformed shared text.');
        }
        const value = textTags.map(tag => {
          const openingTagEnd = tag.indexOf('>');
          const closingTagStart = tag.lastIndexOf('</t');
          return decodeXmlText(tag.slice(openingTagEnd + 1, closingTagStart));
        }).join('');
        const cleaned = sanitizeText(value) ?? '';
        let interned = internedStrings.get(cleaned);
        if (interned === undefined) {
          interned = cleaned;
          internedStrings.set(cleaned, interned);
        }
        sharedStrings.set(stringIndex, interned);
        stringIndex += 1;
        if (stringIndex > MAX_SHARED_STRING_COUNT) {
          throw new Error('Workbook contains too many shared text entries to process safely.');
        }
        textBuffer = textBuffer.slice(closingStart + 5);
      }

      if (!final && textBuffer.length > MAX_XML_ENTRY_BYTES) {
        throw new Error('Workbook contains an oversized shared text item.');
      }
      if (final && (!sawRoot || !sawEnd)) {
        throw new Error('Workbook shared text is incomplete or malformed.');
      }
      if (final && textBuffer.includes('<si')) {
        throw new Error('Workbook contains an incomplete shared text item.');
      }
    };

    const archiveNames = new Set<string>();
    const unzip = new Unzip((file) => {
      if (settled) return;
      entryCount += 1;
      if (entryCount > MAX_ZIP_ENTRIES) {
        fail(new Error('Workbook contains too many files to process safely.'));
        return;
      }
      if (file.name.split('/').includes('..') || archiveNames.has(file.name)) {
        fail(new Error('Workbook contains an unsafe or duplicate archive path.'));
        return;
      }
      archiveNames.add(file.name);
      if (file.originalSize !== undefined) {
        archiveSize += file.originalSize;
        if (archiveSize > MAX_ARCHIVE_BYTES) {
          fail(new Error('Workbook expands beyond the 600 MB safety limit.'));
          return;
        }
      }
      if (file.name.toLowerCase() === 'xl/vbaproject.bin') {
        fail(new Error('Macro-enabled workbooks are not supported. Save the file as .xlsx and retry.'));
        return;
      }
      if (file.name !== 'xl/sharedStrings.xml') return;
      found = true;
      if (file.compression !== 0 && file.compression !== 8) {
        fail(new Error('Workbook uses an unsupported compression format.'));
        return;
      }
      if ((file.originalSize ?? 0) > MAX_SHARED_STRINGS_BYTES) {
        fail(new Error('Workbook shared text expands beyond the 450 MB safety limit.'));
        return;
      }

      onProgress?.({
        phase: 'shared_text',
        sheets_done: 0,
        sheet_count: 0,
        rows_processed: 0,
        bytes_processed: 0,
        bytes_total: file.originalSize ?? 0,
      });
      file.ondata = (error, chunk, final) => {
        if (error) {
          fail(new Error('Could not read the workbook shared text table.'));
          return;
        }
        decompressedBytes += chunk.byteLength;
        if (decompressedBytes > MAX_SHARED_STRINGS_BYTES) {
          fail(new Error('Workbook shared text expands beyond the 450 MB safety limit.'));
          return;
        }
        if (decompressedBytes - lastReportedBytes >= 8 * 1024 * 1024 || final) {
          lastReportedBytes = decompressedBytes;
          onProgress?.({
            phase: 'shared_text',
            sheets_done: 0,
            sheet_count: 0,
            rows_processed: 0,
            bytes_processed: decompressedBytes,
            bytes_total: file.originalSize ?? 0,
          });
        }
        try {
          scanText(decoder.decode(chunk, { stream: !final }), final);
          if (!final) return;
          settled = true;
          resolve();
        } catch (cause) {
          fail(cause instanceof Error ? cause : new Error('Workbook shared text is malformed.'));
        }
      };
      file.start();
    });

    unzip.register(UnzipPassThrough);
    unzip.register(UnzipInflate);
    try {
      unzip.push(input, true);
    } catch {
      fail(new Error('Workbook ZIP archive is damaged or unsupported.'));
      return;
    }
    if (!found && !settled) {
      settled = true;
      resolve();
    }
  });

  return sharedStrings;
}

async function parseWorkbook(
  source: ArrayBuffer | Uint8Array,
  onRows?: (rows: StagedWorkbookRow[]) => Promise<void>,
  onProgress?: (progress: WorkbookProgress) => void,
  knownFileSha256?: string,
): Promise<WorkbookInspection> {
  const input = asBytes(source);
  validateInput(input);
  const fileSha256 = knownFileSha256 ?? await sha256Hex(input);
  onProgress?.({ phase: 'metadata', sheets_done: 0, sheet_count: 0, rows_processed: 0 });
  const { manifest, dateStyles } = await readManifest(input);
  const sharedStrings = await readSharedStrings(input, onProgress);
  const summaries: WorkbookSheetSummary[] = [];
  const seenHashes = new Set<string>();
  const encoder = new TextEncoder();
  let sourceRowCount = 0;
  let stagedRowCount = 0;
  let formulaCellCount = 0;
  let duplicateCandidateCount = 0;

  for (let sheetIndex = 0; sheetIndex < manifest.sheets.length; sheetIndex += 1) {
    const sheet = manifest.sheets[sheetIndex];
    onProgress?.({
      phase: 'sheet',
      sheet_name: sheet.name,
      sheets_done: sheetIndex,
      sheet_count: manifest.sheets.length,
      rows_processed: stagedRowCount,
    });
    const parsed = await parseWorksheet(
      input,
      sheet,
      sharedStrings,
      dateStyles,
      manifest.date1904,
      onProgress,
      { sheets_done: sheetIndex, sheet_count: manifest.sheets.length },
    );
    const headerRowNumber = chooseHeaderRow(parsed.rows);
    const headerRow = parsed.rows.find(row => row.number === headerRowNumber);
    const columns = buildColumns(headerRow);
    const sheetSummary: WorkbookSheetSummary = {
      name: sheet.name,
      state: sheet.state,
      header_row: columns.headerRow,
      headers: columns.columns,
      source_rows: parsed.rows.length,
      staged_rows: 0,
      formula_cells: parsed.formulaCells,
      uncached_formula_cells: parsed.uncachedFormulaCells,
      error_cells: parsed.errorCells,
      duplicate_candidates: 0,
      warnings: [],
    };

    if (!headerRowNumber && parsed.rows.length > 0) sheetSummary.warnings.push('No reliable header row detected; rows use generated column names.');
    if (columns.blankHeaders) sheetSummary.warnings.push('Some headers are blank and use generated column names.');
    if (columns.duplicateHeaders) sheetSummary.warnings.push('Duplicate headers were given unique column keys.');
    if (parsed.uncachedFormulaCells > 0) sheetSummary.warnings.push('Some formulas have no cached result and are staged as blank.');
    if (parsed.errorCells > 0) sheetSummary.warnings.push('Some Excel error cells are staged as blank.');

    const dataRows = parsed.rows.filter(row => row.number !== headerRowNumber);
    for (let offset = 0; offset < dataRows.length; offset += ROW_BATCH_SIZE) {
      const sourceBatch = dataRows.slice(offset, offset + ROW_BATCH_SIZE);
      const prepared = sourceBatch.map(row => {
        const isPreamble = headerRowNumber !== null && row.number < headerRowNumber;
        const rowData = rowObject(row, columns, isPreamble);
        const qualityFlags: string[] = [];
        if (isPreamble) qualityFlags.push('pre_header_content');
        if ([...row.cells.values()].some(cell => cell.uncachedFormula)) qualityFlags.push('uncached_formula');
        if ([...row.cells.values()].some(cell => cell.error)) qualityFlags.push('excel_error_cell');
        if (columns.blankHeaders) qualityFlags.push('blank_header');
        if (columns.duplicateHeaders) qualityFlags.push('duplicate_header');
        return { row, rowData, qualityFlags, serialized: canonicalJson(rowData) };
      });
      const hashes = await Promise.all(prepared.map(item => sha256Hex(item.serialized)));
      const batch = prepared.map((item, index): StagedWorkbookRow => {
        const hash = hashes[index];
        const qualityFlags = item.qualityFlags;
        if (seenHashes.has(hash)) {
          qualityFlags.push('duplicate_candidate');
          sheetSummary.duplicate_candidates += 1;
          duplicateCandidateCount += 1;
        } else {
          seenHashes.add(hash);
        }

        const stagedRow: StagedWorkbookRow = {
          sheet_name: sheet.name,
          source_row: item.row.number,
          row_hash: hash,
          row_data: item.rowData,
          quality_flags: qualityFlags,
        };
        if (encoder.encode(JSON.stringify(stagedRow)).byteLength > 900_000) {
          throw new Error(`Worksheet "${sheet.name}" row ${item.row.number} is too large to stage safely.`);
        }
        return stagedRow;
      });

      sheetSummary.staged_rows += batch.length;
      stagedRowCount += batch.length;
      if (onRows) {
        onProgress?.({
          phase: 'staging',
          sheet_name: sheet.name,
          sheets_done: sheetIndex,
          sheet_count: manifest.sheets.length,
          rows_processed: stagedRowCount - batch.length,
        });
        await onRows(batch);
      }
    }
    sourceRowCount += parsed.rows.length;
    formulaCellCount += parsed.formulaCells;
    summaries.push(sheetSummary);
    onProgress?.({
      phase: 'staging',
      sheet_name: sheet.name,
      sheets_done: sheetIndex + 1,
      sheet_count: manifest.sheets.length,
      rows_processed: stagedRowCount,
    });
  }

  return {
    sheets: summaries,
    source_row_count: sourceRowCount,
    staged_row_count: stagedRowCount,
    formula_cell_count: formulaCellCount,
    duplicate_candidate_count: duplicateCandidateCount,
    file_sha256: fileSha256,
  };
}

export function inspectXlsxWorkbook(
  source: ArrayBuffer | Uint8Array,
  onProgress?: (progress: WorkbookProgress) => void,
): Promise<WorkbookInspection> {
  return parseWorkbook(source, undefined, onProgress);
}

export async function hashXlsxFile(source: ArrayBuffer | Uint8Array): Promise<string> {
  const input = asBytes(source);
  validateInput(input);
  return sha256Hex(input);
}

export function stageXlsxWorkbook(
  source: ArrayBuffer | Uint8Array,
  onRows: (rows: StagedWorkbookRow[]) => Promise<void>,
  onProgress?: (progress: WorkbookProgress) => void,
  knownFileSha256?: string,
): Promise<WorkbookInspection> {
  return parseWorkbook(source, onRows, onProgress, knownFileSha256);
}

export const workbookUploadLimits = {
  maxFileBytes: MAX_FILE_BYTES,
};
