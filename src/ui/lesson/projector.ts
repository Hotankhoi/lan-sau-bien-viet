/**
 * Chế độ chiếu chung (?mode=projector): một màn hình lớn cho cả lớp, giáo viên điều khiển.
 * Câu "Đây là loài gì?" + hình vẽ loài + 4 lựa chọn A–D → cả lớp giơ tay → "Hiện đáp án" (tô đáp án + "Bạn có biết?").
 * Câu sinh tự động từ species.json (đáp án nhiễu cùng vùng), xáo bằng PRNG có seed – đánh dấu "câu sinh tự động".
 * Phím: Space/Enter = hiện đáp án → câu tiếp; ← → (và PageUp/PageDown của bút trình chiếu) = chuyển câu.
 */
import { hasRealArt } from '../../art/species';
import { t } from '../../core/i18n';
import { dayKey } from '../../core/date';
import { makeProjectorQuestions, type QuizSpecies } from '../../core/lesson';
import { hashSeed } from '../../core/rng';
import type { Question, RegionId } from '../../core/types';
import { REGIONS, SPECIES } from '../../data/types';
import { Sound } from '../../systems/Audio';
import { add, artUrl, clear, h } from '../dom';
import type { UiCtx } from '../ctx';
import { LETTERS, clearModeFromUrl } from './common';

const COUNTS = [5, 10, 15];

let keyOff: (() => void) | null = null;

function pool(): QuizSpecies[] {
  return SPECIES.filter((s) => hasRealArt(s.id)).map((s) => ({ id: s.id, nameVi: s.nameVi, region: s.region, funFact: s.funFact }));
}

function isTyping(e: KeyboardEvent): boolean {
  const el = e.target as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
}

