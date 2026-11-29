/**
 * Cốt truyện theo chương + sự kiện theo lịch (mục 7, HS1) – LUỒNG J sở hữu thư mục src/ui/story/.
 * App.ts gọi các hàm dưới đây; chữ ký giữ nguyên (khung do agent chính đặt, luồng J làm phần thân).
 *
 * Dữ liệu: src/themes/<chủ đề>/story/chapters/*.json, story/characters.json, events.json (data.ts).
 * Logic thuần: src/core/story.ts, src/core/events.ts. Bộ lưu: Save.data.story, Save.data.events (v4).
 */
import './story.css';
import type { UiCtx } from '../ctx';
import type { DiveSummaryLite } from '../../core/types';
import { t } from '../../core/i18n';
import { findChapter } from '../../core/story';
import { CHAPTERS, EVENTS, lt } from './data';
import { eventsAtStart, processEventDive, processStoryDive } from './state';
import { openStoryScreen } from './screen';
import { buildBanner } from './event';

/** Màn "Nhật ký thám hiểm": danh sách chương, hội thoại nhà khoa học, bước đang làm, phần thưởng. */
export function openStory(ctx: UiCtx): void {
  openStoryScreen(ctx);
}

/** Dải sự kiện đang diễn ra trên màn tiêu đề (null = không có sự kiện hôm nay). Không được ném lỗi. */
export function eventBanner(ctx: UiCtx): HTMLElement | null {
  try {
    return buildBanner(ctx);
  } catch {
    return null; // khối phụ không được làm hỏng màn tiêu đề
  }
}

/**
 * Chờ tới khi màn tiêu đề hiện (game còn tải cảnh Phaser lúc onAppStart chạy) rồi mới báo, để người chơi kịp thấy.
 * Thôi chờ sau 60 giây (ví dụ mở thẳng chế độ khác bằng URL).
 */
function whenTitleShown(ctx: UiCtx, fn: () => void): void {
  const started = Date.now();
  const tick = () => {
    if (ctx.root.querySelector('.title-wrap')) setTimeout(fn, 900);
    else if (Date.now() - started < 60_000) setTimeout(tick, 400);
  };
  tick();
}

/** Gọi một lần khi mở game (ví dụ báo sự kiện mới bắt đầu). Không được ném lỗi. */
export function onAppStart(ctx: UiCtx): void {
  try {
    const { fresh, paid } = eventsAtStart();
    const msgs = [...paid.map((p) => t('story.event.toastAuto', { n: p.reward, title: lt(p.event.title) })), ...fresh.map((e) => t('story.event.toastStart', { icon: e.icon, title: lt(e.title) }))];
    if (msgs.length) whenTitleShown(ctx, () => msgs.forEach((m) => ctx.toast(m, 'ach')));
  } catch {
    /* bỏ qua – không chặn khởi động game */
  }
}

/** Gọi sau mỗi lượt lặn (sau Progress.onDiveEnd): cộng tiến độ chương + nhiệm vụ sự kiện, báo bằng toast. Không được ném lỗi. */
export function onDiveEnd(ctx: UiCtx, dive: DiveSummaryLite): void {
  try {
    const r = processStoryDive(dive);
    for (const id of r.chaptersDone) {
      const ch = findChapter(CHAPTERS, id);
      if (ch) ctx.toast(t('story.toast.chapter', { title: lt(ch.title) }), 'ach');
    }
    for (const s of r.stepsDone) {
      if (r.chaptersDone.includes(s.chapter)) continue;
      const step = findChapter(CHAPTERS, s.chapter)?.steps.find((x) => x.id === s.step);
      if (step) ctx.toast(t('story.toast.step', { title: lt(step.title) }), 'good');
    }
    for (const s of r.progressed) {
      const step = findChapter(CHAPTERS, s.chapter)?.steps.find((x) => x.id === s.step);
      if (step) ctx.toast(t('story.toast.progress', { title: lt(step.title), have: s.have, need: s.need }), 'info');
    }
  } catch {
    /* bỏ qua */
  }
  try {
    const r = processEventDive(dive);
    for (const id of r.done) {
      const ev = EVENTS.find((e) => e.id === id);
      if (ev) ctx.toast(t('story.event.toastDone', { title: lt(ev.title) }), 'good');
    }
    for (const p of r.progressed) {
      const ev = EVENTS.find((e) => e.id === p.id);
      if (ev) ctx.toast(t('story.event.toastProgress', { title: lt(ev.title), have: p.have, need: p.need }), 'info');
    }
  } catch {
    /* bỏ qua */
  }
}
