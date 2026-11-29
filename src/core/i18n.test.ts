import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { format, hasKey, initialLang, namespaceClashes, setLang, t, tObj } from './i18n';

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

describe('i18n – giai đoạn 3 (chủ đề + ngôn ngữ)', () => {
  it('chuỗi của chủ đề (src/themes/<id>/i18n) gộp được, không trùng tên mảng với engine', () => {
    expect(namespaceClashes()).toEqual([]);
    expect(t('theme.region.mien_trung.name')).toBe('Biển miền Trung');
    expect(t('theme.tier.3.range')).toBe('> 200 m');
  });
  it('ngôn ngữ lúc mở trang: ?lang= thắng localStorage; giá trị lạ → tiếng Việt', () => {
    expect(initialLang('', null)).toBe('vi');
    expect(initialLang('?lang=en', null)).toBe('en');
    expect(initialLang('?lang=vi', 'en')).toBe('vi');
    expect(initialLang('?x=1', 'en')).toBe('en');
    expect(initialLang('?lang=fr', 'de')).toBe('vi');
  });
  it('bản tiếng Anh (<base>en/): mặc định tiếng Anh dù máy đã lưu tiếng Việt; ?lang= vẫn thắng', () => {
    expect(initialLang('', null, true)).toBe('en');
    expect(initialLang('', 'vi', true)).toBe('en');
    expect(initialLang('?lang=vi', null, true)).toBe('vi');
    expect(initialLang('?lang=fr', 'vi', true)).toBe('en');
  });
  it('tObj không dùng tiếng Việt thay thế và chỉ trả object', () => {
    expect(tObj('theme.region.bac_bo', 'vi')?.short).toBe('Bắc Bộ');
    expect(tObj('theme.region.bac_bo.short', 'vi')).toBeUndefined();
    expect(tObj('khong.co.khoa', 'en')).toBeUndefined();
  });
});

// ---------- luồng K (giai đoạn 3): chuỗi giao diện còn viết cứng + nút đổi ngôn ngữ ----------

/** Namespace (mảng) do luồng K tạo khi chuyển chuỗi viết cứng ra khỏi code – mỗi mảng có cả vi/ và en/. */
const K_NAMESPACES = ['app', 'meta', 'classroom', 'tools', 'info', 'gear'];

/** File luồng K sở hữu phần chữ: không được còn chuỗi tiếng Việt trong mã (chú thích thì được). */
const K_FILES = [
  'src/ui/App.ts',
  'src/ui/Classroom.ts',
  'src/ui/TestTools.ts',
  'src/ui/Hud.ts',
  'src/ui/Journal.ts',
  'src/ui/Ecosystem.ts',
  'src/ui/SeaNeeds.ts',
  'src/ui/controls.ts',
  'src/ui/vnmap.ts',
  'src/scenes/DiveScene.ts',
  'src/systems/Quiz.ts',
  'src/systems/Progress.ts',
  'src/systems/TestData.ts',
  'src/config.ts',
  'src/data/types.ts',
  'src/art/trash.ts',
  'src/main.ts',
  'src/core/lang.ts',
];
const K_DIRS = ['src/ui/onboarding', 'src/ui/lang'];

const VI_CHARS = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const BACKSLASH = String.fromCharCode(92);

/**
 * Các đoạn chuỗi trong mã TypeScript ('…', "…", `…` – kể cả phần chữ giữa các ${}), BỎ chú thích (// và khối) và regex.
 * Bộ tách từ tối giản, đủ cho mã của repo này (không cần trình phân tích TS đầy đủ).
 */
