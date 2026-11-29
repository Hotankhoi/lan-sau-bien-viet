/**
 * Thẻ "Lớp của tôi": tạo lớp, mã vào lớp lớn + QR + link, mục tiêu chung, bảng xếp hạng giữa các lớp (mặc định tắt),
 * danh sách học sinh với tiến độ, xóa lớp (hộp xác nhận bắt gõ lại mã lớp, không hoàn tác được).
 */
import { appBaseUrl } from '../lesson/common';
import { joinLink } from '../../core/appMode';
import { formatJoinCode, normalizeJoinCode } from '../../core/classCode';
import { t } from '../../core/i18n';
import { CLASS_GOAL_MAX, CLASS_NAME_MAX, CLASS_NAME_MIN, type ClassGoal } from '../../core/types';
import type { ClassDoc } from '../../services/types';
import { Sound } from '../../systems/Audio';
import { clear, fmt, h } from '../dom';
import { confirmBox } from '../quiz/ui';
import { card, dateText, errorText, linkBox, projectModal, qrImage, table, type Hub } from './common';

/** Mục tiêu gợi ý khi tạo lớp (giáo viên đổi được) – không phải giới hạn. */
export const DEFAULT_GOAL_TARGET = 1000;

const goalUnit = (k: ClassGoal['kind']) => t(`teacher.goal.unit_${k}`);

interface ClassFormValue {
  name: string;
  goal: ClassGoal;
  public: boolean;
}

/** Biểu mẫu tên lớp + mục tiêu + bảng xếp hạng (dùng cho tạo lớp và sửa lớp). */
function classForm(init: ClassFormValue, submitText: string, onSubmit: (v: ClassFormValue) => Promise<void>, onCancel: (() => void) | null): HTMLElement {
  const name = h('input', { class: 'tq-input', type: 'text', maxlength: CLASS_NAME_MAX, autocomplete: 'off', value: init.name, placeholder: t('teacher.class.namePlaceholder'), 'data-field': 'class-name' });
  const kind = h(
    'select',
    { class: 'tq-select', 'data-field': 'goal-kind' },
    (['trash', 'green'] as const).map((k) => h('option', { value: k, selected: init.goal.kind === k }, t(`teacher.goal.${k}`))),
  );
  const target = h('input', { class: 'tq-input', type: 'number', inputmode: 'numeric', min: 1, max: CLASS_GOAL_MAX, step: 1, value: init.goal.target, 'data-field': 'goal-target' });
  const pub = h('input', { type: 'checkbox', 'data-field': 'public', checked: init.public });
  const err = h('p', { class: 'tq-err', role: 'alert', hidden: true });
  const btn = h('button', { class: 'btn primary', type: 'submit', 'data-act': 'save-class' }, submitText);
  const form: HTMLFormElement = h(
    'form',
    {
      class: 'th-form',
      onsubmit: async (e: Event) => {
        e.preventDefault();
        const v: ClassFormValue = { name: name.value.normalize('NFC').trim().replace(/\s+/g, ' '), goal: { kind: kind.value === 'green' ? 'green' : 'trash', target: Number(target.value) }, public: pub.checked };
        const problems: string[] = [];
        if (v.name.length < CLASS_NAME_MIN || v.name.length > CLASS_NAME_MAX) problems.push(t('teacher.class.nameRule', { min: CLASS_NAME_MIN, max: CLASS_NAME_MAX }));
        if (!Number.isInteger(v.goal.target) || v.goal.target < 1 || v.goal.target > CLASS_GOAL_MAX) problems.push(t('teacher.class.goalRule', { max: fmt(CLASS_GOAL_MAX) }));
        err.hidden = !problems.length;
        err.textContent = problems.join(' ');
        if (problems.length) return;
        Sound.ui();
        btn.disabled = true;
        try {
          await onSubmit(v);
        } catch (ex) {
          err.textContent = errorText(ex);
          err.hidden = false;
        } finally {
          btn.disabled = false;
        }
      },
    },
    h('label', { class: 'tq-field' }, h('span', {}, t('teacher.class.name')), name, h('small', {}, t('teacher.class.nameHint', { min: CLASS_NAME_MIN, max: CLASS_NAME_MAX }))),
    h('div', { class: 'th-grid2' }, h('label', { class: 'tq-field' }, h('span', {}, t('teacher.class.goalKind')), kind), h('label', { class: 'tq-field' }, h('span', {}, t('teacher.class.goalTarget')), target)),
    h('label', { class: 'th-check' }, pub, h('span', {}, h('b', {}, t('teacher.class.public')), h('br', {}), h('small', { class: 'tq-muted' }, t('teacher.class.publicHint')))),
    err,
    h('div', { class: 'tq-row end' }, onCancel ? h('button', { class: 'btn ghost', type: 'button', onclick: onCancel }, t('teacher.common.cancel')) : null, btn),
  );
  return form;
}