export function startProjector(ctx: UiCtx): void {
  let region: RegionId | 'all' = 'all';
  let count = 10;
  let round = 0;
  let questions: Question[] = [];
  let idx = 0;
  let revealed = false;
  const root = h('div', { class: 'screen dim solid projector' });

  const exit = () => {
    Sound.ui();
    keyOff?.();
    keyOff = null;
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
    } catch {
      /* bỏ qua */
    }
    clearModeFromUrl();
    ctx.title();
  };

  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen?.();
    } catch {
      /* trình duyệt không cho – vẫn chiếu được ở cửa sổ thường */
    }
  };

  const header = (...extra: (HTMLElement | null)[]) =>
    h(
      'div',
      { class: 'pj-head' },
      h('h2', {}, t('lesson.projector.title')),
      ...extra,
      h('div', { class: 'spacer' }),
      h('button', { class: 'btn ghost pj-fs', onclick: toggleFullscreen }, t('lesson.projector.fullscreen')),
      h('button', { class: 'btn pj-exit', onclick: exit }, t('lesson.projector.exit')),
    );

  // ---------- chọn vùng / số câu ----------
  const setup = () => {
    revealed = false;
    clear(root);
    const regionTabs = h('div', { class: 'tabs pj-tabs pj-regions' });
    const countTabs = h('div', { class: 'tabs pj-tabs pj-counts' });
    const render = () => {
      clear(regionTabs);
      for (const [id, name] of [['all', t('lesson.projector.all')], ...REGIONS.map((r) => [r.id, r.short])] as [RegionId | 'all', string][])
        regionTabs.appendChild(h('button', { class: `tab${region === id ? ' on' : ''}`, 'data-region': id, onclick: () => ((region = id), Sound.ui(), render()) }, name));
      clear(countTabs);
      for (const n of COUNTS) countTabs.appendChild(h('button', { class: `tab${count === n ? ' on' : ''}`, onclick: () => ((count = n), Sound.ui(), render()) }, String(n)));
    };
    render();
    root.append(
      header(),
      h(
        'div',
        { class: 'prose scroll pj-setup' },
        h('section', { class: 'glass' }, h('p', { style: 'margin:0 0 6px' }, t('lesson.projector.intro')), h('p', { class: 'lb-note', style: 'margin:0' }, t('lesson.projector.keys'))),
        h('section', { class: 'glass' }, h('h3', {}, t('lesson.projector.region')), regionTabs, h('h3', { style: 'margin-top:16px' }, t('lesson.projector.count')), countTabs),
        h('p', { class: 'lb-note' }, t('lesson.projector.auto')),
        h('div', { style: 'text-align:center;padding:4px 0 20px' }, h('button', { class: 'btn primary pj-start', onclick: () => begin(round) }, t('lesson.projector.start'))),
      ),
    );
  };

  const begin = (r: number) => {
    Sound.unlock();
    Sound.ui();
    round = r;
    questions = makeProjectorQuestions(pool(), { region, count, seed: hashSeed('projector', dayKey(), region, count, round), stem: t('lesson.projector.stem') });
    idx = 0;
    revealed = false;
    if (!questions.length) {
      ctx.toast(t('lesson.projector.empty'), 'info');
      return;
    }
    bindKeys();
    show();
  };

  // ---------- câu hỏi ----------
  const show = () => {
    clear(root);
    const q = questions[idx];
    const opts = h(
      'div',
      { class: 'pj-opts' },
      q.options.map((o, k) => h('div', { class: `pj-opt${revealed ? (k === q.answer ? ' right' : ' dim') : ''}`, 'data-correct': revealed && k === q.answer ? 'true' : null }, h('span', { class: 'ql' }, LETTERS[k]), h('span', {}, o))),
    );
    const last = idx + 1 >= questions.length;
    add(
      root,
      header(h('span', { class: 'pill pj-count' }, t('lesson.projector.q', { i: idx + 1, n: questions.length })), h('span', { class: 'pill pj-auto', title: t('lesson.projector.auto') }, t('lesson.projector.autoTag'))),
      h(
        'div',
        { class: 'pj-main' },
        h('div', { class: 'pj-art' }, h('img', { src: q.speciesId ? artUrl(q.speciesId) : '', alt: t('lesson.projector.artAlt') })),
        h('div', { class: 'pj-q' }, h('h1', { class: 'pj-stem' }, q.stem), opts),
      ),
      revealed ? h('div', { class: 'pj-fact', role: 'status' }, h('b', {}, t('lesson.projector.fact'), ' '), q.explanation || t('common.updating')) : null,
      h(
        'div',
        { class: 'pj-foot' },
        h('button', { class: 'btn pj-prev', disabled: idx === 0, onclick: prev }, t('lesson.projector.prev')),
        revealed
          ? h('button', { class: 'btn primary pj-next', onclick: next }, last ? t('lesson.projector.finish') : t('lesson.projector.next'))
          : h('button', { class: 'btn gold pj-reveal', onclick: reveal }, t('lesson.projector.reveal')),
        !revealed ? h('button', { class: 'btn pj-skip', onclick: next }, last ? t('lesson.projector.finish') : t('lesson.projector.next')) : null,
      ),
    );
  };

  const reveal = () => {
    if (revealed) return;
    Sound.discover(false);
    revealed = true;
    show();
  };
  const next = () => {
    Sound.ui();
    if (idx + 1 >= questions.length) {
      end();
      return;
    }
    idx++;
    revealed = false;
    show();
  };
  const prev = () => {
    if (idx === 0) return;
    Sound.ui();
    idx--;
    revealed = false;
    show();
  };

  const end = () => {
    keyOff?.();
    keyOff = null;
    clear(root);
    root.append(
      header(),
      h(
        'div',
        { class: 'pj-end' },
        h('h1', { class: 'pj-stem' }, t('lesson.projector.endTitle')),
        h('p', { class: 'pj-end-text' }, t('lesson.projector.endText', { n: questions.length })),
        h(
          'div',
          { class: 'pj-foot' },
          h('button', { class: 'btn primary', onclick: () => begin(round) }, t('lesson.projector.replay')),
          h('button', { class: 'btn gold', onclick: () => begin(round + 1) }, t('lesson.projector.newSet')),
          h('button', { class: 'btn', onclick: () => (Sound.ui(), setup()) }, t('lesson.projector.setup')),
        ),
      ),
    );
  };

  const bindKeys = () => {
    keyOff?.();
    const onKey = (e: KeyboardEvent) => {
      if (!root.isConnected) {
        keyOff?.();
        keyOff = null;
        return;
      }
      if (isTyping(e) || e.altKey || e.ctrlKey || e.metaKey) return;
      const primary = e.code === 'Space' || e.key === 'Enter';
      const fwd = e.key === 'ArrowRight' || e.key === 'PageDown';
      const back = e.key === 'ArrowLeft' || e.key === 'PageUp';
      if (!primary && !fwd && !back) return;
      // chặn luôn phím tắt của game (Space = ngắm…) và việc Enter bấm lại nút đang được chọn
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      if (primary) {
        if (revealed) next();
        else reveal();
      } else if (fwd) next();
      else prev();
    };
    window.addEventListener('keydown', onKey, true);
    keyOff = () => window.removeEventListener('keydown', onKey, true);
  };

  setup();
  ctx.show('projector', root);
}
