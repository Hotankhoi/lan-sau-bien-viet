/**
 * Bài kiểm tra trước/sau (mục 5.8 – TR2): ?mode=pretest | ?mode=posttest.
 * Không hỏi tên, không hiện đáp án đúng trong lúc làm (đo khách quan); cuối bài chỉ hiện điểm.
 * Kết quả lưu ở Save.data.prepost.pre | post (TestScore); làm lại phải xác nhận ghi đè.
 */
import bankJson from '@theme/prepost-questions.json';
import { buildTestForm, isTestScore, OPTION_LETTERS, scoreTest, type TestMode } from '../../core/prepost';
import { localDateTime } from '../../core/metrics';
import { getLang, t } from '../../core/i18n';
import { overlayQuestions, type QuestionOverlay } from '../../core/quiz/overlay';
import type { Question, TestScore } from '../../core/types';
import { hasRealArt } from '../../art/species';
import { Save } from '../../systems/Save';
import { Sound } from '../../systems/Audio';
import type { UiCtx } from '../ctx';
import { add, artUrl, clear, h } from '../dom';

/** bản tiếng Anh (prepost-questions.en.json, sinh bằng npm run questions:en): cùng id, cùng thứ tự lựa chọn và đáp án */
const EN = Object.values(import.meta.glob<{ questions: QuestionOverlay }>('@theme/prepost-questions.en.json', { eager: true, import: 'default' }))[0];
const BANK: Question[] = getLang() === 'en' && EN ? overlayQuestions(bankJson as Question[], EN.questions ?? {}) : (bankJson as Question[]);

const slot = (mode: TestMode) => (mode === 'pretest' ? 'pre' : 'post');

