/**
 * Nối logic thuần (src/core/story.ts, src/core/events.ts) với bộ lưu (Save.data.story, Save.data.events – SaveData v4).
 * Giao diện chỉ gọi các hàm ở đây. Điểm Xanh thưởng cộng cả green lẫn greenTotal (giống nhiệm vụ hằng ngày).
 */
import { Save } from '../../systems/Save';
import { applyStoryDive, claimChapter, startChapter, type ChapterReward, type StoryDiveResult } from '../../core/story';
import { applyEventDive, claimEvent, claimEventKey, eventKey, markSeen, unclaimedPastRewards, unseenActive, type EventDiveResult, type SeasonEvent } from '../../core/events';
import type { DiveSummaryLite } from '../../core/types';
import { CHAPTERS, EVENTS, ecosystemOf, storyToday } from './data';

const addGreen = (n: number) => {
  if (n <= 0) return;
  Save.update((d) => {
    d.green += n;
    d.greenTotal += n;
  });
};

/** Bắt đầu / chọn theo dõi một chương. false = chương khóa hoặc không có. */
export function beginChapter(id: string): boolean {
  const cur = Save.data.story;
  const next = startChapter(cur, CHAPTERS, id, Date.now());
  if (next === cur) return !!cur.chapters[id];
  Save.update((d) => (d.story = next));
  return true;
}

/** Sau lượt lặn: cộng tiến độ mọi chương đang làm. */
export function processStoryDive(dive: DiveSummaryLite): StoryDiveResult {
  const r = applyStoryDive(Save.data.story, CHAPTERS, dive, { now: Date.now(), ecosystemOf });
  if (r.state !== Save.data.story) Save.update((d) => (d.story = r.state));
  return r;
}

/** Nhận thưởng cuối chương. null = chưa xong / đã nhận. */
export function claimChapterReward(id: string): ChapterReward | null {
  const r = claimChapter(Save.data.story, CHAPTERS, id);
  if (!r.reward) return null;
  Save.update((d) => (d.story = r.state));
  addGreen(r.reward.green);
  return r.reward;
}

/** Sau lượt lặn: cộng nhiệm vụ của các sự kiện đang bật hôm nay. */
export function processEventDive(dive: DiveSummaryLite): EventDiveResult {
  const r = applyEventDive(Save.data.events, EVENTS, dive, storyToday(), ecosystemOf);
  if (r.state !== Save.data.events) Save.update((d) => (d.events = r.state));
  return r;
}

/** Nhận thưởng nhiệm vụ sự kiện đang diễn ra. 0 = chưa xong / đã nhận / hết sự kiện. */
export function claimEventReward(id: string): number {
  const r = claimEvent(Save.data.events, EVENTS, id, storyToday(), Date.now());
  if (r.reward <= 0 && r.state === Save.data.events) return 0;
  Save.update((d) => (d.events = r.state));
  addGreen(r.reward);
  return r.reward;
}

/**
 * Lúc mở game: tự trả thưởng của đợt sự kiện đã kết thúc mà người chơi đã xong nhưng chưa bấm nhận,
 * và đánh dấu "đã báo" các sự kiện đang diễn ra (mỗi đợt báo một lần).
 */
export function eventsAtStart(): { fresh: SeasonEvent[]; paid: { event: SeasonEvent; reward: number }[] } {
  const day = storyToday();
  const now = Date.now();
  let st = Save.data.events;
  const paid: { event: SeasonEvent; reward: number }[] = [];
  for (const x of unclaimedPastRewards(st, EVENTS, day)) {
    const r = claimEventKey(st, EVENTS, x.key, now);
    st = r.state;
    const ev = EVENTS.find((e) => e.id === x.id);
    if (ev && r.reward > 0) paid.push({ event: ev, reward: r.reward });
  }
  const fresh = unseenActive(st, EVENTS, day);
  st = markSeen(
    st,
    fresh.map((e) => eventKey(e, day)),
    now,
  );
  if (st !== Save.data.events) Save.update((d) => (d.events = st));
  addGreen(paid.reduce((s, p) => s + p.reward, 0));
  return { fresh, paid };
}
