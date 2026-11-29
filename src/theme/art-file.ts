/**
 * Hình loài CHỈ BẰNG FILE (mục 7 – thêm loài không sửa code): khi chủ đề không có `art/<id>.ts`, engine dùng
 * `art/<id>.svg` (SVG thường, một lớp thân) hoặc `art/<id>.webp|png` (ảnh nền trong suốt) và dựng `CreatureArt` từ đó.
 *
 * File này là LOGIC THUẦN (không Phaser, không DOM, không đọc @theme) để dùng chung cho: registry trong game
 * (src/art/species/index.ts), kiểm tra lược đồ chủ đề (src/core/theme.ts, scripts/theme/check-theme.ts) và công cụ chạy
 * bằng Node (ảnh nhỏ, xem trước). Có test: src/theme/art-file.test.ts.
 *
 * Thông số tùy chọn trong species.json: "art": { "animation", "lengthUnits", "spineY", "cycleHz", "bendAmp",
 * "displayLengthPx", "facing" } – xem SpeciesArtSpec.
 */
import { PROFILE_DEFAULTS, type AnimationProfile, type CreatureArt } from '../art/contract';

/** Đuôi file hình được nhận, theo thứ tự ưu tiên (file `.ts` luôn được ưu tiên hơn cả). */
export const ART_FILE_EXTS = ['svg', 'webp', 'png'] as const;
export type ArtFileExt = (typeof ART_FILE_EXTS)[number];
/** Đuôi ảnh KHÔNG nhận (không có nền trong suốt hoặc không hợp với game) – kiểm tra chủ đề báo lỗi. */
export const ART_FILE_REJECTED = ['jpg', 'jpeg', 'gif', 'bmp', 'avif', 'tif', 'tiff'] as const;

export const ANIMATION_PROFILES = Object.keys(PROFILE_DEFAULTS) as AnimationProfile[];
/** Kiểu chuyển động có uốn thân (Phaser Rope); các kiểu khác hiện hình cứng (vẫn bơi/trôi theo hành vi). */
export const BENDING_PROFILES: readonly AnimationProfile[] = ANIMATION_PROFILES.filter((p) => PROFILE_DEFAULTS[p].bendAmpRatio > 0);

/** Thông số hình tùy chọn của một loài trong species.json (trường "art"). Mọi trường đều tùy chọn. */
export interface SpeciesArtSpec {
  /** kiểu chuyển động; mặc định theo hành vi (defaultAnimation) */
  animation?: AnimationProfile;
  /** chiều dài con vật (đầu → đuôi) theo đơn vị viewBox; mặc định = chiều rộng viewBox */
  lengthUnits?: number;
  /** trục sống lưng (toạ độ y) để uốn thân; mặc định giữa viewBox */
  spineY?: number;
  /** nhịp uốn (Hz); mặc định theo kiểu chuyển động */
  cycleHz?: number;
  /** biên độ uốn ở đuôi (đơn vị viewBox); 0 = không uốn */
  bendAmp?: number;
  /** ép chiều dài hiển thị trong game (px) thay cho công thức theo sizeCm */
  displayLengthPx?: number;
  /** hướng đầu trong file; "left" → engine tự lật (quy ước của game: đầu quay sang PHẢI) */
  facing?: 'right' | 'left';
}

