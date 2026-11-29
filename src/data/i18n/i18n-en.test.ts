/**
 * Bản dịch tiếng Anh (giai đoạn 3, luồng M – TR5): kiểm tra độ phủ và tính nhất quán của
 * - chuỗi giao diện src/data/i18n/en/<mảng>.json so với src/data/i18n/vi/<mảng>.json (CHỈ các mảng đã có trước giai đoạn 3 –
 *   mảng mới của luồng khác tự kiểm tra trong test của họ);
 * - nội dung chủ đề src/themes/bien-viet/i18n/en/{theme,species,ecosystems,achievements}.json so với dữ liệu gốc.
 * Bản dịch nội dung khoa học chưa được người duyệt: xem docs/BAN_DICH_CAN_DUYET.md.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setLang, t, tObj } from '../../core/i18n';
import { localizeList, type Ecosystem, type Species } from '../types';
import speciesJson from '@theme/species.json';
import ecosystemsJson from '@theme/ecosystems.json';
import achievementsJson from '@theme/achievements.json';

/** Mảng (namespace) giao diện do luồng M dịch – khai báo cứng, không quét thư mục. */
const UI_NAMESPACES = ['about', 'backend', 'class', 'common', 'compare', 'controls', 'journal', 'lesson', 'pages', 'progress', 'settings', 'teacher', 'title', 'trust'] as const;

/** Tên riêng được giữ nguyên tiếng Việt có dấu trong bản tiếng Anh (địa danh, tên game). */
const ALLOWED_VI_NAMES = ['Lặn Sâu', 'LẶN SÂU', 'Hạ Long', 'Côn Đảo', 'Phú Quốc', 'Hoàng Sa', 'Trường Sa', 'Quan Lạn', 'Vân Đồn', 'Quảng Ninh', 'Bạch Long Vĩ', 'Cô Tô', 'Kiên Giang', 'Sách Đỏ Việt Nam', 'Hải Âu'];

/** Chữ cái có dấu đặc trưng của tiếng Việt (kể cả đ/Đ). */
const VI_LETTER = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;

const ROOT = process.cwd();
const THEME_DIR = join(ROOT, 'src/themes/bien-viet');
type Json = Record<string, unknown>;
const readJson = (path: string) => JSON.parse(readFileSync(join(ROOT, path), 'utf8')) as Json;

/** "a.b.c" → chuỗi (bỏ qua giá trị không phải chuỗi, ví dụ "_reviewed": false). */
function flatten(obj: unknown, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  if (typeof obj === 'string') out[prefix] = obj;
  else if (obj && typeof obj === 'object') for (const [k, v] of Object.entries(obj as Json)) flatten(v, prefix ? `${prefix}.${k}` : k, out);
  return out;
}

const paramsOf = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const emojiOf = (s: string) => [...s.matchAll(/\p{Extended_Pictographic}/gu)].map((m) => m[0]).sort();
/** các số (dãy chữ số) – bản dịch không được thêm/bớt/đổi số liệu */
const numbersOf = (s: string) => (s.match(/\d+/g) ?? []).sort();
const stripAllowed = (s: string) => ALLOWED_VI_NAMES.reduce((acc, name) => acc.split(name).join(''), s);
const viLeftovers = (s: string) => [...new Set(stripAllowed(s).match(new RegExp(VI_LETTER.source, 'gi')) ?? [])];

