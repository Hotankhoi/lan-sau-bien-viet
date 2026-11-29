/** Tiện ích dùng chung của trang giáo viên (luồng H): trạng thái trang, chữ hiển thị, bảng, mã QR, sao chép. */
import { t, getLang } from '../../core/i18n';
import { localeOf } from '../../core/lang';
import type { BankQuestion, QuestionLevel, QuestionType } from '../../core/types';
import { shownAnswers } from '../../core/quiz/overlay';
import { REGION_BY_ID, SPECIES_BY_ID, TIER_INFO, type RegionId, type Tier } from '../../data/types';
import { backendErrorKey } from '../../services/errors';
import type { AuthUser, ClassBackend, ClassDoc } from '../../services/types';
import { Sound } from '../../systems/Audio';
import type { UiCtx } from '../ctx';
import { h } from '../dom';
import { qrDataUrl } from '../lesson/qr';
import { LETTERS, TF_LETTERS } from '../quiz/player';
import { reviewLabel } from '../quiz/ui';

export type TabId = 'classes' | 'quiz' | 'results' | 'tools';

/** Trạng thái dùng chung giữa các thẻ của trang giáo viên. */
export interface Hub {
  ctx: UiCtx;
  backend: ClassBackend;
  user: AuthUser;
  /** địa chỉ gốc của game (link vào lớp, bài về nhà) */
  base: string;
  classes: ClassDoc[];
  classId: string | null;
  /** đề muốn mở sẵn ở thẻ Kết quả */
  resultsQuizId: string | null;
  currentClass(): ClassDoc | null;
  selectClass(id: string | null): void;
  reloadClasses(): Promise<void>;
  go(tab: TabId): void;
  /** mở lại trang giáo viên ở thẻ `tab` (sau khi "Làm thử" một đề) */
  reopen(tab: TabId): void;
  /** báo lỗi backend bằng câu thân thiện */
  fail(e: unknown): void;
}

export const regionName = (r: RegionId): string => REGION_BY_ID.get(r)?.name ?? r;
export const tierName = (x: Tier): string => TIER_INFO[x]?.name ?? String(x);
export const speciesName = (id: string): string => SPECIES_BY_ID.get(id)?.nameVi ?? id;
export const levelName = (l: QuestionLevel): string => t(`teacher.level.${l}`);
export const typeName = (x: QuestionType): string => t(`teacher.type.${x}`);

