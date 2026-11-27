/**
 * Tiết học (?mode=lesson): màn giới thiệu → lặn thẳng vào vùng/tầng của nhiệm vụ (bỏ qua khóa vùng)
 * → đồng hồ đếm ngược + tiến độ nhiệm vụ → hết giờ tự nổi lên → tổng kết tiết học.
 *
 * Đồng hồ chạy theo thời gian thật (Date.now) từ lúc bấm "Bắt đầu": tạm dừng game hay mở Sổ tay không dừng đồng hồ.
 * Trạng thái tiết học lưu tạm trong sessionStorage (chỉ trong thẻ trình duyệt này, không có thông tin cá nhân)
 * để lỡ tải lại trang thì vẫn tiếp tục đúng giờ.
 */
import { bus, type PhotoResult } from '../../game/bus';
import type { DiveParams } from '../../scenes/DiveScene';
import { SPECIES_BY_ID } from '../../data/types';
import { Sound } from '../../systems/Audio';
import { t } from '../../core/i18n';
import {
  emptyTally,
  findLessonTask,
  formatClock,
  goalProgress,
  lessonError,
  lessonSpecies,
  remainingSeconds,
  reviveTally,
  taskDescKey,
  type LessonError,
  type LessonTally,
} from '../../core/lesson';
import type { DiveSummaryLite, LessonParams, LessonTask } from '../../core/types';
import { artUrl, h, stars } from '../dom';
import type { UiCtx } from '../ctx';
import { clearModeFromUrl, goalText, regionName, tierName } from './common';
import { lessonQuiz } from './quiz';

const STORE_KEY = 'lan-sau-lesson-v1';
/** Hết giờ chưa quá 2 giờ mà tải lại trang → hiện lại tổng kết thay vì bắt đầu tiết mới. */
const KEEP_FINAL_MS = 2 * 3600_000;
const TICK_MS = 250;
/** Hết giờ mà lượt lặn chưa kết thúc sau chừng này (lỗi cảnh) → vẫn hiện tổng kết. */
const STUCK_MS = 8000;

interface BestPhoto {
  speciesId: string;
  stars: number;
  quality: number;
  /** dataURL JPEG nhỏ; rỗng nếu chụp màn hình lỗi → dùng hình vẽ */
  photo: string;
}

interface Run {
  ctx: UiCtx;
  p: LessonParams;
  task: LessonTask;
  key: string;
  /** null = chưa bấm Bắt đầu */
  startedAt: number | null;
  ended: boolean;
  tally: LessonTally;
  best: BestPhoto | null;
  /** đang trong một lượt lặn của tiết học */
  diving: boolean;
  /** lượt lặn đã tải xong (thợ lặn đã xuất hiện) */
  ready: boolean;
  pendingTimeout: boolean;
  timer: number | undefined;
  visOff: (() => void) | null;
  stuckTimer: number | undefined;
  overlay: HTMLElement | null;
  offs: (() => void)[];
  goalAnnounced: boolean;
  minuteWarned: boolean;
  onTick: ((left: number) => void) | null;
  countedDives: Set<number>;
}

let run: Run | null = null;

export function isLessonActive(): boolean {
  return !!run && run.startedAt !== null;
}

// ---------------------------------------------------------------------------
// Lưu tạm (sessionStorage)
// ---------------------------------------------------------------------------

interface Stored {
  key: string;
  startedAt: number;
  tally: unknown;
  best: BestPhoto | null;
}

function readStore(key: string): Stored | null {
  try {
    const raw = window.sessionStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Stored;
    if (!s || s.key !== key || typeof s.startedAt !== 'number' || !Number.isFinite(s.startedAt)) return null;
    const b = s.best;
    const best = b && typeof b.speciesId === 'string' && SPECIES_BY_ID.has(b.speciesId) ? { speciesId: b.speciesId, stars: Number(b.stars) || 0, quality: Number(b.quality) || 0, photo: typeof b.photo === 'string' && b.photo.startsWith('data:image/') ? b.photo : '' } : null;
    return { key, startedAt: s.startedAt, tally: s.tally, best };
  } catch {
    return null;
  }
}