export function startPrePost(ctx: UiCtx, mode: TestMode): void {
  const form = buildTestForm(BANK, mode);
  const n = form.length;
  let answers: number[] = [];
  let startedAt = 0;
  const body = h('div', { class: 'quiz-body pp-body' });
  const root = h('div', { class: 'screen dim solid pg-screen pp-screen', 'data-mode': mode }, h('div', { class: 'quiz glass scroll' }, body));
  const scrollTop = () => body.parentElement?.scrollTo({ top: 0 });

  /** Hộp xác nhận ngay trong bài (thay cho window.confirm – dùng được trên mọi thiết bị). */
  const confirmBox = (text: string, yes: string, no: string, onYes: () => void, onNo: () => void) =>
    h(
      'div',
      { class: 'box-warn pp-confirm', role: 'alertdialog' },
      h('p', {}, text),
      h('div', { class: 'pg-actions' }, h('button', { class: 'btn', onclick: onNo }, no), h('button', { class: 'btn gold pp-yes', onclick: onYes }, yes)),
    );

  const intro = () => {
    clear(body);
    const prev = Save.data.prepost?.[slot(mode)];
    const old: TestScore | null = isTestScore(prev) ? prev : null;
    const actions = h('div', { class: 'pg-actions pp-nav' });
    const begin = () => {
      Sound.ui();
      answers = Array.from({ length: n }, () => -1);
      startedAt = Date.now();
      ask(0);
    };
    const showStart = () => {
      clear(actions);
      add(
        actions,
        h('button', { class: 'btn ghost', onclick: () => ctx.title() }, t('pages.prepost.home')),
        h(
          'button',
          {
            class: 'btn primary pp-start',
            onclick: () => {
              if (!old) return begin();
              clear(actions);
              actions.appendChild(confirmBox(t('pages.prepost.confirmRedo'), t('pages.prepost.confirmRedoYes'), t('pages.prepost.no'), begin, showStart));
            },
          },
          old ? t('pages.prepost.redo') : t('pages.prepost.start'),
        ),
      );
    };
    add(
      body,
      h('div', { class: 'pp-tag' }, mode === 'pretest' ? t('pages.prepost.tagPre') : t('pages.prepost.tagPost')),
      h('h2', { class: 'pp-title' }, mode === 'pretest' ? t('pages.prepost.titlePre') : t('pages.prepost.titlePost')),
      h('p', {}, t('pages.prepost.intro1', { n })),
      h('p', { class: 'pg-muted' }, t('pages.prepost.intro2')),
      old ? h('div', { class: 'box-warn pp-old' }, t('pages.prepost.already', { at: localDateTime(old.at), score: old.score, total: old.total })) : null,
      actions,
    );
    showStart();
  };

  const ask = (i: number) => {
    clear(body);
    const q = form[i];
    const opts = h('div', { class: 'quiz-opts', role: 'radiogroup' });
    const paint = () =>
      [...opts.children].forEach((c, k) => {
        c.classList.toggle('sel', answers[i] === k);
        c.setAttribute('aria-checked', String(answers[i] === k));
      });
    q.options.forEach((o, k) =>
      opts.appendChild(
        h(
          'button',
          {
            class: 'quiz-opt',
            role: 'radio',
            'aria-checked': 'false',
            onclick: () => {
              Sound.ui();
              answers[i] = k;
              paint();
            },
          },
          h('span', { class: 'ql' }, OPTION_LETTERS[k] ?? String(k + 1)),
          h('span', {}, o),
        ),
      ),
    );
    paint();
    const last = i + 1 >= n;
    const nav = h('div', { class: 'pg-actions pp-nav' });
    const showNav = () => {
      clear(nav);
      add(
        nav,
        i > 0 ? h('button', { class: 'btn ghost pp-prev', onclick: () => ask(i - 1) }, t('pages.prepost.prev')) : null,
        h('div', { class: 'spacer' }),
        h('button', { class: `btn primary ${last ? 'pp-submit' : 'pp-next'}`, onclick: () => (last ? trySubmit() : (Sound.ui(), ask(i + 1))) }, last ? t('pages.prepost.submit') : t('pages.prepost.next')),
      );
    };
    const trySubmit = () => {
      const missing = answers.filter((a) => a < 0).length;
      if (!missing) return submit();
      clear(nav);
      nav.appendChild(confirmBox(t('pages.prepost.unanswered', { n: missing }), t('pages.prepost.submitAnyway'), t('pages.prepost.backToTest'), submit, showNav));
    };
    const exitWrap = h('div', { class: 'pp-exit-wrap' });
    const showExit = () => {
      clear(exitWrap);
      exitWrap.appendChild(
        h(
          'button',
          {
            class: 'btn ghost pp-exit',
            onclick: () => {
              clear(exitWrap);
              exitWrap.appendChild(confirmBox(t('pages.prepost.confirmExit'), t('pages.prepost.confirmExitYes'), t('pages.prepost.keepGoing'), () => ctx.title(), showExit));
            },
          },
          t('pages.prepost.exit'),
        ),
      );
    };
    showExit();
    showNav();
    add(
      body,
      h(
        'div',
        { class: 'quiz-head' },
        h('span', { class: 'pill pp-count' }, t('pages.prepost.question', { i: i + 1, n })),
        h('div', { class: 'bar', style: 'flex:1' }, h('i', { style: `width:${(i / n) * 100}%` })),
        exitWrap,
      ),
      q.speciesId && hasRealArt(q.speciesId) ? h('div', { class: 'quiz-art' }, h('img', { src: artUrl(q.speciesId), alt: t('pages.prepost.artAlt') })) : null,
      h('h3', { class: 'quiz-q pp-stem', 'data-qid': q.id }, q.stem),
      opts,
      nav,
    );
    scrollTop();
  };

  const submit = () => {
    const score = scoreTest(form, answers, (Date.now() - startedAt) / 1000, new Date());
    Save.update((d) => {
      d.prepost = { ...(d.prepost ?? {}), [slot(mode)]: score };
    });
    Sound.discover(false);
    result(score);
  };

  const result = (s: TestScore) => {
    clear(body);
    add(
      body,
      h('div', { class: 'pp-tag' }, t('pages.prepost.resultTag')),
      h('div', { class: 'quiz-score pp-score' }, h('span', {}, String(s.score)), `/${s.total}`),
      h('p', { class: 'pp-center' }, t('pages.prepost.resultScore')),
      h('p', { class: 'pp-center' }, t('pages.prepost.duration', { m: Math.floor(s.durationSec / 60), s: s.durationSec % 60 })),
      h('p', { class: 'pp-center pp-thanks' }, mode === 'pretest' ? t('pages.prepost.thanksPre') : t('pages.prepost.thanksPost')),
      h('p', { class: 'pp-center pg-muted' }, Save.available ? t('pages.prepost.saved') : t('pages.prepost.savedFail'), ' ', t('pages.prepost.noAnswers')),
      h('div', { class: 'pg-actions pp-nav pp-center-row' }, h('button', { class: 'btn primary pp-home', onclick: () => ctx.title() }, t('pages.prepost.home'))),
    );
    scrollTop();
  };

  ctx.show('prepost', root);
  intro();
}