/** Mặc định: loài nằm đáy/vùi cát/ngụy trang → hình cứng ("static"); còn lại uốn lượn như cá. */
export function defaultAnimation(behavior: string | undefined): AnimationProfile {
  return behavior === 'static' || behavior === 'buried' || behavior === 'camouflage' ? 'static' : 'fish';
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/**
 * Đọc trường "art" của một loài. Trường sai kiểu bị bỏ qua (game vẫn chạy với mặc định) và được liệt kê trong `errors`
 * (tiếng Việt) để kiểm tra chủ đề báo ra.
 */
export function parseArtSpec(raw: unknown): { spec: SpeciesArtSpec; errors: string[] } {
  const spec: SpeciesArtSpec = {};
  const errors: string[] = [];
  if (raw === undefined || raw === null) return { spec, errors };
  if (typeof raw !== 'object' || Array.isArray(raw)) return { spec, errors: ['"art" phải là một object, ví dụ { "animation": "fish" }'] };
  const r = raw as Record<string, unknown>;
  const known = new Set(['animation', 'lengthUnits', 'spineY', 'cycleHz', 'bendAmp', 'displayLengthPx', 'facing']);
  for (const k of Object.keys(r)) if (!known.has(k)) errors.push(`"art.${k}" không phải thông số hình (chỉ nhận: ${[...known].join(', ')})`);
  if (r.animation !== undefined) {
    if ((ANIMATION_PROFILES as unknown[]).includes(r.animation)) spec.animation = r.animation as AnimationProfile;
    else errors.push(`"art.animation" = ${JSON.stringify(r.animation)} không hợp lệ (chọn một: ${ANIMATION_PROFILES.join(', ')})`);
  }
  const positive = (k: 'lengthUnits' | 'cycleHz' | 'displayLengthPx') => {
    if (r[k] === undefined) return;
    if (isNum(r[k]) && (r[k] as number) > 0) spec[k] = r[k] as number;
    else errors.push(`"art.${k}" phải là số > 0`);
  };
  positive('lengthUnits');
  positive('cycleHz');
  positive('displayLengthPx');
  if (r.spineY !== undefined) {
    if (isNum(r.spineY)) spec.spineY = r.spineY;
    else errors.push('"art.spineY" phải là số');
  }
  if (r.bendAmp !== undefined) {
    if (isNum(r.bendAmp) && r.bendAmp >= 0) spec.bendAmp = r.bendAmp;
    else errors.push('"art.bendAmp" phải là số ≥ 0');
  }
  if (r.facing !== undefined) {
    if (r.facing === 'right' || r.facing === 'left') spec.facing = r.facing;
    else errors.push('"art.facing" chỉ nhận "right" hoặc "left"');
  }
  return { spec, errors };
}

// ---------------------------------------------------------------------------
// Chọn file
// ---------------------------------------------------------------------------

/** "…/art/loai_mau_a.svg" → { id: "loai_mau_a", ext: "svg" }; tên/đuôi không nhận → null. */
export function artFileName(path: string): { id: string; ext: ArtFileExt } | null {
  const base = path.split(/[\\/]/).pop() ?? '';
  const m = base.match(/^([a-z0-9_]+)\.([a-z0-9]+)$/i);
  if (!m) return null;
  const ext = m[2].toLowerCase();
  if (!(ART_FILE_EXTS as readonly string[]).includes(ext)) return null;
  return { id: m[1], ext: ext as ArtFileExt };
}

/**
 * Chọn file hình cho từng loài trong danh sách đường dẫn (thứ tự ưu tiên svg → webp → png).
 * Trả về id → { path, ext } và danh sách id có nhiều file (chỉ dùng một – kiểm tra chủ đề cảnh báo).
 */
export function pickArtFiles(paths: readonly string[]): { files: Map<string, { path: string; ext: ArtFileExt }>; duplicates: string[] } {
  const files = new Map<string, { path: string; ext: ArtFileExt }>();
  const dup = new Set<string>();
  const rank = (e: ArtFileExt) => ART_FILE_EXTS.indexOf(e);
  for (const path of paths) {
    const f = artFileName(path);
    if (!f) continue;
    const cur = files.get(f.id);
    if (cur) {
      dup.add(f.id);
      if (rank(f.ext) >= rank(cur.ext)) continue;
    }
    files.set(f.id, { path, ext: f.ext });
  }
  return { files, duplicates: [...dup].sort() };
}

// ---------------------------------------------------------------------------
// SVG
// ---------------------------------------------------------------------------

export interface ParsedSvg {
  /** [minX, minY, rộng, cao] */
  viewBox: [number, number, number, number];
  /** nội dung bên trong thẻ <svg> gốc (chưa làm sạch) */
  inner: string;
  /** thuộc tính của thẻ <svg> gốc cần giữ (xmlns:*, fill, stroke, style…) – đặt lên thẻ <g> bọc ngoài */
  carried: string;
}

const ATTR_RE = /([A-Za-z_][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/g;
/** thuộc tính của thẻ <svg> gốc KHÔNG chép sang thẻ <g> (khung, kích thước, sự kiện…) */
const ROOT_DROP = new Set(['xmlns', 'version', 'width', 'height', 'viewbox', 'x', 'y', 'preserveaspectratio', 'baseprofile', 'id', 'zoomandpan', 'contentscripttype', 'contentstyletype', 'enable-background']);

function attrsOf(tag: string): [string, string][] {
  const out: [string, string][] = [];
  for (const m of tag.matchAll(ATTR_RE)) out.push([m[1], m[3] ?? m[4] ?? '']);
  return out;
}

/** "12px" / "12" → 12; "50%" / "10em" / rỗng → null */
function lengthAttr(v: string | undefined): number | null {
  if (!v) return null;
  const m = v.trim().match(/^(\d+(?:\.\d+)?)(px)?$/);
  return m ? Number(m[1]) : null;
}

const escAttr = (v: string) =>
  v
    .replace(/&(?!(?:[a-z]+|#\d+|#x[0-9a-f]+);)/gi, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');

/** Đọc file SVG: khung (viewBox hoặc width/height), nội dung bên trong, thuộc tính gốc cần giữ. */
export function parseSvgFile(text: string): ParsedSvg | { error: string } {
  const s = text
    .replace(/^﻿/, '')
    .replace(/<\?xml[\s\S]*?\?>/g, '')
    .replace(/<!DOCTYPE[^>[]*(\[[\s\S]*?\])?\s*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  const open = s.match(/<svg\b([^>]*)>/i);
  if (!open || open.index === undefined) return { error: 'không thấy thẻ <svg>' };
  if (/\/\s*$/.test(open[1])) return { error: 'thẻ <svg> rỗng (không có hình bên trong)' };
  const close = s.toLowerCase().lastIndexOf('</svg>');
  if (close < open.index) return { error: 'thiếu thẻ đóng </svg>' };
  const attrs = attrsOf(open[1]);
  const get = (name: string) => attrs.find(([k]) => k.toLowerCase() === name)?.[1];
  let vb: [number, number, number, number] | null = null;
  const vbRaw = get('viewbox');
  if (vbRaw !== undefined) {
    const n = vbRaw
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (n.length === 4 && n.every(Number.isFinite) && n[2] > 0 && n[3] > 0) vb = [n[0], n[1], n[2], n[3]];
    else return { error: `viewBox="${vbRaw}" không hợp lệ (cần 4 số, rộng và cao > 0)` };
  } else {
    const w = lengthAttr(get('width'));
    const h = lengthAttr(get('height'));
    if (w && h) vb = [0, 0, w, h];
  }
  if (!vb) return { error: 'thẻ <svg> cần viewBox (hoặc width + height bằng số)' };
  const carried = attrs
    .filter(([k]) => !ROOT_DROP.has(k.toLowerCase()) && !/^on/i.test(k))
    .map(([k, v]) => `${k}="${escAttr(v)}"`)
    .join(' ');
  return { viewBox: vb, inner: s.slice(open.index + open[0].length, close), carried };
}

/** Chỉ cho phép tham chiếu nội bộ (#id) hoặc ảnh nhúng data:image/… trong SVG. */
const safeRef = (v: string) => /^\s*#/.test(v) || /^\s*data:image\/(png|jpe?g|webp|gif|svg\+xml)[;,]/i.test(v);

/**
 * Làm sạch nội dung SVG: bỏ <script>, <foreignObject>, thuộc tính sự kiện (on…), tham chiếu ra ngoài (href/url tới
 * http, file khác, javascript:), @import trong <style>, siêu dữ liệu của Inkscape/Illustrator.
 * (Nội dung chủ đề nằm trong repo nên đáng tin – đây là lớp phòng thủ thêm; kiểm tra chủ đề báo lỗi các chỗ này.)
 */
export function sanitizeSvg(inner: string): string {
  return inner
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<script\b[^>]*\/>/gi, '')
    .replace(/<foreignObject\b[\s\S]*?<\/foreignObject\s*>/gi, '')
    .replace(/<foreignObject\b[^>]*\/>/gi, '')
    .replace(/<metadata\b[\s\S]*?<\/metadata\s*>/gi, '')
    .replace(/<sodipodi:namedview\b[\s\S]*?(\/>|<\/sodipodi:namedview\s*>)/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, '')
    .replace(/(\s(?:xlink:)?href\s*=\s*)("([^"]*)"|'([^']*)')/gi, (m, _a, _q, d, s1) => (safeRef(d ?? s1 ?? '') ? m : ''))
    .replace(/url\(\s*(['"]?)([^'")]*)\1\s*\)/gi, (m, _q, ref: string) => (safeRef(ref) ? m : 'none'))
    .replace(/@import[^;]*;?/gi, '');
}

/** Liệt kê vấn đề của một file SVG (lỗi: game không hiện được/không an toàn; cảnh báo: nên sửa). */
export function svgProblems(text: string): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const p = parseSvgFile(text);
  if ('error' in p) return { errors: [p.error], warnings };
  const inner = p.inner;
  if (/<script\b/i.test(inner)) errors.push('có <script> (không được phép – game sẽ bỏ đi)');
  if (/<foreignObject\b/i.test(inner)) errors.push('có <foreignObject> (không được phép – game sẽ bỏ đi)');
  if (/\son[a-z]+\s*=/i.test(inner) || /\son[a-z]+\s*=/i.test(p.carried)) errors.push('có thuộc tính sự kiện on… (không được phép – game sẽ bỏ đi)');
  const refs = [...inner.matchAll(/\s(?:xlink:)?href\s*=\s*("([^"]*)"|'([^']*)')/gi)].map((m) => m[2] ?? m[3] ?? '');
  const urls = [...inner.matchAll(/url\(\s*(['"]?)([^'")]*)\1\s*\)/gi)].map((m) => m[2]);
  const ext = [...refs, ...urls].filter((r) => !safeRef(r));
  if (ext.length) errors.push(`tham chiếu ra ngoài file (${ext.slice(0, 3).join(', ')}) – hình trong game không tải được file khác; nhúng ảnh dạng data:image/… hoặc vẽ bằng path`);
  if (/@import/i.test(inner)) errors.push('<style> có @import (không được phép)');
  if (!/<(path|rect|circle|ellipse|polygon|polyline|line|image|use)\b/i.test(inner)) errors.push('không có hình nào (path/rect/circle/ellipse/polygon/image…)');
  if (/<style\b/i.test(inner)) warnings.push('có <style> (CSS) – nên xuất SVG dùng thuộc tính trình bày (fill="…", stroke="…") để chắc chắn hiện đúng');
  if (/<text\b/i.test(inner)) warnings.push('có chữ <text> – game không nhúng phông chữ, chữ có thể hiện sai; nên chuyển chữ thành path');
  const [, , w, h] = p.viewBox;
  if (w / h > 6 || h / w > 6) warnings.push(`khung ${w}×${h} rất dẹt – kiểm tra lại viewBox`);
  if (text.length > 300_000) warnings.push(`file nặng ${Math.round(text.length / 1024)} KB – nên giản lược (≤ 300 KB) để Sổ tay mở nhanh`);
  return { errors, warnings };
}

const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Thêm tiền tố cho mọi id trong SVG (và các tham chiếu url(#…), href="#…", #id trong <style>) để không trùng id
 * giữa các loài khi cùng nằm trong một trang (đo khung bao, Sổ tay).
 */
export function prefixSvgIds(svg: string, prefix: string): string {
  const ids = new Set<string>();
  for (const m of svg.matchAll(/\sid\s*=\s*("([^"]+)"|'([^']+)')/g)) ids.add(m[2] ?? m[3]);
  if (!ids.size) return svg;
  const has = (v: string) => ids.has(v);
  let out = svg.replace(/(\sid\s*=\s*)(["'])([^"']+)\2/g, (m, a, q, v) => (has(v) ? `${a}${q}${prefix}${v}${q}` : m));
  out = out.replace(/url\(\s*(['"]?)#([^'")\s]+)\1\s*\)/g, (m, q, v) => (has(v) ? `url(${q}#${prefix}${v}${q})` : m));
  out = out.replace(/(href\s*=\s*)(["'])#([^"']+)\2/g, (m, a, q, v) => (has(v) ? `${a}${q}#${prefix}${v}${q}` : m));
  out = out.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style\s*>)/gi, (_m, o, css: string, c) => o + css.replace(new RegExp(`#(${[...ids].map(reEsc).join('|')})(?![\\w-])`, 'g'), `#${prefix}$1`) + c);
  return out;
}

// ---------------------------------------------------------------------------
// Ảnh PNG / WebP
// ---------------------------------------------------------------------------

export interface ImageInfo {
  format: 'png' | 'webp';
  width: number;
  height: number;
  /** có kênh trong suốt (null = không chắc, ví dụ PNG bảng màu có thể có tRNS) */
  alpha: boolean | null;
}

const u32be = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const u24le = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
const ascii = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));

/** Đọc kích thước ảnh PNG/WebP từ phần đầu file (≥ 30 byte). Không nhận ra → null. */
export function imageInfo(b: Uint8Array): ImageInfo | null {
  if (b.length >= 26 && b[0] === 0x89 && ascii(b, 1, 3) === 'PNG' && ascii(b, 12, 4) === 'IHDR') {
    const colorType = b[25];
    const alpha = colorType === 4 || colorType === 6 ? true : colorType === 3 ? null : false;
    return { format: 'png', width: u32be(b, 16), height: u32be(b, 20), alpha };
  }
  if (b.length >= 30 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') {
    const chunk = ascii(b, 12, 4);
    if (chunk === 'VP8X') return { format: 'webp', width: u24le(b, 24) + 1, height: u24le(b, 27) + 1, alpha: (b[20] & 0x10) !== 0 };
    if (chunk === 'VP8L' && b[20] === 0x2f) {
      const bits = (b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24)) >>> 0;
      return { format: 'webp', width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1, alpha: ((bits >>> 28) & 1) === 1 };
    }
    if (chunk === 'VP8 ' && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a) {
      return { format: 'webp', width: (b[26] | (b[27] << 8)) & 0x3fff, height: (b[28] | (b[29] << 8)) & 0x3fff, alpha: false };
    }
  }
  return null;
}

/** n byte đầu của một data URL base64 (data:image/png;base64,…). Không phải base64 → mảng rỗng. */
export function dataUrlHead(dataUrl: string, n = 48): Uint8Array {
  const m = dataUrl.match(/^data:[^,]*;base64,/);
  if (!m) return new Uint8Array(0);
  const b64 = dataUrl.slice(m[0].length, m[0].length + Math.ceil(n / 3) * 4);
  try {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return new Uint8Array(0);
  }
}

// ---------------------------------------------------------------------------
// Dựng CreatureArt
// ---------------------------------------------------------------------------

interface BaseInput {
  id: string;
  /** hành vi của loài (species.json "behavior") – để chọn kiểu chuyển động mặc định */
  behavior?: string;
  spec?: SpeciesArtSpec;
}

function finish(b: BaseInput, w: number, h: number, body: string): CreatureArt {
  const spec = b.spec ?? {};
  const flipped = spec.facing === 'left' ? `<g transform="translate(${w} 0) scale(-1 1)">${body}</g>` : body;
  const art: CreatureArt = {
    id: b.id,
    viewBox: [w, h],
    defs: '',
    layers: [{ name: 'body', role: 'body', svg: flipped }],
    lengthUnits: spec.lengthUnits ?? w,
    animation: spec.animation ?? defaultAnimation(b.behavior),
    cardDetailLevel: 'hi',
  };
  if (spec.spineY !== undefined) art.spineY = spec.spineY;
  if (spec.cycleHz !== undefined) art.cycleHz = spec.cycleHz;
  if (spec.bendAmp !== undefined) art.bendAmp = spec.bendAmp;
  if (spec.displayLengthPx !== undefined) art.displayLengthPx = spec.displayLengthPx;
  return art;
}

/** CreatureArt từ nội dung file SVG (một lớp thân "body", uốn theo kiểu chuyển động). Lỗi đọc file → ném Error. */
export function artFromSvg(b: BaseInput & { svg: string }): CreatureArt {
  const p = parseSvgFile(b.svg);
  if ('error' in p) throw new Error(`Hình ${b.id}.svg: ${p.error}`);
  const [x, y, w, h] = p.viewBox;
  // thuộc tính của thẻ <svg> gốc (xmlns:xlink, fill="none"…) chuyển sang thẻ <g> bọc ngoài để nghĩa của hình không đổi
  let body = `<g${p.carried ? ' ' + p.carried : ''}>${prefixSvgIds(sanitizeSvg(p.inner), `${b.id}__`)}</g>`;
  if (x !== 0 || y !== 0) body = `<g transform="translate(${-x} ${-y})">${body}</g>`;
  return finish(b, w, h, body);
}

/** CreatureArt từ ảnh PNG/WebP dạng data URL (nhúng thẳng vào SVG để thẻ <img> và texture Phaser đều vẽ được). */
export function artFromImage(b: BaseInput & { dataUrl: string; size?: { width: number; height: number } }): CreatureArt {
  const info = b.size ?? imageInfo(dataUrlHead(b.dataUrl));
  if (!info || !(info.width > 0) || !(info.height > 0)) throw new Error(`Hình ${b.id}: không đọc được kích thước ảnh (cần PNG hoặc WebP)`);
  const { width: w, height: h } = info;
  if (!/^data:image\/(png|webp);base64,/.test(b.dataUrl)) throw new Error(`Hình ${b.id}: ảnh phải là data URL PNG/WebP`);
  return finish(b, w, h, `<image href="${b.dataUrl}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/>`);
}