export function renderClasses(hub: Hub, panel: HTMLElement): void {
  const list = h('div', { class: 'tabs th-class-list', role: 'tablist', 'aria-label': t('teacher.class.myClasses') });
  const detail = h('div', { class: 'tq-wrap' });
  let creating = !hub.classes.length;
  panel.append(card(h('h3', {}, t('teacher.class.myClasses')), list), detail);

  const redraw = () => {
    clear(list);
    for (const c of hub.classes)
      list.appendChild(
        h(
          'button',
          {
            class: `tab${!creating && c.id === hub.classId ? ' on' : ''}`,
            role: 'tab',
            'aria-selected': !creating && c.id === hub.classId ? 'true' : 'false',
            'data-class': c.id,
            onclick: () => {
              Sound.ui();
              creating = false;
              hub.selectClass(c.id);
              redraw();
            },
          },
          c.name,
        ),
      );
    list.appendChild(
      h(
        'button',
        {
          class: `tab${creating ? ' on' : ''}`,
          'data-act': 'new-class',
          onclick: () => {
            Sound.ui();
            creating = true;
            redraw();
          },
        },
        t('teacher.class.new'),
      ),
    );
    clear(detail);
    const c = hub.currentClass();
    if (creating || !c) detail.appendChild(createCard());
    else detail.append(...classDetail(c));
  };

  const createCard = () =>
    card(
      h('h3', {}, t('teacher.class.createTitle')),
      h('p', { class: 'tq-muted' }, t('teacher.class.createIntro')),
      classForm(
        { name: '', goal: { kind: 'trash', target: DEFAULT_GOAL_TARGET }, public: false },
        t('teacher.class.create'),
        async (v) => {
          const c = await hub.backend.createClass(v);
          await hub.reloadClasses();
          hub.selectClass(c.id);
          creating = false;
          hub.ctx.toast(t('teacher.class.created', { code: formatJoinCode(c.joinCode) }), 'good');
          if (panel.isConnected) redraw();
        },
        hub.classes.length
          ? () => {
              creating = false;
              redraw();
            }
          : null,
      ),
    );

  const classDetail = (c: ClassDoc): HTMLElement[] => {
    const url = joinLink(hub.base || appBaseUrl(), c.joinCode);
    const code = formatJoinCode(c.joinCode);

    // ---------- mã vào lớp ----------
    const join = card(
      h('h3', {}, t('teacher.class.joinTitle', { name: c.name })),
      h(
        'div',
        { class: 'th-join' },
        h(
          'div',
          { class: 'th-join-text' },
          h('div', { class: 'tq-muted' }, t('teacher.class.joinCode')),
          h('div', { class: 'th-code', 'data-role': 'join-code' }, code),
          h('p', {}, t('teacher.class.joinHow')),
          h(
            'div',
            { class: 'tq-row' },
            h('button', { class: 'btn gold', 'data-act': 'project', onclick: () => (Sound.ui(), projectModal(hub.ctx, t('teacher.class.projectTitle', { name: c.name }), code, url)) }, t('teacher.class.project')),
          ),
        ),
        qrImage(url, t('teacher.class.qrAlt')),
      ),
      linkBox(hub.ctx, url, t('teacher.class.joinLink')),
    );

    // ---------- mục tiêu + cài đặt ----------
    const cur = c.goal.kind === 'trash' ? c.trashTotal : c.greenPointsTotal;
    const pct = Math.min(100, Math.round((cur / Math.max(1, c.goal.target)) * 100));
    const settingsBox = h('div', {});
    const goal = card(
      h('h3', {}, t('teacher.class.goalTitle')),
      h('p', { 'data-role': 'goal' }, t('teacher.class.goalProgress', { n: fmt(cur), target: fmt(c.goal.target), unit: goalUnit(c.goal.kind), pct })),
      h('div', { class: 'th-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct }, h('span', { style: `width:${pct}%` })),
      h('p', { class: 'tq-muted' }, t(c.public ? 'teacher.class.publicOn' : 'teacher.class.publicOff'), ' ', t('teacher.class.greenTotal', { n: fmt(c.greenPointsTotal) })),
      h(
        'div',
        { class: 'tq-row' },
        h(
          'button',
          {
            class: 'btn small',
            'data-act': 'edit-class',
            onclick: () => {
              Sound.ui();
              clear(settingsBox);
              settingsBox.appendChild(
                classForm(
                  { name: c.name, goal: { ...c.goal }, public: c.public },
                  t('teacher.common.save'),
                  async (v) => {
                    await hub.backend.updateClass(c.id, v);
                    await hub.reloadClasses();
                    hub.ctx.toast(t('teacher.class.saved'), 'good');
                    if (panel.isConnected) redraw();
                  },
                  () => clear(settingsBox),
                ),
              );
            },
          },
          t('teacher.class.edit'),
        ),
      ),
      settingsBox,
    );

    // ---------- học sinh ----------
    const studentsBox = h('div', {}, h('p', { class: 'tq-muted' }, t('teacher.common.loading')));
    const studentsTitle = h('h3', {}, t('teacher.class.studentsTitle'));
    const loadStudents = () => {
      clear(studentsBox);
      studentsBox.appendChild(h('p', { class: 'tq-muted' }, t('teacher.common.loading')));
      hub.backend.listStudents(c.id).then(
        (ss) => {
          clear(studentsBox);
          studentsTitle.textContent = t('teacher.class.studentsCount', { n: ss.length });
          if (!ss.length) {
            studentsBox.appendChild(h('p', { 'data-role': 'no-students' }, t('teacher.class.noStudents')));
            return;
          }
          ss.sort((a, b) => a.nickname.localeCompare(b.nickname, 'vi', { numeric: true }));
          studentsBox.appendChild(
            table(
              [t('teacher.class.colNick'), t('teacher.class.colSpecies'), t('teacher.class.colStars'), t('teacher.class.colGreen'), t('teacher.class.colTrash'), t('teacher.class.colLast')],
              ss.map((s) => [s.nickname, s.speciesCount, s.stars, fmt(s.greenPoints), fmt(s.trash), dateText(s.lastSeen)]),
              { 'data-role': 'students' },
            ),
          );
        },
        (e) => {
          clear(studentsBox);
          studentsBox.appendChild(h('p', { class: 'tq-err', role: 'alert' }, errorText(e)));
        },
      );
    };
    const students = card(
      h('div', { class: 'tq-row between' }, studentsTitle, h('button', { class: 'btn small ghost', 'data-act': 'reload-students', onclick: () => (Sound.ui(), loadStudents()) }, t('teacher.common.reload'))),
      h('p', { class: 'tq-muted' }, t('teacher.nickname.text')),
      studentsBox,
    );
    loadStudents();

    // ---------- xóa lớp ----------
    const danger = h(
      'section',
      { class: 'glass tq-card th-danger' },
      h('h3', {}, t('teacher.class.deleteTitle')),
      h('p', {}, t('teacher.class.deleteText')),
      h(
        'button',
        {
          class: 'btn tq-danger',
          'data-act': 'delete-class',
          onclick: async () => {
            Sound.ui();
            const ok = await confirmBox(hub.ctx.root, {
              danger: true,
              title: t('teacher.class.deleteConfirmTitle', { name: c.name }),
              body: [t('teacher.class.deleteConfirmBody'), h('p', {}, h('b', {}, t('teacher.class.deleteConfirmIrreversible'))), t('teacher.class.deleteConfirmExport')],
              ok: t('teacher.class.deleteOk'),
              typeToConfirm: { label: t('teacher.class.deleteTypeCode', { code }), expect: (v) => normalizeJoinCode(v) === c.joinCode },
            });
            if (!ok) return;
            try {
              await hub.backend.deleteClass(c.id);
              await hub.reloadClasses();
              creating = !hub.classes.length;
              hub.ctx.toast(t('teacher.class.deleted', { name: c.name }), 'good');
            } catch (e) {
              hub.fail(e);
            }
            if (panel.isConnected) redraw();
          },
        },
        t('teacher.class.delete'),
      ),
    );
    return [join, goal, students, danger];
  };

  redraw();
}
