/**
 * Khóa i18n ghép động của trang giáo viên / trình làm bài (test i18n chung chỉ bắt t('…') viết liền):
 * mã lỗi kiểm tra câu (teacher.err.*), lỗi nhập CSV (teacher.csvErr.*), mức độ, dạng, thẻ, mục tiêu, loại bài.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hasKey } from '../../core/i18n';
import { LEVELS, TYPES } from '../../core/quiz/model';

const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const codesOf = (text: string, re: RegExp) => [...new Set([...text.matchAll(re)].map((m) => m[1]))];

describe('khóa i18n ghép động của luồng H', () => {
  it('mọi mã lỗi của validateQuestion có teacher.err.* và teacher.csvErr.*', () => {
    const codes = codesOf(src('src/core/quiz/model.ts'), /add\('\w+', '(\w+)'/g);
    expect(codes.length).toBeGreaterThan(15);
    for (const c of codes) {
      expect(hasKey(`teacher.err.${c}`), `teacher.err.${c}`).toBe(true);
      expect(hasKey(`teacher.csvErr.${c}`), `teacher.csvErr.${c}`).toBe(true);
    }
  });
  it('mọi mã lỗi nhập CSV có teacher.csvErr.*', () => {
    const codes = codesOf(src('src/core/quiz/csvImport.ts'), /code: (?:type === 'mcq4' \? )?'(\w+)'(?: : '(?:\w+)')?/g);
    codes.push('answer_tf');
    expect(codes.length).toBeGreaterThan(8);
    for (const c of codes) expect(hasKey(`teacher.csvErr.${c}`), `teacher.csvErr.${c}`).toBe(true);
  });
  it('mức độ, dạng câu, thẻ, mục tiêu, loại bài', () => {
    for (const l of LEVELS) expect(hasKey(`teacher.level.${l}`), l).toBe(true);
    for (const x of TYPES) expect(hasKey(`teacher.type.${x}`), x).toBe(true);
    for (const x of ['classes', 'quiz', 'results', 'tools']) expect(hasKey(`teacher.tab.${x}`), x).toBe(true);
    for (const k of ['trash', 'green']) {
      expect(hasKey(`teacher.goal.${k}`), k).toBe(true);
      expect(hasKey(`teacher.goal.unit_${k}`), k).toBe(true);
    }
    for (const k of ['quiz', 'homework']) expect(hasKey(`teacher.results.kind_${k}`), k).toBe(true);
  });
});
