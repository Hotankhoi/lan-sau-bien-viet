/**
 * Kiểm tra lược đồ CHỦ ĐỀ (mục 7, TR5 – khung dùng lại; luồng L). Logic thuần: không đọc file, không Phaser/DOM.
 * Script `npx tsx scripts/theme/check-theme.ts [id]` đọc thư mục src/themes/<id>/ rồi gọi validateTheme().
 *
 * Lỗi (error) = game sẽ hỏng / hiện sai / vi phạm nguyên tắc (ảnh không rõ giấy phép…) → phải sửa.
 * Cảnh báo (warning) = chạy được nhưng nên xem lại. Thông tin (info) = ghi chú (ví dụ vùng dùng môi trường dự phòng).
 */
import { ART_FILE_EXTS, ART_FILE_REJECTED, artFileName, imageInfo, parseArtSpec, pickArtFiles, svgProblems } from '../theme/art-file';
import type { ThemeUnlock } from '../theme/manifest';
import { normalizeLicense } from './license';
import { validateBank } from './prepost';
import { validateQuestion } from './quiz/model';
import { validateEvents } from './events';
import { validateChapters, validateCharacters, type StoryRefs } from './story';
import { CAN_XAC_MINH, ID_MAX, SPECIES_MAX, type Question, type Tier } from './types';

// ---------------------------------------------------------------------------
// Đầu vào / đầu ra
// ---------------------------------------------------------------------------

/** Các file JSON của một chủ đề (đều bắt buộc; file có thể là mảng rỗng). */
export const THEME_JSON_FILES = [
  'theme.json',
  'species.json',
  'ecosystems.json',
  'questions.json',
  'image-credits.json',
  'prepost-questions.json',
  'lesson-tasks.json',
  'reviewers.json',
  'missions.json',
  'badges.json',
  'achievements.json',
] as const;
export type ThemeJsonFile = (typeof THEME_JSON_FILES)[number];

export type Lang = 'vi' | 'en';

export interface ThemeFiles {
  /** tên thư mục src/themes/<dirId> */
  dirId: string;
  /** nội dung JSON đã đọc (thiếu file → không có khóa) */
  json: Partial<Record<ThemeJsonFile, unknown>>;
  /** file JSON đọc lỗi: tên file → thông báo */
  jsonErrors?: Partial<Record<string, string>>;
  /** tên các file trong art/ */
  artFiles: string[];
  /** nội dung file SVG trong art/ (tên file → chuỗi) */
  svgText?: Record<string, string>;
  /** đầu file (≥ 30 byte) + dung lượng (byte) của ảnh png/webp trong art/ */
  images?: Record<string, { head: Uint8Array; bytes: number }>;
  /** thư mục con của environment/ */
  environmentDirs: string[];
  /** chữ của chủ đề: ngôn ngữ → tên mảng (tên file i18n/<ngôn ngữ>/<mảng>.json) → nội dung */
  i18n: Partial<Record<Lang, Record<string, unknown>>>;
  /** chữ tiếng Việt của ENGINE (src/data/i18n/vi/<mảng>.json): mảng → nội dung. Không có → bỏ qua kiểm tra khóa trỏ vào engine */
  engineI18n?: Record<string, unknown>;
  /** file trong public/ có tồn tại không (ảnh thật). Không có → bỏ qua */
  publicExists?: (path: string) => boolean;
  /** luật thành tựu của engine (src/systems/Achievement.ts): id → loài/vùng mà luật nhắc tới. Không có → bỏ qua */
  achievementRules?: Record<string, { species: string[]; regions: string[] }>;
  /** id nâng cấp của engine (src/config.ts UPGRADES). Không có → bỏ qua */
  upgradeIds?: string[];
  /** C_REGION_IDS trong firestore.rules. Không có → bỏ qua */
  rulesRegionIds?: string[];
  /**
   * Cốt truyện + sự kiện (phần TÙY CHỌN của chủ đề – mục 10 hướng dẫn kỹ thuật): nội dung story/chapters/*.json
   * (tên file → nội dung), story/characters.json, events.json. Không có khóa này / không có file → bỏ qua.
   */
  story?: { chapters: Record<string, unknown>; characters?: unknown; events?: unknown };
}

export type IssueLevel = 'error' | 'warning' | 'info';
export interface ThemeIssue {
  level: IssueLevel;
  /** file/chỗ bị lỗi, ví dụ "species.json [ca_ngua_den]" */
  where: string;
  /** mô tả tiếng Việt */
  message: string;
}

// ---------------------------------------------------------------------------
// Bảng giá trị hợp lệ (khớp src/data/types.ts, src/core/types.ts)
// ---------------------------------------------------------------------------

export const RARITIES = ['thuong_gap', 'it_gap', 'hiem', 'huyen_thoai'] as const;
export const DANGERS = ['an_toan', 'can_than', 'nguy_hiem', 'cuc_ky_nguy_hiem'] as const;
export const IUCNS = ['LC', 'NT', 'VU', 'EN', 'CR', 'NE'] as const;
export const BEHAVIORS = ['static', 'buried', 'drift', 'shy', 'school', 'wander', 'fast_pass', 'camouflage', 'curious', 'deep_glow'] as const;
export const ACTIVE_TIMES = ['day', 'night', 'both'] as const;
export const TIERS = [1, 2, 3] as const;
const SPECIES_TEXT_FIELDS = ['nameVi', 'nameSci', 'nameEn', 'visual', 'appearance', 'description', 'funFact', 'ecoRole'] as const;
/** chữ của mỗi vùng / tầng trong i18n/<ngôn ngữ>/theme.json */
export const REGION_TEXT_KEYS = ['name', 'short', 'label', 'mood', 'blurb'] as const;
export const TIER_TEXT_KEYS = ['name', 'range'] as const;
const LICENSE_CODES = ['cc0', 'pd', 'cc-by', 'cc-by-sa'] as const;
/** giới hạn dung lượng ảnh png/webp của một loài (nhúng vào bản build) */
export const ART_IMAGE_WARN_BYTES = 300 * 1024;
export const ART_IMAGE_MAX_BYTES = 1024 * 1024;
const ID_RE = /^[a-z0-9_]+$/;
const COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const LESSON_MINUTES = [5, 45] as const;

// ---------------------------------------------------------------------------
// Tiện ích
// ---------------------------------------------------------------------------

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const nonEmpty = (v: unknown): v is string => isStr(v) && v.trim() !== '';
const isInt = (v: unknown, min = 0): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const has = <T>(list: readonly T[], v: unknown): v is T => (list as readonly unknown[]).includes(v);
const q = (v: unknown) => JSON.stringify(v);

