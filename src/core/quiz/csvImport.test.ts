import { describe, expect, it } from 'vitest';
import { CSV_BOM, toCsv } from '../csv';
import { QUESTION_OPTION_MAX, QUESTION_STEM_MAX, QUIZ_MAX_CUSTOM } from '../types';
import { csvQuestionId, importQuestionsCsv, parseMcqAnswer, parseShortAnswers, parseTfAnswer, QUESTION_CSV_HEADER, questionToCsvRow } from './csvImport';
import { gradeQuestion } from './grade';
import { validateQuestion } from './model';

const H = QUESTION_CSV_HEADER.join(',');
const species = new Set(['rua_xanh', 'ca_ngua_den']);

describe('đọc đáp án', () => {
  it('mcq: A–D không phân biệt hoa thường', () => {
    expect(parseMcqAnswer('b')).toBe(1);
    expect(parseMcqAnswer(' D ')).toBe(3);
    expect(parseMcqAnswer('E')).toBeNull();
    expect(parseMcqAnswer('')).toBeNull();
  });
  it('đúng/sai: nhiều cách viết', () => {
    expect(parseTfAnswer('Đ,S,Đ,S')).toEqual([true, false, true, false]);
    expect(parseTfAnswer('ĐSĐS')).toEqual([true, false, true, false]);
    expect(parseTfAnswer('dssd')).toEqual([true, false, false, true]);
    expect(parseTfAnswer('Đúng; Sai; Sai; Đúng')).toEqual([true, false, false, true]);
    expect(parseTfAnswer('1 0 1 1')).toEqual([true, false, true, true]);
    expect(parseTfAnswer('Đ,S,Đ')).toBeNull();
    expect(parseTfAnswer('Đ,S,X?,S')).toBeNull();
  });
  it('trả lời ngắn: ngăn bằng |', () => {
    expect(parseShortAnswers(' Rùa xanh | rua xanh |  ')).toEqual(['Rùa xanh', 'rua xanh']);
  });
});

