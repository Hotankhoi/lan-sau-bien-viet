/**
 * Thẻ "Kết quả" (mục 6.6, GV5): theo lớp + đề – bảng biệt danh, điểm, thời gian làm, ngày làm, cờ "nghi bấm bừa";
 * câu sai nhiều nhất; loài ít bạn tìm thấy nhất (StudentDoc.found); nút Xuất CSV (UTF-8 có BOM, mở bằng Excel).
 */
import { getLang, t } from '../../core/i18n';
import { isSuspectedGuess, mostMissed, rareSpecies, resultsFileName, resultsToCsv, scoreSummary } from '../../core/quiz';
import { GUESS_SEC_PER_QUESTION, type BankQuestion } from '../../core/types';
import { SPECIES } from '../../data/types';
import type { QuizDoc, ResultDoc, StudentDoc } from '../../services/types';
import { Sound } from '../../systems/Audio';
import { clear, h } from '../dom';
import { bankById } from '../quiz/bank';
import { downloadText, fmtScore, mmss } from '../quiz/ui';
import { card, classPicker, dateText, errorText, noClassCard, speciesName, table, type Hub } from './common';

/** Số mục trong "câu sai nhiều nhất" / "loài ít bạn tìm thấy nhất". */
export const STATS_LIMIT = 5;

const SPECIES_IDS = SPECIES.map((s) => s.id);

