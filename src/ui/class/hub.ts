/**
 * Trang "Lớp của em" (mục 6.3): vào lớp (mã + biệt danh), mục tiêu chung + thanh tiến độ cả lớp,
 * biểu tượng cảm xúc soạn sẵn khi đạt mốc (không chat), bảng xếp hạng GIỮA CÁC LỚP (không có bảng cá nhân),
 * bài của lớp, loài bí ẩn đang chờ, chứng nhận, lối tới Quyền riêng tư.
 * Ô nhập chữ duy nhất: mã lớp và biệt danh.
 */
import { CHEER_IDS, CLASS_MILESTONES, HOMEWORK_MINUTES, JOIN_CODE_LEN, NICKNAME_MAX, type CheerId } from '../../core/types';
import { t } from '../../core/i18n';
import { formatJoinCode, isValidJoinCode, normalizeJoinCode } from '../../core/classCode';
import { checkNickname } from '../../core/filter';
import { newClassLink } from '../../core/class/sync';
import { canCheer, cheerCounts, classGoalProgress, currentMilestone, parseCheerLog, rankBoard } from '../../core/class/progress';
import { certificateProgress } from '../../core/class/certificate';
import { mysteryHints } from '../../core/class/mysteryHint';
import { SPECIES, SPECIES_BY_ID, REGION_BY_ID, TIER_INFO } from '../../data/types';
import { backendErrorCode, backendErrorKey } from '../../services/errors';
import type { ClassBackend, ClassView, QuizDoc } from '../../services/types';
import { Save } from '../../systems/Save';
import { Sound } from '../../systems/Audio';
import { tierLock, totalFound } from '../../systems/Progress';
import { playQuiz } from '../quiz';
import { openPrivacy } from '../trust';
import type { UiCtx } from '../ctx';
import { clear, fmt, h } from '../dom';
import { leaveClassFlow } from './leave';
import { nickMsg, present } from './common';
import { currentLinkStatus, readCheerLog, syncIdle, syncSoon, usableBackend, writeCheerLog } from './state';
import { openCertificate } from './certificate';

export interface HubOptions {
  /** mã lớp điền sẵn (link/QR ?join=) */
  code?: string;
  /** dòng nhắc phía trên form vào lớp (ví dụ "Vào lớp trước khi làm bài về nhà") */
  message?: string;
  /** vào lớp xong thì làm gì (mặc định: hiện lớp) */
  after?: () => void;
  /** bấm quay lại (mặc định: màn tiêu đề) */
  back?: () => void;
  /** mở bài về nhà của lớp (truyền từ index.ts để tránh vòng import) */
  homework?: (quiz: QuizDoc) => void;
}

export function regionTier(region: string, tier: number): string {
  const r = REGION_BY_ID.get(region as never);
  const ti = TIER_INFO[tier as 1 | 2 | 3];
  return `${r?.name ?? region} · ${ti ? ti.name : tier}`;
}

export function cheerLabel(id: CheerId): string {
  switch (id) {
    case 'clap':
      return t('class.cheer.clap');
    case 'wave':
      return t('class.cheer.wave');
    case 'turtle':
      return t('class.cheer.turtle');
    case 'fish':
      return t('class.cheer.fish');
    case 'coral':
      return t('class.cheer.coral');
    case 'star':
      return t('class.cheer.star');
    case 'heart':
      return t('class.cheer.heart');
    case 'strong':
      return t('class.cheer.strong');
  }
}

export function openHub(ctx: UiCtx, opts: HubOptions = {}): void {
  const back = opts.back ?? (() => ctx.title());
  const main = h('section', { class: 'glass cls-main', 'aria-live': 'polite' }, h('p', { class: 'cls-muted' }, t('backend.loading')));
  const el = h(
    'div',
    { class: 'screen dim cls-screen cls-hub' },
    ctx.topbar(t('class.hub.title'), back),
    h('div', { class: 'prose scroll cls-body' }, main, mysterySection(ctx), certSection(ctx, opts), linksSection(ctx, opts)),
  );
  ctx.show('class-hub', el);
  void renderMain(ctx, main, opts);
}

