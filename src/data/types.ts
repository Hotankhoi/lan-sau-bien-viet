import speciesJson from '@theme/species.json';
import ecosystemsJson from '@theme/ecosystems.json';
import type { SpeciesJsonExtra } from '../core/types';
import { getLang, t, tObj } from '../core/i18n';
import { THEME } from '../theme';
import { isUnverified } from '../core/species';

/** id vùng của chủ đề đang dùng (theme.json) – không còn là union cố định (mục 7, TR5) */
export type RegionId = string;
export type Tier = 1 | 2 | 3;
export type Rarity = 'thuong_gap' | 'it_gap' | 'hiem' | 'huyen_thoai';
export type Danger = 'an_toan' | 'can_than' | 'nguy_hiem' | 'cuc_ky_nguy_hiem';
export type Iucn = 'LC' | 'NT' | 'VU' | 'EN' | 'CR' | 'NE';
/** id hệ sinh thái của chủ đề (ecosystems.json) */
export type EcosystemId = string;
export type Behavior =
  | 'static'
  | 'buried'
  | 'drift'
  | 'shy'
  | 'school'
  | 'wander'
  | 'fast_pass'
  | 'camouflage'
  | 'curious'
  | 'deep_glow';

/** Trường cũ giữ nguyên; trường mới giai đoạn 1 (activeTime, sources, lastVerified) đều tùy chọn. */
export interface Species extends SpeciesJsonExtra {
  id: string;
  nameVi: string;
  nameSci: string;
  nameEn: string;
  region: RegionId;
  tier: Tier;
  rarity: Rarity;
  danger: Danger;
  iucn: Iucn;
  sizeCm: number;
  behavior: Behavior;
  visual: string;
  description: string;
  funFact: string;
  dangerNote?: string | null;
  conservation?: string | null;
  needsVerification?: boolean;
  /** Mô tả nhận dạng cho người chơi (chỉ hiện khi đã ghi nhận) */
  appearance: string;
  /** Vai trò trong hệ sinh thái Biển Đông */
  ecoRole: string;
  ecosystem: EcosystemId;
  /** Có trong Sách Đỏ Việt Nam (đội dự án cần kiểm chứng) */
  redBookVN: boolean;
}

/**
 * Phủ bản dịch nội dung chủ đề lên dữ liệu gốc (tiếng Việt) khi ngôn ngữ khác tiếng Việt:
 * src/themes/<chủ đề>/i18n/<ngôn ngữ>/<ns>.json có dạng { "<id>": { "<trường>": "<bản dịch>", … } }, khóa trùng tên trường
 * trong JSON gốc. Chỉ thay trường CHUỖI đã có ở bản gốc; thiếu bản dịch → giữ tiếng Việt.
 * Riêng loài: tiếng Anh chưa có "nameVi" thì dùng "nameEn" sẵn có làm tên hiển thị.
 */
export function localizeList<T extends { id: string }>(items: T[], ns: string, fallback?: (it: T) => Partial<T>): T[] {
  if (getLang() === 'vi') return items;
  return items.map((it) => {
    const tr = tObj(`${ns}.${it.id}`) ?? {};
    const out: Record<string, unknown> = { ...it, ...(fallback?.(it) ?? {}) };
    for (const [k, v] of Object.entries(tr)) if (typeof v === 'string' && v.trim() && typeof (it as Record<string, unknown>)[k] === 'string') out[k] = v;
    return out as T;
  });
}

export const SPECIES: Species[] = localizeList(speciesJson as Species[], 'species', (s) => (getLang() === 'en' && s.nameEn ? { nameVi: s.nameEn } : {}));
export const SPECIES_BY_ID = new Map(SPECIES.map((s) => [s.id, s]));

/** Tên khoa học để HIỂN THỊ: chưa xác minh (CAN_XAC_MINH) → "Đang cập nhật" (common.updating). */
export function sciName(sp: Pick<Species, 'nameSci'>): string {
  return isUnverified(sp.nameSci) ? t('common.updating') : sp.nameSci;
}

export interface Ecosystem {
  id: EcosystemId;
  name: string;
  summary: string;
  threats: string;
}
export const ECOSYSTEMS: Ecosystem[] = localizeList(ecosystemsJson as Ecosystem[], 'ecosystems');
export const ECOSYSTEM_BY_ID = new Map(ECOSYSTEMS.map((e) => [e.id, e]));
export const ECOSYSTEM_ICON: Record<EcosystemId, string> = THEME.ecosystemIcons;