export function renderResults(hub: Hub, panel: HTMLElement): void {
  if (!hub.classes.length) {
    panel.appendChild(noClassCard(hub));
    return;
  }
  const cls = hub.currentClass()!;
  const quizSel = h('select', { class: 'tq-select', 'data-role': 'quiz-picker', 'aria-label': t('teacher.results.quiz') }, h('option', { value: '' }, t('teacher.results.allQuizzes')));
  const box = h('div', { class: 'tq-wrap' });
  panel.append(
    card(
      h('h3', {}, t('teacher.results.title')),
      h(
        'div',
        { class: 'th-grid2' },
        classPicker(hub, () => {
          hub.resultsQuizId = null;
          clear(panel);
          renderResults(hub, panel);
        }),
        h('label', { class: 'tq-field' }, h('span', {}, t('teacher.results.quiz')), quizSel),
      ),
      h('p', { class: 'tq-muted' }, t('teacher.results.guessHelp', { sec: GUESS_SEC_PER_QUESTION })),
    ),
    box,
  );

  let quizzes: QuizDoc[] = [];
  let students: StudentDoc[] = [];
  let bank = new Map<string, BankQuestion>();

  const loading = () => {
    clear(box);
    box.appendChild(card(h('p', { class: 'tq-muted' }, t('teacher.common.loading'))));
  };
  const failed = (e: unknown) => {
    if (!panel.isConnected) return;
    clear(box);
    box.appendChild(card(h('p', { class: 'tq-err', role: 'alert' }, errorText(e)), h('button', { class: 'btn', onclick: () => (clear(panel), renderResults(hub, panel)) }, t('teacher.common.retry'))));
  };

  const loadResults = () => {
    loading();
    const quizId = quizSel.value || undefined;
    hub.resultsQuizId = quizId ?? null;
    hub.backend.listResults(cls.id, quizId).then((rs) => panel.isConnected && draw(rs, quizId ?? null), failed);
  };
  quizSel.addEventListener('change', () => (Sound.ui(), loadResults()));

  loading();
  Promise.all([hub.backend.listQuizzes(cls.id), hub.backend.listStudents(cls.id), bankById().catch(() => new Map<string, BankQuestion>())]).then(([qs, ss, b]) => {
    if (!panel.isConnected) return;
    quizzes = qs.sort((a, b2) => b2.createdAt - a.createdAt);
    students = ss;
    bank = b;
    for (const q of quizzes) quizSel.appendChild(h('option', { value: q.id, selected: q.id === hub.resultsQuizId }, q.title));
    if (!quizzes.some((q) => q.id === hub.resultsQuizId)) quizSel.value = '';
    loadResults();
  }, failed);

  const stemOf = (qid: string): string => {
    for (const q of quizzes) {
      const c = q.customQuestions.find((x) => x.id === qid);
      if (c) return c.stem;
    }
    return bank.get(qid)?.stem ?? qid;
  };

  const draw = (rs: ResultDoc[], quizId: string | null) => {
    clear(box);
    const quiz = quizId ? (quizzes.find((q) => q.id === quizId) ?? null) : null;
    const byId = new Map(quizzes.map((q) => [q.id, q]));
    rs.sort((a, b) => b.createdAt - a.createdAt);
    const sum = scoreSummary(rs);
    const guesses = rs.filter(isSuspectedGuess).length;

    const exportBtn = h(
      'button',
      {
        class: 'btn primary',
        'data-act': 'export',
        disabled: !rs.length,
        onclick: () => {
          Sound.ui();
          downloadText(resultsToCsv(rs, byId, quiz ?? undefined, undefined, getLang()), resultsFileName(quiz?.title ?? cls.name, Date.now(), getLang()));
          hub.ctx.toast(t('teacher.results.exported'), 'good');
        },
      },
      t('teacher.results.export'),
    );

    box.appendChild(
      card(
        h('div', { class: 'tq-row between' }, h('h3', {}, quiz ? quiz.title : t('teacher.results.allQuizzes')), exportBtn),
        h('p', { 'data-role': 'summary' }, rs.length ? t('teacher.results.summary', { n: sum.count, avg: sum.avgPercent, g: guesses }) : t('teacher.results.none')),
        h('p', { class: 'tq-muted' }, t('teacher.results.exportHint')),
        rs.length
          ? table(
              [
                t('teacher.results.colNick'),
                ...(quiz ? [] : [t('teacher.results.colQuiz')]),
                t('teacher.results.colKind'),
                t('teacher.results.colScore'),
                t('teacher.results.colTime'),
                t('teacher.results.colDate'),
                t('teacher.results.colFlag'),
              ],
              rs.map((r) => [
                r.nickname,
                ...(quiz ? [] : [byId.get(r.quizId)?.title ?? r.quizId]),
                t(`teacher.results.kind_${r.kind}`),
                `${fmtScore(r.score)} / ${fmtScore(r.total)}`,
                mmss(r.durationSec),
                dateText(r.createdAt),
                isSuspectedGuess(r) ? h('span', { class: 'tq-tag bad', 'data-guess': '1', title: t('teacher.results.guessHelp', { sec: GUESS_SEC_PER_QUESTION }) }, t('teacher.results.guess')) : '',
              ]),
              { 'data-role': 'results' },
            )
          : null,
      ),
    );

    const missed = mostMissed(rs, STATS_LIMIT).filter((s) => s.wrong > 0);
    box.appendChild(
      card(
        h('h3', {}, t('teacher.results.missedTitle')),
        missed.length
          ? h(
              'ol',
              { class: 'th-list', 'data-role': 'missed' },
              missed.map((s) => h('li', {}, h('div', {}, stemOf(s.qid)), h('small', { class: 'tq-muted' }, t('teacher.results.missedLine', { wrong: s.wrong, n: s.attempts, pct: Math.round(s.wrongRate * 100) })))),
            )
          : h('p', { class: 'tq-muted' }, t('teacher.results.missedNone')),
      ),
    );

    const rare = rareSpecies(students, SPECIES_IDS, STATS_LIMIT);
    box.appendChild(
      card(
        h('h3', {}, t('teacher.results.rareTitle')),
        rare.length
          ? h(
              'ol',
              { class: 'th-list', 'data-role': 'rare' },
              rare.map((s) => h('li', {}, h('b', {}, speciesName(s.speciesId)), ' – ', t('teacher.results.rareLine', { n: s.students, total: students.length }))),
            )
          : h('p', { class: 'tq-muted' }, t('teacher.results.rareNone')),
        h('p', { class: 'tq-muted' }, t('teacher.results.rareHint')),
      ),
    );
  };
}
