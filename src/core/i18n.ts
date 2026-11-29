/**
 * i18n (mục 4.4, mục 7 TR5). Chuỗi của ENGINE nằm trong src/data/i18n/<ngôn ngữ>/<mảng>.json; chuỗi của CHỦ ĐỀ
 * (tên vùng, tầng, bản dịch nội dung loài…) nằm trong src/themes/<chủ đề>/i18n/<ngôn ngữ>/<mảng>.json (bí danh @theme).
 * Gộp lại lúc build bằng import.meta.glob. Hai nơi không được trùng tên mảng (i18n.test.ts kiểm tra).
 * Khóa có dạng "<mảng>.<khóa con>", ví dụ t('progress.shop.title'). Tham số: t('x', { n: 3 }) thay "{n}".
 *
 * Ngôn ngữ: đọc MỘT LẦN khi tải trang (module này nạp trước mọi module khác dùng t()): ?lang=en|vi trên URL,
 * nếu không có thì: đang ở bản tiếng Anh (<base>en/ – src/core/lang.ts) → tiếng Anh; còn lại localStorage "lan-sau-lang-v1",
 * mặc định tiếng Việt. Đổi ngôn ngữ = saveLang() rồi tải lại trang
 * (mọi chuỗi, kể cả hằng số tính lúc nạp module và chữ vẽ trong cảnh Phaser, đều dựng lại đúng ngôn ngữ).
 * Không nằm trong SaveData: mã sao lưu không mang theo ngôn ngữ của máy cũ.
 */
import { isEnEditionPath } from './lang';

type Dict = Record<string, unknown>;
export type Lang = 'vi' | 'en';
export const LANGS: readonly Lang[] = ['vi', 'en'];
export const LANG_KEY = 'lan-sau-lang-v1';

type Files = Record<string, Dict>;
type NodeFs = typeof import('node:fs');
const nodeProcess = (globalThis as { process?: { env?: Record<string, string | undefined>; getBuiltinModule?: (m: string) => unknown } }).process;

/** Ngoài Vite (script chạy bằng tsx – ví dụ sinh ngân hàng câu hỏi) không có import.meta.glob → đọc file JSON bằng Node. */
function viaNode(rel: string): Files {
  const fs = nodeProcess?.getBuiltinModule?.('node:fs') as NodeFs | undefined;
  const out: Files = {};
  if (!fs) return out;
  try {
    const dir = new URL(rel, import.meta.url);
    for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) out[f] = JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')) as Dict;
  } catch {
    /* thư mục chưa có (ví dụ chủ đề chưa có bản tiếng Anh) */
  }
  return out;
}
function files(viteGlob: () => Files, rel: string): Files {
  try {
    return viteGlob();
  } catch {
    return viaNode(rel);
  }
}
const themeRel = `../themes/${nodeProcess?.env?.VITE_THEME || 'bien-viet'}/i18n`;
const viFiles = files(() => import.meta.glob('../data/i18n/vi/*.json', { eager: true, import: 'default' }) as Files, '../data/i18n/vi/');
const enFiles = files(() => import.meta.glob('../data/i18n/en/*.json', { eager: true, import: 'default' }) as Files, '../data/i18n/en/');
const viTheme = files(() => import.meta.glob('@theme/i18n/vi/*.json', { eager: true, import: 'default' }) as Files, `${themeRel}/vi/`);
const enTheme = files(() => import.meta.glob('@theme/i18n/en/*.json', { eager: true, import: 'default' }) as Files, `${themeRel}/en/`);

const nsOf = (path: string) =>
  path
    .split('/')
    .pop()!
    .replace(/\.json$/, '');

function merge(...groups: Files[]): Dict {
  const out: Dict = {};
  for (const files of groups) for (const [path, dict] of Object.entries(files)) out[nsOf(path)] = dict;
  return out;
}

/** Tên mảng có ở cả engine lẫn chủ đề (phải rỗng – dùng cho test). */
export function namespaceClashes(): string[] {
  const engine = new Set([...Object.keys(viFiles), ...Object.keys(enFiles)].map(nsOf));
  return [...new Set([...Object.keys(viTheme), ...Object.keys(enTheme)].map(nsOf))].filter((n) => engine.has(n));
}

