import { describe, expect, it } from 'vitest';
import blockedWords from '../data/blocked-words.json';
import speciesJson from '../data/species.json';
import { checkNickname, cleanNickname, containsBlocked, foldForMatch, NICKNAME_DIGIT_RUN_MAX } from './filter';
import { NICKNAME_MAX, NICKNAME_MIN } from './types';

const SPECIES = speciesJson as unknown as { id: string; nameVi: string; nameEn: string; nameSci: string }[];
const reason = (s: string) => {
  const r = checkNickname(s);
  return r.ok ? 'ok' : r.reason;
};
/** bản JS của nicknameOk() trong firestore.rules (độ dài đếm UTF-16 như string.size() của rules) */
const rulesAccept = (n: string) => n.length >= NICKNAME_MIN && n.length <= NICKNAME_MAX && /^[\p{Script=Latin}0-9._-]+( [\p{Script=Latin}0-9._-]+)*$/u.test(n);

/** biệt danh bình thường – KHÔNG được chặn nhầm (nhiều từ khi bỏ dấu trùng với từ tục ở dạng có dấu khác) */
const GOOD = [
  'Cá Heo 07',
  'Rùa Xanh',
  'Ốc Anh Vũ',
  'Cún Tí',
  'Cá Đèn Lồng',
  'Lộn Xộn',
  'Hoa Dâm Bụt',
  'Con Cá Cờ',
  'Hải sâm vú',
  'Black teatfish',
  'Điểm Cao',
  'Phở Bò',
  'Buổi Sáng',
  'Các Bạn',
  'Đeo Kính',
  'Đèo Cả',
  'Hiệp Sĩ',
  'Chim Cút',
  'Ngư Dân',
  'Cá Ngủ',
  'Con Lợn',
  'Lon Bia',
  'Đàn Cá',
  'Đài Loan',
  'Đi Học',
  'Phúc Khang',
  'Đức Anh',
  'Hạt Óc Chó',
  'Xoạc Chân',
  'Ô Ăn Quan',
  'Sá Sùng',
  'Cá Mập 2024',
  'Nhóm 3 Lớp 6A',
  'Heo_Con-01',
  'Mr.Bean',
  'Moby Dick',
  'Scunthorpe',
  'Classic',
  'Essex',
  'Therapist',
  'Analyst',
  'Cassie',
  'Sushi',
  'Peacock',
  'Cocktail',
  'Grape',
  'Assassin',
  'Siganus',
  'Cucumber',
  'Bé Đề',
  'Đậm Màu',
  'Cá 0912',
  'Lớp 10A1 Tổ 2',
  'ab',
  // gõ không dấu (máy chưa có bộ gõ tiếng Việt)
  'Ca Ngu Vay Vang',
  'Bao Ngu',
  'Ngu Dan',
  'Ca Heo Con',
  'Oc Anh Vu',
  'Lon Xon',
  'Cun Ti',
  'Diem Cao',
  'Buoi Sang',
  'Cac Ban',
];
/** biệt danh không phù hợp – kể cả các kiểu lách */
const BAD = [
  'fuck',
  'FUCK',
  'Fuck You',
  'f.u.c.k',
  'f u c k',
  'F-U-C-K',
  'fuuuuck',
  'fu_ck',
  'fu.ck you',
  'Ｆｕｃｋ',
  'Cá Heo Fuck',
  'CaHeoFuck',
  'sh1t',
  '5hit',
  'b1tch',
  'a55',
  'A s s',
  'p0rn',
  'S3xy',
  'sexy cá',
  'b00bs',
  'xxx',
  'pussycat',
  'dickhead',
  'Cá Mập Asshole',
  'Nazi',
  'Hitler',
  'kys',
  'dm',
  'Đ.M',
  'đ m',
  'đmm',
  'DMM cá',
  'dm cá heo',
  'vcl',
  'v.c.l',
  'VKL',
  'ditme',
  'Địt Mẹ',
  'đ.ị.t',
  'clm',
  'cc',
  'loz',
  'L0n',
  'lồn',
  'LỒN',
  'Lồnnn',
  'Vãi Lồn',
  'Cặc',
  'cặcccc',
  'Con Cặc',
  'Đéo',
  'Đụ Má',
  'đ ụ m á',
  'duma',
  'Buồi',
  'Điếm',
  'Phò',
  'Cứt',
  'Mẹ Mày',
  'Thằng Chó',
  'Chó Đẻ',
  'Khốn Nạn',
  'khon nan',
  'Đồ Ngu',
  'Thằng Ngu',
  'Đần',
  'Súc Vật',
  'Bê Đê',
  'Bú Cu',
  'Phắc',
  '0912345678',
  'Cá 0912 345 678',
  '12.34.56.78',
  'Heo 12345678',
];

describe('cleanNickname + foldForMatch', () => {
  it('NFC + gộp khoảng trắng + bỏ hai đầu', () => {
    expect(cleanNickname('  Ca\u0301   Heo\t07 \u00a0')).toBe('Cá Heo 07');
    expect(cleanNickname('O\u0302\u0301c')).toBe('Ốc');
    expect(cleanNickname(undefined as unknown as string)).toBe('');
  });
  it('bỏ dấu, Đ→d, chữ toàn khổ → thường, bỏ ký tự khác a-z0-9', () => {
    expect(foldForMatch('Đồi Mồi')).toBe('doimoi');
    expect(foldForMatch('Cá Heo 07')).toBe('caheo07');
    expect(foldForMatch('Ｆｕｃｋ')).toBe('fuck');
    expect(foldForMatch('Ốc anh vũ!')).toBe('ocanhvu');
    expect(foldForMatch('Øre Łódź')).toBe('orelodz');
  });
});