/** Loài "Cần bảo vệ": IUCN VU/EN/CR hoặc có trong Sách Đỏ Việt Nam. */
export const isProtected = (s: Species) => s.redBookVN || s.iucn === 'VU' || s.iucn === 'EN' || s.iucn === 'CR';
export const PROTECTED_SPECIES: Species[] = SPECIES.filter(isProtected);

/** Màu đỏ son của huy hiệu Sách Đỏ */
export const REDBOOK_COLOR = '#E8452C';
/** Giải thích Sách Đỏ Việt Nam (chữ: info.redbook) */
export const REDBOOK_INFO = t('info.redbook');
export const CONSERVATION_FALLBACK = t('info.conservationFallback');

/** Vùng của chủ đề: id + tầng trong theme.json, chữ trong i18n theme.region.<id>.* */
export const REGIONS: { id: RegionId; name: string; short: string; tiers: Tier[]; mood: string; blurb: string }[] = THEME.regions.map((r) => ({
  id: r.id,
  tiers: [...r.tiers],
  name: t(`theme.region.${r.id}.name`),
  short: t(`theme.region.${r.id}.short`),
  mood: t(`theme.region.${r.id}.mood`),
  blurb: t(`theme.region.${r.id}.blurb`),
}));
export const REGION_BY_ID = new Map(REGIONS.map((r) => [r.id, r]));

const tierInfo = (n: Tier) => ({ name: t(`theme.tier.${n}.name`), range: t(`theme.tier.${n}.range`), ...THEME.tiers[String(n) as '1' | '2' | '3'] });
export const TIER_INFO: Record<Tier, { name: string; range: string; depthTop: number; depthBottom: number }> = { 1: tierInfo(1), 2: tierInfo(2), 3: tierInfo(3) };

/** Chữ của các bảng dưới đây nằm trong mảng i18n "info" (đọc lúc nạp module: ngôn ngữ cố định trong một lần tải trang). */
export const RARITY_INFO: Record<Rarity, { name: string; points: number; weight: number; color: string }> = {
  thuong_gap: { name: t('info.rarity.thuong_gap'), points: 10, weight: 60, color: '#C9D3DC' },
  it_gap: { name: t('info.rarity.it_gap'), points: 25, weight: 25, color: '#6BE28B' },
  hiem: { name: t('info.rarity.hiem'), points: 60, weight: 12, color: '#52B6FF' },
  huyen_thoai: { name: t('info.rarity.huyen_thoai'), points: 150, weight: 3, color: '#FFC94A' },
};

export const DANGER_INFO: Record<Danger, { name: string; color: string; oxygenLoss: number }> = {
  an_toan: { name: t('info.danger.an_toan'), color: '#6BE28B', oxygenLoss: 0 },
  can_than: { name: t('info.danger.can_than'), color: '#FFC75F', oxygenLoss: 0 },
  nguy_hiem: { name: t('info.danger.nguy_hiem'), color: '#FF9F5A', oxygenLoss: 0.15 },
  cuc_ky_nguy_hiem: { name: t('info.danger.cuc_ky_nguy_hiem'), color: '#FF6B6B', oxygenLoss: 0.3 },
};

const iucn = (code: Iucn, color: string) => ({ name: t(`info.iucn.${code}.name`), color, text: t(`info.iucn.${code}.text`) });
/** Giải thích các bậc IUCN (hiện khi bấm huy hiệu) */
export const IUCN_INFO: Record<Iucn, { name: string; color: string; text: string }> = {
  LC: iucn('LC', '#5FBF77'),
  NT: iucn('NT', '#B9D35A'),
  VU: iucn('VU', '#F2C14E'),
  EN: iucn('EN', '#F28C38'),
  CR: iucn('CR', '#E5484D'),
  NE: iucn('NE', '#9AA7B2'),
};

const BEHAVIORS: Behavior[] = ['static', 'buried', 'drift', 'shy', 'school', 'wander', 'fast_pass', 'camouflage', 'curious', 'deep_glow'];
export const BEHAVIOR_HINT: Record<Behavior, string> = Object.fromEntries(BEHAVIORS.map((b) => [b, t(`info.behavior.${b}`)])) as Record<Behavior, string>;

export const REGION_LABEL: Record<RegionId, string> = Object.fromEntries(THEME.regions.map((r) => [r.id, t(`theme.region.${r.id}.label`)]));

export function speciesOf(region: RegionId, tier?: Tier): Species[] {
  return SPECIES.filter((s) => s.region === region && (tier === undefined || s.tier === tier));
}
