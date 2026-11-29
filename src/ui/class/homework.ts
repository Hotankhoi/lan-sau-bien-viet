/**
 * Bài về nhà 10 phút (mục 6.4): ?mode=homework&join=<MÃ>&quiz=<id>
 *  vào lớp (nếu chưa/khác lớp) → lấy đề (getQuiz) → giới thiệu → lặn HOMEWORK_MINUTES phút ở vùng/tầng của đề
 *  (mặc định Biển miền Trung tầng 1, bỏ qua khóa vùng như tiết học) → làm đề (playQuiz, kind 'homework',
 *  newSpecies = số loài mới trong lúc lặn) → kết quả vào results (backend.submitResult).
 * Đồng hồ dùng chung cơ chế của tiết học (src/ui/lesson/clock.ts). Loài bí ẩn không xuất hiện trong bài về nhà
 * (luồng F kiểm tra isHomeworkActive()).
 */
import { t } from '../../core/i18n';
import { formatClock, remainingSeconds } from '../../core/lesson';
import { isValidJoinCode, normalizeJoinCode } from '../../core/classCode';
import { sanitizeQuizId } from '../../core/appMode';
import { addNewSpecies, homeworkKey, homeworkPlace, parseHomeworkStored, type HomeworkStored } from '../../core/class/homework';
import { HOMEWORK_MINUTES, type DiveSummaryLite, type RegionId, type Tier } from '../../core/types';
import { REGION_BY_ID, SPECIES_BY_ID } from '../../data/types';
import { bus, type PhotoResult } from '../../game/bus';
import { backendErrorKey } from '../../services/errors';
import type { ClassBackend, QuizDoc } from '../../services/types';
import { Save } from '../../systems/Save';
import { Sound } from '../../systems/Audio';
import { Ticker, TimedSurface } from '../lesson/clock';
import { playQuiz } from '../quiz';
import type { UiCtx } from '../ctx';
import { h } from '../dom';
import { clearOwnParams } from './common';
import { openHub, regionTier } from './hub';
import { currentLinkStatus, syncSoon, usableBackend } from './state';

const STORE_KEY = 'lan-sau-homework-v1';

interface Hw {
  ctx: UiCtx;
  b: ClassBackend;
  classId: string;
  className: string;
  quiz: QuizDoc;
  key: string;
  region: RegionId;
  tier: Tier;
  startedAt: number | null;
  newSpecies: string[];
  quizPhase: boolean;
  ended: boolean;
  surf: TimedSurface;
  ticker: Ticker;
  overlay: HTMLElement | null;
  offs: (() => void)[];
  onTick: ((left: number) => void) | null;
  minuteWarned: boolean;
}

let hw: Hw | null = null;

/** Đang trong phần LẶN của bài về nhà (đã bấm Bắt đầu, chưa sang phần làm bài). */
export function isHomeworkActive(): boolean {
  return !!hw && hw.startedAt !== null && !hw.quizPhase;
}

function readStore(key: string): HomeworkStored | null {
  try {
    return parseHomeworkStored(JSON.parse(window.sessionStorage.getItem(STORE_KEY) ?? 'null'), key, Date.now());
  } catch {
    return null;
  }
}

function persist(r: Hw): void {
  const s: HomeworkStored = { key: r.key, startedAt: r.startedAt, newSpecies: r.newSpecies, quizPhase: r.quizPhase };
  try {
    window.sessionStorage.setItem(STORE_KEY, JSON.stringify(s));
  } catch {
    /* bỏ qua */
  }
}

function clearStore(): void {
  try {
    window.sessionStorage.removeItem(STORE_KEY);
  } catch {
    /* bỏ qua */
  }
}

function stop(): void {
  const r = hw;
  if (!r) return;
  detach(r);
  r.ticker.stop();
  r.surf.clearStuck();
  r.overlay?.remove();
  r.overlay = null;
  r.onTick = null;
  hw = null;
}

function messageScreen(ctx: UiCtx, title: string, text: string): HTMLElement {
  return h(
    'div',
    { class: 'screen dim cls-screen cls-hw-msg' },
    h(
      'div',
      { class: 'lesson-card glass', role: 'alert' },
      h('div', { class: 'lesson-big-ic' }, '📝'),
      h('h2', {}, title),
      h('p', {}, text),
      h('button', { class: 'btn primary lesson-start', onclick: () => (Sound.ui(), ctx.title()) }, t('class.common.home')),
    ),
  );
}

