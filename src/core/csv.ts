/**
 * Tạo CSV (mục 5.8) – LUỒNG E sở hữu file này. Excel cần UTF-8 có BOM để hiển thị đúng tiếng Việt.
 *
 * Quy tắc một ô (RFC 4180 + an toàn khi mở bằng Excel):
 *  - null / undefined / số không hữu hạn (NaN, Infinity) → ô rỗng.
 *  - Chống "CSV injection" (công thức): ô chữ bắt đầu bằng = + - @ (hoặc Tab / CR), kể cả sau khoảng trắng đầu,
 *    được thêm dấu ' ở trước để Excel coi là chữ. Ngoại lệ: số âm thuần ("-3", "-2.5") giữ nguyên.
 *  - Bọc "…" khi ô có dấu phẩy, chấm phẩy, ngoặc kép, Tab, CR/LF, hoặc khoảng trắng ở đầu/cuối; dấu " nhân đôi.
 */
export const CSV_BOM = '﻿';

export type CsvValue = string | number | boolean | null | undefined;

const NEG_NUMBER = /^-\d+(\.\d+)?$/;
const FORMULA_START = /^[=+\-@\t\r]/;

/** Ô chữ có thể bị Excel hiểu là công thức không (số âm thuần thì không). */
export function looksLikeFormula(s: string): boolean {
  if (NEG_NUMBER.test(s)) return false;
  if (FORMULA_START.test(s)) return true;
  const t = s.replace(/^[  ]+/, '');
  return t !== s && FORMULA_START.test(t) && !NEG_NUMBER.test(t);
}

/** Một ô CSV đã thoát ký tự. */
export function csvCell(v: CsvValue): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  let s = typeof v === 'boolean' ? (v ? '1' : '0') : String(v);
  if (s === '') return '';
  if (looksLikeFormula(s)) s = "'" + s;
  const needsQuote = /[",;\t\r\n]/.test(s) || /^\s|\s$/.test(s);
  return needsQuote ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Nhiều dòng → nội dung CSV: BOM ở đầu, các dòng nối bằng CRLF, có CRLF ở cuối (trừ khi không có dòng nào). */
export function toCsv(rows: readonly (readonly CsvValue[])[]): string {
  if (!rows.length) return CSV_BOM;
  return CSV_BOM + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

/**
 * Đọc lại CSV (dùng cho kiểm thử và kiểm tra file xuất ra). Bỏ BOM ở đầu; hỗ trợ ô bọc "…" có dấu phẩy,
 * ngoặc kép nhân đôi, xuống dòng bên trong. Không gỡ dấu ' chống công thức.
 */
export function parseCsv(text: string): string[][] {
  const src = text.startsWith(CSV_BOM) ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        quoted = false;
        i++;
        continue;
      }
      cell += c;
      i++;
      continue;
    }
    if (c === '"' && cell === '') {
      quoted = true;
      i++;
    } else if (c === ',') {
      row.push(cell);
      cell = '';
      i++;
    } else if (c === '\r' || c === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i += c === '\r' && src[i + 1] === '\n' ? 2 : 1;
    } else {
      cell += c;
      i++;
    }
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
