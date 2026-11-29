/**
 * firestore.rules và src/core/types.ts (+ src/services/firebase-limits.ts) phải dùng CÙNG các số giới hạn.
 * Đọc file rules bằng regex – chạy trong `npm test` (không cần emulator). Test luật thật: tests/rules/ (npm run test:rules).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as T from '../core/types';
import * as L from './firebase-limits';
import { THEME_REGION_IDS } from '../theme';

const RULES = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');
const TYPES_SRC = readFileSync(new URL('../core/types.ts', import.meta.url), 'utf8');

/** bỏ chú thích // … (không đụng '//' nằm trong chuỗi – rules không có) */
const code = RULES.split('\n')
  .map((l) => l.replace(/\/\/.*$/, ''))
  .join('\n')
  .replace(/\/\*\*[\s\S]*?\*\//g, '');

function ruleConstants(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const m of code.matchAll(/function (C_[A-Z_]+)\(\)\s*\{\s*return\s+([^;]+);\s*\}/g)) {
    out[m[1]] = JSON.parse(m[2].trim().replace(/'/g, '"'));
  }
  return out;
}

/** các giá trị của một kiểu union chuỗi/số trong types.ts, ví dụ `export type RegionId = 'a' | 'b';` */
function unionOf(name: string): unknown[] {
  const m = TYPES_SRC.match(new RegExp(`export type ${name} = ([^;]+);`));
  if (!m) throw new Error('không thấy kiểu ' + name);
  return m[1].split('|').map((s) => JSON.parse(s.trim().replace(/'/g, '"')));
}

const EXPECTED: Record<string, unknown> = {
  C_JOIN_CODE_LEN: T.JOIN_CODE_LEN,
  C_JOIN_CODE_ALPHABET: T.JOIN_CODE_ALPHABET,
  C_CLASS_ID_MIN_LEN: T.CLASS_ID_MIN_LEN,
  C_NICKNAME_MIN: T.NICKNAME_MIN,
  C_NICKNAME_MAX: T.NICKNAME_MAX,
  C_CLASS_NAME_MIN: T.CLASS_NAME_MIN,
  C_CLASS_NAME_MAX: T.CLASS_NAME_MAX,
  C_MAX_GREEN_PER_SYNC: T.MAX_GREEN_PER_SYNC,
  C_MAX_TRASH_PER_SYNC: T.MAX_TRASH_PER_SYNC,
  C_CLASS_GOAL_MAX: T.CLASS_GOAL_MAX,
  C_QUIZ_TITLE_MAX: T.QUIZ_TITLE_MAX,
  C_QUIZ_MAX_QUESTIONS: T.QUIZ_MAX_QUESTIONS,
  C_QUIZ_MAX_CUSTOM: T.QUIZ_MAX_CUSTOM,
  C_SPECIES_MAX: T.SPECIES_MAX,
  C_RESULT_DURATION_MAX: T.RESULT_DURATION_MAX,
  C_CHEER_IDS: [...T.CHEER_IDS],
  // vùng thuộc chủ đề (theme.json): đổi chủ đề → sửa C_REGION_IDS trong firestore.rules cho khớp
  C_REGION_IDS: [...THEME_REGION_IDS],
  C_TIERS: unionOf('Tier'),
  C_QUESTION_LEVELS: unionOf('QuestionLevel'),
  C_QUESTION_TYPES: unionOf('QuestionType'),
  C_ID_MAX: L.ID_MAX,
  C_STARS_PER_SPECIES: L.STARS_PER_SPECIES,
  C_QUIZ_MINUTES_MAX: L.QUIZ_MINUTES_MAX,
  C_LEADERBOARD_MAX: L.LEADERBOARD_MAX,
};

describe('firestore.rules dùng đúng hằng số của types.ts', () => {
  const C = ruleConstants();
  it('mọi hằng số C_* trong rules khớp types.ts / firebase-limits.ts', () => {
    expect(Object.keys(C).sort()).toEqual(Object.keys(EXPECTED).sort());
    for (const [k, v] of Object.entries(EXPECTED)) expect(C[k], k).toEqual(v);
  });
  it('ngoài các hàm C_* không có số trần (trừ 0 và 1)', () => {
    const body = code
      .replace(/function C_[A-Z_]+\(\)\s*\{[^}]*\}/g, '')
      .replace(/'(?:[^'\\]|\\.)*'/g, "''") // bỏ chuỗi (regex có \x00-\x1f)
      .replace(/rules_version = ''/, '');
    const nums = [...body.matchAll(/(?<![A-Za-z_$])\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
    expect(nums.filter((n) => n !== 0 && n !== 1)).toEqual([]);
  });
  it('cheerStep liệt kê đúng CHEER_IDS', () => {
    const ids = [...code.matchAll(/cheerStep\(n, o, '([a-z_]+)'\)/g)].map((m) => m[1]);
    expect(ids).toEqual([...T.CHEER_IDS]);
  });
  it('biểu thức chính quy id/mã trong rules giống client', () => {
    // idRe() của rules tạo từ C_ID_MAX → so với ID_RE của client
    expect(code).toContain("'[A-Za-z0-9_-]{1,' + string(C_ID_MAX()) + '}'");
    expect(L.ID_RE.source).toBe(`^[A-Za-z0-9_-]{1,${L.ID_MAX}}$`);
    expect(code).toContain("'[' + C_JOIN_CODE_ALPHABET() + ']{' + string(C_JOIN_CODE_LEN()) + '}'");
    expect(code).toContain("[^,\\\\s\\\\x00-\\\\x1f]{1,' + string(C_ID_MAX())");
    expect(L.QID_RE.test('q.loai_1:nb')).toBe(true);
    expect(L.QID_RE.test('q a')).toBe(false);
  });
  it('rules mặc định chặn hết và không có luật nào "allow … if true" ngoài đọc bảng xếp hạng', () => {
    expect(code).toMatch(/match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
    const allowTrue = [...code.matchAll(/allow ([a-z, ]+): if true;/g)].map((m) => m[1]);
    expect(allowTrue).toEqual(['get']); // publicClasses get (list có giới hạn limit)
  });
});
