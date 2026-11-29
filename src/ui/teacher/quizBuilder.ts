/**
 * Thẻ "Tạo đề" (mục 6.5, GV1): chọn câu từ ngân hàng theo bộ lọc (vùng, mức độ, dạng, số câu), xem trước, đổi/bỏ từng câu,
 * câu tự soạn qua biểu mẫu, nhập CSV có báo lỗi từng dòng, giao bài về nhà (vùng/tầng) → link + QR, lưu đề (saveQuiz).
 * Danh sách đề đã có của lớp: làm thử, link bài về nhà, xem kết quả, sửa, xóa.
 */
import { homeworkLink } from '../../core/appMode';
import { cryptoRand, randomId } from '../../core/classCode';
import { getLang, t } from '../../core/i18n';
import { localeOf } from '../../core/lang';
import { CUSTOM_PREFIX, filterBank, importQuestionsCsv, LEVELS, OPTION_COUNT, pickQuestions, replaceQuestion, sampleCsvFileName, sampleQuestionsCsv, TEACHER_TOPIC, TYPES, validateQuestion, type BankFilter } from '../../core/quiz';
import {
  HOMEWORK_MINUTES,
  QUESTION_EXPLANATION_MAX,
  QUESTION_OPTION_MAX,
  QUESTION_STEM_MAX,
  QUIZ_MAX_CUSTOM,
  QUIZ_MAX_QUESTIONS,
  QUIZ_TITLE_MAX,
  type BankQuestion,
  type QuestionLevel,
  type QuestionType,
  type QuizSettings,
} from '../../core/types';
import { REGIONS, SPECIES, SPECIES_BY_ID, TIER_INFO, type RegionId, type Tier } from '../../data/types';
import { THEME_DEFAULT_REGION } from '../../theme';
import type { QuizDoc } from '../../services/types';
import { Sound } from '../../systems/Audio';
import { add, clear, h } from '../dom';
import { loadBank } from '../quiz/bank';
import { LETTERS, runQuiz, TF_LETTERS } from '../quiz/player';
import { confirmBox, downloadText } from '../quiz/ui';
import { card, classPicker, dateText, errorText, levelName, linkBox, noClassCard, projectModal, qrImage, questionView, regionName, table, tierName, typeName, type Hub } from './common';

/** Số câu gợi ý của một đề mới. */
export const DEFAULT_QUIZ_COUNT = 10;
/** Thời gian làm bài gợi ý (phút) của một đề mới; 0 = không giới hạn. */
export const DEFAULT_QUIZ_MINUTES = 15;
/** File CSV lớn hơn mức này không đọc (tránh treo máy) – ~1 MB là hàng nghìn câu, vượt xa QUIZ_MAX_CUSTOM. */
export const CSV_MAX_BYTES = 1_000_000;
/** Số phút tối đa giáo viên đặt cho một đề (giống giới hạn thời gian làm bài lưu được: RESULT_DURATION_MAX). */
const MINUTES_MAX = 240;

const regionOf = (id: string): RegionId | undefined => SPECIES_BY_ID.get(id)?.region;
const SPECIES_IDS = new Set(SPECIES.map((s) => s.id));
const TIERS: Tier[] = (Object.keys(TIER_INFO) as unknown as string[]).map((x) => Number(x) as Tier);

interface Draft {
  /** id của đề đang sửa (không có = đề mới) */
  id?: string;
  createdAt?: number;
  title: string;
  bankQs: BankQuestion[];
  custom: BankQuestion[];
  filter: { regions: RegionId[]; levels: QuestionLevel[]; types: QuestionType[]; count: number };
  minutes: number;
  homework: boolean;
  region: RegionId;
  tier: Tier;
}

const newDraft = (): Draft => ({
  title: '',
  bankQs: [],
  custom: [],
  filter: { regions: [], levels: [], types: [], count: DEFAULT_QUIZ_COUNT },
  minutes: DEFAULT_QUIZ_MINUTES,
  homework: false,
  region: THEME_DEFAULT_REGION,
  tier: 1,
});

/** Đề đang soạn – giữ khi chuyển thẻ hoặc đi "Làm thử" rồi quay lại (theo từng lớp). */
const drafts = new Map<string, Draft>();
const draftOf = (classId: string): Draft => {
  let d = drafts.get(classId);
  if (!d) drafts.set(classId, (d = newDraft()));
  return d;
};

const total = (d: Draft) => d.bankQs.length + d.custom.length;