/** So từng cặp chuỗi vi/en: không rỗng, cùng tham số, cùng emoji, cùng số liệu, khoảng trắng đầu/cuối, không còn chữ tiếng Việt. */
function pairProblems(where: string, vi: string, en: string): string[] {
  const out: string[] = [];
  if (!en.trim()) out.push(`${where}: chuỗi rỗng`);
  if (paramsOf(vi).join() !== paramsOf(en).join()) out.push(`${where}: tham số khác nhau (vi ${paramsOf(vi)} / en ${paramsOf(en)})`);
  if (emojiOf(vi).join() !== emojiOf(en).join()) out.push(`${where}: emoji khác nhau (vi ${emojiOf(vi).join('')} / en ${emojiOf(en).join('')})`);
  if (numbersOf(vi).join() !== numbersOf(en).join()) out.push(`${where}: số liệu khác nhau (vi ${numbersOf(vi)} / en ${numbersOf(en)})`);
  if (/^\s/.test(vi) !== /^\s/.test(en) || /\s$/.test(vi) !== /\s$/.test(en)) out.push(`${where}: khoảng trắng đầu/cuối khác bản tiếng Việt`);
  const left = viLeftovers(en);
  if (left.length) out.push(`${where}: còn chữ tiếng Việt (${left.join('')}) – "${en}"`);
  return out;
}

afterEach(() => setLang('vi'));

describe('tiếng Anh – chuỗi giao diện (mảng đã có)', () => {
  for (const ns of UI_NAMESPACES) {
    describe(ns, () => {
      const vi = flatten(readJson(`src/data/i18n/vi/${ns}.json`));
      const en = flatten(readJson(`src/data/i18n/en/${ns}.json`));

      it('có đủ mọi khóa của bản tiếng Việt, không thừa khóa', () => {
        expect(Object.keys(en).filter((k) => !(k in vi))).toEqual([]);
        expect(Object.keys(vi).filter((k) => !(k in en))).toEqual([]);
        expect(Object.keys(en).length).toBeGreaterThan(0);
      });

      it('chỉ có chuỗi (không có mảng/số/khóa lồng sai chỗ)', () => {
        const bad: string[] = [];
        const walk = (v: unknown, path: string) => {
          if (typeof v === 'string') return;
          if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, c] of Object.entries(v as Json)) walk(c, path ? `${path}.${k}` : k);
          else bad.push(path);
        };
        walk(readJson(`src/data/i18n/en/${ns}.json`), '');
        expect(bad).toEqual([]);
      });

      it('mỗi chuỗi: không rỗng, cùng tham số {x}, emoji, số liệu; không còn chữ tiếng Việt (trừ tên riêng cho phép)', () => {
        const problems = Object.keys(vi)
          .filter((k) => k in en)
          .flatMap((k) => pairProblems(`${ns}.${k}`, vi[k], en[k]));
        expect(problems).toEqual([]);
      });
    });
  }

  it('i18n nạp được bản tiếng Anh và dùng nó khi ngôn ngữ là en', () => {
    setLang('en');
    expect(t('common.close')).toBe('Close');
    expect(t('common.greenPoints')).toBe('Green Points');
    expect(t('title.foot.species', { n: 3, total: 46 })).toBe('📖 3/46 species recorded');
    setLang('vi');
    expect(t('common.close')).toBe('Đóng');
  });

  it('thuật ngữ thống nhất ở các chỗ chính', () => {
    setLang('en');
    expect(t('journal.title')).toContain('Field Journal');
    expect(t('common.researchPoints')).toBe('Research Points');
    expect(t('controls.card.redBook')).toBe('Vietnam Red Data Book');
    expect(t('journal.protectBanner.text')).toMatch(/Vulnerable \(VU\).*Endangered \(EN\).*Critically Endangered \(CR\)/);
  });
});

