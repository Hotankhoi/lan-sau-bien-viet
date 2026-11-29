/**
 * Đọc một thư mục chủ đề src/themes/<id>/ (và vài thông tin của engine) bằng Node → ThemeFiles cho validateTheme()
 * (src/core/theme.ts). Không dùng bí danh @theme nên kiểm tra được MỌI chủ đề, không chỉ chủ đề mặc định.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { THEME_JSON_FILES, type Lang, type ThemeFiles } from '../../src/core/theme';

const readJson = (p: string): unknown => JSON.parse(readFileSync(p, 'utf8').replace(/^﻿/, ''));
const list = (dir: string, dirs = false): string[] => (existsSync(dir) ? readdirSync(dir).filter((n) => statSync(join(dir, n)).isDirectory() === dirs) : []);

/** Các chủ đề có trong src/themes/. */
export function listThemes(root: string): string[] {
  return list(join(root, 'src', 'themes'), true).sort();
}

/** Mảng chữ i18n: thư mục chứa <mảng>.json → { mảng: nội dung } */
function readI18nDir(dir: string): Record<string, unknown> | undefined {
  if (!existsSync(dir)) return undefined;
  const out: Record<string, unknown> = {};
  for (const f of list(dir)) if (f.endsWith('.json')) out[f.slice(0, -5)] = readJson(join(dir, f));
  return out;
}

/**
 * Luật thành tựu của engine: đọc bảng CHECKS trong src/systems/Achievement.ts → id → loài / vùng mà luật nhắc tới
 * (has(d, '<loài>'), scanned.includes('<loài>'), regionDone(d, '<vùng>')).
 */
export function parseAchievementRules(src: string): Record<string, { species: string[]; regions: string[] }> {
  const start = src.indexOf('const CHECKS');
  if (start < 0) return {};
  const body = src.slice(start, src.indexOf('\n};', start));
  const out: Record<string, { species: string[]; regions: string[] }> = {};
  const heads = [...body.matchAll(/\n\s{2}(\w+):\s*\(d\)\s*=>/g)];
  heads.forEach((m, i) => {
    const text = body.slice(m.index!, heads[i + 1]?.index ?? body.length);
    out[m[1]] = {
      species: [...text.matchAll(/(?:has\(d,\s*|includes\()'([a-z0-9_]+)'\)/g)].map((x) => x[1]),
      regions: [...text.matchAll(/regionDone\(d,\s*'([a-z0-9_]+)'\)/g)].map((x) => x[1]),
    };
  });
  return out;
}

/** id nâng cấp trong bảng UPGRADES của src/config.ts */
export function parseUpgradeIds(src: string): string[] {
  const start = src.indexOf('export const UPGRADES');
  if (start < 0) return [];
  const body = src.slice(start, src.indexOf('\n];', start));
  // dạng cũ { id: 'tank', … } hoặc dạng của luồng K: gear('tank', '🫧', […])
  return [...body.matchAll(/(?:\bid:\s*|\bgear\(\s*)'([a-z0-9_]+)'/g)].map((m) => m[1]);
}

/** C_REGION_IDS trong firestore.rules */
export function parseRulesRegionIds(src: string): string[] | undefined {
  const m = src.match(/function\s+C_REGION_IDS\(\)\s*\{\s*return\s*\[([^\]]*)\]/);
  return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : undefined;
}

/** Đọc toàn bộ chủ đề <id> (root = thư mục gốc repo). */
export function loadThemeFiles(root: string, id: string): ThemeFiles {
  const dir = join(root, 'src', 'themes', id);
  const json: ThemeFiles['json'] = {};
  const jsonErrors: Record<string, string> = {};
  for (const f of THEME_JSON_FILES) {
    const p = join(dir, f);
    if (!existsSync(p)) continue;
    try {
      json[f] = readJson(p);
    } catch (e) {
      jsonErrors[f] = (e as Error).message;
    }
  }
  const artDir = join(dir, 'art');
  const artFiles = list(artDir).sort();
  const svgText: Record<string, string> = {};
  const images: Record<string, { head: Uint8Array; bytes: number }> = {};
  for (const name of artFiles) {
    const p = join(artDir, name);
    if (/\.svg$/i.test(name)) svgText[name] = readFileSync(p, 'utf8');
    else if (/\.(png|webp)$/i.test(name)) {
      const buf = readFileSync(p);
      images[name] = { head: new Uint8Array(buf.subarray(0, 64)), bytes: buf.length };
    }
  }
  const i18n: ThemeFiles['i18n'] = {};
  for (const lang of ['vi', 'en'] as Lang[]) {
    try {
      const d = readI18nDir(join(dir, 'i18n', lang));
      if (d) i18n[lang] = d;
    } catch (e) {
      jsonErrors[`i18n/${lang}/`] = (e as Error).message;
    }
  }
  const read = (p: string) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : '');
  const achievements = read('src/systems/Achievement.ts');
  const config = read('src/config.ts');
  const rules = read('firestore.rules');
  return {
    dirId: id,
    json,
    jsonErrors,
    artFiles,
    svgText,
    images,
    environmentDirs: list(join(dir, 'environment'), true).sort(),
    i18n,
    engineI18n: readI18nDir(join(root, 'src', 'data', 'i18n', 'vi')),
    publicExists: (p) => existsSync(join(root, 'public', p)),
    achievementRules: achievements ? parseAchievementRules(achievements) : undefined,
    upgradeIds: config ? parseUpgradeIds(config) : undefined,
    rulesRegionIds: rules ? parseRulesRegionIds(rules) : undefined,
    story: readStory(dir, jsonErrors),
  };
}

/** Cốt truyện + sự kiện (tùy chọn): story/chapters/*.json, story/characters.json, events.json. Không có file nào → undefined. */
function readStory(dir: string, jsonErrors: Record<string, string>): ThemeFiles['story'] {
  const tryRead = (rel: string): unknown => {
    const p = join(dir, rel);
    if (!existsSync(p)) return undefined;
    try {
      return readJson(p);
    } catch (e) {
      jsonErrors[rel] = (e as Error).message;
      return undefined;
    }
  };
  const chapters: Record<string, unknown> = {};
  for (const f of list(join(dir, 'story', 'chapters')).sort())
    if (f.endsWith('.json')) {
      const v = tryRead(`story/chapters/${f}`);
      if (v !== undefined) chapters[f] = v;
    }
  const characters = tryRead('story/characters.json');
  const events = tryRead('events.json');
  if (!Object.keys(chapters).length && characters === undefined && events === undefined) return undefined;
  return { chapters, characters, events };
}
