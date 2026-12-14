import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { DEFAULT_KLN_GAP, downloadBlob } from './generateKlnPDF';

// ── Cùng khổ tem KLN: nội dung thiết kế ngang 60×45mm, in xoay 90° (tem dọc 45×60mm) ──
// Mỗi trang PDF = 1 hàng 2 tem, chỉ in mã SKU (không barcode)
const LABEL_W = 60;
const LABEL_H = 45;
const PER_ROW = 2;
export const DEFAULT_TLD_GAP = DEFAULT_KLN_GAP;

const TEXT_SIZE = 40;  // pt
const TEXT_MAX_W = 54; // mm — tự thu nhỏ font nếu SKU dài
const PT_TO_MM = 25.4 / 72;
const CAP_HEIGHT = 0.72; // tỉ lệ chiều cao chữ hoa Helvetica so với cỡ chữ

export interface TldItem {
  sku: string;
  quantity: number;
}

const normalize = (v: unknown) =>
  String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\s_]+/g, '').toLowerCase();

const SKU_HEADERS = ['sku', 'masku', 'masp', 'masanpham'];
const QTY_HEADERS = ['soluong', 'soluongtem', 'sl', 'qty', 'quantity'];

/** Đọc file Excel/CSV gồm cột SKU và Số lượng (không có tiêu đề thì cột 1 = SKU, cột 2 = số lượng) */
export async function parseTldFile(file: File): Promise<TldItem[]> {
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, blankrows: false, raw: false });
  if (rows.length === 0) return [];

  const header = rows[0].map(normalize);
  const skuIdx = header.findIndex((h) => SKU_HEADERS.includes(h));
  const qtyIdx = header.findIndex((h) => QTY_HEADERS.includes(h));
  const hasHeader = skuIdx >= 0 || qtyIdx >= 0;
  const skuCol = skuIdx >= 0 ? skuIdx : 0;
  const qtyCol = qtyIdx >= 0 ? qtyIdx : skuCol === 0 ? 1 : 0;
  const body = hasHeader ? rows.slice(1) : rows;

  return body
    .map((r) => {
      const qty = parseInt(String(r[qtyCol] ?? '').replace(/[^\d]/g, ''), 10);
      return { sku: String(r[skuCol] ?? '').trim(), quantity: Number.isFinite(qty) ? qty : 1 };
    })
    .filter((item) => item.sku && item.quantity > 0);
}

/** Vẽ 1 tem xoay 90° theo chiều kim đồng hồ vào ô dọc (LABEL_H × LABEL_W) tại (cellX, cellY) */
function drawLabel(doc: jsPDF, sku: string, cellX: number, cellY: number) {
  let size = TEXT_SIZE;
  doc.setFontSize(size);
  while (size > 8 && doc.getTextWidth(sku) > TEXT_MAX_W) {
    size -= 1;
    doc.setFontSize(size);
  }
  // Toạ độ thiết kế (u, v) trong khung ngang 60×45 → trang: x = cellX + LABEL_H - v, y = cellY + u
  const textU = (LABEL_W - doc.getTextWidth(sku)) / 2;
  const baselineV = (LABEL_H + size * PT_TO_MM * CAP_HEIGHT) / 2;
  doc.text(sku, cellX + LABEL_H - baselineV, cellY + textU, { angle: -90 });
}

export function generateTldPDF(items: TldItem[], gap = DEFAULT_TLD_GAP): Blob {
  const pageW = PER_ROW * LABEL_H + (PER_ROW - 1) * gap;
  const pageH = LABEL_W;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [pageW, pageH] });
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');

  const labels = items.flatMap((item) => Array<string>(item.quantity).fill(item.sku));
  labels.forEach((sku, i) => {
    const col = i % PER_ROW;
    if (i > 0 && col === 0) doc.addPage([pageW, pageH], 'landscape');
    drawLabel(doc, sku, col * (LABEL_H + gap), 0);
  });

  return doc.output('blob');
}

export function downloadTldPDF(items: TldItem[], gap = DEFAULT_TLD_GAP) {
  const first = items[0].sku;
  const last = items[items.length - 1].sku;
  const name = items.length === 1 ? first : `${first}_${last}`;
  downloadBlob(generateTldPDF(items, gap), `tem-tld-${name}.pdf`);
}

/** File mẫu: cột SKU, Số lượng */
export function downloadTldTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([['SKU', 'Số lượng'], ['EL-1234', 4], ['EL-5678', 2]]);
  ws['!cols'] = [{ wch: 18 }, { wch: 10 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'TLD');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  downloadBlob(
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    'mau-tem-tld.xlsx',
  );
}