describe('tiếng Anh – nội dung chủ đề bien-viet', () => {
  it('theme.json: cùng khóa với bản tiếng Việt, chuỗi hợp lệ', () => {
    const vi = flatten(readJson('src/themes/bien-viet/i18n/vi/theme.json'));
    const en = flatten(readJson('src/themes/bien-viet/i18n/en/theme.json'));
    expect(Object.keys(en).sort()).toEqual(Object.keys(vi).sort());
    expect(Object.keys(vi).flatMap((k) => pairProblems(`theme.${k}`, vi[k], en[k] ?? ''))).toEqual([]);
  });

  /** ns → trường được phép dịch (phải là trường chuỗi của bản gốc) + trường bắt buộc phải có bản dịch nếu bản gốc có. */
  const CONTENT: Record<string, { items: Json[]; allowed: string[]; optional: string[] }> = {
    species: {
      items: speciesJson as unknown as Json[],
      allowed: ['nameVi', 'visual', 'appearance', 'description', 'funFact', 'ecoRole', 'dangerNote', 'conservation'],
      optional: ['nameVi'],
    },
    ecosystems: { items: ecosystemsJson as unknown as Json[], allowed: ['name', 'summary', 'threats'], optional: [] },
    achievements: { items: achievementsJson as unknown as Json[], allowed: ['name', 'desc'], optional: [] },
  };

  for (const [ns, spec] of Object.entries(CONTENT)) {
    describe(ns, () => {
      const en = JSON.parse(readFileSync(join(THEME_DIR, 'i18n/en', `${ns}.json`), 'utf8')) as Record<string, Json>;
      const ids = spec.items.map((it) => String(it.id));

      it('mọi id có bản dịch, không có id lạ', () => {
        expect(ids.filter((id) => !en[id])).toEqual([]);
        expect(Object.keys(en).filter((id) => !ids.includes(id))).toEqual([]);
      });

      it('khóa trường hợp lệ (trường chuỗi của bản gốc) và đủ mọi trường cần dịch; có "_reviewed" kiểu boolean', () => {
        const problems: string[] = [];
        for (const item of spec.items) {
          const tr = en[String(item.id)] ?? {};
          if (typeof tr._reviewed !== 'boolean') problems.push(`${item.id}: thiếu "_reviewed" (boolean)`);
          for (const k of Object.keys(tr)) {
            if (k === '_reviewed') continue;
            if (!spec.allowed.includes(k)) problems.push(`${item.id}.${k}: trường không được dịch`);
            else if (typeof item[k] !== 'string') problems.push(`${item.id}.${k}: bản gốc không có trường chuỗi này`);
            else if (typeof tr[k] !== 'string') problems.push(`${item.id}.${k}: bản dịch không phải chuỗi`);
          }
          for (const k of spec.allowed) if (!spec.optional.includes(k) && typeof item[k] === 'string' && !(k in tr)) problems.push(`${item.id}.${k}: chưa dịch`);
        }
        expect(problems).toEqual([]);
      });

      it('mỗi chuỗi: không rỗng, cùng emoji, số liệu; không còn chữ tiếng Việt (trừ tên riêng cho phép)', () => {
        const problems: string[] = [];
        for (const item of spec.items) {
          const tr = en[String(item.id)] ?? {};
          for (const [k, v] of Object.entries(tr)) if (typeof v === 'string' && typeof item[k] === 'string') problems.push(...pairProblems(`${ns}.${item.id}.${k}`, item[k] as string, v));
        }
        expect(problems).toEqual([]);
      });
    });
  }

  it('localizeList phủ bản dịch khi ngôn ngữ là en, giữ nguyên tên khoa học và mã', () => {
    setLang('en');
    const sp = localizeList(speciesJson as unknown as Species[], 'species');
    const orig = (speciesJson as unknown as Species[]).find((s) => s.id === 'ca_ngua_den')!;
    const seahorse = sp.find((s) => s.id === 'ca_ngua_den')!;
    expect(seahorse.description).not.toBe(orig.description);
    expect(VI_LETTER.test(seahorse.description)).toBe(false);
    expect(seahorse.nameSci).toBe(orig.nameSci);
    expect(seahorse.iucn).toBe(orig.iucn);
    expect((seahorse as unknown as Json)._reviewed).toBeUndefined();
    const eco = localizeList(ecosystemsJson as Ecosystem[], 'ecosystems');
    expect(eco.find((e) => e.id === 'co_bien')?.name).toBe('Seagrass meadow');
    expect(tObj('achievements.first_dive', 'en')?.name).toBe('First Dive');
    setLang('vi');
    expect(localizeList(speciesJson as unknown as Species[], 'species')[0].description).toBe((speciesJson as unknown as Species[])[0].description);
  });
});
