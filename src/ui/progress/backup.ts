/**
 * Màn "💾 Sao lưu / Khôi phục tiến trình" (mục 5.1).
 * - Mã ngắn (bỏ ảnh chụp) hiện trong ô chữ để sao chép; file .txt giữ cả ảnh.
 * - Khôi phục: dán mã hoặc chọn file → kiểm tra → tóm tắt → xác nhận 2 bước → Save.replace.
 *   Mã sai/hỏng → báo lỗi dễ hiểu, KHÔNG ghi đè gì.
 * Không gửi dữ liệu đi đâu: mọi thứ chạy trên máy.
 */
import { Save } from '../../systems/Save';
import { Sound } from '../../systems/Audio';
import { getLang, t } from '../../core/i18n';
import { backupFileName, decodeBackup, encodeBackup, summarize } from '../../core/backup';
import type { BackupError, SaveData } from '../../core/types';
import type { UiCtx } from '../ctx';
import { h, clear, fmt } from '../dom';

/** File sao lưu lớn hơn mức này chắc chắn không phải mã của game (đủ 46 ảnh ~ 1–2 MB). */
const MAX_FILE_BYTES = 20 * 1024 * 1024;

const errorText = (e: BackupError): string =>
  ({
    empty: t('progress.backup.err.empty'),
    format: t('progress.backup.err.format'),
    checksum: t('progress.backup.err.checksum'),
    version_newer: t('progress.backup.err.version_newer'),
    decode: t('progress.backup.err.decode'),
  })[e];

/** Ô chữ: chặn phím tắt của game (Space/mũi tên/Tab/J…) khi đang gõ trong ô. */
function textArea(attrs: Record<string, string | boolean>): HTMLTextAreaElement {
  const el = h('textarea', { class: 'pg-code', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', ...attrs });
  el.addEventListener('keydown', (e) => e.stopPropagation());
  el.addEventListener('keyup', (e) => e.stopPropagation());
  return el;
}

async function copyText(text: string, area: HTMLTextAreaElement): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* dùng cách dự phòng */
  }
  try {
    area.focus();
    area.select();
    area.setSelectionRange(0, area.value.length);
    return document.execCommand('copy');
  } catch {
    return false;
  }
}

