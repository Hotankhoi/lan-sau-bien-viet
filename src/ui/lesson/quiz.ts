/**
 * 5 câu trắc nghiệm sau tiết học: dùng lại bộ sinh câu của Chế độ lớp học cũ (`makeQuiz` trong src/systems/Quiz.ts),
 * nhưng nút cuối quay về màn tổng kết tiết học (classroomQuiz cũ có nút "Lượt lặn mới" – không hợp khi đã hết giờ).
 */
import { hasRealArt } from '../../art/species';
import { t } from '../../core/i18n';
import type { RegionId } from '../../data/types';
import { Sound } from '../../systems/Audio';
import { makeQuiz } from '../../systems/Quiz';
import { add, artUrl, clear, h } from '../dom';
import { LETTERS } from './common';

export function lessonQuiz(seen: string[], region: RegionId, onBack: () => void): HTMLElement {
  const questions = makeQuiz(seen, region, 5, Math.random, hasRealArt);
  const answers: number[] = [];
  const body = h('div', { class: 'quiz-body' });
  const head = h('div', {}, h('h2', { style: 'margin:0 0 2px' }, t('lesson.quiz.title')), h('p', { class: 'lb-note', style: 'margin:0 0 12px' }, t('lesson.quiz.auto')));
  const root = h('div', { class: 'screen dim solid lesson-quiz' }, h('div', { class: 'quiz glass scroll' }, head, body));

  const ask = (i: number) => {
    clear(body);
    const q = questions[i];
    const last = i + 1 >= questions.length;
    const explain = h('div', { class: 'science', style: 'display:none' });
    const next = h('button', { class: 'btn primary', style: 'display:none', onclick: () => (Sound.ui(), last ? result() : ask(i + 1)) }, last ? t('lesson.quiz.result') : t('lesson.quiz.next'));
    const opts = h('div', { class: 'quiz-opts' });
    q.options.forEach((o, k) => {
      opts.appendChild(
        h(
          'button',
          {
            class: 'quiz-opt',
            onclick: () => {
              if (answers[i] !== undefined) return;
              answers[i] = k;
              const ok = k === q.correct;
              if (ok) Sound.discover(false);
              else Sound.coral();
              [...opts.children].forEach((c, j) => {
                c.classList.add('done');
                if (j === q.correct) c.classList.add('right');
                else if (j === k) c.classList.add('wrong');
              });
              explain.style.display = '';
              explain.replaceChildren(h('b', {}, ok ? t('lesson.quiz.right') : t('lesson.quiz.wrong')), q.explain);
              next.style.display = '';
              next.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            },
          },
          h('span', { class: 'ql' }, LETTERS[k]),
          h('span', {}, o),
        ),
      );
    });
    add(
      body,
      h('div', { class: 'quiz-head' }, h('span', { class: 'pill' }, t('lesson.quiz.q', { i: i + 1, n: questions.length })), h('div', { class: 'bar', style: 'flex:1' }, h('i', { style: `width:${(i / questions.length) * 100}%` }))),
      q.showArt && q.speciesId ? h('div', { class: 'quiz-art' }, h('img', { src: artUrl(q.speciesId), alt: t('lesson.quiz.artAlt') })) : null,
      h('h3', { class: 'quiz-q' }, q.text),
      opts,
      explain,
      h('div', { style: 'text-align:right;margin-top:12px' }, next),
    );
  };

  const result = () => {
    clear(body);
    const score = questions.filter((q, i) => answers[i] === q.correct).length;
    add(
      body,
      h('div', { class: 'quiz-score' }, h('span', {}, String(score)), `/${questions.length}`),
      h('p', { style: 'text-align:center;margin:0 0 14px;font-weight:600;color:#ffc75f' }, t('lesson.quiz.score', { score, n: questions.length })),
      questions.map((q, i) =>
        h(
          'div',
          { class: `quiz-review ${answers[i] === q.correct ? 'ok' : 'bad'}` },
          h('div', { style: 'font-weight:700' }, `${answers[i] === q.correct ? '✅' : '❌'} ${i + 1}. ${q.text}`),
          h('div', {}, h('b', {}, t('lesson.quiz.answer')), q.options[q.correct]),
          h('div', { style: 'color:#cfe9f2' }, q.explain),
        ),
      ),
      h('div', { style: 'display:flex;justify-content:flex-end;margin-top:14px' }, h('button', { class: 'btn primary', onclick: () => (Sound.ui(), onBack()) }, t('lesson.quiz.back'))),
    );
    body.parentElement?.scrollTo({ top: 0 });
  };

  if (questions.length) ask(0);
  else result();
  return root;
}