function lookup(dict: unknown, key: string): unknown {
  let cur = dict;
  for (const part of key.split('.')) {
    if (isObj(cur) && part in cur) cur = cur[part];
    else return undefined;
  }
  return cur;
}

/** thay {tên} trong mẫu chữ */
const fill = (s: string, p?: Record<string, string | number>) => (p ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in p ? String(p[k]) : m)) : s);

/** Ghi chú lỗi: gom theo chỗ (where) để in gọn. */
class Report {
  readonly issues: ThemeIssue[] = [];
  error(where: string, message: string) {
    this.issues.push({ level: 'error', where, message });
  }
  warn(where: string, message: string) {
    this.issues.push({ level: 'warning', where, message });
  }
  info(where: string, message: string) {
    this.issues.push({ level: 'info', where, message });
  }
}

/** Ngữ cảnh dùng chung khi kiểm tra các file sau theme.json + species.json. */
interface Ctx {
  r: Report;
  f: ThemeFiles;
  /** vùng → các tầng */
  regions: Map<string, number[]>;
  species: Map<string, Obj>;
  ecosystems: Set<string>;
  /** khóa i18n có giải nghĩa được không (chủ đề tiếng Việt, rồi engine) – null = không đủ dữ liệu để biết */
  keyOk: (key: string) => boolean | null;
}

// ---------------------------------------------------------------------------
// Điều kiện mở khóa (dùng chung với engine: Progress.ts sau khi tích hợp)
// ---------------------------------------------------------------------------

export interface UnlockGap {
  species: { have: number; need: number } | null;
  upgrades: { id: string; have: number; need: number }[];
}

/**
 * Còn thiếu gì để mở một vùng/tầng theo luật trong theme.json. null = đã mở (hoặc không có luật).
 * @param found số loài đã ghi nhận
 * @param level cấp hiện tại của một nâng cấp
 */
export function unlockGap(rule: ThemeUnlock | null | undefined, found: number, level: (id: string) => number): UnlockGap | null {
  if (!rule) return null;
  const gap: UnlockGap = { species: null, upgrades: [] };
  if (isInt(rule.species, 1) && found < rule.species) gap.species = { have: found, need: rule.species };
  for (const [id, need] of Object.entries(rule.upgrades ?? {})) {
    const have = level(id);
    if (isInt(need, 1) && have < need) gap.upgrades.push({ id, have, need });
  }
  return gap.species || gap.upgrades.length ? gap : null;
}

function checkUnlock(c: Ctx, where: string, raw: unknown) {
  if (raw === undefined) return;
  if (!isObj(raw)) return c.r.error(where, '"unlock" phải là object, ví dụ { "species": 6, "upgrades": { "tank": 2 } }');
  for (const k of Object.keys(raw)) if (k !== 'species' && k !== 'upgrades') c.r.error(where, `"unlock.${k}" không có trong lược đồ (chỉ "species", "upgrades")`);
  if (raw.species !== undefined && !isInt(raw.species, 1)) c.r.error(where, '"unlock.species" phải là số nguyên ≥ 1');
  if (raw.upgrades !== undefined) {
    if (!isObj(raw.upgrades)) c.r.error(where, '"unlock.upgrades" phải là object { "<id nâng cấp>": <cấp> }');
    else
      for (const [id, lv] of Object.entries(raw.upgrades)) {
        if (!isInt(lv, 1)) c.r.error(where, `"unlock.upgrades.${id}" phải là số nguyên ≥ 1`);
        if (c.f.upgradeIds && !c.f.upgradeIds.includes(id)) c.r.error(where, `nâng cấp "${id}" không có trong engine (có: ${c.f.upgradeIds.join(', ')})`);
      }
  }
}

// ---------------------------------------------------------------------------
// theme.json
// ---------------------------------------------------------------------------