export async function startHomework(ctx: UiCtx, joinCode: string, quizId: string): Promise<void> {
  clearOwnParams();
  stop();
  const code = normalizeJoinCode(joinCode);
  const qid = sanitizeQuizId(quizId);
  ctx.show('homework', h('div', { class: 'screen dim cls-screen' }, h('div', { class: 'lesson-card glass' }, h('p', {}, t('backend.loading')))));
  if (!isValidJoinCode(code) || !qid) {
    ctx.show('homework', messageScreen(ctx, t('class.hw.title'), t('class.hw.badLink')));
    return;
  }
  const b = await usableBackend();
  if (!b) {
    ctx.show('homework', messageScreen(ctx, t('class.hw.title'), t('backend.notConfigured')));
    return;
  }
  const link = Save.data.classLink;
  if ((await currentLinkStatus(b)) !== 'ok' || !link || link.joinCode !== code) {
    // chưa vào lớp / vào lớp khác / đổi máy → vào lớp trước, xong quay lại bài
    openHub(ctx, { code, message: t('class.hw.joinFirst'), after: () => void startHomework(ctx, code, qid) });
    return;
  }
  let quiz: QuizDoc | null = null;
  try {
    quiz = await b.getQuiz(link.classId, qid);
  } catch (e) {
    ctx.show('homework', messageScreen(ctx, t('class.hw.title'), t(backendErrorKey(e))));
    return;
  }
  if (!quiz) {
    ctx.show('homework', messageScreen(ctx, t('class.hw.title'), t('class.hw.notFound')));
    return;
  }
  openHomework(ctx, b, link.classId, link.className, quiz);
}

/** Bắt đầu bài về nhà từ danh sách bài của lớp ("Lớp của em") hoặc từ link. */
export function openHomework(ctx: UiCtx, b: ClassBackend, classId: string, className: string, quiz: QuizDoc): void {
  stop();
  const place = homeworkPlace(quiz.settings, (r) => REGION_BY_ID.get(r)?.tiers);
  const key = homeworkKey(classId, quiz.id);
  const r: Hw = {
    ctx,
    b,
    classId,
    className,
    quiz,
    key,
    region: place.region,
    tier: place.tier,
    startedAt: null,
    newSpecies: [],
    quizPhase: false,
    ended: false,
    surf: new TimedSurface(() => {
      if (hw !== r) return;
      r.ctx.title();
      r.ctx.show('homework-summary', finalScreen(r));
    }),
    ticker: new Ticker(() => tick(r)),
    overlay: null,
    offs: [],
    onTick: null,
    minuteWarned: false,
  };
  hw = r;
  const stored = readStore(key);
  if (stored) {
    r.startedAt = stored.startedAt;
    r.newSpecies = stored.newSpecies;
    r.quizPhase = stored.quizPhase;
    if (r.quizPhase || (r.startedAt !== null && left(r) <= 0)) {
      r.ended = true;
      ctx.show('homework-summary', finalScreen(r));
      return;
    }
    if (r.startedAt !== null) r.ticker.start();
  }
  ctx.show('homework-intro', introScreen(r));
}

function left(r: Hw): number {
  return r.startedAt === null ? HOMEWORK_MINUTES * 60 : remainingSeconds(r.startedAt, HOMEWORK_MINUTES, Date.now());
}

function questionCount(q: QuizDoc): number {
  return q.questionIds.length + q.customQuestions.length;
}

function introScreen(r: Hw): HTMLElement {
  const resuming = r.startedAt !== null;
  const note = resuming ? h('div', { class: 'science' }, t('class.hw.resume', { time: formatClock(left(r)) })) : null;
  if (note) r.onTick = (s) => (note.textContent = t('class.hw.resume', { time: formatClock(s) }));
  return h(
    'div',
    { class: 'screen dim cls-screen cls-hw-intro' },
    h(
      'div',
      { class: 'lesson-card glass scroll' },
      h('div', { class: 'lesson-kicker' }, t('class.hw.kicker', { name: r.className })),
      h('h2', { class: 'lesson-task-title cls-hw-title' }, r.quiz.title),
      h('p', { class: 'lesson-desc' }, t('class.hw.intro', { min: HOMEWORK_MINUTES, n: questionCount(r.quiz) })),
      h('div', { class: 'lesson-chips' }, h('span', { class: 'pill cls-hw-place' }, regionTier(r.region, r.tier)), h('span', { class: 'pill' }, t('class.hw.minutes', { n: HOMEWORK_MINUTES }))),
      note,
      h('p', { class: 'lesson-rule' }, t('class.hw.rule')),
      h(
        'div',
        { class: 'cls-actions' },
        h('button', { class: 'btn', onclick: () => (Sound.ui(), stop(), r.ctx.title()) }, t('class.hw.later')),
        h('button', { class: 'btn primary lesson-start cls-hw-start', onclick: () => begin(r) }, resuming ? t('class.hw.continue') : t('class.hw.start')),
      ),
    ),
  );
}

