import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { format, hasKey, t } from './i18n';

function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.ts$/.test(f) && !/\.test\.ts$/.test(f)) out.push(p);
  }
  return out;
}

describe('i18n', () => {
  it('thay tham số', () => {
    expect(format('{n}/{total} loài', { n: 3, total: 46 })).toBe('3/46 loài');
  });
  it('khóa thiếu trả về chính khóa', () => {
    expect(t('khong.co.khoa.nay')).toBe('khong.co.khoa.nay');
  });
  it('mọi khóa t("…") viết trong src đều có trong tiếng Việt', () => {
    const missing: string[] = [];
    for (const file of walk(join(process.cwd(), 'src'))) {
      if (/[\\/]core[\\/]i18n\.ts$/.test(file)) continue; // ví dụ trong chú thích
      const src = readFileSync(file, 'utf8');
      for (const m of src.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) if (!hasKey(m[1])) missing.push(`${file}: ${m[1]}`);
    }
    expect(missing).toEqual([]);
  });
});
