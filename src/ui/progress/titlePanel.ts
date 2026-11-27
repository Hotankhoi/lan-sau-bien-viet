/**
 * Khối nhỏ trên màn tiêu đề: 3 nhiệm vụ hôm nay (dạng ngắn) + 🔥 chuỗi ngày. Bấm → màn Mục tiêu.
 * Màn rộng (≥ 1000 px): thẻ nổi góc phải trên, không chiếm chỗ trong cột menu.
 * Màn hẹp: một hàng gọn (biểu tượng + tiến độ) nằm dưới menu.
 */
import { Save } from '../../systems/Save';
import { Sound } from '../../systems/Audio';
import { t } from '../../core/i18n';
import { dayKey } from '../../core/date';
import { currentStreak } from '../../core/streak';
import { missionDef } from '../../core/missions';
import { h } from '../dom';
import { GOAL_ICON, MISSIONS, missionTitle } from './data';
import { syncDaily } from './state';

export function buildTitlePanel(open: () => void): HTMLElement | null {
  const daily = syncDaily();
  if (!daily.missions.length) return null;
  const streak = currentStreak(Save.data.streak, dayKey());
  const done = daily.missions.filter((m) => m.done).length;
  const total = daily.missions.length;
  const chips = daily.missions.map((m) => {
    const def = missionDef(MISSIONS, m.id);
    const need = Math.max(1, def?.goal.count ?? 1);
    const title = missionTitle(m.id) ?? m.id;
    return h(
      'span',
      { class: `pg-chip${m.done ? ' done' : ''}`, title },
      h('span', { class: 'pg-chip-ic', 'aria-hidden': 'true' }, m.done ? '✓' : def ? GOAL_ICON[def.goal.kind] : '•'),
      h('span', { class: 'pg-chip-t' }, title),
      h('span', { class: 'pg-chip-n' }, `${Math.min(m.progress, need)}/${need}`),
    );
  });
  return h(
    'button',
    {
      class: 'pg-panel glass',
      'data-testid': 'title-goals',
      'aria-label': `${t('progress.panel.open')}: ${t('progress.panel.done', { n: done, total })}, ${t('progress.panel.streakTitle', { n: streak })}`,
      onclick: () => (Sound.unlock(), Sound.ui(), open()),
    },
    h(
      'span',
      { class: 'pg-panel-head' },
      h('span', { class: 'pg-panel-ic', 'aria-hidden': 'true' }, '🎯'),
      h('b', { class: 'pg-panel-title' }, t('progress.panel.heading')),
      h('span', { class: 'pg-panel-done' }, t('progress.panel.done', { n: done, total })),
      h('span', { class: `pg-panel-streak${streak > 0 ? ' on' : ''}`, title: t('progress.panel.streakTitle', { n: streak }) }, t('progress.panel.streak', { n: streak })),
    ),
    h('span', { class: 'pg-chips' }, chips),
  );
}
