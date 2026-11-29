/**
 * Dựng bản "nhìn" chuẩn hóa của loài theo mục 4.5 từ species.json (không phá dữ liệu cũ) – LUỒNG C sở hữu file này.
 * Không bịa nội dung: mọi trường lấy từ dữ liệu sẵn có; thiếu thì CAN_XAC_MINH / mặc định an toàn.
 */
import { CAN_XAC_MINH, type SourceRef, type SpeciesView, type SpeciesJsonExtra, type BehaviorId, type RegionId, type Tier, type GameRarity, type ActiveTime, type Rarity3 } from './types';
import { SPECIAL_BY_BEHAVIOR, maxStarsFor } from './photoScore';

/** Các trường species.json mà hàm cần (khớp src/data/types.ts Species + phần mở rộng). */
export interface SpeciesJsonLike extends SpeciesJsonExtra {
  id: string;
  nameVi: string;
  nameSci: string;
  region: RegionId;
  tier: Tier;
  rarity: GameRarity;
  behavior: BehaviorId;
  iucn: string;
  redBookVN: boolean;
  funFact: string;
  description: string;
  ecoRole: string;
  ecosystem: string;
}

/**
 * Nguồn chung của dữ liệu loài (đã ghi trong README/màn "Nguồn dữ liệu" của game từ trước giai đoạn 1).
 * Dùng khi loài chưa có trường `sources` riêng.
 */
export const PROJECT_SOURCES: SourceRef[] = [
  { title: 'IUCN Red List', url: 'https://www.iucnredlist.org' },
  { title: 'FishBase', url: 'https://www.fishbase.se' },
  { title: 'World Register of Marine Species (WoRMS)', url: 'https://www.marinespecies.org' },
  { title: 'Sách Đỏ Việt Nam' },
];
/** Tên nguồn Sách Đỏ Việt Nam trong PROJECT_SOURCES – giao diện thay bằng bản dịch (journal.detail.srcRedBook) khi khác tiếng Việt. */
export const RED_BOOK_SOURCE_TITLE = 'Sách Đỏ Việt Nam';

/** Giá trị "Có"/"Không" của trường Sách Đỏ trong SpeciesView. */
export const RED_BOOK_YES = 'Có';
export const RED_BOOK_NO = 'Không';

const IUCN_CODES = ['LC', 'NT', 'VU', 'EN', 'CR', 'NE', 'DD', 'EW', 'EX'];
const ACTIVE: ActiveTime[] = ['day', 'night', 'both'];

/** Giá trị chưa xác minh (CAN_XAC_MINH, rỗng, null) → giao diện hiện "Đang cập nhật". */
export function isUnverified(v: unknown): boolean {
  return v === undefined || v === null || (typeof v === 'string' && v.trim() === '') || v === CAN_XAC_MINH;
}

const text = (v: unknown): string => (typeof v === 'string' && v.trim() ? v.trim() : '');

/** Ghép manh mối từ các mảnh sẵn có (bỏ mảnh rỗng), ví dụ ["Sống ở: Thảm cỏ biển", "Rất nhút nhát – …"]. */
export function buildClue(parts: (string | null | undefined)[]): string {
  return parts.map(text).filter(Boolean).join(' · ');
}

function rarity3(r: GameRarity): Rarity3 {
  if (r === 'thuong_gap') return 'common';
  if (r === 'it_gap') return 'uncommon';
  return 'rare';
}

/**
 * Sách Đỏ Việt Nam. Dữ liệu `redBookVN` hiện là "dự kiến" (DU_LIEU_BAO_TON.json) nên hiện thận trọng:
 *  - đã xác minh (`lastVerified` có ngày): true → "Có", false → "Không";
 *  - chưa xác minh: true → "Có" (giao diện ghi kèm "dự kiến – đang chờ thẩm định"),
 *    false → CAN_XAC_MINH (không khẳng định "không có trong Sách Đỏ" khi chưa tra).
 */
export function redBookValue(redBookVN: unknown, lastVerified: string | null | undefined): string {
  if (typeof redBookVN !== 'boolean') return CAN_XAC_MINH;
  if (text(lastVerified)) return redBookVN ? RED_BOOK_YES : RED_BOOK_NO;
  return redBookVN ? RED_BOOK_YES : CAN_XAC_MINH;
}

/** Sách Đỏ "Có" nhưng chưa được xác minh → hiện nhãn "dự kiến". */
export function isRedBookProvisional(v: SpeciesView): boolean {
  return v.conservation.vnRedBook === RED_BOOK_YES && !v.conservation.lastVerified;
}

/** species.json → SpeciesView. */
export function toSpeciesView(sp: SpeciesJsonLike, clueText: string): SpeciesView {
  const activeTime: ActiveTime = ACTIVE.includes(sp.activeTime as ActiveTime) ? (sp.activeTime as ActiveTime) : 'both';
  const lastVerified = text(sp.lastVerified) || null;
  const details = [text(sp.description), text(sp.ecoRole)].filter(Boolean).join('\n\n');
  const iucn = text(sp.iucn).toUpperCase();
  const sources = Array.isArray(sp.sources) ? sp.sources.filter((s) => s && text(s.title)) : [];
  return {
    id: sp.id,
    nameVi: text(sp.nameVi) || CAN_XAC_MINH,
    nameSci: text(sp.nameSci) || CAN_XAC_MINH,
    region: sp.region,
    depth: sp.tier,
    activeTime,
    rarity: rarity3(sp.rarity),
    shy: sp.behavior === 'shy',
    quickFact: text(sp.funFact) || CAN_XAC_MINH,
    details: details || CAN_XAC_MINH,
    clue: text(clueText) || CAN_XAC_MINH,
    specialBehavior: SPECIAL_BY_BEHAVIOR[sp.behavior],
    conservation: {
      vnRedBook: redBookValue(sp.redBookVN, lastVerified),
      iucn: IUCN_CODES.includes(iucn) ? iucn : CAN_XAC_MINH,
      lastVerified,
    },
    sources: sources.length ? sources : PROJECT_SOURCES,
  };
}

/** Các trường của SpeciesView đang là CAN_XAC_MINH (để liệt kê "cần xác minh" và kiểm thử). */
export function unverifiedFields(v: SpeciesView): string[] {
  const out: string[] = [];
  for (const k of ['nameVi', 'nameSci', 'quickFact', 'details', 'clue'] as const) if (isUnverified(v[k])) out.push(k);
  if (isUnverified(v.conservation.vnRedBook)) out.push('conservation.vnRedBook');
  if (isUnverified(v.conservation.iucn)) out.push('conservation.iucn');
  if (!v.conservation.lastVerified) out.push('conservation.lastVerified');
  return out;
}

/**
 * Tổng sao của Sổ tay: Σ sao cao nhất từng loài (không vượt quá số sao tối đa của loài) / Σ số sao tối đa.
 * 46 loài × 3 = 138 (mọi kiểu hành vi đều có điều kiện ảnh 3 sao).
 */
export function starTotals(list: { id: string; behavior: BehaviorId }[], records: Record<string, { bestStars?: number } | undefined>): { got: number; max: number } {
  let got = 0;
  let max = 0;
  for (const s of list) {
    const m = maxStarsFor(s.behavior);
    max += m;
    const b = Number(records[s.id]?.bestStars ?? 0);
    got += Number.isFinite(b) ? Math.max(0, Math.min(m, Math.floor(b))) : 0;
  }
  return { got, max };
}
