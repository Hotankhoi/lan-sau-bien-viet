/**
 * Màn "Xuất dữ liệu thử nghiệm" (mục 5.8 – TR2), chỉ có nút khi ?research=1.
 * Dữ liệu chỉ nằm trên máy, ẩn danh; file CSV được tạo ngay trong trình duyệt, KHÔNG gửi đi đâu.
 */
import bankJson from '../../data/prepost-questions.json';
import { SPECIES } from '../../data/types';
import { dayKey } from '../../core/date';
import { toCsv } from '../../core/csv';
import { metricsCsvRows, summarizeMetrics } from '../../core/metrics';
import { t } from '../../core/i18n';
import type { Question, TestScore } from '../../core/types';
import { Save } from '../../systems/Save';
import { TEST_MODE } from '../../systems/testFlag';
import type { UiCtx } from '../ctx';
import { h } from '../dom';

const BANK = bankJson as Question[];

export function researchFileName(d = new Date()): string {
  return `lan-sau-thu-nghiem-${dayKey(d)}.csv`;
}

const minSec = (sec: number) => t('pages.research.minSec', { m: Math.floor(sec / 60), s: sec % 60 });
const testText = (s: TestScore | null) => (s ? t('pages.research.score', { score: s.score, total: s.total }) : t('pages.research.notDone'));
const dayText = (iso: string) => (iso ? iso.split('-').reverse().join('/') : t('pages.research.none'));

/** Tạo file CSV trong trình duyệt và tải xuống (Blob, không mạng). */
function downloadCsv(ctx: UiCtx): void {
  const file = researchFileName();
  try {
    const csv = toCsv(metricsCsvRows(Save.data, SPECIES.length, BANK));
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: file, style: 'display:none' });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    ctx.toast(t('pages.research.downloaded', { file }), 'good');
  } catch {
    ctx.toast(t('pages.research.downloadFail'), 'bad');
  }
}

function testLink(mode: 'pretest' | 'posttest'): HTMLElement {
  const url = `${window.location.origin}${window.location.pathname}?mode=${mode}`;
  return h('a', { href: url, class: 'pg-link' }, url);
}

export function openResearch(ctx: UiCtx): void {
  const s = summarizeMetrics(Save.data, SPECIES.length);
  const stat = (k: string, v: string | number, id: string) => h('div', { class: 'stat', 'data-stat': id }, h('div', { class: 'v' }, String(v)), h('div', { class: 'k' }, k));
  const el = h(
    'div',
    { class: 'screen dim pg-screen pg-research' },
    ctx.topbar(t('pages.research.title'), () => ctx.title()),
    h(
      'div',
      { class: 'prose scroll pg-body' },
      h(
        'section',
        { class: 'glass' },
        h('h3', {}, t('pages.research.privacyTitle')),
        h('ul', {}, h('li', {}, t('pages.research.privacy1')), h('li', {}, t('pages.research.privacy2')), h('li', {}, t('pages.research.privacy3')), h('li', {}, t('pages.research.privacy4'))),
      ),
      TEST_MODE ? h('div', { class: 'box-warn' }, t('pages.research.testMode')) : null,
      h(
        'section',
        { class: 'glass' },
        h('h3', {}, t('pages.research.previewTitle')),
        h(
          'div',
          { class: 'pg-stats' },
          stat(t('pages.research.firstDay'), dayText(s.firstDay), 'firstDay'),
          stat(t('pages.research.playDays'), s.playDays, 'playDays'),
          stat(t('pages.research.dives'), s.dives, 'dives'),
          stat(t('pages.research.avgDive'), s.loggedDives ? minSec(s.avgSeconds) : t('pages.research.none'), 'avgDive'),
          stat(t('pages.research.species'), `${s.speciesFound}/${s.totalSpecies}`, 'species'),
          stat(t('pages.research.stars'), s.totalStars, 'stars'),
          stat(t('pages.research.readMore'), s.readMoreTotal, 'readMore'),
          stat(t('pages.research.pretest'), testText(s.pre), 'pretest'),
          stat(t('pages.research.posttest'), testText(s.post), 'posttest'),
        ),
        h(
          'div',
          { class: 'pg-actions' },
          h('button', { class: 'btn primary pg-download', onclick: () => downloadCsv(ctx) }, t('pages.research.download')),
          h('span', { class: 'pg-muted' }, t('pages.research.fileHint', { file: researchFileName() })),
        ),
      ),
      h(
        'section',
        { class: 'glass' },
        h('h3', {}, t('pages.research.linksTitle')),
        h('p', {}, t('pages.research.linksText')),
        h('p', {}, t('pages.research.linkPre'), ' ', testLink('pretest')),
        h('p', {}, t('pages.research.linkPost'), ' ', testLink('posttest')),
      ),
      h('section', { class: 'glass' }, h('h3', {}, t('pages.research.excelTitle')), h('ul', {}, h('li', {}, t('pages.research.excel1')), h('li', {}, t('pages.research.excel2')), h('li', {}, t('pages.research.excel3')))),
    ),
  );
  ctx.show('research', el);
}
