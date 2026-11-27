/**
 * Trang tạo tiết học cho giáo viên: chọn nhiệm vụ, số phút, mã lớp (tùy chọn) → đường link + mã QR để chiếu lên bảng.
 * Không gửi gì đi đâu: link và mã QR được tạo ngay trên máy.
 */
import { t } from '../../core/i18n';
import { LESSON_MINUTES_MAX, LESSON_MINUTES_MIN, LESSON_TASKS, buildLessonUrl, buildModeUrl, clampMinutes, sanitizeClassCode, taskDescKey } from '../../core/lesson';
import type { LessonTask } from '../../core/types';
import { Sound } from '../../systems/Audio';
import { clear, h } from '../dom';
import type { UiCtx } from '../ctx';
import { appBaseUrl, goalText, regionName, tierName } from './common';
import { qrDataUrl } from './qr';

export function openLessonBuilder(ctx: UiCtx): void {
  let task: LessonTask = LESSON_TASKS[0];
  let minutes = task.minutes;
  let classCode = '';
  let url = '';
  let qrToken = 0;
  const base = appBaseUrl();

  // ---------- 1. nhiệm vụ ----------
  const taskBox = h('div', { class: 'lb-tasks', role: 'radiogroup', 'aria-label': t('lesson.builder.taskTitle') });
  const renderTasks = () => {
    clear(taskBox);
    for (const tk of LESSON_TASKS)
      taskBox.appendChild(
        h(
          'button',
          {
            class: `lb-task${tk.id === task.id ? ' on' : ''}`,
            role: 'radio',
            'aria-checked': tk.id === task.id ? 'true' : 'false',
            'data-task': tk.id,
            onclick: () => {
              Sound.ui();
              task = tk;
              minutes = tk.minutes;
              minInput.value = String(minutes);
              renderTasks();
              update();
            },
          },
          h('b', {}, t(tk.titleKey)),
          h('span', { class: 'sub' }, `📍 ${regionName(tk.region)} · ${tierName(tk.tier)}`),
          h('span', {}, `🎯 ${goalText(tk.goal)}`),
          h('span', { class: 'sub' }, `⏱️ ${t('lesson.builder.suggest', { n: tk.minutes })}`),
        ),
      );
  };
  const taskDesc = h('p', { class: 'lb-note', style: 'margin:10px 0 0' });

  // ---------- 2. thời gian + mã lớp ----------
  const minInput = h('input', {
    class: 'lb-input lb-num',
    type: 'number',
    inputmode: 'numeric',
    min: LESSON_MINUTES_MIN,
    max: LESSON_MINUTES_MAX,
    step: 1,
    value: minutes,
    'aria-label': t('lesson.builder.minutes', { min: LESSON_MINUTES_MIN, max: LESSON_MINUTES_MAX }),
    oninput: () => {
      if (minInput.value.trim() === '') return;
      minutes = clampMinutes(minInput.value, minutes);
      update();
    },
    onchange: () => {
      minutes = clampMinutes(minInput.value, minutes);
      minInput.value = String(minutes);
      update();
    },
  });
  const step = (d: number) =>
    h(
      'button',
      {
        class: 'btn icon lb-step',
        'aria-label': `${d > 0 ? '+' : '−'}5`,
        onclick: () => {
          Sound.ui();
          minutes = clampMinutes(minutes + d, minutes);
          minInput.value = String(minutes);
          update();
        },
      },
      d > 0 ? '+' : '−',
    );
  const classInput = h('input', {
    class: 'lb-input lb-class',
    type: 'text',
    maxlength: 24,
    autocomplete: 'off',
    autocapitalize: 'characters',
    spellcheck: 'false',
    placeholder: t('lesson.builder.classPlaceholder'),
    'aria-label': t('lesson.builder.classCode'),
    oninput: () => {
      classCode = sanitizeClassCode(classInput.value);
      update();
    },
    onchange: () => {
      classInput.value = classCode;
    },
  });
  const classShown = h('div', { class: 'lb-note lb-class-shown' });

  // ---------- 3. link + QR ----------
  const qrImg = h('img', { class: 'lb-qr', alt: t('lesson.builder.qrAlt'), width: 340, height: 340 });
  const linkInput = h('input', { class: 'lb-input lb-link', type: 'text', readonly: true, 'aria-label': t('lesson.builder.linkLabel'), onfocus: () => linkInput.select() });
  const projectorUrl = buildModeUrl(base, 'projector');

  const copy = async () => {
    Sound.ui();
    try {
      await navigator.clipboard.writeText(url);
      ctx.toast(t('lesson.builder.copied'), 'good');
      return;
    } catch {
      /* thử cách cũ */
    }
    linkInput.focus();
    linkInput.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ctx.toast(ok ? t('lesson.builder.copied') : t('lesson.builder.copyFail'), ok ? 'good' : 'info');
  };

  const zoom = () => {
    Sound.ui();
    const close = () => {
      modal.remove();
      window.removeEventListener('keydown', onKey, true);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    };
    const big = h('img', { class: 'lb-qr-big', src: qrImg.src, alt: t('lesson.builder.qrAlt') });
    const modal: HTMLElement = h(
      'div',
      { class: 'modal lb-qr-modal', onclick: (e: Event) => e.target === modal && close() },
      h('div', { class: 'panel glass lb-qr-panel' }, big, h('div', { class: 'lb-qr-cap' }, `${t(task.titleKey)} · ${t('lesson.intro.minutes', { n: minutes })}${classCode ? ` · ${classCode}` : ''}`), h('button', { class: 'btn primary', onclick: close }, t('lesson.builder.close'))),
    );
    window.addEventListener('keydown', onKey, true);
    ctx.root.appendChild(modal);
  };

  const update = () => {
    url = buildLessonUrl(base, { classCode, taskId: task.id, minutes });
    linkInput.value = url;
    taskDesc.textContent = t(taskDescKey(task));
    classShown.textContent = classCode ? t('lesson.builder.classShown', { code: classCode }) : t('lesson.builder.classNone');
    const my = ++qrToken;
    qrDataUrl(url)
      .then((src) => {
        if (my === qrToken) qrImg.src = src;
      })
      .catch(() => {
        /* không tạo được QR: vẫn còn link để sao chép */
      });
  };

  renderTasks();
  update();

  const el = h(
    'div',
    { class: 'screen dim lesson-builder' },
    ctx.topbar(t('lesson.builder.title'), () => ctx.title()),
    h(
      'div',
      { class: 'prose scroll' },
      h(
        'section',
        { class: 'glass' },
        h('h3', {}, t('lesson.builder.howTitle')),
        h('ol', { class: 'lb-steps' }, h('li', {}, t('lesson.builder.step1')), h('li', {}, t('lesson.builder.step2')), h('li', {}, t('lesson.builder.step3'))),
        h('p', { class: 'lb-note', style: 'margin:8px 0 0' }, t('lesson.builder.privacy')),
      ),
      h('section', { class: 'glass' }, h('h3', {}, t('lesson.builder.taskTitle')), taskBox, taskDesc),
      h(
        'section',
        { class: 'glass' },
        h('h3', {}, t('lesson.builder.setupTitle')),
        h('div', { class: 'lb-row' }, h('label', {}, t('lesson.builder.minutes', { min: LESSON_MINUTES_MIN, max: LESSON_MINUTES_MAX })), step(-5), minInput, step(5), h('span', {}, t('lesson.builder.minutesUnit'))),
        h('div', { class: 'lb-row' }, h('label', {}, t('lesson.builder.classCode')), classInput),
        h('div', { class: 'lb-warn' }, t('lesson.builder.classWarn')),
        classShown,
      ),
      h(
        'section',
        { class: 'glass' },
        h('h3', {}, t('lesson.builder.linkTitle')),
        h(
          'div',
          { class: 'lb-share' },
          h('button', { class: 'lb-qr-btn', title: t('lesson.builder.zoom'), onclick: zoom }, qrImg),
          h(
            'div',
            { class: 'lb-share-side' },
            h('label', { class: 'lb-note' }, t('lesson.builder.linkLabel')),
            linkInput,
            h(
              'div',
              { class: 'lb-actions' },
              h('button', { class: 'btn primary lb-copy', onclick: copy }, t('lesson.builder.copy')),
              h('button', { class: 'btn lb-open', onclick: () => (Sound.ui(), window.open(url, '_blank', 'noopener')) }, t('lesson.builder.open')),
              h('button', { class: 'btn lb-zoom', onclick: zoom }, t('lesson.builder.zoom')),
            ),
            h('div', { class: 'lb-projector' }, h('p', { class: 'lb-note', style: 'margin:0 0 8px' }, t('lesson.builder.projectorNote')), h('a', { class: 'btn ghost lb-projector-link', href: projectorUrl, target: '_blank', rel: 'noopener' }, t('lesson.builder.projector'))),
          ),
        ),
      ),
    ),
  );
  ctx.show('lesson-builder', el);
}
