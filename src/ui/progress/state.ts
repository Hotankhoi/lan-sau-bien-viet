/**
 * Nối logic thuần (src/core) với bộ lưu (Save): sinh nhiệm vụ hôm nay, cộng tiến độ sau lượt lặn,
 * trao huy hiệu, mua đồ trong cửa hàng. Giao diện chỉ gọi các hàm ở đây.
 */
import { Save } from '../../systems/Save';
import { dayKey } from '../../core/date';
import { applyDive, claimAll, claimReward, ensureDaily } from '../../core/missions';
import { recordPlay } from '../../core/streak';
import { newlyEarned } from '../../core/badges';
import { buy, type BuyResult } from '../../core/shop';
import type { DailyState, DiveSummaryLite, ShopItem } from '../../core/types';
import { BADGES, MISSIONS, SPECIES_LITE } from './data';

/** Nhiệm vụ của hôm nay (sinh mới khi sang ngày khác – kể cả khi game đang mở qua nửa đêm). */
export function syncDaily(): DailyState {
  const today = dayKey();
  const cur = Save.data.daily;
  const next = ensureDaily(cur, today, MISSIONS);
  if (next !== cur) Save.update((d) => (d.daily = next));
  return next;
}

/** Trao các huy hiệu vừa đủ điều kiện. Trả về id các huy hiệu mới. */
export function awardBadges(): string[] {
  const ids = newlyEarned(BADGES, Save.data, SPECIES_LITE);
  if (ids.length) {
    const now = Date.now();
    Save.update((d) => {
      for (const id of ids) d.badges[id] = now;
    });
  }
  return ids;
}

export interface DiveOutcome {
  /** nhiệm vụ vừa nhận thưởng (kèm số Điểm Xanh) */
  rewards: { id: string; reward: number }[];
  badges: string[];
}

/** Sau một lượt lặn: cộng tiến độ nhiệm vụ, tự nhận thưởng (+ Điểm Xanh và tổng Điểm Xanh), chuỗi ngày, huy hiệu. */
export function processDive(dive: DiveSummaryLite): DiveOutcome {
  const today = dayKey();
  const rewards: DiveOutcome['rewards'] = [];
  Save.update((d) => {
    const daily = applyDive(ensureDaily(d.daily, today, MISSIONS), MISSIONS, dive).state;
    let cur = daily;
    for (const m of daily.missions) {
      const r = claimReward(cur, MISSIONS, m.id);
      if (r.state !== cur) rewards.push({ id: m.id, reward: r.reward });
      cur = r.state;
    }
    d.daily = cur;
    const total = rewards.reduce((s, r) => s + r.reward, 0);
    d.green += total;
    d.greenTotal += total;
    d.streak = recordPlay(d.streak, today);
  });
  return { rewards, badges: awardBadges() };
}

/** Nhận thưởng thủ công (dự phòng: nhiệm vụ đã xong nhưng chưa nhận). */
export function claimMission(id: string): number {
  const daily = syncDaily();
  const r = claimReward(daily, MISSIONS, id);
  if (r.state === daily) return 0;
  Save.update((d) => {
    d.daily = r.state;
    d.green += r.reward;
    d.greenTotal += r.reward;
  });
  return r.reward;
}

/** Có nhiệm vụ đã xong mà chưa nhận thưởng không. */
export function hasUnclaimed(): boolean {
  const daily = Save.data.daily;
  return !!daily && claimAll(daily, MISSIONS).claimed.length > 0;
}

/** Mua một cấp của món trong cửa hàng Điểm Xanh. Không đủ điểm/tối đa → không đổi gì. */
export function buyItem(item: ShopItem): BuyResult {
  const r = buy({ green: Save.data.green, shop: Save.data.shop }, item);
  if (r.ok)
    Save.update((d) => {
      d.green = r.green;
      d.shop = r.shop;
    });
  return r;
}
