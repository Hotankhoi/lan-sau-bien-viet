/**
 * Kiểm tra toàn vẹn ảnh thật đã đưa vào game (mục 5.9):
 *  - mọi file trong public/species/ có mục trong src/themes/bien-viet/image-credits.json và ngược lại;
 *  - tổng dung lượng ảnh lớn < 10 MB, mỗi ảnh nhỏ (thumb) < 30 KB;
 *  - mọi mục ghi nguồn đủ trường, licenseCode thuộc tập cho phép, đúng loài có trong species.json, tên loài ở bậc loài.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import credits from '../../src/themes/bien-viet/image-credits.json';
import species from '../../src/themes/bien-viet/species.json';
import { isSpeciesLevelName } from '../../src/core/sciName';
import type { ImageCredit } from '../../src/core/types';
import { ALLOWED_CODES, creditProblems } from './lib';

const DIR = join(process.cwd(), 'public', 'species');
const list = credits as ImageCredit[];
const files = existsSync(DIR) ? readdirSync(DIR).filter((f) => !f.startsWith('.')) : [];

describe('ảnh thật: public/species ↔ image-credits.json', () => {
  it('mọi file trong public/species/ đều có mục ghi nguồn', () => {
    const expected = new Set(list.flatMap((c) => [c.file, c.thumb]).map((p) => p.replace(/^species\//, '')));
    expect(files.filter((f) => !expected.has(f))).toEqual([]);
  });
  it('mọi mục ghi nguồn đều có file ảnh lớn + ảnh nhỏ', () => {
    const missing = list.flatMap((c) => [c.file, c.thumb]).filter((p) => !existsSync(join(process.cwd(), 'public', p)));
    expect(missing).toEqual([]);
  });
  it('chỉ có ảnh .webp', () => {
    expect(files.filter((f) => !/\.webp$/.test(f))).toEqual([]);
  });
  it('tổng dung lượng ảnh lớn < 10 MB, mỗi ảnh nhỏ < 30 KB', () => {
    const big = list.reduce((s, c) => s + statSync(join(process.cwd(), 'public', c.file)).size, 0);
    expect(big).toBeLessThan(10 * 1024 * 1024);
    for (const c of list) expect(statSync(join(process.cwd(), 'public', c.thumb)).size, c.thumb).toBeLessThan(30_000);
  });
});

describe('ảnh thật: nội dung image-credits.json', () => {
  it('mỗi mục đủ trường, giấy phép thuộc tập cho phép', () => {
    for (const c of list) {
      expect(creditProblems(c), c.speciesId).toEqual([]);
      expect(ALLOWED_CODES).toContain(c.licenseCode);
      expect(c.changes).toBe('Đã thu nhỏ và chuyển sang WebP');
      expect(c.author, `${c.speciesId}: không hiện email trong dòng tác giả`).not.toMatch(/@/);
      expect(c.sourceUrl).toMatch(/^https:\/\/(www\.inaturalist\.org\/photos\/\d+|commons\.wikimedia\.org\/wiki\/File:)/);
    }
  });
  it('mỗi loài tối đa một mục, đúng loài có thật, tên khoa học ở bậc loài', () => {
    const ids = list.map((c) => c.speciesId);
    expect(new Set(ids).size).toBe(ids.length);
    const byId = new Map(species.map((s) => [s.id, s]));
    for (const c of list) {
      const sp = byId.get(c.speciesId);
      expect(sp, c.speciesId).toBeTruthy();
      expect(isSpeciesLevelName(sp!.nameSci), `${c.speciesId}: ${sp!.nameSci}`).toBe(true);
    }
  });
  it('không có ảnh nào cho 4 loài chưa xác định tới bậc loài', () => {
    for (const id of ['bach_tuoc_dom_xanh', 'sua_hop', 'ca_den_long', 'ca_riu_bien']) expect(list.some((c) => c.speciesId === id)).toBe(false);
  });
});