function persist(r: Run) {
  if (r.startedAt === null) return;
  const s: Stored = { key: r.key, startedAt: r.startedAt, tally: r.tally, best: r.best };
  try {
    window.sessionStorage.setItem(STORE_KEY, JSON.stringify(s));
  } catch {
    try {
      // đầy bộ nhớ → bỏ ảnh
      window.sessionStorage.setItem(STORE_KEY, JSON.stringify({ ...s, best: s.best ? { ...s.best, photo: '' } : null }));
    } catch {
      /* bỏ qua: tiết học vẫn chạy, chỉ không khôi phục được khi tải lại */
    }
  }
}

function clearStore() {
  try {
    window.sessionStorage.removeItem(STORE_KEY);
  } catch {
    /* bỏ qua */
  }
}

// ---------------------------------------------------------------------------
// Vòng đời
// ---------------------------------------------------------------------------

export function startLesson(ctx: UiCtx, p: LessonParams): void {
  stopRun();
  const err = lessonError(p);
  const task = findLessonTask(p.taskId);
  if (err || !task) {
    ctx.show('lesson-error', errorScreen(ctx, p, err ?? 'unknown_task'));
    return;
  }
  const r: Run = {
    ctx,
    p,
    task,
    key: `${p.classCode}|${p.taskId}|${p.minutes}`,
    startedAt: null,
    ended: false,
    tally: emptyTally(),
    best: null,
    diving: false,
    ready: false,
    pendingTimeout: false,
    timer: undefined,
    visOff: null,
    stuckTimer: undefined,
    overlay: null,
    offs: [],
    goalAnnounced: false,
    minuteWarned: false,
    onTick: null,
    countedDives: new Set(),
  };
  run = r;
  const stored = readStore(r.key);
  if (stored) {
    const endAt = stored.startedAt + p.minutes * 60_000;
    const now = Date.now();
    if (now < endAt || now - endAt < KEEP_FINAL_MS) {
      r.startedAt = stored.startedAt;
      r.tally = reviveTally(stored.tally);
      r.best = stored.best;
      r.goalAnnounced = goalProgress(task.goal, r.tally).done;
      if (now >= endAt) {
        r.ended = true;
        ctx.show('lesson-summary', finalScreen(r));
        return;
      }
      startTicking(r);
    } else clearStore();
  }
  ctx.show('lesson-intro', introScreen(r));
}

/** Rời tiết học (về màn chính): gỡ mọi listener, đồng hồ, lớp phủ; xóa trạng thái tạm và ?mode khỏi địa chỉ. */
function leave(r: Run) {
  stopRun();
  clearStore();
  clearModeFromUrl();
  r.ctx.title();
}

function stopRun() {
  const r = run;
  if (!r) return;
  detach(r);
  stopTicking(r);
  window.clearTimeout(r.stuckTimer);
  r.overlay?.remove();
  r.overlay = null;
  r.onTick = null;
  run = null;
}

function begin(r: Run) {
  Sound.unlock();
  Sound.ui();
  if (r.startedAt === null) r.startedAt = Date.now();
  persist(r);
  attach(r);
  startTicking(r);
  if (remainingSeconds(r.startedAt, r.p.minutes, Date.now()) <= 0) {
    timeUp(r);
    return;
  }
  dive(r);
}

function dive(r: Run) {
  r.diving = true;
  r.ready = false;
  r.pendingTimeout = false;
  r.onTick = null;
  r.ctx.dive(r.task.region, r.task.tier);
  mountOverlay(r);
  tick(r);
}

