import { describe, expect, it } from 'vitest';
import { charLen, foldKey, hasDiacritics, normalizeAnswer, shortAnswerMatches, stripDiacritics } from './text';

describe('quiz/text', () => {
  it('stripDiacritics + hasDiacritics', () => {
    expect(stripDiacritics('Cá ngựa đen – Đuối')).toBe('Ca ngua den – Duoi');
    expect(hasDiacritics('ca ngua den')).toBe(false);
    expect(hasDiacritics('ca ngựa')).toBe(true);
    expect(hasDiacritics('đ')).toBe(true);
  });
  it('normalizeAnswer: hoa/thường, khoảng trắng thừa, dấu câu cuối, ngoặc kép', () => {
    expect(normalizeAnswer('  Rạn   SAN hô. ')).toBe('rạn san hô');
    expect(normalizeAnswer('“Thảm cỏ biển”')).toBe('thảm cỏ biển');
    expect(normalizeAnswer(42)).toBe('');
  });
  it('shortAnswerMatches: gõ có dấu phải đúng dấu; gõ không dấu được chấp nhận', () => {
    const acc = ['Cá ngựa đen', 'cá ngựa'];
    expect(shortAnswerMatches('cá ngựa đen', acc)).toBe(true);
    expect(shortAnswerMatches('  CÁ   NGỰA  ', acc)).toBe(true);
    expect(shortAnswerMatches('ca ngua den', acc)).toBe(true);
    expect(shortAnswerMatches('CA NGUA', acc)).toBe(true);
    expect(shortAnswerMatches('cá ngừa đen', acc)).toBe(false);
    expect(shortAnswerMatches('cá', acc)).toBe(false);
    expect(shortAnswerMatches('', acc)).toBe(false);
    expect(shortAnswerMatches(null, acc)).toBe(false);
  });
  it('Unicode tổ hợp (NFD) và dựng sẵn (NFC) so được với nhau', () => {
    expect(shortAnswerMatches('Rùa xanh'.normalize('NFD'), ['Rùa xanh'])).toBe(true);
  });
  it('charLen đếm ký tự Unicode; foldKey cho tên cột', () => {
    expect(charLen('🐢ab')).toBe(3);
    expect(foldKey(' Mức độ ')).toBe('muc_do');
    expect(foldKey('Đáp án')).toBe('dap_an');
    expect(foldKey('Câu hỏi')).toBe('cau_hoi');
  });
});