export function dateText(ms: number): string {
  const d = new Date(ms);
  if (!Number.isFinite(d.getTime())) return '';
  return d.toLocaleString(localeOf(getLang()), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function errorText(e: unknown): string {
  return t(backendErrorKey(e));
}

/** Bảng có cuộn ngang riêng (trang không bị cuộn ngang trên điện thoại). */
export function table(headers: string[], rows: (string | number | Node | null)[][], attrs: Record<string, string> = {}): HTMLElement {
  return h(
    'div',
    { class: 'th-table-wrap' },
    h(
      'table',
      { class: 'th-table', ...attrs },
      h(
        'thead',
        {},
        h(
          'tr',
          {},
          headers.map((x) => h('th', { scope: 'col' }, x)),
        ),
      ),
      h(
        'tbody',
        {},
        rows.map((r) =>
          h(
            'tr',
            {},
            r.map((c) => h('td', {}, c === null ? '' : typeof c === 'number' ? String(c) : c)),
          ),
        ),
      ),
    ),
  );
}

/** Ảnh mã QR (tạo ngay trên máy, không gửi link đi đâu). */
export function qrImage(text: string, alt: string, size = 260): HTMLImageElement {
  const img = h('img', { class: 'th-qr', alt, width: size, height: size, 'data-qr': text });
  qrDataUrl(text, 720).then(
    (u) => (img.src = u),
    () => img.replaceWith(h('p', { class: 'tq-muted' }, t('teacher.common.qrFail'))),
  );
  return img;
}

/** Ô link chỉ đọc + nút Sao chép. */
export function linkBox(ctx: UiCtx, url: string, label: string): HTMLElement {
  const input = h('input', { class: 'tq-input th-link', type: 'text', readonly: true, value: url, 'aria-label': label, onfocus: () => input.select() });
  const copy = async () => {
    Sound.ui();
    try {
      await navigator.clipboard.writeText(url);
      ctx.toast(t('teacher.common.copied'), 'good');
      return;
    } catch {
      /* thử cách cũ */
    }
    input.focus();
    input.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ctx.toast(ok ? t('teacher.common.copied') : t('teacher.common.copyFail'), ok ? 'good' : 'info');
  };
  return h(
    'div',
    { class: 'tq-row th-linkbox' },
    h('label', { class: 'tq-field tq-grow' }, h('span', {}, label), input),
    h('button', { class: 'btn small', 'data-act': 'copy', onclick: () => void copy() }, t('teacher.common.copy')),
  );
}

/** Phóng to mã + QR để chiếu lên bảng. */
export function projectModal(ctx: UiCtx, title: string, big: string, url: string): void {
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
  const modal: HTMLElement = h(
    'div',
    { class: 'modal th-project', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, onclick: (e: Event) => e.target === modal && close() },
    h(
      'div',
      { class: 'panel glass' },
      h('h3', {}, title),
      h('div', { class: 'th-code big' }, big),
      qrImage(url, title, 420),
      h('p', { class: 'tq-muted th-url' }, url),
      h('div', { class: 'tq-row end' }, h('button', { class: 'btn primary', 'data-act': 'close', onclick: close }, t('teacher.common.close'))),
    ),
  );
  window.addEventListener('keydown', onKey, true);
  ctx.root.appendChild(modal);
}

/** Một câu hỏi để giáo viên xem (đáp án đúng được đánh dấu). */
export function questionView(q: BankQuestion, n: number | null, ...actions: (HTMLElement | null)[]): HTMLElement {
  let detail: HTMLElement;
  if (q.type === 'mcq4')
    detail = h(
      'ol',
      { class: 'th-opts', type: 'A' },
      q.options.map((o, i) => h('li', { class: i === q.answer ? 'right' : '' }, `${LETTERS[i]}. ${o}${i === q.answer ? ' ✓' : ''}`)),
    );
  else if (q.type === 'true_false_4') {
    const a = q.answer as boolean[];
    detail = h(
      'ul',
      { class: 'th-opts' },
      q.options.map((o, i) => h('li', {}, `${TF_LETTERS[i]}) ${o} — `, h('b', {}, a[i] ? t('teacher.play.true') : t('teacher.play.false')))),
    );
  } else detail = h('p', { class: 'th-short' }, h('b', {}, t('teacher.play.rightAnswer')), ` ${shownAnswers(q).join(' | ')}`);
  return h(
    'div',
    { class: 'th-q', 'data-qid': q.id },
    h(
      'div',
      { class: 'tq-row' },
      n === null ? null : h('b', {}, t('teacher.play.qNum', { n })),
      h('span', { class: 'tq-tag' }, typeName(q.type)),
      h('span', { class: 'tq-tag' }, levelName(q.level)),
      q.speciesId ? h('span', { class: 'tq-tag' }, speciesName(q.speciesId)) : null,
      reviewLabel(q),
    ),
    h('div', { class: 'th-stem' }, q.stem),
    detail,
    q.explanation ? h('div', { class: 'tq-muted' }, `💡 ${q.explanation}`) : null,
    actions.some(Boolean) ? h('div', { class: 'tq-row end' }, ...actions) : null,
  );
}

/** Ô chọn lớp (dùng ở thẻ Tạo đề và Kết quả). */
export function classPicker(hub: Hub, onChange: () => void): HTMLElement {
  const sel = h(
    'select',
    {
      class: 'tq-select',
      'aria-label': t('teacher.common.class'),
      'data-role': 'class-picker',
      onchange: () => {
        hub.selectClass(sel.value || null);
        onChange();
      },
    },
    hub.classes.map((c) => h('option', { value: c.id, selected: c.id === hub.classId }, c.name)),
  );
  return h('label', { class: 'tq-field th-picker' }, h('span', {}, t('teacher.common.class')), sel);
}

/** Thẻ khi chưa có lớp nào. */
export function noClassCard(hub: Hub): HTMLElement {
  return h('div', { class: 'glass tq-card' }, h('p', {}, t('teacher.common.noClass')), h('button', { class: 'btn primary', onclick: () => hub.go('classes') }, t('teacher.common.toClasses')));
}

export const card = (...children: (Node | string | null | false | undefined)[]): HTMLElement => h('section', { class: 'glass tq-card' }, ...children);
