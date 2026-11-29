/**
 * Bộ lọc biệt danh (mục 6.2) – LUỒNG G. Test: src/core/filter.test.ts.
 *
 * Thứ tự kiểm tra của checkNickname:
 *  1. cleanNickname: Unicode NFC, gộp mọi khoảng trắng thành 1 dấu cách, bỏ khoảng trắng hai đầu.
 *  2. độ dài NICKNAME_MIN–NICKNAME_MAX ký tự (đếm theo ký tự sau NFC, "Ố" = 1).
 *  3. ký tự cho phép: chữ cái Latin (có dấu tiếng Việt), số 0-9, dấu cách, . _ -  (đúng như nicknameOk() của
 *     firestore.rules) + phải có ít nhất 1 chữ/số; không nhận ký tự ngoài BMP (để độ dài ở rules – đếm UTF-16 – khớp).
 *  4. danh sách từ không phù hợp src/data/blocked-words.json (xem _ghiChu trong file), so khớp có chống lách:
 *     bỏ dấu, chữ toàn khổ (ｆｕｃｋ), số thay chữ (0→o 1→i 3→e 4→a 5→s 7→t), lặp chữ (fuuuck),
 *     chèn dấu cách/chấm/gạch giữa các chữ (f.u.c.k, đ m), + chuỗi từ 8 chữ số liền nhau trở lên (giống số điện thoại).
 *
 * Bộ lọc chạy ở CLIENT (giao diện luồng I + FirebaseBackend.joinClass). Rules chỉ kiểm độ dài + ký tự
 * (engine rules không đủ ngân sách để duyệt danh sách từ) → giáo viên vẫn là người giám sát cuối.
 * Không thể biết biệt danh có phải họ tên thật không → giao diện nhắc "đừng dùng tên thật".
 */
import blockedWords from '../data/blocked-words.json';
import { NICKNAME_MAX, NICKNAME_MIN } from './types';

export type NicknameReason = 'too_short' | 'too_long' | 'invalid_chars' | 'blocked';
export type NicknameCheck = { ok: true; nickname: string } | { ok: false; reason: NicknameReason };

/** số chữ số liền nhau (bỏ qua dấu cách/chấm/gạch) bị coi là số điện thoại / số định danh → 'blocked' */
export const NICKNAME_DIGIT_RUN_MAX = 7;

/** chữ Latin (gồm chữ tiếng Việt dựng sẵn sau NFC), số ASCII, dấu cách, . _ - — giống `[\p{Latin}0-9._-]` của rules */
const ALLOWED_RE = /^[\p{Script=Latin}0-9 ._-]+$/u;
const HAS_ALNUM_RE = /[\p{Script=Latin}0-9]/u;
const ASTRAL_RE = /[\u{10000}-\u{10FFFF}]/u;
const SEP_RE = /[ ._-]+/;
const DIGIT_RUN_RE = new RegExp(`[0-9]{${NICKNAME_DIGIT_RUN_MAX + 1},}`);
const LEET: Readonly<Record<string, string>> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't' };
const LEET_RE = /[013457]/g;
/** chữ Latin không tách được dấu bằng NFKD */
const EXTRA_FOLD: Readonly<Record<string, string>> = { đ: 'd', ð: 'd', ø: 'o', ł: 'l', ß: 'ss', æ: 'ae', œ: 'oe', ı: 'i', þ: 'th' };
const EXTRA_FOLD_RE = /[đðøłßæœıþ]/g;