describe('checkNickname: độ dài + ký tự (giống nicknameOk() của firestore.rules)', () => {
  it('độ dài đếm theo ký tự sau NFC', () => {
    expect(reason('A')).toBe('too_short');
    expect(reason('  a  ')).toBe('too_short');
    expect(reason('ab')).toBe('ok');
    expect(reason('Cá'.repeat(NICKNAME_MAX / 2))).toBe('ok');
    expect(reason('Cá'.repeat(NICKNAME_MAX / 2) + 'x')).toBe('too_long');
    expect(reason('Ố'.repeat(NICKNAME_MAX))).toBe('ok');
    // dạng tách dấu (NFD) dài 3 lần nhưng sau NFC vẫn 20 ký tự
    expect(reason('O\u0302\u0301'.repeat(NICKNAME_MAX))).toBe('ok');
    expect(checkNickname('  Rùa   Xanh ')).toEqual({ ok: true, nickname: 'Rùa Xanh' });
  });
  it('ký tự lạ → invalid_chars', () => {
    for (const s of ['Cá🐟', 'Cá<b>', 'Cá@Heo', 'Cá Heo!', 'Привет', '小鱼小鱼', 'Cá\u200bHeo', '...', '-_-', 'Rùa/Xanh', 'q\u0300q', 'Cá\u0661\u0662', '𝐀𝐁𝐂']) expect(reason(s), s).toBe('invalid_chars');
  });
  it('mọi biệt danh được nhận đều qua được nicknameOk() của rules', () => {
    for (const s of GOOD) {
      const r = checkNickname(s);
      expect(r.ok, s).toBe(true);
      if (r.ok) expect(rulesAccept(r.nickname), s).toBe(true);
    }
  });
});

describe('checkNickname: danh sách từ không phù hợp', () => {
  it('biệt danh bình thường không bị chặn nhầm (kể cả "Cá Heo 07", "Rùa Xanh", "Ốc Anh Vũ")', () => {
    for (const s of GOOD) expect(reason(s), s).toBe('ok');
  });
  it('tên 46 loài (tiếng Việt, tiếng Anh, tên khoa học) không bị chặn nhầm', () => {
    expect(SPECIES.length).toBe(46);
    const unaccented = (s: string) => s.split(' ').map(foldForMatch).join(' ');
    for (const sp of SPECIES) for (const n of [sp.nameVi, unaccented(sp.nameVi), sp.nameEn, sp.nameSci, sp.id]) expect(containsBlocked(n), n).toBe(false);
    // tên loài nào hợp lệ làm biệt danh thì được nhận
    for (const sp of SPECIES) if (sp.nameVi.length <= NICKNAME_MAX && !/[()]/.test(sp.nameVi)) expect(reason(sp.nameVi), sp.nameVi).toBe('ok');
  });
  it('từ tục / xúc phạm + các kiểu lách (bỏ dấu, số thay chữ, lặp chữ, chèn dấu chấm/cách) → blocked', () => {
    for (const s of BAD) expect(reason(s), s).toBe('blocked');
  });
  it(`chuỗi ≥ ${NICKNAME_DIGIT_RUN_MAX + 1} chữ số liền nhau (giống số điện thoại) → blocked; ít hơn thì nhận`, () => {
    expect(reason('Cá ' + '1'.repeat(NICKNAME_DIGIT_RUN_MAX))).toBe('ok');
    expect(reason('Cá ' + '1'.repeat(NICKNAME_DIGIT_RUN_MAX + 1))).toBe('blocked');
  });
  it('mọi mục trong blocked-words.json tự bị chặn', () => {
    for (const w of [...blockedWords.words, ...blockedWords.accented, ...blockedWords.embedded]) expect(containsBlocked(w), w).toBe(true);
  });
});

describe('blocked-words.json đúng quy ước', () => {
  const dup = (l: string[]) => l.filter((w, i) => l.indexOf(w) !== i);
  it('words: chữ thường không dấu (a-z, 0-9), cụm từ cách 1 dấu cách', () => {
    for (const w of blockedWords.words) expect(w, w).toMatch(/^[a-z0-9]+( [a-z0-9]+)*$/);
    expect(dup(blockedWords.words)).toEqual([]);
  });
  it('accented: chữ thường NFC; dạng bỏ dấu chưa có trong words (nếu có thì mục accented thừa)', () => {
    for (const w of blockedWords.accented) {
      expect(w, w).toBe(w.normalize('NFC').toLowerCase());
      expect(w, w).toMatch(/^\p{Script=Latin}+( \p{Script=Latin}+)*$/u);
      expect(blockedWords.words.includes(w.split(' ').map(foldForMatch).join(' ')), w).toBe(false);
    }
    expect(dup(blockedWords.accented)).toEqual([]);
  });
  it('embedded: chỉ a-z, ≥ 3 chữ', () => {
    for (const w of blockedWords.embedded) expect(w, w).toMatch(/^[a-z]{3,}$/);
    expect(dup(blockedWords.embedded)).toEqual([]);
  });
});