const DICTS: Record<Lang, Dict> = { vi: merge(viFiles, viTheme), en: merge(enFiles, enTheme) };

/** Ngôn ngữ lúc mở trang: ?lang= → bản tiếng Anh (enEdition) → localStorage → 'vi'. */
export function initialLang(search?: string, stored?: string | null, enEdition = false): Lang {
  const q = new URLSearchParams(search ?? '').get('lang');
  if (q === 'vi' || q === 'en') return q;
  if (enEdition) return 'en';
  return stored === 'en' ? 'en' : 'vi';
}

/** base của trang (Vite); ngoài Vite (script tsx) → '/'. */
export const PAGE_BASE: string = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';

function readStartLang(): Lang {
  try {
    if (typeof window === 'undefined') return 'vi';
    const enEdition = isEnEditionPath(window.location.pathname, PAGE_BASE);
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(LANG_KEY);
    } catch {
      /* trình duyệt chặn localStorage */
    }
    return initialLang(window.location.search, stored, enEdition);
  } catch {
    return 'vi';
  }
}

let lang: Lang = readStartLang();

/** Đổi ngôn ngữ trong bộ nhớ (test, hoặc ngay trước khi tải lại trang). */
export function setLang(l: Lang) {
  lang = l;
}
export function getLang(): Lang {
  return lang;
}

/** Ghi ngôn ngữ đã chọn (không ném lỗi khi trình duyệt chặn localStorage). Người gọi tự tải lại trang. */
export function saveLang(l: Lang): boolean {
  try {
    window.localStorage.setItem(LANG_KEY, l);
    return true;
  } catch {
    return false;
  }
}

function lookup(dict: Dict, key: string): unknown {
  let cur: unknown = dict;
  for (const part of key.split('.')) {
    if (cur && typeof cur === 'object' && part in (cur as Dict)) cur = (cur as Dict)[part];
    else return undefined;
  }
  return cur;
}

/** Thay {tên} bằng tham số. */
export function format(s: string, params?: Record<string, string | number>): string {
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
}

/** Dịch một khóa. Thiếu ở ngôn ngữ hiện tại → dùng tiếng Việt → trả về chính khóa (để dễ phát hiện). */
export function t(key: string, params?: Record<string, string | number>): string {
  const v = lookup(DICTS[lang], key) ?? lookup(DICTS.vi, key);
  return typeof v === 'string' ? format(v, params) : key;
}

/**
 * Một nhánh (object) của từ điển ở một ngôn ngữ (mặc định ngôn ngữ hiện tại), KHÔNG dùng tiếng Việt thay thế – để phủ
 * bản dịch nội dung chủ đề, ví dụ tObj('species.ca_ngua_den') → { nameVi, description, … } tiếng Anh. Không có → undefined.
 */
export function tObj(key: string, l: Lang = lang): Record<string, unknown> | undefined {
  const v = lookup(DICTS[l], key);
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
}

/** Có khóa này trong tiếng Việt không (dùng cho test "không thiếu chuỗi"). */
export function hasKey(key: string): boolean {
  return typeof lookup(DICTS.vi, key) === 'string';
}

function keysOf(dict: Dict): string[] {
  const out: string[] = [];
  const walk = (d: unknown, prefix: string) => {
    if (typeof d === 'string') out.push(prefix);
    else if (d && typeof d === 'object') for (const [k, v] of Object.entries(d as Dict)) walk(v, prefix ? `${prefix}.${k}` : k);
  };
  walk(dict, '');
  return out;
}

/** Toàn bộ khóa tiếng Việt (dùng cho test). */
export function allKeys(): string[] {
  return keysOf(DICTS.vi);
}

/** Toàn bộ khóa (chuỗi) của một ngôn ngữ – dùng cho test độ phủ bản dịch. */
export function allKeysOf(l: Lang): string[] {
  return keysOf(DICTS[l]);
}