function checkManifest(c: Ctx, m: unknown) {
  const W = 'theme.json';
  if (!isObj(m)) return c.r.error(W, 'phải là một object');
  if (m.id !== c.f.dirId) c.r.error(W, `"id" = ${q(m.id)} phải trùng tên thư mục "${c.f.dirId}"`);
  if (!isStr(m.id) || !/^[a-z0-9-]+$/.test(m.id)) c.r.error(W, '"id" chỉ gồm a-z, 0-9, dấu gạch nối (dùng cho VITE_THEME)');
  if (m.schema !== 1) c.r.error(W, `"schema" phải là 1 (đang là ${q(m.schema)}) – engine hiện đọc lược đồ phiên bản 1`);
  if (!Array.isArray(m.regions) || !m.regions.length) c.r.error(W, '"regions" phải là mảng có ít nhất 1 vùng');
  else
    m.regions.forEach((reg, i) => {
      const w = `${W} regions[${i}]`;
      if (!isObj(reg)) return c.r.error(w, 'phải là object { "id", "tiers" }');
      const id = reg.id;
      if (!isStr(id) || !ID_RE.test(id) || id.length > ID_MAX) return c.r.error(w, `id vùng ${q(id)} không hợp lệ (a-z, 0-9, _; tối đa ${ID_MAX} ký tự)`);
      const ww = `${W} [${id}]`;
      if (c.regions.has(id)) c.r.error(ww, 'trùng id vùng');
      const tiers = Array.isArray(reg.tiers) ? reg.tiers : [];
      if (!tiers.length || !tiers.every((t) => has(TIERS, t)) || new Set(tiers).size !== tiers.length) c.r.error(ww, '"tiers" phải là mảng các tầng 1, 2, 3 không trùng (ví dụ [1, 2])');
      c.regions.set(
        id,
        tiers.filter((t): t is number => has(TIERS, t)),
      );
      if (reg.water !== undefined) {
        if (!isObj(reg.water)) c.r.error(ww, '"water" phải là object { "shallow", "deep", "haze", "abyss"? }');
        else {
          for (const k of ['shallow', 'deep', 'haze'] as const) if (!isStr(reg.water[k]) || !COLOR_RE.test(reg.water[k] as string)) c.r.error(ww, `"water.${k}" phải là màu hex, ví dụ "#3FC1D9"`);
          if (reg.water.abyss !== undefined && !(isStr(reg.water.abyss) && COLOR_RE.test(reg.water.abyss))) c.r.error(ww, '"water.abyss" phải là màu hex');
        }
      }
      if (reg.seabed !== undefined) {
        if (!isObj(reg.seabed)) c.r.error(ww, '"seabed" phải là object { "sandTop", "sandBot", "rock", "plant", "coral": [...] }');
        else {
          for (const k of ['sandTop', 'sandBot', 'rock', 'plant'] as const) if (!isStr(reg.seabed[k]) || !COLOR_RE.test(reg.seabed[k] as string)) c.r.error(ww, `"seabed.${k}" phải là màu hex`);
          const co = reg.seabed.coral;
          if (!Array.isArray(co) || co.length < 1 || co.length > 6 || !co.every((x) => isStr(x) && COLOR_RE.test(x))) c.r.error(ww, '"seabed.coral" phải là mảng 1–6 màu hex');
        }
      }
      if (reg.map !== undefined) {
        const mp = reg.map;
        if (!isObj(mp) || !isNum(mp.lon) || !isNum(mp.lat) || Math.abs(mp.lon) > 180 || Math.abs(mp.lat) > 90) c.r.error(ww, '"map" phải là { "lon": kinh độ, "lat": vĩ độ } (số)');
        else if (mp.label !== undefined && mp.label !== 'above' && mp.label !== 'below') c.r.error(ww, '"map.label" chỉ nhận "above" hoặc "below"');
      } else c.r.info(ww, 'chưa có "map" (kinh độ/vĩ độ trên bản đồ) – bản đồ sẽ tự xếp chấm vùng sau khi tích hợp');
      checkUnlock(c, ww, reg.unlock);
      const known = new Set(['id', 'tiers', 'water', 'seabed', 'map', 'unlock']);
      for (const k of Object.keys(reg)) if (!known.has(k)) c.r.warn(ww, `trường "${k}" không có trong lược đồ – engine bỏ qua`);
    });
  if (!isStr(m.defaultRegion) || !c.regions.has(m.defaultRegion)) c.r.error(W, `"defaultRegion" = ${q(m.defaultRegion)} phải là id một vùng trong "regions"`);
  else if (isObj((m.regions as Obj[]).find((x) => isObj(x) && x.id === m.defaultRegion)?.unlock)) c.r.warn(W, `vùng mặc định "${m.defaultRegion}" luôn mở – "unlock" của nó bị bỏ qua`);
  if (!isObj(m.tiers)) c.r.error(W, '"tiers" phải là object { "1": {...}, "2": {...}, "3": {...} }');
  else
    for (const n of ['1', '2', '3']) {
      const t = m.tiers[n];
      if (!isObj(t) || !isNum(t.depthTop) || !isNum(t.depthBottom) || t.depthTop < 0 || t.depthBottom <= t.depthTop) {
        c.r.error(W, `"tiers.${n}" cần { "depthTop", "depthBottom" } là số, 0 ≤ depthTop < depthBottom (engine luôn dựng đủ 3 tầng)`);
        continue;
      }
      checkUnlock(c, `${W} tiers.${n}`, t.unlock);
    }
  if (!isObj(m.ecosystemIcons)) c.r.error(W, '"ecosystemIcons" phải là object { "<id hệ sinh thái>": "<biểu tượng>" }');
}

// ---------------------------------------------------------------------------
// i18n của chủ đề
// ---------------------------------------------------------------------------

function checkI18n(c: Ctx) {
  const vi = c.f.i18n.vi ?? {};
  const en = c.f.i18n.en;
  if (!isObj(vi.theme)) c.r.error('i18n/vi/theme.json', 'thiếu file chữ tiếng Việt của chủ đề (tên vùng, tên tầng)');
  for (const [lang, dict] of [
    ['vi', vi],
    ['en', en],
  ] as const) {
    if (!dict) continue;
    const W = `i18n/${lang}/theme.json`;
    const add = lang === 'vi' ? c.r.error.bind(c.r) : c.r.warn.bind(c.r);
    const suffix = lang === 'vi' ? ' (giao diện sẽ hiện mã khóa)' : ' (dùng tiếng Việt thay thế)';
    if (lang === 'en' && !isObj(dict.theme)) {
      c.r.warn(W, 'chưa có chữ tiếng Anh của chủ đề – tiếng Anh dùng tiếng Việt thay thế');
      continue;
    }
    for (const id of c.regions.keys()) for (const k of REGION_TEXT_KEYS) if (!nonEmpty(lookup(dict, `theme.region.${id}.${k}`))) add(W, `thiếu "region.${id}.${k}"${suffix}`);
    for (const n of TIERS) for (const k of TIER_TEXT_KEYS) if (!nonEmpty(lookup(dict, `theme.tier.${n}.${k}`))) add(W, `thiếu "tier.${n}.${k}"${suffix}`);
  }
  if (!en) c.r.info('i18n/en/', 'chưa có thư mục chữ tiếng Anh của chủ đề – tiếng Anh dùng tiếng Việt thay thế');
  // tên mảng của chủ đề không được trùng mảng của engine
  if (c.f.engineI18n)
    for (const lang of ['vi', 'en'] as const)
      for (const ns of Object.keys(c.f.i18n[lang] ?? {})) if (ns in c.f.engineI18n) c.r.error(`i18n/${lang}/${ns}.json`, `tên mảng "${ns}" trùng mảng chữ của engine (src/data/i18n/vi/${ns}.json) – đổi tên file`);
  // bản dịch nội dung: { "<id>": { "<trường>": "…" } } – id và trường phải có ở bản gốc
  const sources: Record<string, Map<string, Obj>> = { species: c.species, ecosystems: listById(c.f.json['ecosystems.json']), achievements: listById(c.f.json['achievements.json']) };
  for (const lang of ['vi', 'en'] as const)
    for (const [ns, items] of Object.entries(sources)) {
      const tr = c.f.i18n[lang]?.[ns];
      if (tr === undefined) continue;
      const W = `i18n/${lang}/${ns}.json`;
      if (!isObj(tr)) {
        c.r.error(W, 'phải là object { "<id>": { "<trường>": "<bản dịch>" } }');
        continue;
      }
      for (const [id, fields] of Object.entries(tr)) {
        const orig = items.get(id);
        if (!orig) c.r.warn(W, `"${id}" không có trong ${ns}.json – bản dịch bị bỏ qua`);
        else if (!isObj(fields)) c.r.error(W, `"${id}" phải là object các trường đã dịch`);
        else for (const [k, v] of Object.entries(fields)) if (!isStr(v) || !isStr(orig[k])) c.r.warn(W, `"${id}.${k}" – chỉ dịch được trường chữ đã có ở bản gốc`);
      }
    }
}

