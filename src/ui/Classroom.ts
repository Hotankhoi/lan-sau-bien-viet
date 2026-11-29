/**
 * Chế độ lớp học: giáo viên chọn vùng → học sinh lặn một lượt → làm 5 câu trắc nghiệm
 * sinh tự động từ các loài vừa ghi nhận → xem điểm và đáp án có giải thích.
 */
import { REGIONS, REGION_BY_ID, SPECIES_BY_ID, TIER_INFO, type RegionId, type Tier } from '../data/types';
import { regionLock, tierLock, regionFound } from '../systems/Progress';
import { makeQuiz, type QuizQuestion } from '../systems/Quiz';
import { Sound } from '../systems/Audio';
import { hasRealArt } from '../art/species';
import type { DiveSummary } from '../game/bus';
import { h, add, clear, artUrl } from './dom';
import { t } from '../core/i18n';
import { THEME_DEFAULT_REGION } from '../theme';

/** Màn hình chọn vùng cho giáo viên. */
export function classroomSetup(onStart: (region: RegionId, tier: Tier) => void, topbar: HTMLElement): HTMLElement {
  let region: RegionId = THEME_DEFAULT_REGION;
  let tier: Tier = 1;
  const regionBox = h('div', { class: 'class-regions' });
  const tierBox = h('div', { class: 'tabs' });
  const info = h('p', { style: 'margin:0;color:#cfe9f2' });
  const render = () => {
    clear(regionBox);
    for (const r of REGIONS) {
      const lock = regionLock(r.id);
      const { found, total } = regionFound(r.id);
      regionBox.appendChild(
        h(
          'button',
          {
            class: `class-region${region === r.id ? ' on' : ''}`,
            disabled: !!lock,
            onclick: () => {
              Sound.ui();
              region = r.id;
              if (tierLock(region, tier)) tier = 1;
              render();
            },
          },
          h('div', { style: 'font-weight:800;font-size:18px' }, (lock ? '🔒 ' : '') + r.name),
          h('div', { style: 'color:#a9c9d6' }, lock ?? t('classroom.setup.found', { mood: r.mood, found, total })),
        ),
      );
    }
    clear(tierBox);
    for (const tr of REGION_BY_ID.get(region)!.tiers) {
      const tl = tierLock(region, tr);
      tierBox.appendChild(h('button', { class: `tab${tier === tr ? ' on' : ''}`, disabled: !!tl, title: tl ?? '', onclick: () => ((tier = tr), Sound.ui(), render()) }, `${tl ? '🔒 ' : ''}${TIER_INFO[tr].name}`));
    }
    info.textContent = REGION_BY_ID.get(region)!.blurb;
  };
  render();
  return h(
    'div',
    { class: 'screen dim' },
    topbar,
    h(
      'div',
      { class: 'prose scroll' },
      h(
        'section',
        { class: 'glass' },
        h('h3', {}, t('classroom.setup.forTeacher')),
        h(
          'ol',
          { style: 'margin:0;padding-left:22px' },
          h('li', {}, t('classroom.setup.step1')),
          h('li', {}, t('classroom.setup.step2')),
          h('li', {}, t('classroom.setup.step3')),
          h('li', {}, t('classroom.setup.step4')),
        ),
      ),
      h('section', { class: 'glass' }, h('h3', {}, t('classroom.setup.region')), regionBox),
      h('section', { class: 'glass' }, h('h3', {}, t('classroom.setup.tier')), tierBox, h('div', { style: 'height:10px' }), info),
      h('div', { style: 'text-align:center;padding:6px 0 20px' }, h('button', { class: 'btn primary', style: 'min-height:60px;font-size:20px;padding:10px 40px', onclick: () => onStart(region, tier) }, t('classroom.setup.start'))),
    ),
  );
}

