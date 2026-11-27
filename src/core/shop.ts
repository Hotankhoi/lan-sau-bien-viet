/**
 * Cửa hàng Điểm Xanh (mục 5.3) – LUỒNG A sở hữu file này. Giá nằm trong src/data/shop.json.
 * Nâng cấp thiết bị cũ (màn "Nâng cấp", trả bằng Điểm Nghiên cứu) giữ nguyên; cửa hàng này tiêu Điểm Xanh.
 * Hàm thuần: không sửa dữ liệu đầu vào.
 */
import type { ShopItem } from './types';

export type BuyResult = { ok: true; green: number; shop: Record<string, number> } | { ok: false; reason: 'not_enough' | 'max_level' | 'unknown_item' };

/** Cấp hiện tại của món (0 = chưa mua). */
export function levelOf(shop: Record<string, number>, id: string): number {
  return shop[id] ?? 0;
}

/** Số cấp tối đa của món. */
export function maxLevel(item: ShopItem): number {
  return item.costs.length;
}

/** Giá của cấp tiếp theo, hoặc null nếu đã tối đa. */
export function nextCost(item: ShopItem, level: number): number | null {
  const lv = Math.max(0, Math.floor(level));
  return lv < item.costs.length ? item.costs[lv] : null;
}

/** Mua một cấp. Không đủ điểm → không mua được, không đổi gì; đã tối đa → từ chối. */
export function buy(state: { green: number; shop: Record<string, number> }, item: ShopItem): BuyResult {
  if (!item || typeof item.id !== 'string' || !item.id || !Array.isArray(item.costs)) return { ok: false, reason: 'unknown_item' };
  const lv = levelOf(state.shop, item.id);
  const cost = nextCost(item, lv);
  if (cost === null) return { ok: false, reason: 'max_level' };
  if (!(state.green >= cost)) return { ok: false, reason: 'not_enough' };
  return { ok: true, green: state.green - cost, shop: { ...state.shop, [item.id]: lv + 1 } };
}

/**
 * Tổng hiệu ứng thiết bị đã mua (cảnh lặn dùng). Mặc định trung tính { 0, 1, 1 }.
 * Cộng dồn: oxy = Σ (giây mỗi cấp × cấp); đèn/tốc độ = Π (hệ số mỗi cấp ^ cấp).
 * Chỉ tính món category "gear"; cấp vượt số cấp của món bị chặn lại.
 */
export function gearBonus(shop: Record<string, number>, items: readonly ShopItem[]): { oxygenSec: number; lampMul: number; speedMul: number } {
  let oxygenSec = 0;
  let lampMul = 1;
  let speedMul = 1;
  for (const it of items) {
    if (it.category !== 'gear') continue;
    const lv = Math.max(0, Math.min(it.costs.length, Math.floor(levelOf(shop, it.id))));
    if (!lv) continue;
    const e = it.effect;
    if (e.kind === 'oxygen_bonus') oxygenSec += e.seconds * lv;
    else if (e.kind === 'lamp_bonus') lampMul *= Math.pow(e.rangeMul, lv);
    else if (e.kind === 'speed_bonus') speedMul *= Math.pow(e.mul, lv);
  }
  return { oxygenSec, lampMul, speedMul };
}

/** Các món trang trí rạn đã mua (theo thứ tự trong cửa hàng). */
export function ownedReefPieces(shop: Record<string, number>, items: readonly ShopItem[]): string[] {
  const out: string[] = [];
  for (const it of items) if (it.category === 'reef' && it.effect.kind === 'reef_piece' && levelOf(shop, it.id) > 0) out.push(it.effect.piece);
  return out;
}
