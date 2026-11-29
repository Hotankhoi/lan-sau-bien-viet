/** Tiện ích giao diện dùng chung cho trình làm bài và trang giáo viên (luồng H). */
import './quiz.css';
import { t, getLang } from '../../core/i18n';
import { localeOf } from '../../core/lang';
import type { BankQuestion } from '../../core/types';
import { h } from '../dom';

/** Nhãn câu chưa duyệt (null = đã duyệt / câu giáo viên tự soạn). */
export function reviewLabel(q: BankQuestion): HTMLElement | null {
  if (q.reviewed) return null;
  const key = q.origin === 'csv' ? 'teacher.label.unreviewedCsv' : q.origin === 'teacher' ? 'teacher.label.unreviewedTeacher' : 'teacher.label.unreviewedAuto';
  return h('span', { class: 'tq-tag warn' }, t(key));
}

/** "03:25" */
export function mmss(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Điểm kiểu Việt Nam: 7,25 */
export function fmtScore(n: number): string {
  return (Math.round(n * 100) / 100).toLocaleString(localeOf(getLang()), { maximumFractionDigits: 2 });
}

export interface ConfirmOptions {
  title: string;
  body: (string | HTMLElement)[];
  ok: string;
  cancel?: string;
  danger?: boolean;
  /** bắt gõ lại đúng chuỗi này mới bấm được nút xác nhận (ví dụ mã lớp) */
  typeToConfirm?: { label: string; expect: (v: string) => boolean };
}

/** Hộp xác nhận (Esc / bấm nền = hủy). Trả về true nếu người dùng xác nhận. */
export function confirmBox(root: HTMLElement, o: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v: boolean) => {
      if (done) return;
      done = true;
      modal.remove();
      window.removeEventListener('keydown', onKey, true);
      resolve(v);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finish(false);
      }
    };
    const okBtn = h('button', { class: `btn ${o.danger ? 'tq-danger' : 'primary'}`, 'data-act': 'confirm', onclick: () => finish(true) }, o.ok);
    let input: HTMLInputElement | null = null;
    if (o.typeToConfirm) {
      okBtn.disabled = true;
      input = h('input', {
        class: 'tq-input',
        type: 'text',
        autocomplete: 'off',
        spellcheck: 'false',
        'aria-label': o.typeToConfirm.label,
        oninput: () => (okBtn.disabled = !o.typeToConfirm!.expect(input!.value)),
        onkeydown: (e: Event) => {
          if ((e as KeyboardEvent).key === 'Enter' && !okBtn.disabled) finish(true);
        },
      });
    }
    const modal: HTMLElement = h(
      'div',
      { class: 'modal tq-modal', role: 'dialog', 'aria-modal': 'true', onclick: (e: Event) => e.target === modal && finish(false) },
      h(
        'div',
        { class: `panel glass tq-panel${o.danger ? ' tq-warn' : ''}` },
        h('h3', {}, o.title),
        ...o.body.map((b) => (typeof b === 'string' ? h('p', {}, b) : b)),
        input ? h('label', { class: 'tq-field' }, h('span', {}, o.typeToConfirm!.label), input) : null,
        h('div', { class: 'tq-row end' }, h('button', { class: 'btn ghost', 'data-act': 'cancel', onclick: () => finish(false) }, o.cancel ?? t('teacher.common.cancel')), okBtn),
      ),
    );
    window.addEventListener('keydown', onKey, true);
    root.appendChild(modal);
    (input ?? okBtn).focus();
  });
}

/** Tải một file văn bản về máy (Blob + thẻ a download, không mạng). */
export function downloadText(text: string, fileName: string, type = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: fileName, style: 'display:none' });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
