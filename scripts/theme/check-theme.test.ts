import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateTheme } from '../../src/core/theme';
import { listThemes, loadThemeFiles, parseAchievementRules, parseRulesRegionIds, parseUpgradeIds } from './load';

const ROOT = process.cwd();
const errorsOf = (id: string) => validateTheme(loadThemeFiles(ROOT, id)).filter((i) => i.level === 'error');

describe('chủ đề có thật trong src/themes/', () => {
  it('có chủ đề mặc định bien-viet và chủ đề mẫu mau-chu-de', () => {
    expect(listThemes(ROOT)).toEqual(expect.arrayContaining(['bien-viet', 'mau-chu-de']));
  });
  it('bien-viet hợp lệ (không lỗi)', () => {
    expect(errorsOf('bien-viet')).toEqual([]);
  });
  it('mau-chu-de hợp lệ (không lỗi) – loài chỉ có JSON + SVG/PNG', () => {
    expect(errorsOf('mau-chu-de')).toEqual([]);
    const f = loadThemeFiles(ROOT, 'mau-chu-de');
    expect(f.artFiles).toEqual(['loai_mau_a.svg', 'loai_mau_b.svg', 'loai_mau_c.png']);
    expect(f.environmentDirs).toEqual([]);
  });
  it('mọi chủ đề trong src/themes/ hợp lệ', () => {
    for (const id of listThemes(ROOT)) expect(errorsOf(id), id).toEqual([]);
  });
});

describe('đọc thông tin engine cho kiểm tra chủ đề', () => {
  it('luật thành tựu (src/systems/Achievement.ts)', () => {
    const rules = parseAchievementRules(readFileSync(join(ROOT, 'src/systems/Achievement.ts'), 'utf8'));
    expect(rules.first_dive).toEqual({ species: [], regions: [] });
    expect(rules.anemone_friend.species).toEqual(['ca_khoang_co']);
    expect(rules.shadow_hunter.species).toEqual(['ca_mat_quy']);
    expect(rules.explorer_khoi_xa.regions).toEqual(['khoi_xa']);
    // mọi thành tựu của chủ đề mặc định đều có luật
    const ach = JSON.parse(readFileSync(join(ROOT, 'src/themes/bien-viet/achievements.json'), 'utf8')) as { id: string }[];
    for (const a of ach) expect(rules[a.id], a.id).toBeDefined();
  });
  it('id nâng cấp (src/config.ts) và C_REGION_IDS (firestore.rules)', () => {
    expect(parseUpgradeIds(readFileSync(join(ROOT, 'src/config.ts'), 'utf8'))).toEqual(expect.arrayContaining(['tank', 'lamp', 'sub']));
    expect(parseRulesRegionIds(readFileSync(join(ROOT, 'firestore.rules'), 'utf8'))).toEqual(['bac_bo', 'mien_trung', 'mien_nam', 'khoi_xa']);
    expect(parseRulesRegionIds('rules_version = "2";')).toBeUndefined();
  });
});