function attach(r: Run) {
  if (r.offs.length) return;
  const on = <T>(ev: string, fn: (a: T) => void) => {
    bus.on(ev, fn);
    r.offs.push(() => bus.off(ev, fn));
  };
  on<PhotoResult>('photo', (res) => {
    if (!r.diving || !res || !res.speciesId || !(res.stars > 0)) return;
    r.tally.photos.push({ speciesId: res.speciesId, stars: res.stars, isNew: !!res.isNew, region: r.task.region, tier: r.task.tier });
    const b = r.best;
    if (!b || res.stars > b.stars || (res.stars === b.stars && res.quality > b.quality)) r.best = { speciesId: res.speciesId, stars: res.stars, quality: res.quality, photo: res.photo || '' };
    changed(r);
  });
  on('trash:pick', () => {
    if (!r.diving) return;
    r.tally.trash++;
    changed(r);
  });
  on<DiveParams>('dive:ready', (dp) => {
    if (!r.diving || !dp || dp.mode !== 'dive') return;
    r.ready = true;
    if (r.pendingTimeout) {
      r.pendingTimeout = false;
      bus.emit('force:surface', 'timeout');
    }
  });
}

function detach(r: Run) {
  r.offs.forEach((f) => f());
  r.offs = [];
}

function changed(r: Run) {
  persist(r);
  updateOverlay(r);
  if (!r.goalAnnounced && goalProgress(r.task.goal, r.tally).done) {
    r.goalAnnounced = true;
    Sound.discover(false);
    r.ctx.toast(t('lesson.timer.doneToast'), 'good');
  }
}

// ---------------------------------------------------------------------------
// Đồng hồ
// ---------------------------------------------------------------------------

function startTicking(r: Run) {
  if (r.timer !== undefined) return;
  r.timer = window.setInterval(() => tick(r), TICK_MS);
  const vis = () => tick(r);
  document.addEventListener('visibilitychange', vis);
  r.visOff = () => document.removeEventListener('visibilitychange', vis);
}

function stopTicking(r: Run) {
  window.clearInterval(r.timer);
  r.timer = undefined;
  r.visOff?.();
  r.visOff = null;
}

function left(r: Run): number {
  return r.startedAt === null ? r.p.minutes * 60 : remainingSeconds(r.startedAt, r.p.minutes, Date.now());
}

function tick(r: Run) {
  if (run !== r || r.startedAt === null) return;
  const s = left(r);
  updateOverlay(r, s);
  r.onTick?.(s);
  if (r.diving && !r.minuteWarned && s > 0 && s <= 60) {
    r.minuteWarned = true;
    r.ctx.toast(t('lesson.timer.oneMinute'), 'info');
  }
  if (s <= 0) timeUp(r);
}

function timeUp(r: Run) {
  if (r.ended) return;
  r.ended = true;
  stopTicking(r);
  persist(r);
  if (!r.diving) {
    r.ctx.show('lesson-summary', finalScreen(r));
    return;
  }
  updateOverlay(r, 0);
  if (r.ready) bus.emit('force:surface', 'timeout');
  else r.pendingTimeout = true;
  // phòng khi cảnh lặn không kết thúc được (lỗi tải…): vẫn đưa học sinh tới tổng kết
  r.stuckTimer = window.setTimeout(() => {
    if (run !== r || !r.diving) return;
    r.diving = false;
    r.ctx.title();
    r.ctx.show('lesson-summary', finalScreen(r));
  }, STUCK_MS);
}

// ---------------------------------------------------------------------------
// Lớp phủ đồng hồ khi lặn
// ---------------------------------------------------------------------------

function mountOverlay(r: Run) {
  if (!r.overlay) {
    r.overlay = h(
      'div',
      { class: 'lesson-timer glass', role: 'timer', 'aria-label': t('lesson.timer.label') },
      h('div', { class: 'lt-label' }, t('lesson.timer.label')),
      h('div', { class: 'lt-clock' }, formatClock(left(r))),
      h('div', { class: 'lt-task' }, '🎯 ', goalText(r.task.goal)),
      h('div', { class: 'lt-prog' }, h('div', { class: 'bar' }, h('i', { style: 'width:0%' })), h('span', { class: 'lt-num' }, '')),
    );
  }
  r.ctx.root.appendChild(r.overlay);
  updateOverlay(r);
}

