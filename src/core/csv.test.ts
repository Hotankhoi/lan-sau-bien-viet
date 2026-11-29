import { describe, expect, it } from 'vitest';
import { CSV_BOM, csvCell, detectDelimiter, looksLikeFormula, parseCsv, parseCsvRecords, toCsv } from './csv';

describe('csvCell', () => {
  it('null / undefined / NaN → ô rỗng', () => {
    expect(csvCell(null)).toBe('');
    expect(csvCell(undefined)).toBe('');
    expect(csvCell(Number.NaN)).toBe('');
    expect(csvCell(Number.POSITIVE_INFINITY)).toBe('');
    expect(csvCell('')).toBe('');
  });
  it('số và chữ thường giữ nguyên', () => {
    expect(csvCell(0)).toBe('0');
    expect(csvCell(42)).toBe('42');
    expect(csvCell(-3)).toBe('-3');
    expect(csvCell('mien_trung')).toBe('mien_trung');
    expect(csvCell(true)).toBe('1');
    expect(csvCell(false)).toBe('0');
  });
  it('dấu phẩy → bọc ngoặc kép', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
  });
  it('ngoặc kép → nhân đôi và bọc', () => {
    expect(csvCell('cá "hề"')).toBe('"cá ""hề"""');
    expect(csvCell('"')).toBe('""""');
  });
  it('xuống dòng CR/LF → bọc', () => {
    expect(csvCell('dòng 1\ndòng 2')).toBe('"dòng 1\ndòng 2"');
    expect(csvCell('a\r\nb')).toBe('"a\r\nb"');
  });
  it('khoảng trắng đầu/cuối → bọc để không bị cắt', () => {
    expect(csvCell(' a')).toBe('" a"');
    expect(csvCell('a ')).toBe('"a "');
    expect(csvCell('a b')).toBe('a b');
  });
  it('tiếng Việt có dấu giữ nguyên', () => {
    expect(csvCell('Cá ngựa đen – Biển miền Trung')).toBe('Cá ngựa đen – Biển miền Trung');
    expect(csvCell('Số lần mở Đọc thêm')).toBe('Số lần mở Đọc thêm');
  });
  it('chặn CSV injection: = + - @ ở đầu ô chữ', () => {
    expect(csvCell('=1+1')).toBe("'=1+1");
    expect(csvCell('+84')).toBe("'+84");
    expect(csvCell('-abc')).toBe("'-abc");
    expect(csvCell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(csvCell('=HYPERLINK("http://x","y")')).toBe('"\'=HYPERLINK(""http://x"",""y"")"');
    expect(csvCell('\t=1')).toBe('"\'\t=1"');
    // sau khoảng trắng đầu vẫn chặn
    expect(csvCell(' =1')).toBe("' =1");
  });
  it("số âm thuần (dạng chữ) không bị thêm dấu '", () => {
    expect(csvCell('-3')).toBe('-3');
    expect(csvCell('-2.5')).toBe('-2.5');
    expect(looksLikeFormula('-2.5')).toBe(false);
    expect(looksLikeFormula('-2.5e3')).toBe(true);
    expect(looksLikeFormula('a=b')).toBe(false);
  });
});