async function renderMain(ctx: UiCtx, main: HTMLElement, opts: HubOptions): Promise<void> {
  // (màn có thể đã bị thay trong lúc chờ máy chủ – vẫn dựng vào phần tử đã gỡ, không hiện ra, cho đơn giản)
  const b = await usableBackend();
  if (!b) {
    clear(main);
    main.append(h('h3', {}, t('class.hub.title')), h('p', { class: 'cls-offline', role: 'status' }, t('backend.notConfigured')), h('p', { class: 'cls-muted cls-small' }, t('class.hub.offlineRest')));
    return;
  }
  const status = await currentLinkStatus(b);
  const link = Save.data.classLink;
  if (status === 'none' || !link) {
    joinForm(ctx, main, b, { ...opts });
    return;
  }
  if (status === 'stale') {
    joinForm(ctx, main, b, { ...opts, code: opts.code ?? link.joinCode, message: t('class.stale.text', { name: link.className }) }, link.nickname);
    return;
  }
  if (opts.code && normalizeJoinCode(opts.code) !== link.joinCode) {
    // link vào lớp KHÁC lớp hiện tại → hỏi bằng form (vào lớp mới sẽ thay liên kết cũ)
    joinForm(ctx, main, b, { ...opts, message: t('class.join.otherClass', { name: link.className }) }, link.nickname);
    return;
  }
  await syncIdle();
  let view: ClassView | null = null;
  try {
    view = await b.getClass(link.classId);
  } catch (e) {
    const code = backendErrorCode(e);
    if (code !== 'not_found' && code !== 'permission') {
      clear(main);
      main.append(
        h('h3', {}, link.className),
        h('p', { class: 'cls-error', role: 'alert' }, t(backendErrorKey(e))),
        h('div', { class: 'cls-actions' }, h('button', { class: 'btn cls-retry', onclick: () => (Sound.ui(), openHub(ctx, opts)) }, t('class.common.retry'))),
      );
      return;
    }
  }
  if (!view) {
    clear(main);
    main.append(
      h('h3', {}, link.className),
      h('p', { class: 'cls-error', role: 'alert' }, t('class.hub.gone')),
      h(
        'div',
        { class: 'cls-actions' },
        h(
          'button',
          {
            class: 'btn cls-forget',
            onclick: () => {
              Sound.ui();
              Save.update((d) => {
                d.classLink = null;
              });
              openHub(ctx, opts);
            },
          },
          t('class.hub.forget'),
        ),
      ),
    );
    return;
  }
  if (view.name !== link.className)
    Save.update((d) => {
      if (d.classLink?.classId === view.id) d.classLink.className = view.name;
    });
  classView(ctx, main, b, view, opts);
}

// ---------------------------------------------------------------------------
// Vào lớp
// ---------------------------------------------------------------------------

function joinForm(ctx: UiCtx, main: HTMLElement, b: ClassBackend, opts: HubOptions, nickname = ''): void {
  const err = h('p', { class: 'cls-error', role: 'alert' });
  const codeInput = h('input', {
    class: 'lb-input cls-code',
    type: 'text',
    inputmode: 'text',
    autocomplete: 'off',
    autocapitalize: 'characters',
    spellcheck: 'false',
    maxlength: JOIN_CODE_LEN + 4,
    placeholder: t('class.join.codePlaceholder'),
    'aria-label': t('class.join.code'),
    value: normalizeJoinCode(opts.code ?? ''),
    oninput: () => {
      const v = normalizeJoinCode(codeInput.value);
      if (v !== codeInput.value) codeInput.value = v;
    },
  });
  const nickInput = h('input', {
    class: 'lb-input cls-nick',
    type: 'text',
    autocomplete: 'off',
    spellcheck: 'false',
    maxlength: NICKNAME_MAX * 2,
    placeholder: t('class.join.nickPlaceholder'),
    'aria-label': t('class.join.nick'),
    value: nickname,
    onkeydown: (e: Event) => (e as KeyboardEvent).key === 'Enter' && submit(),
  });
  const btn = h('button', { class: 'btn primary cls-join', onclick: () => submit() }, t('class.join.submit'));
  const submit = async () => {
    err.textContent = '';
    const code = normalizeJoinCode(codeInput.value);
    if (!isValidJoinCode(code)) {
      err.textContent = t('class.join.badCode', { n: JOIN_CODE_LEN });
      codeInput.focus();
      return;
    }
    const nk = checkNickname(nickInput.value);
    if (!nk.ok) {
      err.textContent = nickMsg(nk.reason);
      nickInput.focus();
      return;
    }
    Sound.ui();
    btn.disabled = true;
    btn.textContent = t('class.join.joining');
    try {
      const uid = await b.ensureStudent();
      const view = await b.joinClass(code, nk.nickname);
      Save.update((d) => {
        d.classLink = newClassLink(view, nk.nickname, uid, Date.now(), d);
      });
      void syncSoon();
      ctx.toast(t('class.join.done', { name: view.name }), 'good');
      if (opts.after) opts.after();
      else openHub(ctx, { ...opts, code: undefined, message: undefined });
    } catch (e) {
      err.textContent = t(backendErrorKey(e));
      btn.disabled = false;
      btn.textContent = t('class.join.submit');
    }
  };
  clear(main);
  main.append(
    ...present(
      h('h3', {}, t('class.join.title')),
      opts.message ? h('p', { class: 'cls-note' }, opts.message) : null,
      h('p', {}, t('class.join.intro')),
      h('div', { class: 'cls-field' }, h('label', {}, t('class.join.code')), codeInput),
      h('div', { class: 'cls-field' }, h('label', {}, t('class.join.nick')), nickInput),
      h('div', { class: 'lb-warn cls-nick-warn' }, t('class.join.nickWarn')),
      err,
      h('div', { class: 'cls-actions' }, btn),
      h('p', { class: 'cls-muted cls-small' }, t('class.join.privacy')),
    ),
  );
  (codeInput.value ? nickInput : codeInput).focus({ preventScroll: true });
}

