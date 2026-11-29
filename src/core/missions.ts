/**
 * Nhiệm vụ hằng ngày (mục 5.3) – LUỒNG A sở hữu file này.
 * Mỗi ngày 3 nhiệm vụ sinh từ src/themes/bien-viet/missions.json bằng seed theo ngày: cùng ngày → cùng nhiệm vụ.
 * Hàm thuần: không sửa dữ liệu đầu vào, luôn trả về bản mới.
 */
import type { DailyState, DayKey, DiveSummaryLite, MissionDef, MissionGoal, MissionProgress } from './types';
import { mulberry32, pickDistinct } from './rng';
import { daySeed } from './date';

export const MISSIONS_PER_DAY = 3;

/**
 * Lượt lặn ngắn hơn số giây này không được tính cho nhiệm vụ đếm lượt (dives, no_coral_dive, night_dive)
 * – tránh "lặn xuống rồi nổi ngay" để lấy thưởng.
 */
export const MIN_DIVE_SECONDS = 20;

const weightOf = (d: MissionDef) => (typeof d.weight === 'number' && d.weight > 0 ? d.weight : 1);

/**
 * Sinh nhiệm vụ của một ngày: mulberry32(daySeed(day, 'missions')) + pickDistinct.
 * Cùng ngày → cùng nhiệm vụ (không phụ thuộc thứ tự trong file JSON). Tránh 2 nhiệm vụ cùng loại mục tiêu trong một ngày
 * (chỉ lặp loại khi không còn loại nào khác).
 */
export function generateDaily(day: DayKey, defs: readonly MissionDef[], count = MISSIONS_PER_DAY): DailyState {
  const rand = mulberry32(daySeed(day, 'missions'));
  let pool = [...defs].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const picked: MissionDef[] = [];
  while (picked.length < count && pool.length) {
    const used = new Set(picked.map((d) => d.goal.kind));
    const fresh = pool.filter((d) => !used.has(d.goal.kind));
    const [x] = pickDistinct(fresh.length ? fresh : pool, 1, weightOf, rand);
    if (!x) break;
    picked.push(x);
    pool = pool.filter((d) => d !== x);
  }
  return { day, missions: picked.map((d) => ({ id: d.id, progress: 0, done: false, claimed: false })) };
}

/** Trả về nhiệm vụ của hôm nay: giữ nguyên nếu cùng ngày, sinh mới nếu sang ngày khác. */
export function ensureDaily(state: DailyState | null, day: DayKey, defs: readonly MissionDef[]): DailyState {
  if (state && state.day === day) return state;
  return generateDaily(day, defs);
}

/** Phần tiến độ một lượt lặn đóng góp cho một mục tiêu (chưa cộng dồn, chưa chặn trần). */
export function diveContribution(goal: MissionGoal, dive: DiveSummaryLite): number {
  const longEnough = dive.seconds >= MIN_DIVE_SECONDS;
  switch (goal.kind) {
    case 'photo_species': {
      // loài trong một lượt đều thuộc vùng/tầng của lượt đó
      if (goal.tier !== undefined && goal.tier !== dive.tier) return 0;
      if (goal.region !== undefined && goal.region !== dive.region) return 0;
      const ids = new Set<string>();
      for (const p of dive.photos) {
        if (!p.speciesId || p.stars < 1) continue;
        if (goal.newOnly && !p.isNew) continue;
        ids.add(p.speciesId);
      }
      if (goal.newOnly) for (const id of dive.newSpecies) ids.add(id);
      return ids.size;
    }
    case 'photo_stars':
      return dive.photos.filter((p) => !!p.speciesId && p.stars >= goal.minStars).length;
    case 'trash':
      return Math.max(0, dive.trash);
    case 'dives':
      if (!longEnough) return 0;
      if (goal.tier !== undefined && goal.tier !== dive.tier) return 0;
      if (goal.region !== undefined && goal.region !== dive.region) return 0;
      return 1;
    case 'no_coral_dive':
      return longEnough && dive.coralHits === 0 ? 1 : 0;
    case 'night_dive':
      return longEnough && dive.night ? 1 : 0;
    default:
      return 0;
  }
}

/** Định nghĩa của một nhiệm vụ theo id (undefined nếu file dữ liệu đã bỏ nhiệm vụ này). */
export function missionDef(defs: readonly MissionDef[], id: string): MissionDef | undefined {
  return defs.find((d) => d.id === id);
}

/** Cộng tiến độ sau một lượt lặn. completed = id nhiệm vụ vừa hoàn thành trong lượt này. */
export function applyDive(state: DailyState, defs: readonly MissionDef[], dive: DiveSummaryLite): { state: DailyState; completed: string[] } {
  const completed: string[] = [];
  const missions = state.missions.map((m): MissionProgress => {
    if (m.done) return { ...m };
    const def = missionDef(defs, m.id);
    if (!def) return { ...m };
    const need = Math.max(1, def.goal.count);
    const progress = Math.min(need, m.progress + diveContribution(def.goal, dive));
    const done = progress >= need;
    if (done) completed.push(m.id);
    return { ...m, progress, done };
  });
  return { state: { day: state.day, missions }, completed };
}

/** Nhận thưởng nhiệm vụ đã xong (mỗi nhiệm vụ một lần). Chưa xong / đã nhận / không có → thưởng 0, không đổi gì. */
export function claimReward(state: DailyState, defs: readonly MissionDef[], missionId: string): { state: DailyState; reward: number } {
  const m = state.missions.find((x) => x.id === missionId);
  const def = missionDef(defs, missionId);
  if (!m || !def || !m.done || m.claimed) return { state, reward: 0 };
  const reward = Math.max(0, Math.round(def.reward));
  return { state: { day: state.day, missions: state.missions.map((x) => (x.id === missionId ? { ...x, claimed: true } : { ...x })) }, reward };
}

/** Nhận thưởng mọi nhiệm vụ đã xong mà chưa nhận. */
export function claimAll(state: DailyState, defs: readonly MissionDef[]): { state: DailyState; reward: number; claimed: string[] } {
  let cur = state;
  let reward = 0;
  const claimed: string[] = [];
  for (const m of state.missions) {
    const r = claimReward(cur, defs, m.id);
    if (r.reward > 0 || r.state !== cur) {
      cur = r.state;
      reward += r.reward;
      claimed.push(m.id);
    }
  }
  return { state: cur, reward, claimed };
}
