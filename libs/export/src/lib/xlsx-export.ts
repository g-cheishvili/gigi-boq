import { Workbook, Worksheet } from 'exceljs';
import { CurrencyCode, GE, currencySymbol, unitLabel } from '@boq/i18n';

/**
 * Decoupled input shapes for the workbook generator. They are structurally
 * compatible with the domain models (BoqDetail, Project) so callers can pass
 * those directly, while this library stays independent of the data-access layer.
 */
export interface ExportComponent {
  kind: 'material' | 'labor';
  name: string;
  unit: string | null;
  quantity: number;
  unitPrice: number;
  total: number;
}
export interface ExportEntry {
  name: string;
  subtotal: number;
  components: readonly ExportComponent[];
}
export interface ExportBoq {
  title: string;
  status: 'paid' | 'unpaid';
  grandTotal: number;
  entries: readonly ExportEntry[];
}
export interface ExportProject {
  name: string;
  client: string;
  location: string;
}
export interface ExportInput {
  project: ExportProject;
  boqs: readonly ExportBoq[];
  currency: CurrencyCode;
}

const HEADER_FILL = 'FFE8EEF6';
const TOTAL_FILL = 'FFF2E8DE';

function uniqueSheetName(title: string, used: Set<string>): string {
  const base =
    (title || GE.print.title).replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 28) || GE.print.title;
  let name = base;
  let i = 2;
  while (used.has(name.toLowerCase())) {
    name = `${base.slice(0, 25)} ${i++}`;
  }
  used.add(name.toLowerCase());
  return name;
}

function writeBoqSheet(ws: Worksheet, boq: ExportBoq, input: ExportInput): void {
  const sym = currencySymbol(input.currency);
  const moneyFmt = `#,##0.00" ${sym}"`;
  const x = GE.exportXlsx;

  const meta: [string, string][] = [
    [x.projectLabel, input.project.name],
    [x.clientLabel, input.project.client],
    [x.locationLabel, input.project.location],
    [x.boqLabel, boq.title],
    [x.statusLabel, boq.status === 'paid' ? GE.boqs.statusPaid : GE.boqs.statusUnpaid],
    [x.currencyLabel, `${input.currency} (${sym})`],
    [x.dateLabel, new Date().toLocaleDateString('ka-GE')],
  ];
  for (const [label, value] of meta) {
    const row = ws.addRow([label, value]);
    row.getCell(1).font = { bold: true };
  }
  ws.addRow([]);

  const header = ws.addRow([
    x.col.entry,
    x.col.kind,
    x.col.description,
    x.col.unit,
    x.col.quantity,
    x.col.unitPrice,
    x.col.total,
  ]);
  header.font = { bold: true };
  header.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } };
    cell.border = { bottom: { style: 'thin' } };
  });

  for (const entry of boq.entries) {
    if (entry.components.length === 0) {
      ws.addRow([entry.name, '', '', '', '', '', 0]);
    }
    entry.components.forEach((comp, index) => {
      ws.addRow([
        index === 0 ? entry.name : '',
        comp.kind === 'material' ? GE.components.kindMaterial : GE.components.kindLabor,
        comp.name,
        unitLabel(comp.unit),
        comp.quantity,
        comp.unitPrice,
        comp.total,
      ]);
    });
    const subtotal = ws.addRow(['', '', '', '', '', x.subtotalLabel, entry.subtotal]);
    subtotal.font = { bold: true };
    subtotal.getCell(7).numFmt = moneyFmt;
  }

  const grand = ws.addRow(['', '', '', '', '', x.grandTotalLabel, boq.grandTotal]);
  grand.font = { bold: true };
  grand.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_FILL } };
  });

  const widths = [30, 12, 32, 8, 10, 16, 16];
  widths.forEach((w, i) => (ws.getColumn(i + 1).width = w));
  ws.getColumn(5).numFmt = '#,##0.###';
  ws.getColumn(6).numFmt = moneyFmt;
  ws.getColumn(7).numFmt = moneyFmt;
}

/** Builds an .xlsx workbook with one sheet per BOQ. */
export async function buildBoqWorkbook(input: ExportInput): Promise<Blob> {
  const wb = new Workbook();
  wb.creator = 'BOQ';
  wb.created = new Date();
  const usedNames = new Set<string>();
  for (const boq of input.boqs) {
    const ws = wb.addWorksheet(uniqueSheetName(boq.title, usedNames));
    writeBoqSheet(ws, boq, input);
  }
  const buffer = await wb.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

/** Triggers a browser download for the given blob. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