// ---------------------------------------------------------------------------
// Lớp của em
// ---------------------------------------------------------------------------

function classView(ctx: UiCtx, main: HTMLElement, b: ClassBackend, view: ClassView, opts: HubOptions): void {
  const link = Save.data.classLink!;
  const g = classGoalProgress(view);
  const goalText = view.goal.kind === 'trash' ? t('class.goal.trash', { n: fmt(g.target) }) : t('class.goal.green', { n: fmt(g.target) });
  const board = h('div', { class: 'cls-board' }, h('p', { class: 'cls-muted' }, t('backend.loading')));
  const quizzes = h('div', { class: 'cls-quizzes' }, h('p', { class: 'cls-muted' }, t('backend.loading')));
  clear(main);
  main.append(
    ...present(
      h(
        'div',
        { class: 'cls-head' },
        h('h3', { class: 'cls-name' }, view.name),
        h(
          'div',
          { class: 'cls-chips' },
          h('span', { class: 'pill cls-nickname' }, t('class.hub.nickname', { nick: link.nickname })),
          h('span', { class: 'pill' }, t('class.hub.code', { code: formatJoinCode(view.joinCode) })),
        ),
      ),
      h(
        'div',
        { class: 'cls-goal' },
        h('h4', {}, t('class.goal.title')),
        h('div', { class: 'cls-goal-text' }, goalText),
        h(
          'div',
          { class: 'cls-goal-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': g.target, 'aria-valuenow': g.value, 'aria-label': t('class.goal.title') },
          h('div', { class: 'bar' }, h('i', { style: `width:${g.pct}%` })),
          h(
            'div',
            { class: 'cls-marks' },
            CLASS_MILESTONES.map((m) => h('span', { class: `cls-mark${g.pct >= m ? ' on' : ''}`, style: `left:${m}%` }, `${m}%`)),
          ),
        ),
        h('div', { class: 'cls-goal-num' }, t('class.goal.progress', { value: fmt(g.value), target: fmt(g.target), pct: g.pct })),
        g.done ? h('div', { class: 'science' }, t('class.goal.done')) : null,
        h('p', { class: 'cls-muted cls-small' }, t('class.goal.how')),
      ),
      cheerBlock(b, view, g.pct),
      h('div', { class: 'cls-sub' }, h('h4', {}, t('class.quiz.title')), quizzes),
      h('div', { class: 'cls-sub' }, h('h4', {}, t('class.board.title')), h('p', { class: 'cls-muted cls-small' }, t('class.board.note')), board),
      h(
        'div',
        { class: 'cls-actions cls-leave-row' },
        h('button', { class: 'btn ghost cls-leave', onclick: async () => (Sound.ui(), (await leaveClassFlow()) && openHub(ctx, { back: opts.back, homework: opts.homework })) }, t('class.leave.button')),
      ),
    ),
  );
  void fillBoard(b, board, view);
  void fillQuizzes(ctx, b, quizzes, view, opts);
}

