/**
 * Chuẩn hóa chữ cho ngân hàng câu hỏi (luồng H). Hàm thuần, không DOM.
 *
 * Chấm câu trả lời ngắn (short_answer):
 *  - bỏ khác biệt hoa/thường, khoảng trắng thừa (đầu, cuối, nhiều dấu cách liền nhau), dấu câu ở cuối (. , ! ? ; :)
 *    và ngoặc kép bao quanh;
 *  - học sinh gõ CÓ dấu → so đúng từng dấu (gõ "cá ngừa" không được tính là "cá ngựa");
 *  - học sinh gõ KHÔNG dấu chút nào (bàn phím chưa bật bộ gõ) → so với đáp án đã bỏ dấu ("ca ngua den" = "Cá ngựa đen").
 *  Xem docs/luong/QUYET_DINH_H.md.
 */

/** Số ký tự Unicode (không phải số đơn vị UTF-16) – dùng cho mọi giới hạn độ dài QUESTION_*_MAX. */
export const charLen = (s: string): number => [...s].length;

/** Bỏ dấu tiếng Việt: NFD + bỏ dấu kết hợp, đ/Đ → d/D. */
export function stripDiacritics(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFC');
}

/** Chuỗi có dấu tiếng Việt (hoặc chữ đ) không. */
export function hasDiacritics(s: string): boolean {
  return /[̀-ͯ]/.test(s.normalize('NFD')) || /[đĐ]/.test(s);
}

/** Chuẩn hóa câu trả lời ngắn để so khớp. */
export function normalizeAnswer(s: unknown): string {
  if (typeof s !== 'string') return '';
  return s
    .normalize('NFC')
    .toLocaleLowerCase('vi')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["'“”‘’«»]+|["'“”‘’«»]+$/g, '')
    .replace(/[.,!?;:…]+$/u, '')
    .trim();
}

/** Câu trả lời ngắn có khớp một trong các đáp án được chấp nhận không (quy tắc ở đầu file). */
export function shortAnswerMatches(response: unknown, accepted: readonly string[]): boolean {
  const r = normalizeAnswer(response);
  if (!r) return false;
  const plain = !hasDiacritics(r);
  for (const a of accepted) {
    const n = normalizeAnswer(a);
    if (!n) continue;
    if (n === r) return true;
    if (plain && stripDiacritics(n) === r) return true;
  }
  return false;
}

/** "Khóa" để so tiêu đề cột CSV / giá trị gõ tay: bỏ dấu, chữ thường, khoảng trắng và gạch → "_". */
export function foldKey(s: string): string {
  return stripDiacritics(String(s ?? ''))
    .toLowerCase()
    .trim()
    .replace(/[\s\-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}