describe('nhập CSV câu hỏi', () => {
  it('đủ 3 dạng, tiêu đề có dấu, BOM, dấu ";" (Excel tiếng Việt)', () => {
    const text =
      CSV_BOM +
      'Dạng;Mức độ;Câu hỏi;A;B;C;D;Đáp án;Giải thích;Mã loài\r\n' +
      'trắc nghiệm;Nhận biết;Rùa xanh ăn gì?;Cỏ biển;Đá;Cát;Nhựa;A;Rùa xanh ăn cỏ biển.;rua_xanh\r\n' +
      'đúng sai;thông hiểu;Mỗi ý đúng hay sai?;Ý 1;Ý 2;Ý 3;Ý 4;Đ,S,S,Đ;;\r\n' +
      'trả lời ngắn;vận dụng;Số cấp cứu?;;;;;115;Gọi 115.;\r\n';
    const r = importQuestionsCsv(text, { speciesIds: species });
    expect(r.errors).toEqual([]);
    expect(r.rows).toBe(3);
    expect(r.questions.map((q) => [q.type, q.level])).toEqual([
      ['mcq4', 'nhan_biet'],
      ['true_false_4', 'thong_hieu'],
      ['short_answer', 'van_dung'],
    ]);
    const [m, tf, sa] = r.questions;
    expect(m).toMatchObject({ speciesId: 'rua_xanh', options: ['Cỏ biển', 'Đá', 'Cát', 'Nhựa'], answer: 0, reviewed: false, origin: 'csv' });
    expect(tf).toMatchObject({ topic: 'giao_vien', answer: [true, false, false, true], explanation: '' });
    expect(sa).toMatchObject({ options: [], answer: ['115'] });
    for (const q of r.questions) {
      expect(q.id.startsWith('c_')).toBe(true);
      expect(validateQuestion(q, { custom: true, allowEmptyExplanation: true })).toEqual([]);
    }
    expect(gradeQuestion(sa, '115').correct).toBe(true);
  });
  it('báo lỗi đúng SỐ DÒNG TRONG FILE: dòng trống, ô xuống dòng trong ngoặc kép, CRLF', () => {
    const text = [
      H, // dòng 1
      'mcq4,nhan_biet,Câu đúng,a,b,c,d,B,,', // 2
      '', // 3 – dòng trống
      'mcq4,nhan_biet,"Câu có', // 4
      'xuống dòng",a,b,c,d,Z,,', // 5 – đáp án Z sai → báo dòng 4 (dòng bắt đầu)
      'true_false_4,thong_hieu,TF,a,b,c,d,Đ,S,,', // 6 – thiếu: "Đ,S" bị tách thành 2 cột → đáp án "Đ" sai
      'short_answer,van_dung,Ngắn,,,,,,,', // 7 – thiếu đáp án
      'abc,nhan_biet,Dạng sai,a,b,c,d,A,,', // 8
      'mcq4,kho,Mức sai,a,b,c,,A,,khong_co', // 9 – mức sai + thiếu D + loài không có
    ].join('\r\n');
    const r = importQuestionsCsv(text, { speciesIds: species });
    expect(r.questions).toHaveLength(1);
    const byLine = (l: number) => r.errors.filter((e) => e.line === l).map((e) => e.code);
    expect(byLine(4)).toEqual(['answer_mcq']);
    expect(byLine(6)).toEqual(['answer_tf']);
    expect(byLine(7)).toEqual(['answer_short']);
    expect(byLine(8)).toEqual(['type_invalid']);
    expect(byLine(9).sort()).toEqual(['level_invalid', 'option_missing', 'species_unknown'].sort());
    expect(r.errors.every((e) => [4, 6, 7, 8, 9].includes(e.line))).toBe(true);
    expect(r.rows).toBe(6);
  });
  it('độ dài vượt QUESTION_*_MAX → lỗi ở đúng dòng', () => {
    const text = toCsv([
      [...QUESTION_CSV_HEADER],
      ['mcq4', 'nhan_biet', 'x'.repeat(QUESTION_STEM_MAX + 1), 'a', 'b', 'c', 'd', 'A', '', ''],
      ['mcq4', 'nhan_biet', 'ok', 'a', 'b', 'c', 'đ'.repeat(QUESTION_OPTION_MAX + 1), 'A', '', ''],
    ]);
    const r = importQuestionsCsv(text);
    expect(r.errors).toEqual([
      { line: 2, code: 'stem_long', params: { max: QUESTION_STEM_MAX, n: QUESTION_STEM_MAX + 1 } },
      { line: 3, code: 'option_long', params: { max: QUESTION_OPTION_MAX, i: 4 } },
    ]);
  });
  it('thiếu cột bắt buộc → lỗi ở dòng tiêu đề (kể cả khi có dòng trống phía trên)', () => {
    const r = importQuestionsCsv('\n\ncau_hoi,A,B\nx,y,z');
    expect(r.errors).toEqual([{ line: 3, code: 'header_missing', params: { cols: 'dang, dap_an' } }]);
  });
  it('file rỗng, ngoặc kép không đóng, file không phải UTF-8', () => {
    expect(importQuestionsCsv('  \n\n').errors).toEqual([{ line: 1, code: 'empty_file' }]);
    const u = importQuestionsCsv(H + '\nmcq4,nhan_biet,"chưa đóng,a,b,c,d,A');
    expect(u.errors).toEqual([{ line: 2, code: 'unterminated' }]);
    expect(importQuestionsCsv(H + '\nmcq4,nhan_biet,C�u,a,b,c,d,A,,').errors[0]).toEqual({ line: 1, code: 'encoding' });
  });
  it('quá số câu còn được thêm → lỗi too_many từ dòng vượt', () => {
    const rows = [[...QUESTION_CSV_HEADER], ...Array.from({ length: 3 }, (_, i) => ['short_answer', 'nhan_biet', `Câu ${i}`, '', '', '', '', 'x', '', ''])];
    const r = importQuestionsCsv(toCsv(rows), { room: 2 });
    expect(r.questions).toHaveLength(2);
    expect(r.errors).toEqual([{ line: 4, code: 'too_many', params: { max: 2 } }]);
    expect(importQuestionsCsv(toCsv(rows), { room: 999 }).questions).toHaveLength(3);
    expect(QUIZ_MAX_CUSTOM).toBeGreaterThan(3);
  });
  it('id ổn định (cùng nội dung → cùng id), không trùng id đã có', () => {
    const text = toCsv([[...QUESTION_CSV_HEADER], ['short_answer', 'nhan_biet', 'Câu', '', '', '', '', 'x', '', ''], ['short_answer', 'nhan_biet', 'Câu', '', '', '', '', 'x', '', '']]);
    const a = importQuestionsCsv(text);
    const b = importQuestionsCsv(text);
    expect(a.questions.map((q) => q.id)).toEqual(b.questions.map((q) => q.id));
    expect(new Set(a.questions.map((q) => q.id)).size).toBe(2);
    const c = importQuestionsCsv(text, { existingIds: new Set(a.questions.map((q) => q.id)) });
    expect(c.questions.some((q) => a.questions.some((x) => x.id === q.id))).toBe(false);
    expect(csvQuestionId('abc', new Set())).toMatch(/^c_csv_[a-z0-9]+$/);
  });
  it('questionToCsvRow → nhập lại được đúng câu', () => {
    const r = importQuestionsCsv(H + '\ntrue_false_4,van_dung,Câu,a,b,c,d,ĐSĐS,giải thích,rua_xanh\nshort_answer,nhan_biet,N,,,,,x | y,,', { speciesIds: species });
    const back = importQuestionsCsv(toCsv([[...QUESTION_CSV_HEADER], ...r.questions.map(questionToCsvRow)]), { speciesIds: species });
    expect(back.errors).toEqual([]);
    expect(back.questions.map(({ id: _i, ...q }) => q)).toEqual(r.questions.map(({ id: _i, ...q }) => q));
  });
});