function begin(r: Hw): void {
  Sound.unlock();
  Sound.ui();
  if (r.startedAt === null) r.startedAt = Date.now();
  persist(r);
  attach(r);
  r.ticker.start();
  if (left(r) <= 0) {
    timeUp(r);
    return;
  }
  dive(r);
}

function dive(r: Hw): void {
  r.surf.diveStarted();
  r.onTick = null;
  r.ctx.dive(r.region, r.tier);
  mountOverlay(r);
  tick(r);
}

function attach(r: Hw): void {
  if (r.offs.length) return;
  const onPhoto = (res: PhotoResult) => {
    if (!r.surf.diving || !res?.speciesId || !res.isNew) return;
    r.newSpecies = addNewSpecies(r.newSpecies, [res.speciesId]);
    persist(r);
    updateOverlay(r);
  };
  bus.on('photo', onPhoto);
  r.offs.push(() => bus.off('photo', onPhoto));
  r.surf.attach();
}

function detach(r: Hw): void {
  r.offs.forEach((f) => f());
  r.offs = [];
  r.surf.detach();
}

function tick(r: Hw): void {
  if (hw !== r || r.startedAt === null) return;
  const s = left(r);
  updateOverlay(r, s);
  r.onTick?.(s);
  if (r.surf.diving && !r.minuteWarned && s > 0 && s <= 60) {
    r.minuteWarned = true;
    r.ctx.toast(t('lesson.timer.oneMinute'), 'info');
  }
  if (s <= 0) timeUp(r);
}

function timeUp(r: Hw): void {
  if (r.ended) return;
  r.ended = true;
  r.ticker.stop();
  persist(r);
  if (!r.surf.diving) {
    r.ctx.show('homework-summary', finalScreen(r));
    return;
  }
  updateOverlay(r, 0);
  r.surf.timeUp();
}

function mountOverlay(r: Hw): void {
  if (!r.overlay)
    r.overlay = h(
      'div',
      { class: 'lesson-timer glass cls-hw-timer', role: 'timer', 'aria-label': t('class.hw.timerLabel') },
      h('div', { class: 'lt-label' }, t('class.hw.timerLabel')),
      h('div', { class: 'lt-clock' }, formatClock(left(r))),
      h('div', { class: 'lt-task cls-hw-new' }, ''),
    );
  r.ctx.root.appendChild(r.overlay);
  updateOverlay(r);
}

function updateOverlay(r: Hw, secs = left(r)): void {
  const el = r.overlay;
  if (!el || !el.isConnected) return;
  const clock = el.querySelector('.lt-clock') as HTMLElement;
  const txt = r.ended && r.surf.diving ? t('class.hw.timeUp') : formatClock(secs);
  if (clock.textContent !== txt) clock.textContent = txt;
  el.classList.toggle('low', secs <= 60);
  el.classList.toggle('over', r.ended);
  (el.querySelector('.cls-hw-new') as HTMLElement).textContent = t('class.hw.newCount', { n: r.newSpecies.length });
  const tl = r.ctx.root.querySelector('.hud .hud-tl') as HTMLElement | null;
  const top = tl ? Math.round(tl.getBoundingClientRect().bottom - r.ctx.root.getBoundingClientRect().top + 10) : 14;
  if (el.style.top !== `${top}px`) el.style.top = `${top}px`;
}