function stringLiterals(src: string): { line: number; text: string }[] {
  const out: { line: number; text: string }[] = [];
  let i = 0;
  let line = 1;
  let prev = ''; // ký hiệu có nghĩa gần nhất – để đoán "/" là regex hay phép chia
  const tpl: number[] = []; // độ sâu ngoặc { } bên trong mỗi ${ đang mở
  let depth = 0;
  const readTemplate = (): 'end' | 'expr' => {
    const start = line;
    let buf = '';
    while (i < src.length) {
      const c = src[i];
      if (c === BACKSLASH) {
        buf += src.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (c === '`') {
        i++;
        out.push({ line: start, text: buf });
        return 'end';
      }
      if (c === '$' && src[i + 1] === '{') {
        i += 2;
        out.push({ line: start, text: buf });
        return 'expr';
      }
      if (c === '\n') line++;
      buf += c;
      i++;
    }
    out.push({ line: start, text: buf });
    return 'end';
  };
  const openTemplate = () => {
    if (readTemplate() === 'expr') {
      tpl.push(depth);
      depth = 0;
    }
    prev = 'str';
  };
  while (i < src.length) {
    const c = src[i];
    if (c === '\n') {
      line++;
      i++;
    } else if (c === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i++;
    } else if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end < 0 ? src.length : end + 2;
      line += (src.slice(i, stop).match(/\n/g) ?? []).length;
      i = stop;
    } else if (c === "'" || c === '"') {
      const start = line;
      let buf = '';
      i++;
      while (i < src.length && src[i] !== c && src[i] !== '\n') {
        if (src[i] === BACKSLASH) {
          buf += src.slice(i, i + 2);
          i += 2;
        } else buf += src[i++];
      }
      i++;
      out.push({ line: start, text: buf });
      prev = 'str';
    } else if (c === '`') {
      i++;
      openTemplate();
    } else if (c === '{') {
      depth++;
      i++;
      prev = '{';
    } else if (c === '}') {
      i++;
      if (tpl.length && depth === 0) {
        depth = tpl.pop()!;
        openTemplate();
      } else {
        depth--;
        prev = '}';
      }
    } else if (c === '/' && /^(|[(,=:[!&|?{};+\-*%<>~^]|return|typeof|case)$/.test(prev)) {
      // regex: bỏ qua tới dấu / đóng (ngoài [ ])
      let cls = false;
      i++;
      while (i < src.length && src[i] !== '\n') {
        const d = src[i];
        if (d === BACKSLASH) i++;
        else if (d === '[') cls = true;
        else if (d === ']') cls = false;
        else if (d === '/' && !cls) break;
        i++;
      }
      i++;
      while (/[a-z]/.test(src[i] ?? '')) i++;
      prev = 'regex';
    } else if (/[A-Za-z0-9_$]/.test(c)) {
      let w = '';
      while (i < src.length && /[A-Za-z0-9_$]/.test(src[i])) w += src[i++];
      prev = w;
    } else {
      if (!/\s/.test(c)) prev = c;
      i++;
    }
  }
  return out;
}

type Json = { [k: string]: string | Json };
const readNs = (lang: 'vi' | 'en', ns: string): Json => JSON.parse(readFileSync(join(process.cwd(), `src/data/i18n/${lang}/${ns}.json`), 'utf8')) as Json;
function flat(d: Json, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  for (const [k, v] of Object.entries(d)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out[key] = v;
    else flat(v, key, out);
  }
  return out;
}
const params = (s: string) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

describe('i18n – luồng K: chuỗi giao diện còn viết cứng + nút đổi ngôn ngữ', () => {
  it('bộ tách chuỗi bỏ chú thích/regex, bắt cả chữ trong template', () => {
    const src = [
      "// 'Chú thích một dòng'",
      "/* 'Chú thích khối' */ const a = 'plain';",
      'const r = /[àá]+/g;',
      'const b = `Xin ${a ? `chào ${a}` : "bạn"} nhé`;',
      'const c = x / 2; // "chia"',
      "const d = { k: 'Đúng' };",
    ].join('\n');
    const vi = stringLiterals(src).filter((s) => VI_CHARS.test(s.text));
    expect(vi.map((s) => `${s.line}:${s.text}`)).toEqual(['4:chào ', '4:bạn', '4: nhé', '6:Đúng']);
  });

  it('namespace mới của luồng K có đủ cả vi/ và en/, không trùng mảng của chủ đề', () => {
    const dir = (l: string) => readdirSync(join(process.cwd(), `src/data/i18n/${l}`)).map((f) => f.replace(/\.json$/, ''));
    for (const ns of K_NAMESPACES) {
      expect(dir('vi'), ns).toContain(ns);
      expect(dir('en'), ns).toContain(ns);
    }
    expect(namespaceClashes()).toEqual([]);
  });

  it('mọi khóa vi của namespace luồng K có bản en không rỗng, cùng tham số {x}; en không có khóa thừa', () => {
    const problems: string[] = [];
    for (const ns of K_NAMESPACES) {
      const vi = flat(readNs('vi', ns));
      const en = flat(readNs('en', ns));
      for (const [k, v] of Object.entries(vi)) {
        if (!v.trim()) problems.push(`${ns}.${k}: vi rỗng`);
        if (!(k in en) || !en[k].trim()) problems.push(`${ns}.${k}: thiếu en`);
        else if (params(v).join() !== params(en[k]).join()) problems.push(`${ns}.${k}: tham số vi {${params(v)}} ≠ en {${params(en[k])}}`);
      }
      for (const k of Object.keys(en)) if (!(k in vi)) problems.push(`${ns}.${k}: en thừa (không có trong vi)`);
    }
    expect(problems).toEqual([]);
  });

  it('file luồng K sở hữu không còn chuỗi tiếng Việt trong mã (ngoài chú thích) – chặn tái phát', () => {
    const files = [...K_FILES.map((f) => join(process.cwd(), f)), ...K_DIRS.flatMap((d) => walk(join(process.cwd(), d)))];
    const found: string[] = [];
    for (const f of files) for (const s of stringLiterals(readFileSync(f, 'utf8'))) if (VI_CHARS.test(s.text)) found.push(`${f.slice(process.cwd().length + 1)}:${s.line}: ${s.text.slice(0, 80)}`);
    expect(found).toEqual([]);
  });

  it('khóa luồng K dịch được sang tiếng Anh khi đổi ngôn ngữ (tên ngôn ngữ giữ nguyên chữ của chính nó)', () => {
    try {
      setLang('en');
      expect(t('app.summary.title')).toBe('🌊 Dive summary');
      expect(t('gear.lock.needAnd', { a: 'A', b: 'B' })).toBe('Requires A and B');
      expect(t('meta.lang.name.vi')).toBe('Tiếng Việt');
      setLang('vi');
      expect(t('app.summary.title')).toBe('🌊 Tổng kết lượt lặn');
      expect(t('info.rarity.hiem')).toBe('Hiếm');
      expect(t('meta.lang.name.en')).toBe('English');
    } finally {
      setLang('vi');
    }
  });
});