function hideOverlay(r: Run) {
  r.overlay?.remove();
}

function updateOverlay(r: Run, secs = left(r)) {
  const el = r.overlay;
  if (!el || !el.isConnected) return;
  const g = goalProgress(r.task.goal, r.tally);
  const clock = el.querySelector('.lt-clock') as HTMLElement;
  const txt = r.ended && r.diving ? t('lesson.timer.timeUp') : formatClock(secs);
  if (clock.textContent !== txt) clock.textContent = txt;
  el.classList.toggle('low', secs <= 60);
  el.classList.toggle('over', r.ended);
  el.classList.toggle('done', g.done);
  (el.querySelector('.lt-prog .bar i') as HTMLElement).style.width = `${(g.value / g.target) * 100}%`;
  (el.querySelector('.lt-num') as HTMLElement).textContent = g.done ? t('lesson.timer.done') : `${g.value}/${g.target}`;
  // đặt ngay dưới ô oxy của HUD (HUD có thể đổi bố cục theo màn hình)
  const tl = r.ctx.root.querySelector('.hud .hud-tl') as HTMLElement | null;
  const top = tl ? Math.round(tl.getBoundingClientRect().bottom - r.ctx.root.getBoundingClientRect().top + 10) : 14;
  if (el.style.top !== `${top}px`) el.style.top = `${top}px`;
}

// ---------------------------------------------------------------------------
// Màn hình
// ---------------------------------------------------------------------------

function errorScreen(ctx: UiCtx, p: LessonParams, err: LessonError): HTMLElement {
  return h(
    'div',
    { class: 'screen dim lesson-error' },
    h(
      'div',
      { class: 'lesson-card glass', role: 'alert' },
      h('div', { class: 'lesson-big-ic' }, '⚠️'),
      h('h2', {}, t('lesson.error.title')),
      h('p', { style: 'margin:0;font-weight:600' }, err === 'no_task' ? t('lesson.error.no_task') : t('lesson.error.unknown_task', { id: p.taskId })),
      h('p', { class: 'lesson-rule' }, t('lesson.error.hint')),
      h(
        'button',
        {
          class: 'btn primary lesson-start',
          onclick: () => {
            Sound.ui();
            clearModeFromUrl();
            ctx.title();
          },
        },
        t('lesson.error.home'),
      ),
    ),
  );
}

function headerKicker(r: Run): string {
  return r.p.classCode ? t('lesson.intro.kickerClass', { code: r.p.classCode }) : t('lesson.intro.kicker');
}

function introScreen(r: Run): HTMLElement {
  const resuming = r.startedAt !== null;
  const note = resuming ? h('div', { class: 'science lesson-resume' }, t('lesson.intro.resumeNote', { time: formatClock(left(r)) })) : null;
  if (note) r.onTick = (s) => (note.textContent = t('lesson.intro.resumeNote', { time: formatClock(s) }));
  return h(
    'div',
    { class: 'screen dim lesson-intro' },
    h(
      'div',
      { class: 'lesson-card glass scroll' },
      h('div', { class: 'lesson-kicker' }, headerKicker(r)),
      h('h2', { class: 'lesson-task-title' }, t(r.task.titleKey)),
      h('p', { class: 'lesson-desc' }, t(taskDescKey(r.task))),
      h('div', { class: 'lesson-goal' }, t('lesson.intro.goal', { goal: goalText(r.task.goal) })),
      h(
        'div',
        { class: 'lesson-chips' },
        h('span', { class: 'pill' }, t('lesson.intro.where', { region: regionName(r.task.region), tier: tierName(r.task.tier) })),
        h('span', { class: 'pill lesson-minutes' }, t('lesson.intro.minutes', { n: r.p.minutes })),
      ),
      note,
      h('p', { class: 'lesson-rule' }, t('lesson.intro.rule')),
      h('button', { class: 'btn primary lesson-start', onclick: () => begin(r) }, resuming ? t('lesson.intro.resume') : t('lesson.intro.start')),
    ),
  );
}

