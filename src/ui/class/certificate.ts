/**
 * Chứng nhận "Nhà nghiên cứu biển nhí" (mục 6.3): tiêu chí CERT_MIN_SPECIES loài (src/core/class/certificate.ts).
 * PNG tải về (canvas) + trang in được (window.print → "Lưu thành PDF" của trình duyệt).
 * Chỉ ghi BIỆT DANH (nhập tại chỗ qua checkNickname, KHÔNG lưu lên máy chủ) + ô trống "Họ tên: ……" để tự điền sau khi in.
 * Chưa vào lớp vẫn dùng được; không cần máy chủ.
 */
import '../trust/print.css';
import { getLang, t } from '../../core/i18n';
import { checkNickname } from '../../core/filter';
import { NICKNAME_MAX } from '../../core/types';
import { certificateFileName, certificateProgress, viDate } from '../../core/class/certificate';
import { SPECIES } from '../../data/types';
import { Save } from '../../systems/Save';
import { Sound } from '../../systems/Audio';
import { totalFound } from '../../systems/Progress';
import type { UiCtx } from '../ctx';
import { h } from '../dom';
import { CARD_FONT, downloadCanvas, nickMsg, roundRect } from './common';

export function openCertificate(ctx: UiCtx, back: () => void): void {
  const p = certificateProgress(totalFound());
  const body = h('div', { class: 'prose scroll cls-body' });
  const el = h('div', { class: 'screen dim cls-screen cls-cert-screen' }, ctx.topbar(t('class.cert.title'), back), body);
  if (!p.eligible) {
    body.append(
      h(
        'section',
        { class: 'glass cls-cert-progress' },
        h('h3', {}, t('class.cert.rule', { need: p.need })),
        h('p', {}, t('class.cert.notYet', { n: p.found, need: p.need, total: SPECIES.length })),
        h('div', { class: 'bar cls-cert-bar' }, h('i', { style: `width:${Math.round((p.found / p.need) * 100)}%` })),
        h('p', { class: 'cls-muted' }, t('class.cert.keepGoing', { left: p.left })),
      ),
    );
    ctx.show('certificate', el);
    return;
  }

  const date = Date.now();
  const nickShown = h('b', { class: 'cert-nick' }, '');
  const err = h('p', { class: 'cls-error', role: 'alert' });
  const input = h('input', {
    class: 'lb-input cls-cert-nick',
    type: 'text',
    autocomplete: 'off',
    spellcheck: 'false',
    maxlength: NICKNAME_MAX * 2,
    placeholder: t('class.join.nickPlaceholder'),
    'aria-label': t('class.cert.nickLabel'),
    value: Save.data.classLink?.nickname ?? '',
    oninput: () => update(),
  });
  const valid = (): string | null => {
    const r = checkNickname(input.value);
    if (r.ok) {
      err.textContent = '';
      return r.nickname;
    }
    err.textContent = nickMsg(r.reason);
    return null;
  };
  const update = () => {
    const r = checkNickname(input.value);
    nickShown.textContent = r.ok ? r.nickname : '…………………………';
    if (r.ok) err.textContent = '';
  };

  const sheet = h(
    'div',
    { class: 'print-sheet cert-sheet' },
    h('div', { class: 'cert-brand' }, t('class.cert.brand')),
    h('div', { class: 'cert-kicker' }, t('class.cert.kicker')),
    h('h1', { class: 'cert-title' }, t('class.cert.name')),
    h('p', { class: 'cert-line' }, t('class.cert.awardedTo'), ' ', nickShown),
    h('p', { class: 'cert-line cert-blank' }, t('class.cert.fullName')),
    h('p', { class: 'cert-line' }, t('class.cert.reason', { n: p.found, total: SPECIES.length })),
    h('p', { class: 'cert-date' }, t('class.cert.date', { date: viDate(date) })),
    h('p', { class: 'cert-foot' }, t('class.cert.footnote')),
  );
  update();

  body.append(
    h(
      'section',
      { class: 'glass cls-cert-form' },
      h('h3', {}, t('class.cert.ready', { n: p.found })),
      h('div', { class: 'cls-field' }, h('label', {}, t('class.cert.nickLabel')), input),
      h('div', { class: 'lb-warn' }, t('class.cert.nickWarn')),
      err,
      h(
        'div',
        { class: 'cls-actions' },
        h(
          'button',
          {
            class: 'btn primary cls-cert-png',
            onclick: async () => {
              const nick = valid();
              if (!nick) return;
              Sound.ui();
              try {
                await downloadCanvas(drawCertificate(nick, p.found, date), certificateFileName(date, getLang()));
                ctx.toast(t('class.cert.saved'), 'good');
              } catch {
                ctx.toast(t('class.common.fileFail'), 'bad');
              }
            },
          },
          t('class.cert.png'),
        ),
        h(
          'button',
          {
            class: 'btn cls-cert-print',
            onclick: () => {
              if (!valid()) return;
              Sound.ui();
              window.print();
            },
          },
          t('class.cert.print'),
        ),
      ),
      h('p', { class: 'cls-muted cls-small' }, t('class.cert.printHint')),
    ),
    h('section', { class: 'glass cls-cert-preview' }, h('h3', {}, t('class.cert.preview')), sheet),
  );
  ctx.show('certificate', el);
}

/** Vẽ chứng nhận ra canvas (khổ ngang tỉ lệ A4). Không vẽ gì ngoài biệt danh, số loài, ngày. */
export function drawCertificate(nickname: string, found: number, date: number): HTMLCanvasElement {
  const W = 1600;
  const H = 1131;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#fdfaf1');
  bg.addColorStop(1, '#eef7f6');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#1d7f8c';
  g.lineWidth = 14;
  roundRect(g, 40, 40, W - 80, H - 80, 28);
  g.stroke();
  g.strokeStyle = '#e0a33a';
  g.lineWidth = 4;
  roundRect(g, 70, 70, W - 140, H - 140, 20);
  g.stroke();
  g.textAlign = 'center';
  g.fillStyle = '#1d7f8c';
  g.font = `800 40px ${CARD_FONT}`;
  g.fillText(t('class.cert.brand'), W / 2, 170);
  g.fillStyle = '#5a6b70';
  g.font = `600 34px ${CARD_FONT}`;
  g.fillText(t('class.cert.kicker'), W / 2, 250);
  g.fillStyle = '#0b3f57';
  g.font = `800 92px ${CARD_FONT}`;
  g.fillText(t('class.cert.name'), W / 2, 370);
  g.font = `500 42px ${CARD_FONT}`;
  g.fillStyle = '#23343a';
  g.fillText(`${t('class.cert.awardedTo')} ${nickname}`, W / 2, 500);
  g.fillText(t('class.cert.fullName'), W / 2, 590);
  g.font = `500 38px ${CARD_FONT}`;
  g.fillText(t('class.cert.reason', { n: found, total: SPECIES.length }), W / 2, 690);
  g.fillStyle = '#5a6b70';
  g.font = `500 34px ${CARD_FONT}`;
  g.fillText(t('class.cert.date', { date: viDate(date) }), W / 2, 800);
  g.font = `italic 400 28px ${CARD_FONT}`;
  g.fillText(t('class.cert.footnote'), W / 2, 1000);
  return c;
}