/** Chuẩn hóa để HIỂN THỊ/LƯU: NFC, gộp khoảng trắng, bỏ khoảng trắng hai đầu. */
export function cleanNickname(raw: string): string {
  return String(raw ?? '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Chuẩn hóa để SO KHỚP: NFKD (chữ toàn khổ → thường), bỏ dấu (Đ→d), chữ thường, bỏ ký tự không phải a-z/0-9. */
export function foldForMatch(s: string): string {
  return String(s ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(EXTRA_FOLD_RE, (c) => EXTRA_FOLD[c] ?? c)
    .replace(/[^a-z0-9]/g, '');
}

const escapeRe = (c: string) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** "ass" → "a+s{2,}": mỗi cụm k chữ giống nhau phải xuất hiện ≥ k lần (bắt "asss", không bắt "as"). */
function runPattern(word: string): string {
  const chars = [...word];
  let out = '';
  for (let i = 0; i < chars.length;) {
    let j = i;
    while (j < chars.length && chars[j] === chars[i]) j++;
    const k = j - i;
    out += chars[i] === ' ' ? ' ' : escapeRe(chars[i]) + (k === 1 ? '+' : `{${k},}`);
    i = j;
  }
  return out;
}

/** khớp NGUYÊN TỪ / CỤM TỪ trên chuỗi các từ nối bằng 1 dấu cách */
const wholeWordRe = (words: readonly string[]): RegExp | null => (words.length ? new RegExp(`(?:^| )(?:${words.map(runPattern).join('|')})(?= |$)`, 'u') : null);

const WORDS_RE = wholeWordRe(blockedWords.words);
const ACCENTED_RE = wholeWordRe(blockedWords.accented.map((w) => w.normalize('NFC').toLowerCase()));
const EMBEDDED_RE = blockedWords.embedded.length ? new RegExp(blockedWords.embedded.map(runPattern).join('|'), 'u') : null;

const splitWords = (s: string) => s.split(SEP_RE).filter(Boolean);

/** gộp các từ 1 ký tự đứng liền nhau: ["f","u","c","k","cá"] → ["fuck","cá"] (chống "f.u.c.k", "đ m") */
function mergeSingles(words: readonly string[]): string[] {
  const out: string[] = [];
  let run = '';
  for (const w of words) {
    if ([...w].length === 1) {
      run += w;
      continue;
    }
    if (run) out.push(run);
    run = '';
    out.push(w);
  }
  if (run) out.push(run);
  return out;
}

const unLeet = (s: string) => s.replace(LEET_RE, (d) => LEET[d] ?? d);
/** chỉ đổi số → chữ trong từ có CẢ chữ lẫn số ("sh1t", "a55"); từ toàn số ("07", "2024") giữ nguyên */
const unLeetMixed = (w: string) => (/[a-z]/.test(w) && /[0-9]/.test(w) ? unLeet(w) : w);

/** true nếu chuỗi chứa từ trong blocked-words.json (có chống lách) hoặc chuỗi số dài kiểu số điện thoại. */
export function containsBlocked(text: string): boolean {
  const accented = splitWords(cleanNickname(text).toLowerCase());
  for (const v of [accented, mergeSingles(accented)]) if (ACCENTED_RE?.test(v.join(' '))) return true;

  const folded = accented.map(foldForMatch).filter(Boolean);
  const merged = mergeSingles(folded);
  for (const v of [folded, merged, folded.map(unLeetMixed), merged.map(unLeetMixed)]) if (WORDS_RE?.test(v.join(' '))) return true;

  const flat = foldForMatch(text);
  if (EMBEDDED_RE && (EMBEDDED_RE.test(flat) || EMBEDDED_RE.test(unLeet(flat)))) return true;
  return DIGIT_RUN_RE.test(flat);
}

/** Độ dài biệt danh tính theo ký tự Unicode sau NFC (giống rules: string.size() đếm ký tự). */
export const nicknameLengthOk = (s: string): boolean => {
  const n = [...s.normalize('NFC')].length;
  return n >= NICKNAME_MIN && n <= NICKNAME_MAX;
};

export function checkNickname(raw: string): NicknameCheck {
  const nickname = cleanNickname(raw);
  const len = [...nickname].length;
  if (len < NICKNAME_MIN) return { ok: false, reason: 'too_short' };
  if (len > NICKNAME_MAX) return { ok: false, reason: 'too_long' };
  if (!ALLOWED_RE.test(nickname) || ASTRAL_RE.test(nickname) || !HAS_ALNUM_RE.test(nickname)) return { ok: false, reason: 'invalid_chars' };
  if (containsBlocked(nickname)) return { ok: false, reason: 'blocked' };
  return { ok: true, nickname };
}