function toSettings(d: Draft): QuizSettings {
  const s: QuizSettings = { minutes: d.minutes, homework: d.homework, filter: { regions: [...d.filter.regions], levels: [...d.filter.levels], types: [...d.filter.types], count: d.filter.count } };
  if (d.homework) {
    s.region = d.region;
    s.tier = d.tier;
  }
  return s;
}

function chip(text: string, on: boolean, attrs: Record<string, string>, onclick: () => void): HTMLElement {
  return h('button', { class: `tab th-chip${on ? ' on' : ''}`, type: 'button', 'aria-pressed': on ? 'true' : 'false', ...attrs, onclick: () => (Sound.ui(), onclick()) }, text);
}

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

// ---------------------------------------------------------------------------
// Biểu mẫu câu tự soạn
// ---------------------------------------------------------------------------

function customForm(onAdd: (q: BankQuestion) => void, onCancel: () => void): HTMLElement {
  let type: QuestionType = 'mcq4';
  const typeSel = h(
    'select',
    { class: 'tq-select', 'data-field': 'q-type', onchange: () => ((type = typeSel.value as QuestionType), drawAnswer()) },
    TYPES.map((x) => h('option', { value: x }, typeName(x))),
  );
  const levelSel = h(
    'select',
    { class: 'tq-select', 'data-field': 'q-level' },
    LEVELS.map((x) => h('option', { value: x }, levelName(x))),
  );
  const speciesSel = h(
    'select',
    { class: 'tq-select', 'data-field': 'q-species' },
    h('option', { value: '' }, t('teacher.custom.noSpecies')),
    [...SPECIES].sort((a, b) => a.nameVi.localeCompare(b.nameVi, localeOf(getLang()))).map((s) => h('option', { value: s.id }, s.nameVi)),
  );
  const counter = (el: HTMLInputElement | HTMLTextAreaElement, max: number) => {
    const c = h('small', { class: 'tq-muted' }, `0/${max}`);
    el.addEventListener('input', () => (c.textContent = `${[...el.value].length}/${max}`));
    return c;
  };
  const stem = h('textarea', { class: 'tq-textarea', maxlength: QUESTION_STEM_MAX, rows: 3, 'data-field': 'q-stem' });
  const expl = h('textarea', { class: 'tq-textarea', maxlength: QUESTION_EXPLANATION_MAX, rows: 2, 'data-field': 'q-expl' });
  const optInputs = Array.from({ length: OPTION_COUNT }, (_, i) => h('input', { class: 'tq-input', type: 'text', maxlength: QUESTION_OPTION_MAX, 'data-field': `q-opt-${i}` }));
  const mcqRadios = Array.from({ length: OPTION_COUNT }, (_, i) => h('input', { type: 'radio', name: 'th-correct', value: String(i), checked: i === 0, 'data-field': `q-correct-${i}` }));
  const tfSel = Array.from({ length: OPTION_COUNT }, (_, i) =>
    h(
      'select',
      { class: 'tq-select th-tf-sel', 'data-field': `q-tf-${i}`, 'aria-label': t('teacher.custom.tfFor', { l: TF_LETTERS[i] }) },
      h('option', { value: '1' }, t('teacher.play.true')),
      h('option', { value: '0' }, t('teacher.play.false')),
    ),
  );
  const shortInput = h('input', { class: 'tq-input', type: 'text', maxlength: (QUESTION_OPTION_MAX + 3) * OPTION_COUNT, 'data-field': 'q-short', placeholder: t('teacher.custom.shortPlaceholder') });
  const answerBox = h('div', { class: 'tq-wrap', style: 'gap:8px' });
  const drawAnswer = () => {
    clear(answerBox);
    if (type === 'short_answer') {
      answerBox.appendChild(h('label', { class: 'tq-field' }, h('span', {}, t('teacher.custom.shortAnswers')), shortInput, h('small', {}, t('teacher.custom.shortHint', { n: OPTION_COUNT }))));
      return;
    }
    answerBox.appendChild(h('div', { class: 'tq-muted' }, t(type === 'mcq4' ? 'teacher.custom.mcqHint' : 'teacher.custom.tfHint')));
    optInputs.forEach((inp, i) => {
      const letter = type === 'mcq4' ? LETTERS[i] : TF_LETTERS[i];
      inp.setAttribute('aria-label', t(type === 'mcq4' ? 'teacher.custom.optionN' : 'teacher.custom.statementN', { l: letter }));
      answerBox.appendChild(
        h('div', { class: 'th-opt-row' }, h('b', { class: 'th-opt-l' }, letter), inp, type === 'mcq4' ? h('label', { class: 'th-check small' }, mcqRadios[i], h('span', {}, t('teacher.custom.correct'))) : tfSel[i]),
      );
    });
  };
  drawAnswer();
  const errs = h('ul', { class: 'tq-err', role: 'alert', hidden: true });

  const build = (): BankQuestion => {
    const clean = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();
    const sp = speciesSel.value;
    const q: BankQuestion = {
      id: `${CUSTOM_PREFIX}gv_${randomId(cryptoRand, 12)}`,
      ...(sp ? { speciesId: sp } : { topic: TEACHER_TOPIC }),
      level: levelSel.value as QuestionLevel,
      type,
      stem: clean(stem.value),
      options: type === 'short_answer' ? [] : optInputs.map((x) => clean(x.value)),
      answer:
        type === 'mcq4'
          ? Math.max(
              0,
              mcqRadios.findIndex((r) => r.checked),
            )
          : type === 'true_false_4'
            ? tfSel.map((s) => s.value === '1')
            : shortInput.value.split('|').map(clean).filter(Boolean),
      explanation: clean(expl.value),
      reviewed: true,
      origin: 'teacher',
    };
    return q;
  };

  return h(
    'form',
    {
      class: 'th-form th-custom',
      'data-role': 'custom-form',
      onsubmit: (e: Event) => {
        e.preventDefault();
        const q = build();
        const issues = validateQuestion(q, { speciesIds: SPECIES_IDS, custom: true, allowEmptyExplanation: true });
        clear(errs);
        errs.hidden = !issues.length;
        for (const is of issues) errs.appendChild(h('li', {}, t(`teacher.err.${is.code}`, is.params)));
        if (issues.length) return;
        Sound.ui();
        onAdd(q);
      },
    },
    h('div', { class: 'th-grid2' }, h('label', { class: 'tq-field' }, h('span', {}, t('teacher.custom.type')), typeSel), h('label', { class: 'tq-field' }, h('span', {}, t('teacher.custom.level')), levelSel)),
    h('label', { class: 'tq-field' }, h('span', {}, t('teacher.custom.stem')), stem, counter(stem, QUESTION_STEM_MAX)),
    answerBox,
    h('label', { class: 'tq-field' }, h('span', {}, t('teacher.custom.explanation')), expl, counter(expl, QUESTION_EXPLANATION_MAX)),
    h('label', { class: 'tq-field' }, h('span', {}, t('teacher.custom.species')), speciesSel),
    errs,
    h(
      'div',
      { class: 'tq-row end' },
      h('button', { class: 'btn ghost', type: 'button', onclick: onCancel }, t('teacher.common.cancel')),
      h('button', { class: 'btn primary', type: 'submit', 'data-act': 'add-custom' }, t('teacher.custom.add')),
    ),
  );
}