function listById(v: unknown): Map<string, Obj> {
  const m = new Map<string, Obj>();
  if (Array.isArray(v)) for (const x of v) if (isObj(x) && isStr(x.id)) m.set(x.id, x);
  return m;
}

// ---------------------------------------------------------------------------
// species.json + art/
// ---------------------------------------------------------------------------

function checkEcosystems(c: Ctx, raw: unknown, icons: unknown) {
  const W = 'ecosystems.json';
  if (!Array.isArray(raw) || !raw.length) return c.r.error(W, 'phải là mảng có ít nhất 1 hệ sinh thái');
  raw.forEach((e, i) => {
    if (!isObj(e) || !isStr(e.id) || !ID_RE.test(e.id)) return c.r.error(`${W} [${i}]`, 'cần "id" (a-z, 0-9, _)');
    const w = `${W} [${e.id}]`;
    if (c.ecosystems.has(e.id)) c.r.error(w, 'trùng id');
    c.ecosystems.add(e.id);
    for (const k of ['name', 'summary', 'threats']) if (!nonEmpty(e[k])) c.r.error(w, `thiếu "${k}" (chưa có nội dung đã xác minh thì ghi "${CAN_XAC_MINH}")`);
    if (isObj(icons) && !nonEmpty(icons[e.id])) c.r.warn('theme.json', `"ecosystemIcons" chưa có biểu tượng cho hệ sinh thái "${e.id}"`);
  });
  if (isObj(icons)) for (const k of Object.keys(icons)) if (!c.ecosystems.has(k)) c.r.warn('theme.json', `"ecosystemIcons.${k}" không thuộc hệ sinh thái nào trong ecosystems.json`);
}