describe('toCsv', () => {
  it('có BOM ở đầu, xuống dòng CRLF', () => {
    const out = toCsv([
      ['Tên', 'Số'],
      ['Rùa xanh', 2],
    ]);
    expect(out.startsWith(CSV_BOM)).toBe(true);
    expect(out.charCodeAt(0)).toBe(0xfeff);
    expect(out).toBe('﻿Tên,Số\r\nRùa xanh,2\r\n');
    expect(out.replace(/\r\n/g, '')).not.toMatch(/\n/);
  });
  it('BOM thành đúng 3 byte EF BB BF khi mã hóa UTF-8', () => {
    const bytes = new TextEncoder().encode(toCsv([['a']]));
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  });
  it('không có dòng nào → chỉ BOM', () => {
    expect(toCsv([])).toBe(CSV_BOM);
  });
  it('ô null/undefined trong dòng', () => {
    expect(toCsv([['a', null, undefined, 'b']])).toBe('﻿a,,,b\r\n');
  });
  it('đọc lại được đúng nội dung (dấu phẩy, ngoặc kép, xuống dòng, tiếng Việt)', () => {
    const rows = [
      ['Mã', 'Ghi chú'],
      ['ca_ngua_den', 'Cá ngựa, "đực" mang thai\nở túi bụng'],
      ['x', ' có khoảng trắng '],
      ['', ''],
    ];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});

describe('detectDelimiter', () => {
  it('chọn dấu xuất hiện nhiều nhất ở dòng đầu (ngoài ngoặc kép)', () => {
    expect(detectDelimiter('a;b;c\n1;2;3')).toBe(';');
    expect(detectDelimiter('a,b,c\n1;2;3')).toBe(',');
    expect(detectDelimiter('a\tb\tc')).toBe('\t');
    expect(detectDelimiter('"x,y";b;c')).toBe(';');
  });
  it('bỏ BOM và dòng trống ở đầu; không có dấu nào → ","', () => {
    expect(detectDelimiter(CSV_BOM + '\n\na;b')).toBe(';');
    expect(detectDelimiter('chi_mot_cot')).toBe(',');
    expect(detectDelimiter('')).toBe(',');
  });
});

describe('parseCsvRecords – số dòng trong file', () => {
  it('mỗi bản ghi biết dòng bắt đầu/kết thúc; CRLF, LF, CR đơn đều là một dòng', () => {
    const r = parseCsvRecords('a,b\r\nc,d\ne,f\rg,h');
    expect(r.map((x) => [x.line, x.cells])).toEqual([
      [1, ['a', 'b']],
      [2, ['c', 'd']],
      [3, ['e', 'f']],
      [4, ['g', 'h']],
    ]);
  });
  it('ô có xuống dòng trong ngoặc kép: bản ghi sau vẫn đúng số dòng', () => {
    const r = parseCsvRecords('h1,h2\r\n"dòng 1\r\ndòng 2\r\ndòng 3",x\r\ny,z\r\n');
    expect(r).toHaveLength(3);
    expect(r[1]).toEqual({ cells: ['dòng 1\r\ndòng 2\r\ndòng 3', 'x'], line: 2, endLine: 4 });
    expect(r[2]).toEqual({ cells: ['y', 'z'], line: 5, endLine: 5 });
  });
  it('giữ dòng trống (cells [""]) để người gọi bỏ qua mà không lệch số dòng; không thêm bản ghi sau dòng cuối', () => {
    const r = parseCsvRecords('a\n\n\nb\n');
    expect(r.map((x) => [x.line, x.cells])).toEqual([
      [1, ['a']],
      [2, ['']],
      [3, ['']],
      [4, ['b']],
    ]);
  });
  it('BOM không tính là ký tự của ô; dấu ";" ; ngoặc kép nhân đôi', () => {
    const r = parseCsvRecords(CSV_BOM + 'Câu;"A ""x"";y"\n', ';');
    expect(r).toEqual([{ cells: ['Câu', 'A "x";y'], line: 1, endLine: 1 }]);
  });
  it('ngoặc kép không đóng → đánh dấu unterminated ở dòng bắt đầu', () => {
    const r = parseCsvRecords('a,b\n"chưa đóng,c\nd');
    expect(r[1]).toMatchObject({ line: 2, unterminated: true });
  });
  it('đọc lại đúng file do toCsv tạo', () => {
    const rows = [
      ['Mã', 'Ghi chú'],
      ['x', 'có, dấu phẩy\nvà xuống dòng'],
    ];
    expect(parseCsvRecords(toCsv(rows)).map((x) => x.cells)).toEqual(rows);
  });
});
