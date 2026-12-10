import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { inspectXlsxWorkbook, stageXlsxWorkbook } from '../xlsxStream';

vi.stubGlobal('crypto', webcrypto);

const workbookXml = `<?xml version="1.0" encoding="UTF-8"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <workbookPr date1904="0"/>
  <sheets><sheet name="KOL Master" sheetId="1" r:id="rId1"/></sheets>
</workbook>`;

const relationshipsXml = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`;

const sharedStringsXml = `<?xml version="1.0" encoding="UTF-8"?>
<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="5" uniqueCount="5">
  <si><t>KOL ID</t></si><si><t>Username</t></si><si><t>Username</t></si><si><t>  @creator  </t></si><si><t>Growth</t></si>
</sst>`;

const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/></numFmts>
  <cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="164"/></cellXfs>
</styleSheet>`;

const worksheetXml = `<?xml version="1.0" encoding="UTF-8"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>
  <row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c></row>
  <row r="2"><c r="A2" t="s"><v>3</v></c><c r="B2" t="s"><v>4</v></c><c r="C2" s="1"><v>45292</v></c></row>
  <row r="3"><c r="A3" t="s"><v>3</v></c><c r="B3" t="s"><v>4</v></c><c r="C3" s="1"><v>45292</v></c></row>
  <row r="4"><c r="A4"><f>1+2</f><v>3</v></c><c r="B4" t="e"><v>#N/A</v></c></row>
</sheetData></worksheet>`;

function createWorkbook(includeMacro = false, sheetXml = worksheetXml): Uint8Array {
  const entries: Record<string, Uint8Array> = {
    'xl/workbook.xml': strToU8(workbookXml),
    'xl/_rels/workbook.xml.rels': strToU8(relationshipsXml),
    'xl/sharedStrings.xml': strToU8(sharedStringsXml),
    'xl/styles.xml': strToU8(stylesXml),
    'xl/worksheets/sheet1.xml': strToU8(sheetXml),
  };
  if (includeMacro) entries['xl/vbaProject.bin'] = strToU8('not executed');
  return zipSync(entries);
}

describe('streaming XLSX parser', () => {
  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it('normalizes columns, dates, duplicate candidates, and formula diagnostics', async () => {
    const result = await inspectXlsxWorkbook(createWorkbook());
    const sheet = result.sheets[0];

    expect(result.sheets).toHaveLength(1);
    expect(sheet.header_row).toBe(1);
    expect(sheet.headers.map(header => header.key)).toEqual(['kol_id', 'username', 'username_2']);
    expect(sheet.staged_rows).toBe(3);
    expect(sheet.formula_cells).toBe(1);
    expect(sheet.error_cells).toBe(1);
    expect(sheet.duplicate_candidates).toBe(1);
    expect(result.file_sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(sheet.warnings).toContain('Duplicate headers were given unique column keys.');
  });

  it('stages cleaned data in batches and does not discard exact duplicates', async () => {
    const batches: Array<{ source_row: number; row_data: Record<string, unknown>; quality_flags: string[] }> = [];
    const result = await stageXlsxWorkbook(createWorkbook(), async (rows) => {
      batches.push(...rows);
    });

    expect(result.staged_row_count).toBe(3);
    expect(batches).toHaveLength(3);
    expect(batches[0].row_data).toEqual({
      kol_id: '@creator',
      username: 'Growth',
      username_2: '2024-01-01T00:00:00.000Z',
    });
    expect(batches[1].quality_flags).toContain('duplicate_candidate');
    expect(batches[2].quality_flags).toContain('excel_error_cell');
  });

  it('rejects malformed, macro-enabled, and oversized inputs explicitly', async () => {
    await expect(inspectXlsxWorkbook(strToU8('not an xlsx'))).rejects.toThrow(/not a valid/i);
    await expect(inspectXlsxWorkbook(createWorkbook(true))).rejects.toThrow(/macro-enabled/i);
    await expect(inspectXlsxWorkbook(new Uint8Array(60 * 1024 * 1024 + 1).fill(0x50))).rejects.toThrow(/60 MB/i);
  });

  it('rejects worksheet references to missing shared text entries', async () => {
    const invalidWorksheet = worksheetXml.replace('<v>0</v>', '<v>50</v>');
    await expect(inspectXlsxWorkbook(createWorkbook(false, invalidWorksheet))).rejects.toThrow(/missing shared text/i);
  });

  const workbookPath = process.env.WORKBOOK_SMOKE_PATH;
  it.skipIf(!workbookPath)('parses the attached 47-sheet workbook within the performance budget', async () => {
    const input = new Uint8Array(await readFile(workbookPath!));
    const startedAt = performance.now();
    const result = await inspectXlsxWorkbook(input);
    const elapsedMs = performance.now() - startedAt;

    expect(result.sheets).toHaveLength(47);
    expect(result.staged_row_count).toBeGreaterThan(30_000);
    expect(result.file_sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(elapsedMs).toBeLessThan(120_000);
    console.info('Workbook parser metrics:', {
      sheets: result.sheets.length,
      sourceRows: result.source_row_count,
      stagedRows: result.staged_row_count,
      elapsedMs: Math.round(elapsedMs),
      heapUsedBytes: process.memoryUsage().heapUsed,
    });
  }, 120_000);
});
