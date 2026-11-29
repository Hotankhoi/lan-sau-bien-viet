/**
 * Trình làm bài cho học sinh (mục 6.5) – luồng H. playQuiz (index.ts) gọi runQuiz.
 *  - câu: ngân hàng (questions.json, tải lười) + câu tự soạn của đề; xáo câu + xáo đáp án theo seed uid + quizId
 *  - bài đang làm lưu nháp trên máy (localStorage, khóa riêng từng đề + uid) → tải lại trang / lỗi mạng không mất bài
 *  - thời gian làm = thời gian trình làm bài đang mở (cộng dồn qua các lần mở), chốt ở lần bấm Nộp đầu tiên
 *  - nộp: opts.onSubmit(kết quả, câu trả lời theo thứ tự GỐC) – lỗi → hiện lỗi + "Thử lại", bài làm giữ nguyên
 *  - xong: điểm + đáp án có giải thích; câu chưa duyệt có nhãn "Câu tự động – chờ giáo viên duyệt"
 */
import { t } from '../../core/i18n';
import { displayedOptions, gradeQuiz, isAnswered, OPTION_COUNT, prepareQuiz, toDisplayedResponse, toOriginalResponse, type PreparedQuestion } from '../../core/quiz';
import { shownAnswers } from '../../core/quiz/overlay';
import { QUESTION_OPTION_MAX, RESULT_DURATION_MAX, type AnswerRecord, type BankQuestion, type QuestionResponse } from '../../core/types';
import { backendErrorKey } from '../../services/errors';
import type { ResultDoc } from '../../services/types';
import { Sound } from '../../systems/Audio';
import { TEST_MODE } from '../../systems/testFlag';
import type { UiCtx } from '../ctx';
import { clear, h } from '../dom';
import { quizQuestions } from './bank';
import type { PlayQuizOptions } from './index';
import { confirmBox, fmtScore, mmss, reviewLabel } from './ui';

export const LETTERS = ['A', 'B', 'C', 'D'];
export const TF_LETTERS = ['a', 'b', 'c', 'd'];

export type QuizResult = Omit<ResultDoc, 'id' | 'uid' | 'createdAt'>;

export interface RunOptions {
  /** giáo viên làm thử: không lưu nháp, ghi rõ "kết quả không được lưu" */
  preview?: boolean;
}

// ---------------------------------------------------------------------------
// Bản nháp trên máy
// ---------------------------------------------------------------------------

const DRAFT_PREFIX = 'lan-sau-quiz-draft-v1';

interface Draft {
  v: 1;
  /** danh sách id câu của đề lúc bắt đầu làm – đề bị sửa thì bỏ nháp cũ */
  sig: string;
  responses: Record<string, QuestionResponse>;
  elapsedMs: number;
  index: number;
  /** đã bấm Nộp (chưa gửi được): thời gian làm đã chốt */
  durationSec: number | null;
}

export const draftKey = (quizId: string, uid: string): string => `${DRAFT_PREFIX}${TEST_MODE ? '_test' : ''}:${quizId}:${uid}`;

function loadDraft(key: string, sig: string): Draft | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<Draft>;
    if (!d || d.v !== 1 || d.sig !== sig || !d.responses || typeof d.responses !== 'object') return null;
    return {
      v: 1,
      sig,
      responses: d.responses,
      elapsedMs: Number.isFinite(d.elapsedMs) ? Math.max(0, d.elapsedMs!) : 0,
      index: Number.isInteger(d.index) ? d.index! : 0,
      durationSec: Number.isInteger(d.durationSec) ? d.durationSec! : null,
    };
  } catch {
    return null;
  }
}

function writeDraft(key: string, d: Draft): void {
  try {
    localStorage.setItem(key, JSON.stringify(d));
  } catch {
    /* hết chỗ / bị chặn – vẫn làm bài được, chỉ không giữ được khi tải lại */
  }
}

function dropDraft(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* bỏ qua */
  }
}