function cheerBlock(b: ClassBackend, view: ClassView, pct: number): HTMLElement | null {
  const m = currentMilestone(pct);
  if (m === null) return h('div', { class: 'cls-cheers locked' }, h('p', { class: 'cls-muted cls-small' }, t('class.cheerUi.locked', { m: CLASS_MILESTONES[0] })));
  const log = parseCheerLog(readCheerLog());
  const counts = new Map(cheerCounts(view.cheers).map((c) => [c.id, c.n]));
  const note = h('p', { class: 'cls-muted cls-small cls-cheer-note' });
  const grid = h('div', { class: 'cls-cheer-grid' });
  const render = () => {
    const allowed = canCheer(log[view.id], pct);
    note.textContent = allowed ? t('class.cheerUi.pick') : t('class.cheerUi.sent', { m: log[view.id] ?? m });
    clear(grid);
    for (const id of CHEER_IDS) {
      const n = counts.get(id) ?? 0;
      grid.appendChild(
        h(
          'button',
          {
            class: 'btn cls-cheer',
            'data-cheer': id,
            disabled: !allowed,
            onclick: async () => {
              if (!canCheer(log[view.id], pct)) return;
              Sound.ui();
              grid.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = true));
              try {
                await b.cheer(view.id, id);
                counts.set(id, n + 1);
                log[view.id] = m;
                writeCheerLog(log);
                Sound.discover(false);
              } catch (e) {
                note.textContent = t(backendErrorKey(e));
                grid.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = false));
                return;
              }
              render();
            },
          },
          h('span', { class: 'cls-cheer-label' }, cheerLabel(id)),
          h('b', { class: 'cls-cheer-n', 'aria-label': t('class.cheerUi.count', { n }) }, String(n)),
        ),
      );
    }
  };
  render();
  return h('div', { class: 'cls-cheers' }, h('h4', {}, t('class.cheerUi.title', { m })), note, grid);
}

async function fillBoard(b: ClassBackend, box: HTMLElement, view: ClassView): Promise<void> {
  try {
    const rows = rankBoard(await b.leaderboard(10), view.id);
    clear(box);
    if (!rows.length) box.append(h('p', { class: 'cls-muted' }, t('class.board.empty')));
    else
      box.append(
        h(
          'ol',
          { class: 'cls-board-list' },
          rows.map((r) =>
            h(
              'li',
              { class: `cls-board-row${r.mine ? ' mine' : ''}` },
              h('span', { class: 'cls-rank' }, `#${r.rank}`),
              h('span', { class: 'cls-board-name' }, r.name, r.mine ? h('b', { class: 'cls-mine-tag' }, t('class.board.mine')) : null),
              h('span', { class: 'cls-board-pts' }, t('class.board.points', { n: fmt(r.points) })),
            ),
          ),
        ),
      );
    if (!view.public) box.append(h('p', { class: 'cls-muted cls-small cls-board-private' }, t('class.board.notPublic')));
  } catch (e) {
    clear(box);
    box.append(h('p', { class: 'cls-error' }, t(backendErrorKey(e))));
  }
}

async function fillQuizzes(ctx: UiCtx, b: ClassBackend, box: HTMLElement, view: ClassView, opts: HubOptions): Promise<void> {
  try {
    const list = await b.listClassQuizzes(view.id);
    clear(box);
    if (!list.length) {
      box.append(h('p', { class: 'cls-muted' }, t('class.quiz.none')));
      return;
    }
    box.append(
      h(
        'ul',
        { class: 'cls-quiz-list' },
        list.map((q) => {
          const n = q.questionIds.length + q.customQuestions.length;
          const hw = !!q.settings?.homework;
          return h(
            'li',
            { class: 'cls-quiz', 'data-quiz': q.id },
            h('div', { class: 'cls-quiz-info' }, h('b', {}, q.title), h('span', { class: 'cls-muted cls-small' }, hw ? t('class.quiz.metaHomework', { n, m: HOMEWORK_MINUTES }) : t('class.quiz.meta', { n }))),
            h(
              'button',
              {
                class: `btn ${hw ? 'gold' : 'primary'} cls-quiz-go`,
                onclick: () => {
                  Sound.ui();
                  if (hw && opts.homework) opts.homework(q);
                  else startQuiz(ctx, b, view, q, opts);
                },
              },
              hw ? t('class.quiz.goHomework') : t('class.quiz.go'),
            ),
          );
        }),
      ),
    );
  } catch (e) {
    clear(box);
    box.append(h('p', { class: 'cls-error' }, t(backendErrorKey(e))));
  }
}