function checkSpecies(c: Ctx, raw: unknown) {
  const W = 'species.json';
  if (!Array.isArray(raw) || !raw.length) return c.r.error(W, 'phải là mảng có ít nhất 1 loài');
  if (raw.length > SPECIES_MAX) c.r.error(W, `có ${raw.length} loài – vượt giới hạn ${SPECIES_MAX} của máy chủ lớp học (SPECIES_MAX)`);
  const unverified: string[] = [];
  const flagged: string[] = [];
  raw.forEach((s, i) => {
    if (!isObj(s) || !isStr(s.id)) return c.r.error(`${W} [${i}]`, 'mỗi loài là một object có "id"');
    const id = s.id;
    const w = `${W} [${id}]`;
    if (!ID_RE.test(id) || id.length > ID_MAX) c.r.error(w, `id chỉ gồm a-z, 0-9, _ (không dấu), tối đa ${ID_MAX} ký tự`);
    if (c.species.has(id)) c.r.error(w, 'trùng id');
    c.species.set(id, s);
    for (const k of SPECIES_TEXT_FIELDS) {
      if (!nonEmpty(s[k])) c.r.error(w, `thiếu "${k}" (chưa có nội dung đã xác minh thì ghi "${CAN_XAC_MINH}")`);
      else if (s[k] === CAN_XAC_MINH && !unverified.includes(id)) unverified.push(id);
    }
    if (s.nameVi === CAN_XAC_MINH) c.r.error(w, '"nameVi" là tên hiển thị – không để CAN_XAC_MINH');
    const tiers = isStr(s.region) ? c.regions.get(s.region) : undefined;
    if (!tiers) c.r.error(w, `"region" = ${q(s.region)} không có trong theme.json (có: ${[...c.regions.keys()].join(', ')})`);
    else if (!tiers.includes(s.tier as number)) c.r.error(w, `vùng "${s.region}" không có tầng ${q(s.tier)} (có: ${tiers.join(', ')})`);
    if (!has(RARITIES, s.rarity)) c.r.error(w, `"rarity" phải là một trong: ${RARITIES.join(', ')}`);
    if (!has(DANGERS, s.danger)) c.r.error(w, `"danger" phải là một trong: ${DANGERS.join(', ')}`);
    if (!has(IUCNS, s.iucn)) c.r.error(w, `"iucn" phải là một trong: ${IUCNS.join(', ')} (chưa rõ → "NE")`);
    if (!has(BEHAVIORS, s.behavior)) c.r.error(w, `"behavior" phải là một trong: ${BEHAVIORS.join(', ')}`);
    if (!(isNum(s.sizeCm) && s.sizeCm > 0)) c.r.error(w, '"sizeCm" phải là số > 0 (kích thước hiển thị trong game tính theo số này)');
    if (!isStr(s.ecosystem) || !c.ecosystems.has(s.ecosystem)) c.r.error(w, `"ecosystem" = ${q(s.ecosystem)} không có trong ecosystems.json`);
    if (typeof s.redBookVN !== 'boolean') c.r.error(w, '"redBookVN" phải là true hoặc false');
    if ((s.danger === 'nguy_hiem' || s.danger === 'cuc_ky_nguy_hiem') && !nonEmpty(s.dangerNote)) c.r.error(w, 'loài nguy hiểm cần "dangerNote" (lời dặn an toàn)');
    if ((has(['VU', 'EN', 'CR'], s.iucn) || s.redBookVN === true) && !nonEmpty(s.conservation)) c.r.warn(w, 'loài cần bảo vệ nên có "conservation"');
    if (s.tier === 3 && s.behavior !== 'deep_glow') c.r.warn(w, 'loài tầng 3 nhưng "behavior" không phải "deep_glow"');
    if (s.activeTime !== undefined && !has(ACTIVE_TIMES, s.activeTime)) c.r.error(w, `"activeTime" phải là một trong: ${ACTIVE_TIMES.join(', ')}`);
    if (s.sources !== undefined && !(Array.isArray(s.sources) && s.sources.every((x) => isObj(x) && nonEmpty(x.title) && (x.url === undefined || (isStr(x.url) && /^https:\/\//.test(x.url))))))
      c.r.error(w, '"sources" phải là mảng { "title": "…", "url": "https://…" (tùy chọn) }');
    if (s.lastVerified !== undefined && s.lastVerified !== null && !(isStr(s.lastVerified) && /^\d{4}-\d{2}-\d{2}/.test(s.lastVerified))) c.r.error(w, '"lastVerified" phải là ngày ISO (YYYY-MM-DD) hoặc null');
    if (s.needsVerification === true) flagged.push(id);
    for (const e of parseArtSpec(s.art).errors) c.r.error(w, e);
  });
  if (flagged.length) c.r.warn(W, `${flagged.length} loài đánh dấu "needsVerification" (cần đội dự án kiểm chứng; bị loại khỏi câu hỏi tự sinh): ${flagged.join(', ')}`);
  if (unverified.length) c.r.warn(W, `${unverified.length} loài còn trường "${CAN_XAC_MINH}" (giao diện hiện "Đang cập nhật"): ${unverified.join(', ')}`);
  for (const [reg, tiers] of c.regions)
    for (const t of tiers) if (![...c.species.values()].some((s) => s.region === reg && s.tier === t)) c.r.warn('species.json', `vùng "${reg}" tầng ${t} chưa có loài nào (lượt lặn sẽ không có sinh vật)`);
}

function checkArt(c: Ctx) {
  const W = 'art/';
  const byId = new Map<string, string[]>();
  for (const name of c.f.artFiles) {
    const m = name.match(/^(.+)\.([^.]+)$/);
    const ext = m?.[2].toLowerCase() ?? '';
    if (ext === 'ts') {
      byId.set(m![1], [...(byId.get(m![1]) ?? []), name]);
      continue;
    }
    if (has(ART_FILE_REJECTED, ext)) {
      c.r.error(W + name, `không nhận ảnh .${ext} (cần nền trong suốt) – dùng .svg, .webp hoặc .png`);
      continue;
    }
    const f = artFileName(name);
    if (!f) {
      if (has(ART_FILE_EXTS, ext)) c.r.error(W + name, 'tên file phải đúng id loài (a-z, 0-9, _), ví dụ ca_ngua_den.svg');
      else c.r.warn(W + name, 'file lạ – engine bỏ qua (chỉ đọc <id>.ts, <id>.svg, <id>.webp, <id>.png)');
      continue;
    }
    byId.set(f.id, [...(byId.get(f.id) ?? []), name]);
  }
  const picked = pickArtFiles(c.f.artFiles.filter((n) => !n.endsWith('.ts'))).files;
  for (const [id, names] of byId) {
    if (!c.species.has(id)) {
      c.r.warn(W + names.join(', '), `không có loài "${id}" trong species.json – file bị bỏ qua`);
      continue;
    }
    if (names.length > 1) {
      const used = names.find((n) => n.endsWith('.ts')) ?? picked.get(id)?.path;
      c.r.warn(W + id, `có ${names.length} file hình (${names.join(', ')}) – engine chỉ dùng ${used} (thứ tự: .ts → .svg → .webp → .png)`);
    }
    const file = names.find((n) => n.endsWith('.ts')) ? null : picked.get(id)?.path;
    if (!file) continue;
    if (file.endsWith('.svg')) {
      const text = c.f.svgText?.[file];
      if (text === undefined) continue;
      const p = svgProblems(text);
      for (const e of p.errors) c.r.error(W + file, e);
      for (const e of p.warnings) c.r.warn(W + file, e);
    } else {
      const img = c.f.images?.[file];
      if (!img) continue;
      const info = imageInfo(img.head);
      if (!info) c.r.error(W + file, 'không đọc được ảnh (file hỏng hoặc không phải PNG/WebP thật)');
      else {
        if (info.alpha === false) c.r.warn(W + file, 'ảnh không có kênh trong suốt – nền sẽ hiện thành khung chữ nhật quanh con vật');
        if (Math.max(info.width, info.height) > 2048) c.r.warn(W + file, `ảnh ${info.width}×${info.height} px – nên thu nhỏ (cạnh dài ≤ 1024 px)`);
      }
      if (img.bytes > ART_IMAGE_MAX_BYTES) c.r.error(W + file, `ảnh nặng ${Math.round(img.bytes / 1024)} KB – tối đa ${ART_IMAGE_MAX_BYTES / 1024} KB (ảnh được nhúng vào mã game)`);
      else if (img.bytes > ART_IMAGE_WARN_BYTES) c.r.warn(W + file, `ảnh nặng ${Math.round(img.bytes / 1024)} KB – nên ≤ ${ART_IMAGE_WARN_BYTES / 1024} KB (ảnh được nhúng vào mã game)`);
    }
  }
  const noArt = [...c.species.keys()].filter((id) => !byId.has(id));
  if (noArt.length) c.r.warn(W, `${noArt.length} loài chưa có hình (dùng hình tạm): ${noArt.join(', ')}`);
}

// ---------------------------------------------------------------------------
// Ảnh thật (image-credits.json)
// ---------------------------------------------------------------------------

function checkCredits(c: Ctx, raw: unknown) {
  const W = 'image-credits.json';
  if (!Array.isArray(raw)) return c.r.error(W, 'phải là mảng (chưa có ảnh thật thì để [])');
  const seen = new Set<string>();
  let pending = 0;
  raw.forEach((x, i) => {
    if (!isObj(x)) return c.r.error(`${W} [${i}]`, 'phải là object');
    const id = isStr(x.speciesId) ? x.speciesId : `#${i}`;
    const w = `${W} [${id}]`;
    if (!c.species.has(id)) c.r.error(w, `"speciesId" ${q(x.speciesId)} không có trong species.json`);
    if (seen.has(id)) c.r.error(w, 'trùng loài – mỗi loài một ảnh thật');
    seen.add(id);
    if (!has(LICENSE_CODES, x.licenseCode)) c.r.error(w, `"licenseCode" phải là một trong: ${LICENSE_CODES.join(', ')} (chỉ nhận CC0, Public Domain, CC BY, CC BY-SA)`);
    const norm = normalizeLicense(isStr(x.license) ? x.license : null);
    if (!norm) c.r.error(w, `"license" = ${q(x.license)} không phải giấy phép được nhận (CC0, Public Domain, CC BY, CC BY-SA; không NC/ND)`);
    else if (norm !== x.licenseCode) c.r.error(w, `"license" (${x.license}) không khớp "licenseCode" (${x.licenseCode})`);
    if (!isStr(x.licenseUrl) || !/^https:\/\/creativecommons\.org\//.test(x.licenseUrl)) c.r.error(w, '"licenseUrl" phải là link https://creativecommons.org/… của giấy phép');
    if (!isStr(x.sourceUrl) || !/^https:\/\//.test(x.sourceUrl)) c.r.error(w, '"sourceUrl" phải là link https:// tới trang gốc của ảnh');
    if (!nonEmpty(x.author)) (x.licenseCode === 'cc-by' || x.licenseCode === 'cc-by-sa' ? c.r.error : c.r.warn).call(c.r, w, '"author" (tác giả) trống – CC BY/CC BY-SA bắt buộc ghi tác giả');
    for (const k of ['file', 'thumb'] as const) {
      const p = x[k];
      if (!isStr(p) || !/^species\/[a-z0-9_-]+\.(webp|png|jpe?g)$/.test(p)) c.r.error(w, `"${k}" phải là đường dẫn trong public/, dạng "species/<tên>.webp"`);
      else if (c.f.publicExists && !c.f.publicExists(p)) (k === 'file' ? c.r.error : c.r.warn).call(c.r, w, `không thấy file public/${p}`);
    }
    if (!has(['inaturalist', 'wikimedia'], x.source)) c.r.warn(w, `"source" = ${q(x.source)} – giao diện chỉ biết "inaturalist" và "wikimedia"`);
    if (!isStr(x.changes)) c.r.error(w, '"changes" phải là chuỗi (ví dụ "Đã thu nhỏ và chuyển sang WebP")');
    if (!isStr(x.retrievedAt)) c.r.error(w, '"retrievedAt" phải là thời điểm ISO lúc tải ảnh');
    if (typeof x.verifiedByHuman !== 'boolean') c.r.error(w, '"verifiedByHuman" phải là true/false');
    else if (!x.verifiedByHuman) pending++;
  });
  if (pending) c.r.warn(W, `${pending} ảnh chưa được người duyệt đúng loài ("verifiedByHuman": false) – giao diện ghi "đang chờ duyệt"`);
}

// ---------------------------------------------------------------------------
// Câu hỏi, kiểm tra trước/sau, nhiệm vụ, huy hiệu, thành tựu, người thẩm định
// ---------------------------------------------------------------------------

function checkQuestions(c: Ctx, raw: unknown) {
  const W = 'questions.json';
  if (!isObj(raw) || !Array.isArray(raw.questions)) return c.r.error(W, 'phải có dạng { "questions": [ … ] } (chưa có câu thì để mảng rỗng)');
  if (!raw.questions.length) c.r.warn(W, 'ngân hàng câu hỏi rỗng – giáo viên chỉ dùng được câu tự soạn (sinh câu: npm run questions -- --write)');
  const ids = new Set<string>();
  const speciesIds = new Set(c.species.keys());
  const err = lookup(c.f.engineI18n, 'teacher.err');
  for (const qq of raw.questions) {
    const id = isObj(qq) && isStr(qq.id) ? qq.id : '?';
    const w = `${W} [${id}]`;
    if (ids.has(id)) c.r.error(w, 'trùng id câu hỏi');
    ids.add(id);
    for (const iss of validateQuestion(qq, { speciesIds })) {
      const tpl = lookup(err, iss.code);
      c.r.error(w, `${iss.field}: ${isStr(tpl) ? fill(tpl, iss.params) : iss.code}`);
    }
    if (isObj(qq) && isStr(qq.topic) && qq.topic.startsWith('vung_') && !c.regions.has(qq.topic.slice(5))) c.r.warn(w, `topic "${qq.topic}" không trỏ vùng nào của chủ đề – lọc theo vùng sẽ không chọn được câu này`);
  }
}

function checkPrepost(c: Ctx, raw: unknown) {
  const W = 'prepost-questions.json';
  if (!Array.isArray(raw)) return c.r.error(W, 'phải là mảng câu hỏi (chưa có thì để [])');
  if (!raw.length) return c.r.warn(W, 'chưa có câu cho bài kiểm tra trước/sau (?mode=pretest sẽ có 0 câu)');
  for (const e of validateBank(raw as Question[])) (/ít nhất/.test(e) ? c.r.warn : c.r.error).call(c.r, W, e);
  for (const x of raw) if (isObj(x) && x.speciesId !== null && x.speciesId !== undefined && !c.species.has(String(x.speciesId))) c.r.error(`${W} [${x.id}]`, `"speciesId" ${q(x.speciesId)} không có trong species.json`);
}

/** Mục tiêu nhiệm vụ (MissionGoal) – dùng chung cho missions.json và lesson-tasks.json. */
function checkGoal(c: Ctx, w: string, g: unknown) {
  const kinds = ['photo_species', 'photo_stars', 'trash', 'dives', 'no_coral_dive', 'night_dive'];
  if (!isObj(g) || !has(kinds, g.kind)) return c.r.error(w, `"goal.kind" phải là một trong: ${kinds.join(', ')}`);
  if (!isInt(g.count, 1)) c.r.error(w, '"goal.count" phải là số nguyên ≥ 1');
  if (g.kind === 'photo_stars' && g.minStars !== 2 && g.minStars !== 3) c.r.error(w, '"goal.minStars" phải là 2 hoặc 3');
  if (g.region !== undefined && !c.regions.has(String(g.region))) c.r.error(w, `"goal.region" = ${q(g.region)} không có trong theme.json`);
  if (g.tier !== undefined) {
    if (!has(TIERS, g.tier)) c.r.error(w, '"goal.tier" phải là 1, 2 hoặc 3');
    else if (![...c.regions.values()].some((t) => t.includes(g.tier as number))) c.r.warn(w, `không vùng nào có tầng ${g.tier} – nhiệm vụ không làm được`);
  }
}

function checkKey(c: Ctx, w: string, field: string, key: unknown, required = true) {
  if (!nonEmpty(key)) return required ? c.r.error(w, `thiếu "${field}" (khóa chữ i18n)`) : undefined;
  const ok = c.keyOk(key);
  if (ok === false) c.r.error(w, `khóa chữ "${key}" (${field}) không có trong i18n/vi của chủ đề lẫn engine – giao diện sẽ hiện mã khóa`);
}

function checkMissions(c: Ctx, raw: unknown) {
  const W = 'missions.json';
  if (!Array.isArray(raw)) return c.r.error(W, 'phải là mảng nhiệm vụ (chưa có thì để [])');
  if (!raw.length) c.r.warn(W, 'không có nhiệm vụ hằng ngày');
  const ids = new Set<string>();
  raw.forEach((m, i) => {
    if (!isObj(m) || !isStr(m.id) || !ID_RE.test(m.id)) return c.r.error(`${W} [${i}]`, 'cần "id" (a-z, 0-9, _)');
    const w = `${W} [${m.id}]`;
    if (ids.has(m.id)) c.r.error(w, 'trùng id');
    ids.add(m.id);
    checkKey(c, w, 'titleKey', m.titleKey);
    checkGoal(c, w, m.goal);
    if (!isInt(m.reward, 1)) c.r.error(w, '"reward" (Điểm Xanh) phải là số nguyên ≥ 1');
    if (m.weight !== undefined && !(isNum(m.weight) && m.weight > 0)) c.r.error(w, '"weight" phải là số > 0');
  });
}

function checkLessonTasks(c: Ctx, raw: unknown) {
  const W = 'lesson-tasks.json';
  if (!Array.isArray(raw) || !raw.length) return c.r.error(W, 'cần ít nhất 1 nhiệm vụ tiết học (màn "Tạo tiết học" mở sẵn nhiệm vụ đầu tiên)');
  const ids = new Set<string>();
  raw.forEach((t, i) => {
    if (!isObj(t) || !isStr(t.id) || !ID_RE.test(t.id) || t.id.length > 40) return c.r.error(`${W} [${i}]`, 'cần "id" (a-z, 0-9, _; tối đa 40 ký tự – nằm trong link tiết học)');
    const w = `${W} [${t.id}]`;
    if (ids.has(t.id)) c.r.error(w, 'trùng id');
    ids.add(t.id);
    const tiers = isStr(t.region) ? c.regions.get(t.region) : undefined;
    if (!tiers) c.r.error(w, `"region" = ${q(t.region)} không có trong theme.json`);
    else if (!tiers.includes(t.tier as number)) c.r.error(w, `vùng "${t.region}" không có tầng ${q(t.tier)}`);
    checkKey(c, w, 'titleKey', t.titleKey);
    if (t.descKey !== undefined) checkKey(c, w, 'descKey', t.descKey);
    else if (c.keyOk(`lesson.taskDesc.${t.id}`) === false) c.r.warn(w, `chưa có mô tả: thêm "descKey" (khóa chữ trong i18n của chủ đề) – engine hiện đọc "lesson.taskDesc.${t.id}"`);
    checkGoal(c, w, t.goal);
    if (!isInt(t.minutes, LESSON_MINUTES[0]) || t.minutes > LESSON_MINUTES[1]) c.r.error(w, `"minutes" phải là số nguyên ${LESSON_MINUTES[0]}–${LESSON_MINUTES[1]}`);
  });
}

function checkBadges(c: Ctx, raw: unknown) {
  const W = 'badges.json';
  if (!Array.isArray(raw)) return c.r.error(W, 'phải là mảng huy hiệu (chưa có thì để [])');
  const ids = new Set<string>();
  const sp = [...c.species.values()];
  const isProt = (s: Obj) => s.redBookVN === true || has(['VU', 'EN', 'CR'], s.iucn);
  raw.forEach((b, i) => {
    if (!isObj(b) || !isStr(b.id) || !ID_RE.test(b.id)) return c.r.error(`${W} [${i}]`, 'cần "id" (a-z, 0-9, _)');
    const w = `${W} [${b.id}]`;
    if (ids.has(b.id)) c.r.error(w, 'trùng id');
    ids.add(b.id);
    if (!nonEmpty(b.icon)) c.r.error(w, 'thiếu "icon"');
    checkKey(c, w, 'nameKey', b.nameKey);
    checkKey(c, w, 'descKey', b.descKey);
    const rule = b.rule;
    const kinds = ['species_group', 'trash_total', 'night_dives', 'three_star_photos', 'streak'];
    if (!isObj(rule) || !has(kinds, rule.kind)) return c.r.error(w, `"rule.kind" phải là một trong: ${kinds.join(', ')}`);
    if (rule.kind !== 'species_group') {
      if (!isInt(rule.count, 1)) c.r.error(w, '"rule.count" phải là số nguyên ≥ 1');
      return;
    }
    if (rule.count !== undefined && !isInt(rule.count, 1)) c.r.error(w, '"rule.count" phải là số nguyên ≥ 1');
    let members: Obj[] = [];
    if (rule.group === 'region') {
      if (!c.regions.has(String(rule.value))) return c.r.error(w, `"rule.value" = ${q(rule.value)} không phải vùng của chủ đề`);
      members = sp.filter((s) => s.region === rule.value);
    } else if (rule.group === 'ecosystem') {
      if (!c.ecosystems.has(String(rule.value))) return c.r.error(w, `"rule.value" = ${q(rule.value)} không phải hệ sinh thái trong ecosystems.json`);
      members = sp.filter((s) => s.ecosystem === rule.value);
    } else if (rule.group === 'tier') {
      if (!has(['1', '2', '3'], rule.value)) return c.r.error(w, '"rule.value" của nhóm tầng phải là "1", "2" hoặc "3" (chuỗi)');
      members = sp.filter((s) => String(s.tier) === rule.value);
    } else if (rule.group === 'protected') members = sp.filter(isProt);
    else return c.r.error(w, '"rule.group" phải là region, ecosystem, tier hoặc protected');
    if (!members.length) c.r.warn(w, 'nhóm không có loài nào – huy hiệu sẽ đạt ngay khi mở game');
    else if (isInt(rule.count, 1) && rule.count > members.length) c.r.error(w, `cần ${rule.count} loài nhưng nhóm chỉ có ${members.length} – không bao giờ đạt`);
  });
}

function checkAchievements(c: Ctx, raw: unknown) {
  const W = 'achievements.json';
  if (!Array.isArray(raw)) return c.r.error(W, 'phải là mảng thành tựu (chưa có thì để [])');
  const ids = new Set<string>();
  const rules = c.f.achievementRules;
  const sp = [...c.species.values()];
  raw.forEach((a, i) => {
    if (!isObj(a) || !isStr(a.id)) return c.r.error(`${W} [${i}]`, 'cần "id"');
    const w = `${W} [${a.id}]`;
    if (ids.has(a.id)) c.r.error(w, 'trùng id');
    ids.add(a.id);
    for (const k of ['name', 'desc', 'icon']) if (!nonEmpty(a[k])) c.r.error(w, `thiếu "${k}"`);
    if (!rules) return;
    const rule = rules[a.id];
    if (!rule) return c.r.warn(w, 'engine không có luật cho thành tựu này (src/systems/Achievement.ts) – không bao giờ đạt');
    const missing = rule.species.filter((id) => !c.species.has(id));
    if (missing.length) c.r.warn(w, `luật của engine cần loài ${missing.join(', ')} (không có trong chủ đề) – không bao giờ đạt`);
    const outside = rule.regions.filter((r) => !c.regions.has(r));
    if (outside.length) c.r.warn(w, `luật của engine nói về vùng ${outside.join(', ')} (không có trong chủ đề) – thành tựu sẽ đạt ngay`);
    if (a.id === 'light_in_dark' && !sp.some((s) => s.tier === 3)) c.r.warn(w, 'chủ đề không có loài tầng 3 – thành tựu sẽ đạt ngay');
    if (a.id === 'protector' && !sp.some((s) => s.redBookVN === true || has(['VU', 'EN', 'CR'], s.iucn))) c.r.warn(w, 'chủ đề không có loài cần bảo vệ – thành tựu sẽ đạt ngay');
  });
}

function checkReviewers(c: Ctx, raw: unknown) {
  const W = 'reviewers.json';
  if (!isObj(raw) || !('global' in raw) || !isObj(raw.species)) return c.r.error(W, 'phải có dạng { "global": null, "species": {} }');
  for (const id of Object.keys(raw.species)) if (!c.species.has(id)) c.r.warn(W, `"species.${id}" không có trong species.json`);
}

function checkEnvironment(c: Ctx) {
  for (const d of c.f.environmentDirs) if (!c.regions.has(d)) c.r.warn(`environment/${d}/`, 'không thuộc vùng nào trong theme.json – bị bỏ qua');
  for (const reg of c.regions.keys()) if (!c.f.environmentDirs.includes(reg)) c.r.info(`environment/${reg}/`, 'chưa có hình môi trường riêng – dùng môi trường dự phòng tô theo màu "water"/"seabed" của vùng');
}

function checkServer(c: Ctx) {
  const ids = c.f.rulesRegionIds;
  if (!ids) return;
  const extra = [...c.regions.keys()].filter((r) => !ids.includes(r));
  if (extra.length) c.r.warn('firestore.rules', `vùng ${extra.join(', ')} chưa có trong C_REGION_IDS – lớp học trực tuyến sẽ từ chối đề/bài về nhà lọc theo vùng này (sửa rules + test rules)`);
}

// ---------------------------------------------------------------------------
// Cốt truyện + sự kiện (tùy chọn; hàm kiểm tra của src/core/story.ts, src/core/events.ts)
// ---------------------------------------------------------------------------

function checkStory(c: Ctx) {
  const st = c.f.story;
  if (!st) return;
  const chapters = Object.entries(st.chapters).sort(([a], [b]) => a.localeCompare(b));
  if (!chapters.length && st.characters === undefined && st.events === undefined) return;
  const charIds: string[] = [];
  if (chapters.length || st.characters !== undefined) {
    for (const e of validateCharacters(st.characters ?? [])) c.r.error('story/characters.json', e);
    if (Array.isArray(st.characters)) for (const ch of st.characters) if (isObj(ch) && isStr(ch.id)) charIds.push(ch.id);
  }
  const refs: StoryRefs = {
    species: [...c.species].map(([id, sp]) => ({ id, region: String(sp.region), tier: Number(sp.tier) as Tier, ecosystem: String(sp.ecosystem) })),
    regions: [...c.regions].map(([id, tiers]) => ({ id, tiers: tiers as Tier[] })),
    ecosystems: [...c.ecosystems],
    characters: charIds,
  };
  for (const e of validateChapters(
    chapters.map(([, v]) => v),
    refs,
  ))
    c.r.error('story/chapters/', e);
  const unreviewed = chapters.filter(([, v]) => isObj(v) && v.reviewed !== true).map(([name]) => name);
  if (unreviewed.length) c.r.warn('story/chapters/', `${unreviewed.length} chương chưa duyệt nội dung (reviewed: false): ${unreviewed.join(', ')} – cần người có chuyên môn duyệt`);
  if (st.events !== undefined) {
    for (const e of validateEvents(st.events, refs)) c.r.error('events.json', e);
    const evUnreviewed = Array.isArray(st.events) ? st.events.filter((v) => isObj(v) && v.reviewed !== true).map((v) => String((v as Obj).id)) : [];
    if (evUnreviewed.length) c.r.warn('events.json', `${evUnreviewed.length} sự kiện chưa duyệt nội dung (reviewed: false): ${evUnreviewed.join(', ')}`);
  }
  c.r.info('story', `${chapters.length} chương, ${charIds.length} nhân vật, ${Array.isArray(st.events) ? st.events.length : 0} sự kiện`);
}

// ---------------------------------------------------------------------------
// Hàm chính
// ---------------------------------------------------------------------------

/** Kiểm tra toàn bộ một chủ đề. Trả về danh sách vấn đề (rỗng = hoàn toàn hợp lệ). */
export function validateTheme(f: ThemeFiles): ThemeIssue[] {
  const r = new Report();
  const themeVi = f.i18n.vi ?? {};
  const c: Ctx = {
    r,
    f,
    regions: new Map(),
    species: new Map(),
    ecosystems: new Set(),
    keyOk: (key) => {
      if (isStr(lookup(themeVi, key))) return true;
      if (!f.engineI18n) return null;
      return isStr(lookup(f.engineI18n, key));
    },
  };
  for (const [file, msg] of Object.entries(f.jsonErrors ?? {})) r.error(file, `không đọc được JSON: ${msg}`);
  for (const file of THEME_JSON_FILES) if (!(file in f.json) && !f.jsonErrors?.[file]) r.error(file, 'thiếu file (engine import file này lúc build – chưa có nội dung thì để [] hoặc {} theo mẫu chủ đề mau-chu-de)');
  checkManifest(c, f.json['theme.json']);
  checkEcosystems(c, f.json['ecosystems.json'], isObj(f.json['theme.json']) ? f.json['theme.json'].ecosystemIcons : undefined);
  checkSpecies(c, f.json['species.json']);
  checkI18n(c);
  checkArt(c);
  if ('image-credits.json' in f.json) checkCredits(c, f.json['image-credits.json']);
  if ('questions.json' in f.json) checkQuestions(c, f.json['questions.json']);
  if ('prepost-questions.json' in f.json) checkPrepost(c, f.json['prepost-questions.json']);
  if ('lesson-tasks.json' in f.json) checkLessonTasks(c, f.json['lesson-tasks.json']);
  if ('missions.json' in f.json) checkMissions(c, f.json['missions.json']);
  if ('badges.json' in f.json) checkBadges(c, f.json['badges.json']);
  if ('achievements.json' in f.json) checkAchievements(c, f.json['achievements.json']);
  if ('reviewers.json' in f.json) checkReviewers(c, f.json['reviewers.json']);
  checkEnvironment(c);
  checkServer(c);
  checkStory(c);
  return r.issues;
}

/** Đếm theo mức. */
export function countIssues(list: readonly ThemeIssue[]): Record<IssueLevel, number> {
  const out: Record<IssueLevel, number> = { error: 0, warning: 0, info: 0 };
  for (const i of list) out[i.level]++;
  return out;
}
