/**
 * Sự kiện theo lịch (mục 7, HS1) – LUỒNG J sở hữu file này.
 *
 * Sự kiện nằm trong src/themes/<chủ đề>/events.json: bật theo khoảng ngày "MM-DD" → "MM-DD" (bao gồm hai đầu),
 * lặp lại mỗi năm (khoảng vắt qua năm mới như "12-28" → "01-03" cũng được). Trạng thái lưu ở SaveData.events (v4)
 * với khóa "<id>:<năm bắt đầu đợt>" – mỗi năm làm lại nhiệm vụ và nhận thưởng lại được.
 * Ngày "hôm nay" theo giờ máy (DayKey "YYYYMMDD"); chế độ kiểm thử cho phép giả ngày (?test=1&today=YYYYMMDD).
 *
 * Hàm thuần: không đụng DOM/localStorage, không sửa dữ liệu đầu vào.
 */
import type { DayKey, DiveSummaryLite, EventState, LocalText, SourceRef } from './types';
import { parseDayKey } from './date';
import { CONTENT_ID, applyGoal, checkGoal, checkLocalText, goalNeed, type StoryGoal, type StoryRefs } from './story';

export interface EventMission {
  goal: StoryGoal;
  /** Điểm Xanh nhận một lần mỗi năm */
  reward: number;
  /** câu nhiệm vụ */
  text: LocalText;
}

export interface SeasonEvent {
  /** chữ thường, số, "_", "-" (≤ 50 ký tự) */
  id: string;
  icon: string;
  /** ngày bắt đầu "MM-DD" (giờ máy) */
  start: string;
  /** ngày kết thúc "MM-DD" (bao gồm) */
  end: string;
  title: LocalText;
  /** một câu giới thiệu (hiện trên dải sự kiện / thẻ) */
  summary: LocalText;
  /** các đoạn thêm trên thẻ sự kiện */
  body?: LocalText[];
  mission?: EventMission;
  reviewed: boolean;
  scienceStatus: string;
  sources: SourceRef[];
}

const MD = /^(\d{2})-(\d{2})$/;
/** số ngày tối đa của tháng (tháng 2 cho 29 – sự kiện "02-29" chỉ bật trong năm nhuận) */
const MAX_DAY = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** "MM-DD" hợp lệ? */
export function isMonthDay(s: unknown): s is string {
  if (typeof s !== 'string') return false;
  const m = MD.exec(s);
  if (!m) return false;
  const mo = Number(m[1]);
  const d = Number(m[2]);
  return mo >= 1 && mo <= 12 && d >= 1 && d <= MAX_DAY[mo - 1];
}

/** "MM-DD" của một ngày. */
export const monthDayOf = (day: DayKey): string => `${day.slice(4, 6)}-${day.slice(6, 8)}`;

const wraps = (ev: Pick<SeasonEvent, 'start' | 'end'>) => ev.start > ev.end;

/** Sự kiện có bật vào ngày này không (bao gồm ngày đầu và ngày cuối). Ngày sai → false. */
export function isActiveOn(ev: Pick<SeasonEvent, 'start' | 'end'>, day: DayKey): boolean {
  if (!parseDayKey(day) || !isMonthDay(ev.start) || !isMonthDay(ev.end)) return false;
  const md = monthDayOf(day);
  return wraps(ev) ? md >= ev.start || md <= ev.end : md >= ev.start && md <= ev.end;
}

/** Năm của đợt sự kiện chứa ngày này (đợt vắt qua năm mới tính theo năm bắt đầu). */
export function occurrenceYear(ev: Pick<SeasonEvent, 'start' | 'end'>, day: DayKey): number {
  const y = Number(day.slice(0, 4));
  return wraps(ev) && monthDayOf(day) <= ev.end ? y - 1 : y;
}

/** Khóa trạng thái "<id>:<năm>" của đợt chứa (hoặc gần nhất trước) ngày này. */
export const eventKey = (ev: Pick<SeasonEvent, 'id' | 'start' | 'end'>, day: DayKey): string => `${ev.id}:${occurrenceYear(ev, day)}`;

/** Tách khóa "<id>:<năm>". */
export function parseEventKey(key: string): { id: string; year: number } | null {
  const m = /^([a-z0-9][a-z0-9_-]{0,49}):(\d{4})$/.exec(key);
  return m ? { id: m[1], year: Number(m[2]) } : null;
}