/** Câu trả lời đọc lại từ nháp: chỉ giữ đúng kiểu của từng dạng câu. */
function cleanResponses(raw: Record<string, unknown>, qs: readonly BankQuestion[]): Record<string, QuestionResponse> {
  const out: Record<string, QuestionResponse> = {};
  for (const q of qs) {
    const v = raw[q.id];
    if (q.type === 'mcq4' && typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < OPTION_COUNT) out[q.id] = v;
    else if (q.type === 'true_false_4' && Array.isArray(v) && v.length === OPTION_COUNT) out[q.id] = v.map((x) => (typeof x === 'boolean' ? x : null)) as boolean[];
    else if (q.type === 'short_answer' && typeof v === 'string') out[q.id] = v.slice(0, QUESTION_OPTION_MAX);
  }
  return out;
}

export const clampDuration = (ms: number): number => Math.max(0, Math.min(RESULT_DURATION_MAX, Math.round(ms / 1000)));

// ---------------------------------------------------------------------------
// Trình làm bài
// ---------------------------------------------------------------------------

export function runQuiz(ctx: UiCtx, opts: PlayQuizOptions, run: RunOptions = {}): void {
  const quiz = opts.quiz;
  const key = draftKey(quiz.id, opts.uid);
  const minutes = Math.max(0, Number(quiz.settings?.minutes) || 0);

  type State = 'loading' | 'answer' | 'sending' | 'error' | 'done';
  let state: State = 'loading';
  let stopped = false;
  let timer = 0;

  const timerPill = h('span', { class: 'pill tq-timer', 'data-role': 'timer' });
  const screen = h('div', { class: 'screen dim solid tq-screen', 'data-screen': 'quiz-play' });
  const wrap = h('div', { class: 'tq-wrap' });
  const body = h('div', { class: 'tq-body scroll' }, wrap);
  const bar = ctx.topbar(
    quiz.title,
    () => void askExit(),
    opts.subtitle ? h('span', { class: 'pill' }, opts.subtitle) : null,
    run.preview ? h('span', { class: 'tq-tag warn' }, t('teacher.play.previewTag')) : null,
    timerPill,
  );
  screen.append(bar, body);
  ctx.show('quizPlay', screen);

  const stop = () => {
    stopped = true;
    window.clearInterval(timer);
  };
  const leave = () => {
    stop();
    opts.onExit();
  };

  // ---------- dữ liệu bài làm ----------
  let questions: BankQuestion[] = [];
  let prepared: PreparedQuestion[] = [];
  let responses: Record<string, QuestionResponse> = {};
  let elapsedMs = 0;
  let index = 0;
  let durationSec: number | null = null;
  let lastTick = performance.now();
  let lateWarned = false;
  let sig = '';

  const persist = () => {
    if (run.preview || !questions.length || state === 'done') return;
    writeDraft(key, { v: 1, sig, responses, elapsedMs, index, durationSec });
  };

  const tick = () => {
    if (stopped) return;
    if (!screen.isConnected) {
      // màn khác đã thay chỗ (ví dụ App chuyển màn) → dừng đồng hồ, giữ nháp
      persist();
      stop();
      return;
    }
    const now = performance.now();
    if (state === 'answer') elapsedMs += now - lastTick;
    lastTick = now;
    const sec = Math.floor(elapsedMs / 1000);
    if (minutes > 0) {
      const left = minutes * 60 - sec;
      timerPill.textContent = left > 0 ? t('teacher.play.timeLeft', { t: mmss(left) }) : t('teacher.play.timeOver');
      timerPill.classList.toggle('late', left <= 0);
      if (left <= 0 && !lateWarned && state === 'answer') {
        lateWarned = true;
        ctx.toast(t('teacher.play.timeOverToast'), 'info');
      }
    } else timerPill.textContent = t('teacher.play.timeUsed', { t: mmss(sec) });
    if (state === 'answer' && sec % 5 === 0) persist();
  };

  const card = (...children: (HTMLElement | string | null)[]) => h('div', { class: 'glass tq-card' }, ...children);

  // ---------- tải câu ----------
  const load = () => {
    state = 'loading';
    clear(wrap);
    wrap.appendChild(card(h('p', { class: 'tq-muted' }, t('teacher.play.loading'))));
    quizQuestions(quiz).then(
      (qs) => {
        if (stopped) return;
        start(qs);
      },
      () => {
        if (stopped) return;
        clear(wrap);
        wrap.appendChild(
          card(
            h('p', {}, t('teacher.play.loadError')),
            h(
              'div',
              { class: 'tq-row end' },
              h('button', { class: 'btn ghost', onclick: leave }, t('teacher.play.exitOk')),
              h('button', { class: 'btn primary', 'data-act': 'reload', onclick: load }, t('teacher.common.retry')),
            ),
          ),
        );
      },
    );
  };

  const start = (qs: BankQuestion[]) => {
    questions = qs;
    if (!qs.length) {
      clear(wrap);
      wrap.appendChild(card(h('p', {}, t('teacher.play.empty')), h('div', { class: 'tq-row end' }, h('button', { class: 'btn primary', onclick: leave }, t('teacher.play.exitOk')))));
      return;
    }
    sig = qs.map((q) => q.id).join(',');
    prepared = prepareQuiz(qs, opts.uid, quiz.id);
    const draft = run.preview ? null : loadDraft(key, sig);
    if (draft) {
      responses = cleanResponses(draft.responses as Record<string, unknown>, qs);
      elapsedMs = draft.elapsedMs;
      index = Math.min(Math.max(0, draft.index), prepared.length - 1);
      durationSec = draft.durationSec;
    }
    lastTick = performance.now();
    timer = window.setInterval(tick, 1000);
    tick();
    if (durationSec !== null) {
      // đã bấm Nộp ở lần trước nhưng chưa gửi được → gửi lại, không cho sửa bài nữa
      state = 'error';
      renderSendError(null);
      return;
    }
    if (draft && Object.keys(responses).length) ctx.toast(t('teacher.play.resumed'), 'info');
    state = 'answer';
    renderQuestion();
  };

  // ---------- làm bài ----------
  const progress = h('div', { class: 'tq-progress', role: 'navigation', 'aria-label': t('teacher.play.navLabel') });
  const renderProgress = () => {
    clear(progress);
    prepared.forEach((p, i) => {
      const done = isAnswered(p.q, responses[p.q.id]);
      progress.appendChild(
        h(
          'button',
          {
            class: `tq-dot${done ? ' ans' : ''}${i === index ? ' on' : ''}`,
            'aria-label': t('teacher.play.goTo', { n: i + 1 }),
            'aria-current': i === index ? 'step' : null,
            'data-dot': i,
            onclick: () => go(i),
          },
          String(i + 1),
        ),
      );
    });
  };

  const go = (i: number) => {
    if (state !== 'answer' || i < 0 || i >= prepared.length) return;
    Sound.ui();
    index = i;
    persist();
    renderQuestion();
    body.scrollTo({ top: 0 });
  };

  const setResponse = (p: PreparedQuestion, displayed: QuestionResponse, redraw = true) => {
    const orig = toOriginalResponse(p, displayed);
    if (orig === null || (typeof orig === 'string' && orig === '')) delete responses[p.q.id];
    else responses[p.q.id] = orig;
    persist();
    if (redraw) {
      const top = body.scrollTop;
      renderQuestion();
      body.scrollTop = top;
    } else renderProgress();
  };

  const renderQuestion = () => {
    clear(wrap);
    const p = prepared[index];
    const q = p.q;
    renderProgress();
    const shown = toDisplayedResponse(p, responses[q.id] ?? null);
    let widget: HTMLElement;
    if (q.type === 'mcq4') {
      widget = h(
        'div',
        { class: 'quiz-opts', role: 'radiogroup', 'aria-label': q.stem },
        displayedOptions(p).map((o, i) =>
          h(
            'button',
            {
              class: `quiz-opt${shown === i ? ' tq-sel' : ''}`,
              role: 'radio',
              'aria-checked': shown === i ? 'true' : 'false',
              'data-opt': i,
              onclick: () => (Sound.ui(), setResponse(p, i)),
            },
            h('span', { class: 'ql' }, LETTERS[i]),
            h('span', {}, o),
          ),
        ),
      );
    } else if (q.type === 'true_false_4') {
      const arr: (boolean | null)[] = Array.isArray(shown) ? [...shown] : Array.from({ length: OPTION_COUNT }, () => null);
      const pick = (i: number, v: boolean) => {
        Sound.ui();
        const next = [...arr];
        next[i] = next[i] === v ? null : v;
        setResponse(p, next as boolean[]);
      };
      widget = h(
        'div',
        { class: 'tq-tf' },
        displayedOptions(p).map((o, i) =>
          h(
            'div',
            { class: 'tq-tf-row', 'data-tf': i },
            h('span', { class: 'ql' }, TF_LETTERS[i]),
            h('span', { class: 'tq-tf-text' }, o),
            h(
              'div',
              { class: 'tq-tf-btns', role: 'group', 'aria-label': `${TF_LETTERS[i]}) ${o}` },
              h('button', { class: 'yes', 'aria-pressed': arr[i] === true ? 'true' : 'false', 'data-tf-v': 'true', onclick: () => pick(i, true) }, t('teacher.play.true')),
              h('button', { class: 'no', 'aria-pressed': arr[i] === false ? 'true' : 'false', 'data-tf-v': 'false', onclick: () => pick(i, false) }, t('teacher.play.false')),
            ),
          ),
        ),
      );
    } else {
      const input = h('input', {
        class: 'tq-input',
        type: 'text',
        maxlength: QUESTION_OPTION_MAX,
        autocomplete: 'off',
        spellcheck: 'false',
        placeholder: t('teacher.play.shortPlaceholder'),
        'aria-label': t('teacher.play.shortLabel'),
        'data-short': '1',
        oninput: () => setResponse(p, input.value.slice(0, QUESTION_OPTION_MAX), false),
        onkeydown: (e: Event) => {
          if ((e as KeyboardEvent).key === 'Enter') {
            e.preventDefault();
            if (index < prepared.length - 1) go(index + 1);
          }
        },
      });
      input.value = typeof shown === 'string' ? shown : '';
      widget = h('label', { class: 'tq-field' }, h('span', {}, t('teacher.play.shortLabel')), input);
    }
    const last = index === prepared.length - 1;
    const hintKey = q.type === 'mcq4' ? 'teacher.play.hintMcq' : q.type === 'true_false_4' ? 'teacher.play.hintTf' : 'teacher.play.hintShort';
    wrap.append(
      progress,
      card(
        h('div', { class: 'tq-row' }, h('b', {}, t('teacher.play.qOf', { n: index + 1, total: prepared.length })), h('span', { class: 'tq-muted' }, t(hintKey)), reviewLabel(q)),
        h('div', { class: 'tq-q', 'data-role': 'stem' }, q.stem),
        widget,
      ),
      h(
        'div',
        { class: 'tq-row between' },
        h('button', { class: 'btn ghost', disabled: index === 0, 'data-act': 'prev', onclick: () => go(index - 1) }, t('teacher.play.prev')),
        h(
          'div',
          { class: 'tq-row' },
          last ? null : h('button', { class: 'btn', 'data-act': 'next', onclick: () => go(index + 1) }, t('teacher.play.next')),
          h('button', { class: `btn ${last ? 'primary' : 'gold'}`, 'data-act': 'submit', onclick: () => void submit() }, t('teacher.play.submit')),
        ),
      ),
    );
    if (q.type === 'short_answer') (wrap.querySelector('input[data-short]') as HTMLInputElement | null)?.focus({ preventScroll: true });
  };

  // ---------- nộp ----------
  const buildResult = (): QuizResult => {
    const g = gradeQuiz(questions, responses);
    const r: QuizResult = { nickname: opts.nickname, quizId: quiz.id, score: g.score, total: g.total, durationSec: durationSec ?? clampDuration(elapsedMs), answers: g.answers, kind: opts.kind };
    if (opts.kind === 'homework' && typeof opts.newSpecies === 'number' && Number.isFinite(opts.newSpecies)) r.newSpecies = Math.max(0, Math.round(opts.newSpecies));
    return r;
  };

  const submit = async () => {
    if (state !== 'answer') return;
    Sound.ui();
    const left = prepared.filter((p) => !isAnswered(p.q, responses[p.q.id])).length;
    const ok = await confirmBox(ctx.root, {
      title: t('teacher.play.confirmTitle'),
      body: [left ? t('teacher.play.confirmUnanswered', { n: left }) : t('teacher.play.confirmAll'), t('teacher.play.confirmFinal')],
      ok: t('teacher.play.submit'),
      cancel: t('teacher.play.keepWorking'),
    });
    if (!ok || state !== 'answer' || stopped) return;
    durationSec = clampDuration(elapsedMs);
    persist();
    void send();
  };

  let sending = false;
  const send = async () => {
    if (sending) return;
    sending = true;
    state = 'sending';
    clear(wrap);
    wrap.appendChild(card(h('p', { 'data-role': 'sending' }, t('teacher.play.sending'))));
    const result = buildResult();
    try {
      await opts.onSubmit(result);
    } catch (e) {
      sending = false;
      if (stopped) return;
      state = 'error';
      renderSendError(e);
      return;
    }
    sending = false;
    dropDraft(key);
    state = 'done';
    stop();
    if (screen.isConnected) renderDone(result);
  };

  const renderSendError = (e: unknown) => {
    clear(wrap);
    wrap.appendChild(
      h(
        'div',
        { class: 'glass tq-card tq-err', role: 'alert', 'data-role': 'send-error' },
        h('h3', {}, t(e === null ? 'teacher.play.notSentTitle' : 'teacher.play.sendFailTitle')),
        e === null ? null : h('p', {}, t(backendErrorKey(e))),
        h('p', {}, t('teacher.play.sendFailKeep')),
        h(
          'div',
          { class: 'tq-row end' },
          h('button', { class: 'btn ghost', 'data-act': 'later', onclick: leave }, t('teacher.play.later')),
          h('button', { class: 'btn primary', 'data-act': 'retry', onclick: () => void send() }, t('teacher.common.retry')),
        ),
      ),
    );
  };

  // ---------- kết quả ----------
  const yesNo = (v: boolean | null | undefined) => (v === true ? t('teacher.play.true') : v === false ? t('teacher.play.false') : t('teacher.play.blank'));

  const reviewItem = (p: PreparedQuestion, i: number, a: AnswerRecord | undefined) => {
    const q = p.q;
    const pts = a?.points ?? 0;
    const max = a?.max ?? 1;
    const cls = a?.correct ? '' : pts > 0 ? ' part' : ' bad';
    const icon = a?.correct ? '✅' : pts > 0 ? '🟡' : '❌';
    const shown = toDisplayedResponse(p, responses[q.id] ?? null);
    const lines: (HTMLElement | null)[] = [];
    if (q.type === 'mcq4') {
      const opts4 = displayedOptions(p);
      const right = p.order.indexOf(q.answer as number);
      lines.push(h('div', {}, h('b', {}, t('teacher.play.rightAnswer')), ` ${LETTERS[right]}. ${opts4[right]}`));
      if (typeof shown === 'number' && shown !== right) lines.push(h('div', { style: 'color:#ffb3b3' }, h('b', {}, t('teacher.play.yourAnswer')), ` ${LETTERS[shown]}. ${opts4[shown]}`));
      if (typeof shown !== 'number') lines.push(h('div', { style: 'color:#ffb3b3' }, t('teacher.play.noAnswer')));
    } else if (q.type === 'true_false_4') {
      const ans = q.answer as boolean[];
      const mine = Array.isArray(shown) ? shown : [];
      lines.push(
        h(
          'ul',
          {},
          displayedOptions(p).map((o, k) => {
            const correct = ans[p.order[k]];
            const ok = mine[k] === correct;
            return h('li', {}, `${ok ? '✓' : '✗'} ${TF_LETTERS[k]}) ${o} — `, h('b', {}, yesNo(correct)), ` · ${t('teacher.play.youChose', { v: yesNo(mine[k]) })}`);
          }),
        ),
      );
    } else {
      const acc = shownAnswers(q);
      lines.push(
        h('div', {}, h('b', {}, t('teacher.play.rightAnswer')), ` ${acc[0] ?? ''}`, acc.length > 1 ? h('span', { class: 'tq-muted' }, ` (${t('teacher.play.alsoAccepted', { list: acc.slice(1).join('; ') })})`) : null),
      );
      lines.push(
        typeof shown === 'string' && shown.trim()
          ? h('div', { style: a?.correct ? '' : 'color:#ffb3b3' }, h('b', {}, t('teacher.play.yourAnswer')), ` ${shown}`)
          : h('div', { style: 'color:#ffb3b3' }, t('teacher.play.noAnswer')),
      );
    }
    return h(
      'div',
      { class: `tq-review${cls}`, 'data-review': q.id },
      h(
        'div',
        { class: 'tq-row' },
        h('b', { class: 'tq-grow' }, `${icon} ${t('teacher.play.qNum', { n: i + 1 })} ${q.stem}`),
        h('span', { class: 'tq-tag' }, t('teacher.play.points', { p: fmtScore(pts), max: fmtScore(max) })),
      ),
      reviewLabel(q),
      ...lines,
      q.explanation ? h('div', { class: 'expl' }, `💡 ${q.explanation}`) : null,
    );
  };

  const renderDone = (r: QuizResult) => {
    clear(wrap);
    timerPill.textContent = t('teacher.play.timeUsed', { t: mmss(r.durationSec) });
    timerPill.classList.remove('late');
    const byId = new Map(r.answers.map((a) => [a.qid, a]));
    const pct = r.total > 0 ? Math.round((r.score / r.total) * 100) : 0;
    wrap.append(
      card(
        h('div', { class: 'tq-score', 'data-role': 'score' }, h('b', {}, fmtScore(r.score)), ` / ${fmtScore(r.total)}`),
        h('p', { style: 'text-align:center;margin:6px 0 0' }, t('teacher.play.summary', { pct, t: mmss(r.durationSec) })),
        h('p', { style: 'text-align:center;margin:6px 0 0;color:var(--gold);font-weight:700' }, t(run.preview ? 'teacher.play.previewSaved' : 'teacher.play.saved')),
      ),
      card(
        h('h3', {}, t('teacher.play.reviewTitle')),
        h(
          'div',
          { class: 'tq-wrap', style: 'gap:8px' },
          prepared.map((p, i) => reviewItem(p, i, byId.get(p.q.id))),
        ),
      ),
      h('div', { class: 'tq-row end' }, h('button', { class: 'btn primary', 'data-act': 'done', onclick: leave }, t('teacher.play.done'))),
    );
    body.scrollTo({ top: 0 });
  };

  // ---------- thoát ----------
  const askExit = async () => {
    if (state === 'answer') {
      const ok = await confirmBox(ctx.root, {
        title: t('teacher.play.exitTitle'),
        body: [t(run.preview ? 'teacher.play.exitPreview' : 'teacher.play.exitKeep')],
        ok: t('teacher.play.exitOk'),
        cancel: t('teacher.play.keepWorking'),
      });
      if (!ok || state !== 'answer') return;
      persist();
      leave();
      return;
    }
    if (state === 'sending') return; // đang gửi – chờ kết quả rồi mới thoát
    if (state === 'error') persist();
    leave();
  };

  load();
}