function progressBlock(r: Run): HTMLElement {
  const g = goalProgress(r.task.goal, r.tally);
  return h(
    'div',
    { class: `lesson-goal${g.done ? ' ok' : ''}` },
    h('div', {}, '🎯 ', goalText(r.task.goal)),
    h('div', { class: 'lt-prog' }, h('div', { class: 'bar' }, h('i', { style: `width:${(g.value / g.target) * 100}%` })), h('span', {}, `${g.value}/${g.target}`)),
  );
}

function stat(v: string | number, k: string): HTMLElement {
  return h('div', { class: 'stat' }, h('div', { class: 'v' }, String(v)), h('div', { class: 'k' }, k));
}

function accountDive(r: Run, d: DiveSummaryLite) {
  r.diving = false;
  r.ready = false;
  r.pendingTimeout = false;
  window.clearTimeout(r.stuckTimer);
  if (r.countedDives.has(d.startedAt)) return;
  r.countedDives.add(d.startedAt);
  r.tally.dives++;
  r.tally.coralHits += d.coralHits;
  if (d.coralHits === 0) r.tally.coralFreeDives++;
  if (d.night) r.tally.nightDives++;
  r.tally.diveSeconds += Math.max(0, d.seconds);
  persist(r);
}

/** App gọi sau mỗi lượt lặn khi đang trong tiết học (thay cho màn tổng kết thường). */
export function lessonSummary(ctx: UiCtx, dive: DiveSummaryLite): HTMLElement {
  const r = run;
  if (!r || r.startedAt === null) {
    // không nên xảy ra (App chỉ gọi khi isLessonActive) – vẫn cho về màn chính
    return h('div', { class: 'screen dim' }, h('div', { class: 'lesson-card glass' }, h('button', { class: 'btn primary', onclick: () => ctx.title() }, t('lesson.final.home'))));
  }
  accountDive(r, dive);
  hideOverlay(r);
  if (r.ended || left(r) <= 0) {
    if (!r.ended) {
      r.ended = true;
      stopTicking(r);
    }
    return finalScreen(r);
  }
  return midScreen(r, dive);
}

function midScreen(r: Run, d: DiveSummaryLite): HTMLElement {
  const remain = h('span', { class: 'pill lesson-left' }, t('lesson.mid.left', { time: formatClock(left(r)) }));
  r.onTick = (s) => (remain.textContent = t('lesson.mid.left', { time: formatClock(s) }));
  const g = goalProgress(r.task.goal, r.tally);
  return h(
    'div',
    { class: 'screen dim lesson-mid' },
    h(
      'div',
      { class: 'summary glass scroll' },
      h('div', { class: 'lesson-kicker' }, headerKicker(r)),
      h('div', { class: 'lesson-row' }, h('h2', { style: 'margin:0;font-size:30px' }, t('lesson.mid.title')), h('div', { class: 'spacer' }), remain),
      h('div', { style: 'color:#a9c9d6' }, d.reason === 'oxygen' ? t('lesson.mid.oxygen') : t('lesson.mid.surface')),
      progressBlock(r),
      g.done ? h('div', { class: 'science' }, t('lesson.mid.doneNote')) : null,
      h('h3', { style: 'margin:0' }, t('lesson.mid.thisDive')),
      h('div', { class: 'sum-stats' }, stat(d.photos.filter((p) => p.speciesId && p.stars > 0).length, t('lesson.mid.photos')), stat(d.trash, t('lesson.final.trash')), stat(d.coralHits, t('lesson.final.coral')), stat(lessonSpecies(r.tally).length, t('lesson.final.species'))),
      h(
        'div',
        { class: 'lesson-actions' },
        h(
          'button',
          {
            class: 'btn primary lesson-start lesson-again',
            onclick: () => {
              Sound.ui();
              if (left(r) > 0 && !r.ended) dive(r);
              else timeUp(r);
            },
          },
          t('lesson.mid.again'),
        ),
      ),
    ),
  );
}