function startQuiz(ctx: UiCtx, b: ClassBackend, view: ClassView, quiz: QuizDoc, opts: HubOptions): void {
  const link = Save.data.classLink;
  if (!link) return;
  playQuiz(ctx, {
    quiz,
    uid: link.uid,
    nickname: link.nickname,
    kind: 'quiz',
    subtitle: view.name,
    onSubmit: (r) => b.submitResult(view.id, r),
    onExit: () => openHub(ctx, { back: opts.back, homework: opts.homework }),
  });
}

// ---------------------------------------------------------------------------
// Phần không cần máy chủ: loài bí ẩn, chứng nhận, quyền riêng tư
// ---------------------------------------------------------------------------

function mysteryById(id: string) {
  const s = SPECIES_BY_ID.get(id);
  return s ? { region: s.region, tier: s.tier } : undefined;
}

function mysterySection(ctx: UiCtx): HTMLElement | null {
  const hints = mysteryHints(Save.data.mystery, mysteryById);
  const found = Save.data.mystery.filter((m) => m.foundAt !== null).length;
  if (!hints.length && !found) return null;
  return h(
    'section',
    { class: 'glass cls-mystery' },
    h('h3', {}, t('class.mystery.title')),
    hints.length ? h('p', {}, t('class.mystery.intro')) : null,
    h(
      'ul',
      { class: 'cls-mystery-list' },
      hints.map((m, i) => {
        const lock = tierLock(m.region, m.tier);
        return h(
          'li',
          { class: 'cls-mystery-item' },
          h('span', { class: 'cls-q', 'aria-hidden': 'true' }, '?'),
          h(
            'div',
            { class: 'cls-mystery-info' },
            h('b', {}, t('class.mystery.item', { i: i + 1 })),
            h('span', {}, t('class.mystery.where', { place: regionTier(m.region, m.tier) })),
            lock ? h('span', { class: 'cls-muted cls-small' }, '🔒 ', lock) : null,
          ),
          h('button', { class: 'btn cls-mystery-go', disabled: !!lock, onclick: () => (Sound.ui(), ctx.dive(m.region, m.tier)) }, t('class.mystery.go')),
        );
      }),
    ),
    found ? h('p', { class: 'cls-muted cls-small' }, t('class.mystery.found', { n: found })) : null,
  );
}

function certSection(ctx: UiCtx, opts: HubOptions): HTMLElement {
  const p = certificateProgress(totalFound());
  return h(
    'section',
    { class: 'glass cls-cert-teaser' },
    h('h3', {}, t('class.cert.title')),
    h('p', {}, p.eligible ? t('class.cert.ready', { n: p.found }) : t('class.cert.notYet', { n: p.found, need: p.need, total: SPECIES.length })),
    p.eligible ? null : h('div', { class: 'bar cls-cert-bar' }, h('i', { style: `width:${Math.round((p.found / p.need) * 100)}%` })),
    h(
      'div',
      { class: 'cls-actions' },
      h('button', { class: `btn ${p.eligible ? 'gold' : ''} cls-cert-open`, onclick: () => (Sound.ui(), openCertificate(ctx, () => openHub(ctx, opts))) }, p.eligible ? t('class.cert.open') : t('class.cert.view')),
    ),
  );
}

function linksSection(ctx: UiCtx, opts: HubOptions): HTMLElement {
  return h(
    'section',
    { class: 'glass cls-links' },
    h('p', { class: 'cls-muted cls-small' }, t('class.hub.privacyNote')),
    h('div', { class: 'cls-actions' }, h('button', { class: 'btn ghost cls-privacy', onclick: () => (Sound.ui(), openPrivacy(ctx, () => openHub(ctx, opts))) }, t('class.hub.privacy'))),
  );
}
