/**
 * Tiến độ mục tiêu chung của lớp + mốc cổ vũ (mục 6.3) – LUỒNG I. Hàm thuần, có test.
 *  - goal.kind 'trash' → so với trashTotal; 'green' → so với greenPointsTotal.
 *  - Đạt mốc CLASS_MILESTONES (25/50/75/100 %) → hiện 8 biểu tượng cảm xúc soạn sẵn (CHEER_IDS). Không có chat.
 *  - Mỗi máy gửi được MỘT lời cổ vũ cho mỗi mốc mới đạt (chống bấm liên tục làm loãng số đếm).
 */
import { CHEER_IDS, CLASS_GOAL_MAX, CLASS_MILESTONES, type CheerId, type ClassGoal } from '../types';

export interface ClassTotals {
  goal: ClassGoal;
  greenPointsTotal: number;
  trashTotal: number;
}

export interface ClassGoalProgress {
  value: number;
  target: number;
  /** phần trăm đã đạt, làm tròn xuống, 0–100 */
  pct: number;
  done: boolean;
}

const nonNeg = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);

export function classGoalProgress(c: ClassTotals): ClassGoalProgress {
  const target = Math.min(CLASS_GOAL_MAX, Math.max(1, nonNeg(c.goal?.target)));
  const value = c.goal?.kind === 'trash' ? nonNeg(c.trashTotal) : nonNeg(c.greenPointsTotal);
  const pct = Math.min(100, Math.floor((value / target) * 100));
  return { value, target, pct, done: value >= target };
}

/** Các mốc đã đạt (tăng dần). */
export function reachedMilestones(pct: number): number[] {
  return CLASS_MILESTONES.filter((m) => pct >= m);
}

/** Mốc cao nhất đã đạt, hoặc null nếu chưa tới mốc đầu. */
export function currentMilestone(pct: number): number | null {
  const r = reachedMilestones(pct);
  return r.length ? r[r.length - 1] : null;
}

/** Máy này còn được gửi lời cổ vũ không: có mốc đã đạt và mốc đó cao hơn mốc đã cổ vũ lần trước. */
export function canCheer(lastCheered: number | null | undefined, pct: number): boolean {
  const m = currentMilestone(pct);
  return m !== null && (typeof lastCheered !== 'number' || lastCheered < m);
}

export function isCheerId(v: unknown): v is CheerId {
  return typeof v === 'string' && (CHEER_IDS as readonly string[]).includes(v);
}

/** Số lần từng biểu tượng (thiếu/sai → 0), theo đúng thứ tự CHEER_IDS. */
export function cheerCounts(cheers: Partial<Record<string, number>> | null | undefined): { id: CheerId; n: number }[] {
  return CHEER_IDS.map((id) => ({ id, n: nonNeg(cheers?.[id]) }));
}

/** Đọc bản ghi "đã cổ vũ tới mốc nào" theo lớp (localStorage) – sai định dạng → rỗng. */
export function parseCheerLog(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (typeof v === 'number' && (CLASS_MILESTONES as readonly number[]).includes(v)) out[k] = v;
  return out;
}

export interface BoardRow {
  id: string;
  name: string;
  greenPointsTotal: number;
}

/** Bảng xếp hạng giữa các lớp: hạng (cùng điểm cùng hạng), đánh dấu lớp mình. Chỉ tên lớp + Điểm Xanh. */
export function rankBoard(rows: readonly BoardRow[], myClassId: string | null): { rank: number; id: string; name: string; points: number; mine: boolean }[] {
  const sorted = [...rows].sort((a, b) => nonNeg(b.greenPointsTotal) - nonNeg(a.greenPointsTotal) || a.name.localeCompare(b.name, 'vi'));
  let rank = 0;
  let prev = -1;
  return sorted.map((r, i) => {
    const p = nonNeg(r.greenPointsTotal);
    if (p !== prev) rank = i + 1;
    prev = p;
    return { rank, id: r.id, name: r.name, points: p, mine: !!myClassId && r.id === myClassId };
  });
}
