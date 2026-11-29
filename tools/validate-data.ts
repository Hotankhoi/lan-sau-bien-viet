/**
 * Kiểm tra dữ liệu sinh vật + cốt truyện/sự kiện của chủ đề đang chọn: npm run validate:data
 * (chủ đề khác: npx tsx scripts/theme/with-theme.ts <id> tools/validate-data.ts). Kiểm tra lược đồ đầy đủ: npm run check:theme.
 */
import species from '@theme/species.json';
import achievements from '@theme/achievements.json';
import ecosystems from '@theme/ecosystems.json';
import { existsSync } from 'node:fs';
import { THEME } from '../src/theme';
import { loadThemeFiles } from '../scripts/theme/load';
import { validateChapters, validateCharacters, type StoryRefs } from '../src/core/story';
import { validateEvents } from '../src/core/events';
import type { Tier } from '../src/core/types';

const REGIONS = THEME.regions.map((r) => r.id);
/** kiểm tra riêng của chủ đề Biển Việt (số loài, loài mà luật thành tựu cần) */
const BIEN_VIET = THEME.id === 'bien-viet';
const RARITY = ['thuong_gap', 'it_gap', 'hiem', 'huyen_thoai'];
const DANGER = ['an_toan', 'can_than', 'nguy_hiem', 'cuc_ky_nguy_hiem'];
const IUCN = ['LC', 'NT', 'VU', 'EN', 'CR', 'NE'];
const BEHAVIOR = ['static', 'buried', 'drift', 'shy', 'school', 'wander', 'fast_pass', 'camouflage', 'curious', 'deep_glow'];
const TIERS: Record<string, number[]> = Object.fromEntries(THEME.regions.map((r) => [r.id, r.tiers as number[]]));