function finalScreen(r: Run): HTMLElement {
  detach(r);
  stopTicking(r);
  window.clearTimeout(r.stuckTimer);
  r.onTick = null;
  hideOverlay(r);
  persist(r);
  const g = goalProgress(r.task.goal, r.tally);
  const species = lessonSpecies(r.tally);
  const bestStars = new Map<string, number>();
  const isNew = new Set<string>();
  for (const p of r.tally.photos) {
    bestStars.set(p.speciesId, Math.max(bestStars.get(p.speciesId) ?? 0, p.stars));
    if (p.isNew) isNew.add(p.speciesId);
  }
  const used = r.startedAt === null ? 0 : Math.min(r.p.minutes * 60, Math.max(0, Math.round((Date.now() - r.startedAt) / 1000)));
  const b = r.best;
  const bestSp = b ? SPECIES_BY_ID.get(b.speciesId) : undefined;
  return h(
    'div',
    { class: 'screen dim lesson-final' },
    h(
      'div',
      { class: 'summary glass scroll' },
      h('div', { class: 'lesson-kicker' }, headerKicker(r)),
      h('h2', { style: 'margin:0;font-size:30px' }, t('lesson.final.title')),
      h('div', { class: 'lesson-task-title', style: 'font-weight:700' }, t(r.task.titleKey)),
      h('div', { class: `lesson-verdict ${g.done ? 'ok' : 'no'}` }, g.done ? t('lesson.final.done') : t('lesson.final.notDone', { value: g.value, target: g.target })),
      progressBlock(r),
      h(
        'div',
        { class: 'sum-stats' },
        stat(species.length, t('lesson.final.species')),
        stat(r.tally.trash, t('lesson.final.trash')),
        stat(r.tally.coralHits, t('lesson.final.coral')),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, formatClock(used)), h('div', { class: 'k' }, t('lesson.final.time')), h('div', { class: 'k lesson-small' }, t('lesson.final.underwater', { time: formatClock(r.tally.diveSeconds) }))),
      ),
      r.tally.coralHits ? h('div', { class: 'box-warn' }, t('lesson.final.coralSome', { n: r.tally.coralHits })) : h('div', { class: 'science' }, t('lesson.final.coralNone')),
      h('h3', { style: 'margin:0' }, t('lesson.final.bestPhoto')),
      b && bestSp
        ? h(
            'div',
            { class: 'best-photo lesson-best' },
            h('img', { src: b.photo || artUrl(b.speciesId), alt: bestSp.nameVi }),
            h('div', {}, h('div', { style: 'font-weight:800;font-size:20px' }, bestSp.nameVi), stars(b.stars), h('div', { class: 'sci' }, bestSp.nameSci)),
          )
        : h('div', { style: 'color:#a9c9d6' }, t('lesson.final.noPhoto')),
      species.length
        ? h(
            'div',
            {},
            h('h3', { style: 'margin:0 0 8px' }, t('lesson.final.speciesList')),
            h(
              'div',
              { class: 'lesson-chips' },
              species.map((id) => h('span', { class: 'pill' }, SPECIES_BY_ID.get(id)?.nameVi ?? id, ' ', stars(bestStars.get(id) ?? 0), isNew.has(id) ? h('b', { class: 'lesson-new' }, t('lesson.final.newTag')) : null)),
            ),
          )
        : null,
      h(
        'div',
        { class: 'lesson-actions' },
        h(
          'button',
          {
            class: 'btn',
            onclick: () => {
              Sound.ui();
              r.ctx.show('lesson-quiz', lessonQuiz(species, r.task.region, () => r.ctx.show('lesson-summary', finalScreen(r))));
            },
          },
          t('lesson.final.quiz'),
        ),
        h('button', { class: 'btn primary lesson-home', onclick: () => (Sound.ui(), leave(r)) }, t('lesson.final.home')),
      ),
    ),
  );
}