/** Bài trắc nghiệm sau lượt lặn. */
export function classroomQuiz(summary: DiveSummary, onAgain: () => void, onExit: () => void): HTMLElement {
  const region = summary.region as RegionId;
  // loài đã chụp trong lượt (kể cả loài cũ) – ưu tiên loài mới
  const seen = [...summary.newSpecies, ...summary.photos.map((p) => p.speciesId).filter((x): x is string => !!x)];
  const questions = makeQuiz(seen, region, 5, Math.random, hasRealArt);
  const answers: number[] = [];
  const body = h('div', { class: 'quiz-body' });
  const root = h('div', { class: 'screen dim solid' }, h('div', { class: 'quiz glass scroll' }, body));
  const LETTERS = ['A', 'B', 'C', 'D'];

  const intro = () => {
    clear(body);
    const names = [...new Set(seen)].map((id) => SPECIES_BY_ID.get(id)?.nameVi).filter(Boolean);
    add(body, 
      h('div', { class: 'new-tag', style: 'color:#4FE3D3;font-weight:800;letter-spacing:.2em' }, t('classroom.quiz.kicker')),
      h('h2', { style: 'margin:6px 0' }, t('classroom.quiz.title')),
      h(
        'p',
        { style: 'margin:0;color:#cfe9f2' },
        names.length ? t('classroom.quiz.seen', { names: names.join(', ') }) : t('classroom.quiz.noneSeen'),
        ' ',
        t('classroom.quiz.answer', { n: questions.length }),
      ),
      h('div', { class: 'sum-stats', style: 'margin:14px 0' }, [
        [String(summary.newSpecies.length), t('classroom.quiz.newSpecies')],
        [String(summary.photos.filter((p) => p.speciesId).length), t('classroom.quiz.photos')],
        [String(summary.trash), t('classroom.quiz.trash')],
        [String(summary.coralHits), t('classroom.quiz.coral')],
      ].map(([v, k]) => h('div', { class: 'stat' }, h('div', { class: 'v' }, v), h('div', { class: 'k' }, k)))),
      h('div', { style: 'text-align:right' }, h('button', { class: 'btn primary', onclick: () => (Sound.ui(), ask(0)) }, t('classroom.quiz.start'))),
    );
  };

  const ask = (i: number) => {
    clear(body);
    const q = questions[i];
    const explain = h('div', { class: 'science', style: 'display:none' });
    const next = h('button', { class: 'btn primary', style: 'display:none', onclick: () => (Sound.ui(), i + 1 < questions.length ? ask(i + 1) : result()) }, i + 1 < questions.length ? t('classroom.quiz.next') : t('classroom.quiz.result'));
    const opts = h('div', { class: 'quiz-opts' });
    q.options.forEach((o, k) => {
      const b = h(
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
            explain.replaceChildren(h('b', {}, ok ? t('classroom.quiz.right') : t('classroom.quiz.wrong')), ' ', q.explain);
            next.style.display = '';
            next.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          },
        },
        h('span', { class: 'ql' }, LETTERS[k]),
        h('span', {}, o),
      );
      opts.appendChild(b);
    });
    add(body, 
      h('div', { class: 'quiz-head' }, h('span', { class: 'pill' }, t('classroom.quiz.counter', { i: i + 1, n: questions.length })), h('div', { class: 'bar', style: 'flex:1' }, h('i', { style: `width:${(i / questions.length) * 100}%` }))),
      q.showArt && q.speciesId ? h('div', { class: 'quiz-art' }, h('img', { src: artUrl(q.speciesId), alt: t('classroom.quiz.artAlt') })) : null,
      h('h3', { class: 'quiz-q' }, q.text),
      opts,
      explain,
      h('div', { style: 'text-align:right;margin-top:12px' }, next),
    );
  };

  const result = () => {
    clear(body);
    const score = questions.filter((q, i) => answers[i] === q.correct).length;
    const pct = score / questions.length;
    const msg = t(pct === 1 ? 'classroom.result.perfect' : pct >= 0.6 ? 'classroom.result.good' : 'classroom.result.tryAgain');
    add(body, 
      h('div', { class: 'new-tag', style: 'color:#4FE3D3;font-weight:800;letter-spacing:.2em' }, t('classroom.result.kicker')),
      h('div', { class: 'quiz-score' }, h('span', {}, String(score)), `/${questions.length}`),
      h('p', { style: 'text-align:center;margin:0 0 14px;font-weight:600;color:#ffc75f' }, msg),
      h('h3', { style: 'margin:0 0 8px' }, t('classroom.result.review')),
      questions.map((q: QuizQuestion, i) => {
        const ok = answers[i] === q.correct;
        return h(
          'div',
          { class: `quiz-review ${ok ? 'ok' : 'bad'}` },
          h('div', { style: 'font-weight:700' }, t('classroom.result.item', { mark: ok ? '✅' : '❌', i: i + 1, text: q.text })),
          h('div', {}, h('b', {}, t('classroom.result.correct')), ' ', q.options[q.correct]),
          !ok && answers[i] !== undefined ? h('div', { style: 'color:#ffb3b3' }, h('b', {}, t('classroom.result.chosen')), ' ', q.options[answers[i]]) : null,
          h('div', { style: 'color:#cfe9f2' }, q.explain),
        );
      }),
      h(
        'div',
        { style: 'display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px' },
        h('button', { class: 'btn', onclick: onExit }, t('classroom.result.home')),
        h('button', { class: 'btn primary', onclick: onAgain }, t('classroom.result.again')),
      ),
    );
    body.parentElement?.scrollTo({ top: 0 });
  };

  intro();
  return root;
}