/** App gọi thay màn tổng kết thường khi isHomeworkActive(). */
export function homeworkSummary(ctx: UiCtx, dive: DiveSummaryLite): HTMLElement {
  const r = hw;
  if (!r || r.startedAt === null) return messageScreen(ctx, t('class.hw.title'), t('class.hw.lost'));
  r.surf.diveEnded();
  r.overlay?.remove();
  r.newSpecies = addNewSpecies(r.newSpecies, dive.newSpecies);
  persist(r);
  void syncSoon(); // Điểm Xanh/rác kiếm trong bài về nhà vẫn cộng cho lớp (im lặng)
  if (r.ended || left(r) <= 0) {
    r.ended = true;
    r.ticker.stop();
    return finalScreen(r);
  }
  return midScreen(r, dive);
}

function midScreen(r: Hw, d: DiveSummaryLite): HTMLElement {
  const remain = h('span', { class: 'pill lesson-left cls-hw-left' }, t('lesson.mid.left', { time: formatClock(left(r)) }));
  r.onTick = (s) => (remain.textContent = t('lesson.mid.left', { time: formatClock(s) }));
  return h(
    'div',
    { class: 'screen dim cls-screen cls-hw-mid' },
    h(
      'div',
      { class: 'summary glass scroll' },
      h('div', { class: 'lesson-kicker' }, t('class.hw.kicker', { name: r.className })),
      h('div', { class: 'lesson-row' }, h('h2', { style: 'margin:0;font-size:30px' }, t('lesson.mid.title')), h('div', { class: 'spacer' }), remain),
      h('div', { style: 'color:#a9c9d6' }, d.reason === 'oxygen' ? t('lesson.mid.oxygen') : t('lesson.mid.surface')),
      h('p', {}, t('class.hw.midText', { n: r.newSpecies.length })),
      h(
        'div',
        { class: 'cls-actions' },
        h(
          'button',
          {
            class: 'btn cls-hw-quiz-now',
            onclick: () => {
              Sound.ui();
              r.ended = true;
              r.ticker.stop();
              r.ctx.show('homework-summary', finalScreen(r));
            },
          },
          t('class.hw.quizNow'),
        ),
        h(
          'button',
          {
            class: 'btn primary lesson-start cls-hw-again',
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

function finalScreen(r: Hw): HTMLElement {
  detach(r);
  r.ticker.stop();
  r.surf.clearStuck();
  r.onTick = null;
  r.overlay?.remove();
  r.quizPhase = true;
  persist(r);
  const names = r.newSpecies.map((id) => SPECIES_BY_ID.get(id)?.nameVi).filter((x): x is string => !!x);
  const finish = () => {
    clearStore();
    stop();
  };
  const go = () => {
    Sound.ui();
    const link = Save.data.classLink;
    if (!link || link.classId !== r.classId) {
      finish();
      r.ctx.show('homework', messageScreen(r.ctx, t('class.hw.title'), t('class.hw.lost')));
      return;
    }
    playQuiz(r.ctx, {
      quiz: r.quiz,
      uid: link.uid,
      nickname: link.nickname,
      kind: 'homework',
      newSpecies: r.newSpecies.length,
      subtitle: r.className,
      onSubmit: (res) => r.b.submitResult(r.classId, res),
      onExit: () => {
        finish();
        openHub(r.ctx);
      },
    });
  };
  return h(
    'div',
    { class: 'screen dim cls-screen cls-hw-final' },
    h(
      'div',
      { class: 'summary glass scroll' },
      h('div', { class: 'lesson-kicker' }, t('class.hw.kicker', { name: r.className })),
      h('h2', { style: 'margin:0;font-size:30px' }, t('class.hw.finalTitle')),
      h('div', { class: 'lesson-task-title', style: 'font-weight:700' }, r.quiz.title),
      h(
        'div',
        { class: 'sum-stats cls-hw-stats' },
        h('div', { class: 'stat' }, h('div', { class: 'v cls-hw-newn' }, String(r.newSpecies.length)), h('div', { class: 'k' }, t('class.hw.newLabel'))),
        h('div', { class: 'stat' }, h('div', { class: 'v' }, String(questionCount(r.quiz))), h('div', { class: 'k' }, t('class.hw.qLabel'))),
      ),
      names.length
        ? h(
            'div',
            { class: 'lesson-chips' },
            names.map((n) => h('span', { class: 'pill' }, n)),
          )
        : h('p', { class: 'cls-muted' }, t('class.hw.noNew')),
      h('p', {}, t('class.hw.finalText')),
      h('div', { class: 'cls-actions' }, h('button', { class: 'btn primary lesson-start cls-hw-quiz', onclick: go }, t('class.hw.doQuiz'))),
    ),
  );
}