/** Sự kiện đang bật vào ngày này (giữ thứ tự trong file). */
export function activeEvents<T extends Pick<SeasonEvent, 'start' | 'end'>>(events: readonly T[], day: DayKey): T[] {
  return events.filter((e) => isActiveOn(e, day));
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Ngày bắt đầu của đợt đang diễn ra, hoặc của đợt kế tiếp (sau hôm nay). "02-29" → năm nhuận kế tiếp. */
export function nextStart(ev: Pick<SeasonEvent, 'start' | 'end'>, day: DayKey): DayKey | null {
  if (!parseDayKey(day) || !isMonthDay(ev.start)) return null;
  const y = Number(day.slice(0, 4));
  if (isActiveOn(ev, day)) return `${occurrenceYear(ev, day)}${ev.start.replace('-', '')}`;
  for (let k = 0; k <= 8; k++) {
    const cand = `${y + k}${ev.start.replace('-', '')}`;
    if (parseDayKey(cand) && cand > day) return cand;
  }
  return null;
}

/** Ngày kết thúc của đợt bắt đầu ngày start (DayKey). */
export function endOf(ev: Pick<SeasonEvent, 'start' | 'end'>, start: DayKey): DayKey {
  const y = Number(start.slice(0, 4)) + (wraps(ev) ? 1 : 0);
  const cand = `${y}${ev.end.replace('-', '')}`;
  // "02-29" ở năm không nhuận → 28/2
  return parseDayKey(cand) ? cand : `${y}02${pad(28)}`;
}

/** Sự kiện sắp tới (chưa bật), sắp theo ngày bắt đầu gần nhất. */
export function upcomingEvents<T extends Pick<SeasonEvent, 'start' | 'end'>>(events: readonly T[], day: DayKey): { event: T; start: DayKey }[] {
  return events
    .filter((e) => !isActiveOn(e, day))
    .map((e) => ({ event: e, start: nextStart(e, day) }))
    .filter((x): x is { event: T; start: DayKey } => !!x.start)
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
}

export interface EventProgressView {
  key: string;
  have: number;
  need: number;
  done: boolean;
  claimed: boolean;
}

/** Tiến độ nhiệm vụ của đợt chứa ngày này (null = sự kiện không có nhiệm vụ). */
export function eventProgress(state: EventState, ev: SeasonEvent, day: DayKey): EventProgressView | null {
  if (!ev.mission) return null;
  const key = eventKey(ev, day);
  const need = goalNeed(ev.mission.goal);
  const have = Math.max(0, Math.min(need, Math.floor(state.progress[key] ?? 0)));
  return { key, have, need, done: have >= need, claimed: key in state.claimed };
}

const copy = (s: EventState): EventState => ({ seen: { ...s.seen }, progress: { ...s.progress }, counted: { ...s.counted }, claimed: { ...s.claimed } });

export interface EventDiveResult {
  state: EventState;
  /** id sự kiện vừa xong nhiệm vụ trong lượt này */
  done: string[];
  /** id sự kiện có tiến độ tăng (chưa xong) */
  progressed: { id: string; have: number; need: number }[];
}

/**
 * Cộng một lượt lặn (diễn ra vào ngày day) vào nhiệm vụ của các sự kiện đang bật. Không đếm trùng loài
 * (counted), gọi lại cùng lượt → không đổi, đã xong → không đổi.
 */
export function applyEventDive(state: EventState, events: readonly SeasonEvent[], dive: DiveSummaryLite, day: DayKey, ecosystemOf?: (speciesId: string) => string | undefined): EventDiveResult {
  const out: EventDiveResult = { state: copy(state), done: [], progressed: [] };
  for (const ev of activeEvents(events, day)) {
    if (!ev.mission) continue;
    const key = eventKey(ev, day);
    const r = applyGoal(ev.mission.goal, state.progress[key] ?? 0, state.counted[key] ?? [], dive, ecosystemOf);
    if (!r.changed) continue;
    out.state.progress[key] = r.progress;
    out.state.counted[key] = r.counted;
    if (r.done) out.done.push(ev.id);
    else out.progressed.push({ id: ev.id, have: r.progress, need: goalNeed(ev.mission.goal) });
  }
  if (!out.done.length && !out.progressed.length) return { ...out, state };
  return out;
}

/** Nhận thưởng của một khóa "<id>:<năm>" (đã xong, chưa nhận). Không đủ điều kiện → reward 0, không đổi gì. */
export function claimEventKey(state: EventState, events: readonly SeasonEvent[], key: string, now: number): { state: EventState; reward: number } {
  const k = parseEventKey(key);
  const ev = k ? events.find((e) => e.id === k.id) : undefined;
  if (!ev?.mission || key in state.claimed) return { state, reward: 0 };
  if ((state.progress[key] ?? 0) < goalNeed(ev.mission.goal)) return { state, reward: 0 };
  const next = copy(state);
  next.claimed[key] = now;
  return { state: next, reward: Math.max(0, Math.round(ev.mission.reward)) };
}

/** Nhận thưởng nhiệm vụ của đợt sự kiện đang diễn ra (mỗi năm một lần). */
export function claimEvent(state: EventState, events: readonly SeasonEvent[], id: string, day: DayKey, now: number): { state: EventState; reward: number } {
  const ev = events.find((e) => e.id === id);
  if (!ev || !isActiveOn(ev, day)) return { state, reward: 0 };
  return claimEventKey(state, events, eventKey(ev, day), now);
}

/** Phần thưởng đã xong mà chưa nhận của các đợt ĐÃ KẾT THÚC (mở game sau khi sự kiện hết → tự nhận, không mất). */
export function unclaimedPastRewards(state: EventState, events: readonly SeasonEvent[], day: DayKey): { id: string; key: string; reward: number }[] {
  const out: { id: string; key: string; reward: number }[] = [];
  for (const [key, have] of Object.entries(state.progress)) {
    const k = parseEventKey(key);
    const ev = k ? events.find((e) => e.id === k.id) : undefined;
    if (!ev?.mission || key in state.claimed || have < goalNeed(ev.mission.goal)) continue;
    if (isActiveOn(ev, day) && eventKey(ev, day) === key) continue; // đợt đang diễn ra: người chơi tự bấm nhận
    out.push({ id: ev.id, key, reward: Math.max(0, Math.round(ev.mission.reward)) });
  }
  return out;
}

/** Sự kiện đang bật mà người chơi chưa được báo trong đợt này. */
export function unseenActive(state: EventState, events: readonly SeasonEvent[], day: DayKey): SeasonEvent[] {
  return activeEvents(events, day).filter((e) => !(eventKey(e, day) in state.seen));
}

/** Ghi "đã báo" cho các khóa. */
export function markSeen(state: EventState, keys: readonly string[], now: number): EventState {
  if (!keys.length) return state;
  const next = copy(state);
  for (const k of keys) if (!(k in next.seen)) next.seen[k] = now;
  return next;
}

/** Giả ngày cho chế độ kiểm thử: chỉ khi testMode và ?today=YYYYMMDD là ngày có thật. */
export function parseTodayParam(search: string, testMode: boolean): DayKey | null {
  if (!testMode) return null;
  const v = new URLSearchParams(search).get('today');
  return v && parseDayKey(v) ? v : null;
}

/** Kiểm tra events.json: id không trùng, ngày "MM-DD" đúng, chữ đủ, nhiệm vụ chơi được. [] = hợp lệ. */
export function validateEvents(events: unknown, refs: StoryRefs): string[] {
  if (!Array.isArray(events)) return ['events: phải là mảng'];
  const err: string[] = [];
  const ids = new Set<string>();
  events.forEach((e, i) => {
    const id = e && typeof e === 'object' && typeof (e as SeasonEvent).id === 'string' ? (e as SeasonEvent).id : `#${i}`;
    const w = `sự kiện "${id}"`;
    if (!e || typeof e !== 'object' || Array.isArray(e)) return void err.push(`${w}: sai dạng`);
    const ev = e as Record<string, unknown>;
    if (typeof ev.id !== 'string' || !CONTENT_ID.test(ev.id)) err.push(`${w}: id phải gồm chữ thường, số, "_" hoặc "-" (≤ 50 ký tự)`);
    else if (ids.has(ev.id)) err.push(`${w}: trùng id`);
    else ids.add(ev.id);
    if (typeof ev.icon !== 'string' || !ev.icon.trim() || ev.icon.length > 16) err.push(`${w}.icon: cần một emoji`);
    if (!isMonthDay(ev.start)) err.push(`${w}.start: phải dạng "MM-DD" có thật`);
    if (!isMonthDay(ev.end)) err.push(`${w}.end: phải dạng "MM-DD" có thật`);
    err.push(...checkLocalText(ev.title, `${w}.title`), ...checkLocalText(ev.summary, `${w}.summary`));
    if (ev.body !== undefined) {
      if (!Array.isArray(ev.body)) err.push(`${w}.body: phải là mảng chữ`);
      else ev.body.forEach((b, j) => err.push(...checkLocalText(b, `${w}.body[${j}]`)));
    }
    if (typeof ev.reviewed !== 'boolean') err.push(`${w}.reviewed: phải là true/false`);
    if (typeof ev.scienceStatus !== 'string') err.push(`${w}.scienceStatus: phải là chữ`);
    if (!Array.isArray(ev.sources)) err.push(`${w}.sources: phải là mảng`);
    if (ev.mission !== undefined) {
      const m = ev.mission as Record<string, unknown> | null;
      if (!m || typeof m !== 'object') err.push(`${w}.mission: sai dạng`);
      else {
        err.push(...checkGoal(m.goal, `${w}.mission.goal`, refs), ...checkLocalText(m.text, `${w}.mission.text`));
        if (typeof m.reward !== 'number' || !Number.isInteger(m.reward) || m.reward < 0 || m.reward > 500) err.push(`${w}.mission.reward: phải là số nguyên 0–500`);
      }
    }
  });
  return err;
}
