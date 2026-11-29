/**
 * Tầng đã khám phá – cho nút "Lặn nhanh" (mục 6.1) – LUỒNG F. Hàm thuần: không import Phaser/DOM.
 * Save.data.stats.visitedTiers lưu dạng "<vùng>:<tầng>" (ví dụ "mien_trung:2"), không trùng.
 * Tầng đã khám phá = tầng đã từng lặn (visitedTiers) ∪ tầng có loài đã ghi nhận trong Sổ tay.
 */
import type { RegionId, Tier } from '../types';

export interface TierRef {
  region: RegionId;
  tier: Tier;
}

/** Khóa lưu của một tầng: "<vùng>:<tầng>". */
export const tierKey = (region: string, tier: number): string => `${region}:${tier}`;

/** Đọc khóa "<vùng>:<tầng>"; sai dạng → null. */
export function parseTierKey(key: string): { region: string; tier: Tier } | null {
  const m = /^([a-z_]{2,20}):([123])$/.exec(key);
  return m ? { region: m[1], tier: Number(m[2]) as Tier } : null;
}

/** Thêm tầng vào danh sách đã lặn (không trùng). Trả mảng MỚI; đã có thì trả bản sao y nguyên. */
export function addVisitedTier(list: readonly string[] | undefined, region: string, tier: number): string[] {
  const out = [...new Set(list ?? [])];
  const k = tierKey(region, tier);
  if (!out.includes(k)) out.push(k);
  return out;
}

/** Danh sách đã có tầng này chưa. */
export function hasVisited(list: readonly string[] | undefined, region: string, tier: number): boolean {
  return !!list && list.includes(tierKey(region, tier));
}

/**
 * Các tầng đã khám phá, theo thứ tự vùng/tầng của `order` (REGIONS), không trùng.
 * Bỏ khóa sai dạng và tầng không tồn tại trong `order`.
 */
export function exploredTiers(visited: readonly string[] | undefined, discovered: readonly { region: string; tier: number }[], order: readonly { id: RegionId; tiers: readonly Tier[] }[]): TierRef[] {
  const keys = new Set<string>();
  for (const k of visited ?? []) {
    const p = parseTierKey(k);
    if (p) keys.add(tierKey(p.region, p.tier));
  }
  for (const s of discovered) keys.add(tierKey(s.region, s.tier));
  const out: TierRef[] = [];
  for (const r of order) for (const t of r.tiers) if (keys.has(tierKey(r.id, t))) out.push({ region: r.id, tier: t });
  return out;
}