function downloadText(text: string, name: string): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name, style: 'display:none' });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function openBackup(ctx: UiCtx): void {
  // ---------- Sao lưu ----------
  const exportOut = h('div', { class: 'pg-export-out' });
  const makeCode = () => {
    const code = encodeBackup(Save.data, { stripPhotos: true });
    clear(exportOut);
    const area = textArea({ readonly: true, rows: '4', 'aria-label': t('progress.backup.codeLabel'), 'data-testid': 'backup-code' });
    area.value = code;
    area.addEventListener('focus', () => area.select());
    exportOut.append(
      h('label', { class: 'pg-label' }, t('progress.backup.codeLabel')),
      area,
      h('div', { class: 'pg-muted pg-small' }, t('progress.backup.codeInfo', { n: fmt(code.length) })),
      h(
        'div',
        { class: 'pg-actions' },
        h(
          'button',
          {
            class: 'btn',
            onclick: async () => {
              Sound.ui();
              const ok = await copyText(code, area);
              ctx.toast(ok ? t('progress.backup.copied') : t('progress.backup.copyFail'), ok ? 'good' : 'info');
            },
          },
          t('progress.backup.copy'),
        ),
        h(
          'button',
          {
            class: 'btn',
            onclick: () => {
              Sound.ui();
              const name = backupFileName(new Date(), getLang());
              downloadText(encodeBackup(Save.data) + '\n', name);
              ctx.toast(t('progress.backup.downloaded', { name }), 'good');
            },
          },
          t('progress.backup.download'),
        ),
      ),
    );
  };

  // ---------- Khôi phục ----------
  const input = textArea({ rows: '4', placeholder: t('progress.backup.placeholder'), 'aria-label': t('progress.backup.pasteLabel'), 'data-testid': 'restore-input' });
  const result = h('div', { class: 'pg-restore-out', 'aria-live': 'polite' });
  const fileInput = h('input', { type: 'file', accept: '.txt,text/plain', class: 'pg-file', 'aria-hidden': 'true', tabindex: '-1' });

  const showError = (e: BackupError) => {
    clear(result);
    result.append(h('div', { class: 'box-warn pg-error', role: 'alert', 'data-error': e }, h('b', {}, errorText(e)), h('div', {}, t('progress.backup.errNote'))));
  };

  const showValid = (data: SaveData) => {
    clear(result);
    const s = summarize(data);
    const cur = summarize(Save.data);
    const confirmBox = h('div', { class: 'pg-confirm' });
    const askConfirm = () => {
      Sound.ui();
      clear(confirmBox);
      confirmBox.append(
        h(
          'div',
          { class: 'box-warn', role: 'alertdialog', 'aria-label': t('progress.backup.confirmTitle') },
          h('b', { class: 'pg-confirm-title' }, t('progress.backup.confirmTitle')),
          h('div', {}, t('progress.backup.confirmWarn')),
          h(
            'div',
            { class: 'pg-actions' },
            h(
              'button',
              {
                class: 'btn gold',
                'data-testid': 'restore-confirm',
                onclick: () => {
                  Save.replace(data);
                  Sound.discover(false);
                  ctx.toast(t('progress.backup.restored'), 'good');
                  if (!Save.available) ctx.toast(t('progress.backup.storageBlocked'), 'info');
                  ctx.title();
                },
              },
              t('progress.backup.confirmYes'),
            ),
            h('button', { class: 'btn', onclick: () => (Sound.ui(), clear(confirmBox), confirmBox.append(restoreBtn)) }, t('progress.backup.cancel')),
          ),
        ),
      );
    };
    const restoreBtn = h('button', { class: 'btn primary', 'data-testid': 'restore-start', onclick: askConfirm }, t('progress.backup.restore'));
    confirmBox.append(restoreBtn);
    result.append(
      h(
        'div',
        { class: 'science pg-valid', 'data-testid': 'restore-summary' },
        h('b', {}, t('progress.backup.valid')),
        h(
          'ul',
          {},
          h('li', {}, t('progress.backup.sum.species', { n: s.species })),
          h('li', {}, t('progress.backup.sum.photos', { n: s.photos })),
          h('li', {}, t('progress.backup.sum.green', { n: fmt(s.green), total: fmt(s.greenTotal) })),
          h('li', {}, t('progress.backup.sum.research', { n: fmt(s.research) })),
          h('li', {}, t('progress.backup.sum.dives', { n: s.dives })),
          h('li', {}, t('progress.backup.sum.badges', { n: s.badges })),
        ),
      ),
      h('div', { class: 'pg-muted pg-small' }, t('progress.backup.current', { species: cur.species, green: fmt(cur.green), dives: cur.dives })),
      confirmBox,
    );
  };

  const check = (code: string) => {
    const r = decodeBackup(code);
    if (r.ok) showValid(r.data);
    else showError(r.error);
  };

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    try {
      if (file.size > MAX_FILE_BYTES) throw new Error('too big');
      const text = await file.text();
      // mã trong file có thể rất dài (giữ cả ảnh) → không đổ vào ô dán, kiểm tra thẳng
      input.value = '';
      check(text);
    } catch {
      clear(result);
      result.append(h('div', { class: 'box-warn pg-error', role: 'alert' }, h('b', {}, t('progress.backup.fileFail')), h('div', {}, t('progress.backup.errNote'))));
    }
  });

  const el = h(
    'div',
    { class: 'screen dim pg-screen' },
    ctx.topbar(t('progress.backup.title'), () => ctx.settings()),
    h(
      'div',
      { class: 'pg-body scroll' },
      h('section', { class: 'glass pg-sec' }, h('p', { class: 'pg-privacy' }, t('progress.backup.privacy')), h('p', { class: 'pg-muted' }, t('progress.backup.why'))),
      h(
        'section',
        { class: 'glass pg-sec' },
        h('h3', {}, t('progress.backup.exportHeading')),
        h('div', { class: 'pg-actions' }, h('button', { class: 'btn primary', 'data-testid': 'backup-create', onclick: () => (Sound.ui(), makeCode()) }, t('progress.backup.create'))),
        exportOut,
      ),
      h(
        'section',
        { class: 'glass pg-sec' },
        h('h3', {}, t('progress.backup.importHeading')),
        h('p', { class: 'pg-muted' }, t('progress.backup.importHint')),
        h('label', { class: 'pg-label' }, t('progress.backup.pasteLabel')),
        input,
        h(
          'div',
          { class: 'pg-actions' },
          h('button', { class: 'btn primary', 'data-testid': 'restore-check', onclick: () => (Sound.ui(), check(input.value)) }, t('progress.backup.check')),
          h('button', { class: 'btn', onclick: () => (Sound.ui(), fileInput.click()) }, t('progress.backup.chooseFile')),
          fileInput,
        ),
        result,
      ),
    ),
  );
  ctx.show('backup', el);
}