const errs: string[] = [];
const warn: string[] = [];
const ids = new Set<string>();
type Sp = (typeof species)[number] & { dangerNote?: string | null; conservation?: string | null; needsVerification?: boolean; appearance?: string; ecoRole?: string; ecosystem?: string; redBookVN?: boolean };
const ECO = ecosystems.map((e) => e.id);
for (const e of ecosystems) for (const k of ['id', 'name', 'summary', 'threats'] as const) if (!String(e[k] ?? '').trim()) errs.push(`[hệ sinh thái ${e.id}] thiếu ${k}`);
for (const s of species as Sp[]) {
  const p = `[${s.id}]`;
  if (ids.has(s.id)) errs.push(`${p} trùng id`);
  ids.add(s.id);
  if (!/^[a-z0-9_]+$/.test(s.id)) errs.push(`${p} id không hợp lệ`);
  if (!REGIONS.includes(s.region)) errs.push(`${p} region sai: ${s.region}`);
  else if (!TIERS[s.region].includes(s.tier)) errs.push(`${p} vùng ${s.region} không có tầng ${s.tier}`);
  if (!RARITY.includes(s.rarity)) errs.push(`${p} rarity sai`);
  if (!DANGER.includes(s.danger)) errs.push(`${p} danger sai`);
  if (!IUCN.includes(s.iucn)) errs.push(`${p} iucn sai`);
  if (!BEHAVIOR.includes(s.behavior)) errs.push(`${p} behavior sai`);
  if (!(s.sizeCm > 0)) errs.push(`${p} sizeCm phải > 0`);
  for (const k of ['nameVi', 'nameSci', 'nameEn', 'visual', 'description', 'funFact'] as const) if (!String(s[k] ?? '').trim()) errs.push(`${p} thiếu ${k}`);
  for (const k of ['appearance', 'ecoRole'] as const) if (!String(s[k] ?? '').trim()) errs.push(`${p} thiếu ${k}`);
  if (!ECO.includes(String(s.ecosystem))) errs.push(`${p} ecosystem sai: ${s.ecosystem}`);
  if (typeof s.redBookVN !== 'boolean') errs.push(`${p} redBookVN phải là true/false`);
  if ((s.danger === 'nguy_hiem' || s.danger === 'cuc_ky_nguy_hiem') && !s.dangerNote) errs.push(`${p} loài nguy hiểm cần dangerNote`);
  if ((['VU', 'EN', 'CR'].includes(s.iucn) || s.redBookVN) && !s.conservation) warn.push(`${p} loài cần bảo vệ nên có conservation`);
  if (s.tier === 3 && s.behavior !== 'deep_glow') warn.push(`${p} loài tầng 3 nhưng behavior không phải deep_glow`);
  if (s.needsVerification) warn.push(`${p} cần đội dự án kiểm chứng`);
  if (!existsSync(`public/thumbs/${s.id}.webp`)) warn.push(`${p} thiếu ảnh nhỏ public/thumbs/${s.id}.webp – chạy npm run art:thumbs`);
}
const count = (r: string) => (species as Sp[]).filter((s) => s.region === r).length;
const summary = REGIONS.map((r) => `${r}: ${count(r)}`).join(', ');
if (BIEN_VIET && species.length !== 46) errs.push(`Tổng số loài ${species.length} (cần 46)`);
for (const r of REGIONS) for (const t of TIERS[r]) if (!(species as Sp[]).some((s) => s.region === r && s.tier === t)) warn.push(`Vùng ${r} tầng ${t} chưa có loài nào`);
if (!(species as Sp[]).some((s) => s.rarity === 'huyen_thoai')) warn.push('Chưa có loài huyền thoại');
const extreme = (species as Sp[]).filter((s) => s.danger === 'cuc_ky_nguy_hiem').length;
if (extreme < 1) warn.push("Chưa có loài cực kỳ nguy hiểm");
if (BIEN_VIET) for (const need of ['ca_khoang_co', 'ca_mat_quy', 'sam_bien', 'bo_bien', 'ca_nham_voi']) if (!ids.has(need)) errs.push(`Thành tựu cần loài ${need}`);
// cốt truyện theo chương + sự kiện theo lịch (tùy chọn – hướng dẫn kỹ thuật mục 10)
const story = loadThemeFiles(process.cwd(), THEME.id).story;
let storyLine = '';
if (story) {
  const chars = Array.isArray(story.characters) ? (story.characters as { id?: unknown }[]) : [];
  const refs: StoryRefs = {
    species: (species as Sp[]).map((s) => ({ id: s.id, region: s.region, tier: s.tier as Tier, ecosystem: String(s.ecosystem) })),
    regions: THEME.regions.map((r) => ({ id: r.id, tiers: r.tiers as Tier[] })),
    ecosystems: ECO,
    characters: chars.map((c) => String(c.id)),
  };
  const chapters = Object.values(story.chapters);
  if (chapters.length || story.characters !== undefined) for (const e of validateCharacters(story.characters ?? [])) errs.push(`[cốt truyện] ${e}`);
  for (const e of validateChapters(chapters, refs)) errs.push(`[cốt truyện] ${e}`);
  if (story.events !== undefined) for (const e of validateEvents(story.events, refs)) errs.push(`[sự kiện] ${e}`);
  const unreviewed = [...chapters, ...(Array.isArray(story.events) ? story.events : [])].filter((x) => (x as { reviewed?: unknown }).reviewed !== true).length;
  if (unreviewed) warn.push(`${unreviewed} chương/sự kiện chưa duyệt nội dung (reviewed: false)`);
  storyLine = `; chương: ${chapters.length}, nhân vật: ${chars.length}, sự kiện: ${Array.isArray(story.events) ? story.events.length : 0}`;
}
const prot = (species as Sp[]).filter((s) => s.redBookVN || ['VU', 'EN', 'CR'].includes(s.iucn)).length;
console.log(`Số loài: ${species.length} (${summary}); cần bảo vệ: ${prot}; Sách Đỏ: ${(species as Sp[]).filter((s) => s.redBookVN).length}; hệ sinh thái: ${ecosystems.length}; thành tựu: ${achievements.length}${storyLine}`);
warn.forEach((w) => console.log('⚠', w));
errs.forEach((e) => console.log('✗', e));
console.log(errs.length ? `${errs.length} lỗi` : '✓ Dữ liệu hợp lệ');
process.exit(errs.length ? 1 : 0);