// ---------------------------------------------------------------------------
// Thẻ Tạo đề
// ---------------------------------------------------------------------------

/** `saved`: đề vừa lưu → hiện thẻ "Đã lưu" (link + QR bài về nhà) phía trên trình soạn đề. */
export function renderQuizBuilder(hub: Hub, panel: HTMLElement, saved?: QuizDoc): void {
  if (!hub.classes.length) {
    panel.appendChild(noClassCard(hub));
    return;
  }
  const listBox = h('div', {});
  const savedSlot = h('div', { 'data-role': 'saved' });
  const builder = h('div', { class: 'tq-wrap' });
  panel.append(
    card(
      h('h3', {}, t('teacher.quiz.title')),
      classPicker(hub, () => (clear(panel), renderQuizBuilder(hub, panel))),
      h('h4', { class: 'th-sub' }, t('teacher.quiz.existing')),
      listBox,
    ),
    savedSlot,
    builder,
  );

  const cls = hub.currentClass()!;
  const d = draftOf(cls.id);
  let bank: BankQuestion[] = [];

  // ---------- đề đã có ----------
  const loadList = () => {
    clear(listBox);
    listBox.appendChild(h('p', { class: 'tq-muted' }, t('teacher.common.loading')));
    hub.backend.listQuizzes(cls.id).then(
      (qs) => {
        if (!panel.isConnected) return;
        clear(listBox);
        if (!qs.length) {
          listBox.appendChild(h('p', { class: 'tq-muted', 'data-role': 'no-quiz' }, t('teacher.quiz.none')));
          return;
        }
        qs.sort((a, b) => b.createdAt - a.createdAt);
        for (const q of qs) listBox.appendChild(quizRow(q));
      },
      (e) => {
        clear(listBox);
        listBox.appendChild(h('p', { class: 'tq-err', role: 'alert' }, errorText(e)));
      },
    );
  };

  const preview = (quiz: QuizDoc) => {
    Sound.ui();
    runQuiz(hub.ctx, { quiz, uid: hub.user.uid, nickname: t('teacher.quiz.previewNick'), kind: 'quiz', subtitle: cls.name, onSubmit: async () => {}, onExit: () => hub.reopen('quiz') }, { preview: true });
  };

  const homeworkBox = (quiz: QuizDoc) => {
    const url = homeworkLink(hub.base, cls.joinCode, quiz.id);
    return h(
      'div',
      { class: 'th-join', 'data-role': 'homework-link' },
      h(
        'div',
        { class: 'th-join-text' },
        h('p', {}, t('teacher.quiz.homeworkHow', { min: HOMEWORK_MINUTES, region: regionName(quiz.settings.region ?? THEME_DEFAULT_REGION), tier: tierName(quiz.settings.tier ?? 1) })),
        linkBox(hub.ctx, url, t('teacher.quiz.homeworkLink')),
        h(
          'div',
          { class: 'tq-row' },
          h('button', { class: 'btn gold small', 'data-act': 'project-homework', onclick: () => projectModal(hub.ctx, quiz.title, t('teacher.quiz.homeworkScan'), url) }, t('teacher.class.project')),
        ),
      ),
      qrImage(url, t('teacher.quiz.homeworkQrAlt'), 220),
    );
  };

  const quizRow = (q: QuizDoc): HTMLElement => {
    const n = q.questionIds.length + q.customQuestions.length;
    const extra = h('div', {});
    return h(
      'div',
      { class: 'th-quiz', 'data-quiz': q.id },
      h(
        'div',
        { class: 'tq-row' },
        h('b', { class: 'tq-grow' }, q.title),
        h('span', { class: 'tq-tag' }, t('teacher.quiz.nQuestions', { n })),
        q.settings.homework ? h('span', { class: 'tq-tag good' }, t('teacher.quiz.homeworkTag', { min: HOMEWORK_MINUTES })) : null,
        q.settings.minutes > 0 ? h('span', { class: 'tq-tag' }, t('teacher.quiz.minutesTag', { n: q.settings.minutes })) : null,
        h('span', { class: 'tq-muted' }, dateText(q.createdAt)),
      ),
      h(
        'div',
        { class: 'tq-row' },
        h('button', { class: 'btn small', 'data-act': 'preview-quiz', onclick: () => preview(q) }, t('teacher.quiz.preview')),
        q.settings.homework
          ? h(
              'button',
              {
                class: 'btn small',
                'data-act': 'homework-link',
                onclick: () => {
                  Sound.ui();
                  if (extra.firstChild) clear(extra);
                  else extra.appendChild(homeworkBox(q));
                },
              },
              t('teacher.quiz.showHomework'),
            )
          : null,
        h('button', { class: 'btn small', 'data-act': 'quiz-results', onclick: () => ((hub.resultsQuizId = q.id), hub.go('results')) }, t('teacher.quiz.results')),
        h(
          'button',
          {
            class: 'btn small ghost',
            'data-act': 'edit-quiz',
            onclick: async () => {
              Sound.ui();
              const b = await loadBank().catch(() => [] as BankQuestion[]);
              const byId = new Map(b.map((x) => [x.id, x]));
              const f = q.settings.filter ?? {};
              drafts.set(cls.id, {
                id: q.id,
                createdAt: q.createdAt,
                title: q.title,
                bankQs: q.questionIds.map((id) => byId.get(id)).filter((x): x is BankQuestion => !!x),
                custom: q.customQuestions.map((x) => ({ ...x })),
                filter: { regions: [...(f.regions ?? [])], levels: [...(f.levels ?? [])], types: [...(f.types ?? [])], count: f.count ?? DEFAULT_QUIZ_COUNT },
                minutes: q.settings.minutes,
                homework: q.settings.homework,
                region: q.settings.region ?? THEME_DEFAULT_REGION,
                tier: q.settings.tier ?? 1,
              });
              clear(panel);
              renderQuizBuilder(hub, panel);
              panel.querySelector('[data-role="builder"]')?.scrollIntoView({ block: 'start' });
            },
          },
          t('teacher.quiz.edit'),
        ),
        h(
          'button',
          {
            class: 'btn small ghost',
            'data-act': 'delete-quiz',
            onclick: async () => {
              Sound.ui();
              const ok = await confirmBox(hub.ctx.root, { danger: true, title: t('teacher.quiz.deleteTitle', { title: q.title }), body: [t('teacher.quiz.deleteBody')], ok: t('teacher.quiz.delete') });
              if (!ok) return;
              try {
                await hub.backend.deleteQuiz(cls.id, q.id);
                if (d.id === q.id) drafts.delete(cls.id);
                hub.ctx.toast(t('teacher.quiz.deleted'), 'good');
              } catch (e) {
                hub.fail(e);
              }
              if (panel.isConnected) {
                clear(panel);
                renderQuizBuilder(hub, panel);
              }
            },
          },
          t('teacher.quiz.delete'),
        ),
      ),
      extra,
    );
  };
  loadList();

  if (saved) {
    savedSlot.appendChild(
      card(
        h('h3', {}, t('teacher.quiz.saved', { title: saved.title })),
        saved.settings.homework ? homeworkBox(saved) : h('p', {}, t('teacher.quiz.classHow')),
        h('div', { class: 'tq-row end' }, h('button', { class: 'btn small', 'data-act': 'quiz-results', onclick: () => ((hub.resultsQuizId = saved.id), hub.go('results')) }, t('teacher.quiz.results'))),
      ),
    );
    requestAnimationFrame(() => savedSlot.scrollIntoView({ block: 'start' }));
  }

  // ---------- trình soạn đề ----------
  builder.appendChild(card(h('p', { class: 'tq-muted' }, t('teacher.quiz.loadingBank'))));
  loadBank().then(
    (b) => {
      bank = b;
      if (panel.isConnected) drawBuilder();
    },
    () => {
      clear(builder);
      builder.appendChild(
        card(h('p', { class: 'tq-err', role: 'alert' }, t('teacher.quiz.bankError')), h('button', { class: 'btn', onclick: () => (clear(panel), renderQuizBuilder(hub, panel)) }, t('teacher.common.retry'))),
      );
    },
  );

  const filterOf = (): BankFilter => ({ regions: d.filter.regions, levels: d.filter.levels, types: d.filter.types, count: d.filter.count });

  const drawBuilder = () => {
    clear(builder);

    // 1. tên đề + cách giao
    const title = h('input', {
      class: 'tq-input',
      type: 'text',
      maxlength: QUIZ_TITLE_MAX,
      value: d.title,
      placeholder: t('teacher.quiz.titlePlaceholder'),
      'data-field': 'quiz-title',
      oninput: () => (d.title = title.value),
    });
    const minutes = h('input', {
      class: 'tq-input',
      type: 'number',
      inputmode: 'numeric',
      min: 0,
      max: MINUTES_MAX,
      step: 1,
      value: d.minutes,
      'data-field': 'quiz-minutes',
      onchange: () => {
        const v = Math.round(Number(minutes.value));
        d.minutes = Number.isFinite(v) ? Math.max(0, Math.min(MINUTES_MAX, v)) : 0;
        minutes.value = String(d.minutes);
      },
    });
    const hwBox = h('div', { class: 'th-grid2' });
    const drawHw = () => {
      clear(hwBox);
      if (!d.homework) return;
      const reg = h(
        'select',
        { class: 'tq-select', 'data-field': 'hw-region', onchange: () => ((d.region = reg.value as RegionId), drawHw()) },
        REGIONS.map((r) => h('option', { value: r.id, selected: r.id === d.region }, r.name)),
      );
      const tiers = REGIONS.find((r) => r.id === d.region)?.tiers ?? TIERS;
      if (!tiers.includes(d.tier)) d.tier = tiers[0];
      const tier = h(
        'select',
        { class: 'tq-select', 'data-field': 'hw-tier', onchange: () => (d.tier = Number(tier.value) as Tier) },
        tiers.map((x) => h('option', { value: x, selected: x === d.tier }, tierName(x))),
      );
      hwBox.append(h('label', { class: 'tq-field' }, h('span', {}, t('teacher.quiz.hwRegion')), reg), h('label', { class: 'tq-field' }, h('span', {}, t('teacher.quiz.hwTier')), tier));
    };
    const hw = h('input', { type: 'checkbox', checked: d.homework, 'data-field': 'homework', onchange: () => ((d.homework = hw.checked), drawHw()) });
    drawHw();
    const step1 = card(
      h('h3', {}, d.id ? t('teacher.quiz.editing', { title: d.title }) : t('teacher.quiz.step1')),
      h('label', { class: 'tq-field' }, h('span', {}, t('teacher.quiz.quizTitle')), title, h('small', {}, t('teacher.quiz.titleHint', { max: QUIZ_TITLE_MAX }))),
      h('label', { class: 'tq-field' }, h('span', {}, t('teacher.quiz.minutes')), minutes, h('small', {}, t('teacher.quiz.minutesHint'))),
      h(
        'label',
        { class: 'th-check' },
        hw,
        h('span', {}, h('b', {}, t('teacher.quiz.homework', { min: HOMEWORK_MINUTES })), h('br', {}), h('small', { class: 'tq-muted' }, t('teacher.quiz.homeworkHint', { min: HOMEWORK_MINUTES }))),
      ),
      hwBox,
    );
    step1.setAttribute('data-role', 'builder');

    // 2. ngân hàng
    const avail = h('p', { class: 'tq-muted', 'data-role': 'available' });
    const filters = h('div', { class: 'tq-wrap', style: 'gap:10px' });
    const updateAvail = () => (avail.textContent = t('teacher.quiz.available', { n: filterBank(bank, filterOf(), regionOf).length }));
    const drawFilters = () => {
      clear(filters);
      const group = (label: string, chips: HTMLElement[]) => h('div', {}, h('div', { class: 'th-flabel' }, label), h('div', { class: 'tabs th-chips' }, chips));
      filters.append(
        group(
          t('teacher.quiz.fRegion'),
          REGIONS.map((r) => chip(r.short, d.filter.regions.includes(r.id), { 'data-region': r.id }, () => ((d.filter.regions = toggle(d.filter.regions, r.id)), drawFilters()))),
        ),
        group(
          t('teacher.quiz.fLevel'),
          LEVELS.map((l) => chip(levelName(l), d.filter.levels.includes(l), { 'data-level': l }, () => ((d.filter.levels = toggle(d.filter.levels, l)), drawFilters()))),
        ),
        group(
          t('teacher.quiz.fType'),
          TYPES.map((x) => chip(typeName(x), d.filter.types.includes(x), { 'data-type': x }, () => ((d.filter.types = toggle(d.filter.types, x)), drawFilters()))),
        ),
        h('div', { class: 'th-flabel tq-muted' }, t('teacher.quiz.fNone')),
      );
      updateAvail();
    };
    drawFilters();
    const count = h('input', {
      class: 'tq-input th-num',
      type: 'number',
      inputmode: 'numeric',
      min: 1,
      max: QUIZ_MAX_QUESTIONS,
      step: 1,
      value: d.filter.count,
      'data-field': 'count',
      onchange: () => {
        const v = Math.round(Number(count.value));
        d.filter.count = Number.isFinite(v) ? Math.max(1, Math.min(QUIZ_MAX_QUESTIONS, v)) : DEFAULT_QUIZ_COUNT;
        count.value = String(d.filter.count);
      },
    });
    const pick = () => {
      Sound.ui();
      d.filter.count = Math.max(1, Math.min(QUIZ_MAX_QUESTIONS, Math.round(Number(count.value)) || DEFAULT_QUIZ_COUNT));
      const room = QUIZ_MAX_QUESTIONS - d.custom.length;
      const picked = pickQuestions(bank, { ...filterOf(), count: Math.max(1, Math.min(room, d.filter.count)) }, regionOf, Math.random);
      d.bankQs = room > 0 ? picked : [];
      if (!picked.length) hub.ctx.toast(t('teacher.quiz.noMatch'), 'info');
      else if (picked.length < d.filter.count) hub.ctx.toast(t('teacher.quiz.fewer', { n: picked.length }), 'info');
      drawPreview();
    };
    const step2 = card(
      h('h3', {}, t('teacher.quiz.step2')),
      filters,
      h(
        'div',
        { class: 'tq-row' },
        h('label', { class: 'tq-field' }, h('span', {}, t('teacher.quiz.count', { max: QUIZ_MAX_QUESTIONS })), count),
        h('button', { class: 'btn primary', 'data-act': 'pick', onclick: pick }, t('teacher.quiz.pick')),
      ),
      avail,
    );

    // 3. câu tự soạn + CSV
    const customBox = h('div', {});
    const csvReport = h('div', { 'data-role': 'csv-report' });
    const file = h('input', { type: 'file', accept: '.csv,text/csv,text/plain', class: 'th-file', 'data-role': 'csv-file', 'aria-label': t('teacher.csv.choose') });
    file.addEventListener('change', async () => {
      const f = file.files?.[0];
      file.value = '';
      if (!f) return;
      clear(csvReport);
      if (f.size > CSV_MAX_BYTES) {
        csvReport.appendChild(h('p', { class: 'tq-err', role: 'alert' }, t('teacher.csv.tooBig', { kb: Math.round(CSV_MAX_BYTES / 1000) })));
        return;
      }
      let text = '';
      try {
        text = await f.text();
      } catch {
        csvReport.appendChild(h('p', { class: 'tq-err', role: 'alert' }, t('teacher.csv.readFail')));
        return;
      }
      const ids = new Set([...d.bankQs.map((q) => q.id), ...d.custom.map((q) => q.id)]);
      const room = Math.max(0, Math.min(QUIZ_MAX_CUSTOM - d.custom.length, QUIZ_MAX_QUESTIONS - total(d)));
      const res = importQuestionsCsv(text, { speciesIds: SPECIES_IDS, existingIds: ids, room, lang: getLang() });
      d.custom.push(...res.questions);
      add(
        csvReport,
        h('p', { class: res.questions.length ? 'tq-tag good' : 'tq-tag bad', 'data-role': 'csv-added' }, t('teacher.csv.added', { n: res.questions.length, rows: res.rows, file: f.name })),
        res.errors.length
          ? h(
              'div',
              {},
              h('p', { class: 'tq-err' }, t('teacher.csv.errors', { n: res.errors.length })),
              table(
                [t('teacher.csv.colLine'), t('teacher.csv.colError')],
                res.errors.map((e) => [e.line, t(`teacher.csvErr.${e.code}`, e.params)]),
                { 'data-role': 'csv-errors' },
              ),
            )
          : null,
        res.questions.length ? h('p', { class: 'tq-muted' }, t('teacher.csv.reviewNote')) : null,
      );
      drawPreview();
    });
    const step3 = card(
      h('h3', {}, t('teacher.quiz.step3')),
      h('p', { class: 'tq-muted' }, t('teacher.custom.intro', { max: QUIZ_MAX_CUSTOM })),
      h(
        'div',
        { class: 'tq-row' },
        h(
          'button',
          {
            class: 'btn',
            'data-act': 'new-custom',
            onclick: () => {
              Sound.ui();
              clear(customBox);
              customBox.appendChild(
                customForm(
                  (q) => {
                    if (total(d) >= QUIZ_MAX_QUESTIONS || d.custom.length >= QUIZ_MAX_CUSTOM) {
                      hub.ctx.toast(t('teacher.quiz.full', { max: QUIZ_MAX_QUESTIONS }), 'bad');
                      return;
                    }
                    d.custom.push(q);
                    clear(customBox);
                    hub.ctx.toast(t('teacher.custom.added'), 'good');
                    drawPreview();
                  },
                  () => clear(customBox),
                ),
              );
            },
          },
          t('teacher.custom.new'),
        ),
      ),
      customBox,
      h('h4', { class: 'th-sub' }, t('teacher.csv.title')),
      h('p', { class: 'tq-muted' }, t('teacher.csv.intro')),
      h(
        'div',
        { class: 'tq-row' },
        h('label', { class: 'btn th-file-btn' }, t('teacher.csv.choose'), file),
        h('button', { class: 'btn ghost', 'data-act': 'csv-sample', onclick: () => (Sound.ui(), downloadText(sampleQuestionsCsv(bank, getLang()), sampleCsvFileName(getLang()))) }, t('teacher.csv.sample')),
      ),
      csvReport,
    );

    // 4. xem trước + lưu
    const previewBox = h('div', { class: 'tq-wrap', style: 'gap:10px' });
    const previewTitle = h('h3', {});
    const saveErr = h('p', { class: 'tq-err', role: 'alert', hidden: true });
    const drawPreview = () => {
      clear(previewBox);
      previewTitle.textContent = t('teacher.quiz.step4', { n: total(d), max: QUIZ_MAX_QUESTIONS });
      if (!total(d)) {
        previewBox.appendChild(h('p', { class: 'tq-muted' }, t('teacher.quiz.empty')));
        return;
      }
      if ([...d.bankQs, ...d.custom].some((q) => !q.reviewed)) previewBox.appendChild(h('p', { class: 'tq-muted' }, t('teacher.quiz.unreviewedNote')));
      let n = 0;
      d.bankQs.forEach((q, i) =>
        previewBox.appendChild(
          questionView(
            q,
            ++n,
            h(
              'button',
              {
                class: 'btn small',
                'data-act': 'replace',
                onclick: () => {
                  Sound.ui();
                  const r = replaceQuestion([...d.bankQs, ...d.custom], i, bank, filterOf(), regionOf, Math.random);
                  if (!r) {
                    hub.ctx.toast(t('teacher.quiz.noReplace'), 'info');
                    return;
                  }
                  d.bankQs[i] = r;
                  drawPreview();
                },
              },
              t('teacher.quiz.replace'),
            ),
            h('button', { class: 'btn small ghost', 'data-act': 'remove', onclick: () => (Sound.ui(), d.bankQs.splice(i, 1), drawPreview()) }, t('teacher.quiz.remove')),
          ),
        ),
      );
      d.custom.forEach((q, i) =>
        previewBox.appendChild(
          questionView(
            q,
            ++n,
            q.reviewed ? null : h('button', { class: 'btn small', 'data-act': 'approve', onclick: () => (Sound.ui(), (d.custom[i] = { ...q, reviewed: true }), drawPreview()) }, t('teacher.quiz.approve')),
            h('button', { class: 'btn small ghost', 'data-act': 'remove', onclick: () => (Sound.ui(), d.custom.splice(i, 1), drawPreview()) }, t('teacher.quiz.remove')),
          ),
        ),
      );
    };
    drawPreview();

    const asQuiz = (): QuizDoc => ({
      id: d.id ?? 'xem_thu',
      title: d.title.trim() || t('teacher.quiz.untitled'),
      questionIds: d.bankQs.map((q) => q.id),
      customQuestions: d.custom,
      settings: toSettings(d),
      createdAt: d.createdAt ?? Date.now(),
    });

    const save = async () => {
      Sound.ui();
      const problems: string[] = [];
      const ttl = d.title.normalize('NFC').trim().replace(/\s+/g, ' ');
      if (!ttl || [...ttl].length > QUIZ_TITLE_MAX) problems.push(t('teacher.quiz.titleRule', { max: QUIZ_TITLE_MAX }));
      if (total(d) < 1 || total(d) > QUIZ_MAX_QUESTIONS) problems.push(t('teacher.quiz.countRule', { max: QUIZ_MAX_QUESTIONS }));
      if (d.custom.length > QUIZ_MAX_CUSTOM) problems.push(t('teacher.quiz.customRule', { max: QUIZ_MAX_CUSTOM }));
      saveErr.hidden = !problems.length;
      saveErr.textContent = problems.join(' ');
      if (problems.length) return;
      saveBtn.disabled = true;
      try {
        const saved = await hub.backend.saveQuiz(cls.id, { ...(d.id ? { id: d.id } : {}), title: ttl, questionIds: d.bankQs.map((q) => q.id), customQuestions: d.custom, settings: toSettings(d) });
        drafts.delete(cls.id);
        hub.ctx.toast(t('teacher.quiz.savedToast', { title: saved.title }), 'good');
        if (!panel.isConnected) return;
        clear(panel);
        renderQuizBuilder(hub, panel, saved);
      } catch (e) {
        saveErr.textContent = errorText(e);
        saveErr.hidden = false;
      } finally {
        saveBtn.disabled = false;
      }
    };
    const saveBtn = h('button', { class: 'btn primary', 'data-act': 'save-quiz', onclick: () => void save() }, t(d.id ? 'teacher.quiz.saveEdit' : 'teacher.quiz.save'));
    const step4 = card(
      previewTitle,
      previewBox,
      saveErr,
      h(
        'div',
        { class: 'tq-row end' },
        d.id
          ? h(
              'button',
              {
                class: 'btn ghost',
                'data-act': 'cancel-edit',
                onclick: () => {
                  drafts.delete(cls.id);
                  clear(panel);
                  renderQuizBuilder(hub, panel);
                },
              },
              t('teacher.quiz.cancelEdit'),
            )
          : null,
        h('button', { class: 'btn', 'data-act': 'preview-draft', onclick: () => (total(d) ? preview(asQuiz()) : hub.ctx.toast(t('teacher.quiz.empty'), 'info')) }, t('teacher.quiz.preview')),
        saveBtn,
      ),
    );

    builder.append(step1, step2, step3, step4);
  };
}
