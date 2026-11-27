/**
 * i18n (mục 4.4). Chuỗi nằm trong src/data/i18n/<ngôn ngữ>/<mảng>.json, gộp lại lúc build bằng import.meta.glob.
 * Khóa có dạng "<mảng>.<khóa con>", ví dụ t('progress.shop.title'). Tham số: t('x', { n: 3 }) thay "{n}".
 * Mỗi luồng sở hữu file mảng của mình nên không sửa chung một file.
 */
type Dict = Record<string, unknown>;

const viFiles = import.meta.glob('../data/i18n/vi/*.json', { eager: true, import: 'default' }) as Record<string, Dict>;
const enFiles = import.meta.glob('../data/i18n/en/*.json', { eager: true, import: 'default' }) as Record<string, Dict>;

function merge(files: Record<string, Dict>): Dict {
  const out: Dict = {};
  for (const [path, dict] of Object.entries(files)) {
    const ns = path
      .split('/')
      .pop()!
      .replace(/\.json$/, '');
    out[ns] = dict;
  }
  return out;
}

const DICTS: Record<string, Dict> = { vi: merge(viFiles), en: merge(enFiles) };
let lang: 'vi' | 'en' = 'vi';

export function setLang(l: 'vi' | 'en') {
  lang = l;
}
export function getLang() {
  return lang;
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

/** Có khóa này trong tiếng Việt không (dùng cho test "không thiếu chuỗi"). */
export function hasKey(key: string): boolean {
  return typeof lookup(DICTS.vi, key) === 'string';
}

/** Toàn bộ khóa tiếng Việt (dùng cho test). */
export function allKeys(): string[] {
  const out: string[] = [];
  const walk = (d: unknown, prefix: string) => {
    if (typeof d === 'string') out.push(prefix);
    else if (d && typeof d === 'object') for (const [k, v] of Object.entries(d as Dict)) walk(v, prefix ? `${prefix}.${k}` : k);
  };
  walk(DICTS.vi, '');
  return out;
}
