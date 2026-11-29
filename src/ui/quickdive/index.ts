/**
 * LẶN NHANH (mục 6.1) – LUỒNG F sở hữu thư mục src/ui/quickdive/.
 * Tầng đã khám phá (Save.data.stats.visitedTiers + tầng có loài đã ghi nhận) có nút đi thẳng tới đó, không qua bản đồ.
 * App.ts đặt phần tử này dưới menu màn tiêu đề. Gọn (một hàng), null khi chưa khám phá tầng nào.
 * Tôn trọng khóa hiện tại: tầng đang bị khóa (regionLock / tierLock) không hiện nút.
 */
import './quickdive.css';
import type { UiCtx } from '../ctx';
import { REGION_BY_ID, REGIONS, SPECIES_BY_ID, TIER_INFO, type RegionId, type Tier } from '../../data/types';
import { Save } from '../../systems/Save';
import { Sound } from '../../systems/Audio';
import { regionLock, tierLock } from '../../systems/Progress';
import { exploredTiers, tierKey, type TierRef } from '../../core/dive/explored';
import { t } from '../../core/i18n';
import { h } from '../dom';
import { maybeOnboarding } from '../onboarding';

/** Các tầng có nút Lặn nhanh: đã khám phá và hiện KHÔNG bị khóa. */
export function quickDiveTargets(): TierRef[] {
  const discovered = Object.keys(Save.data.species)
    .map((id) => SPECIES_BY_ID.get(id))
    .filter((s): s is NonNullable<typeof s> => !!s);
  return exploredTiers(Save.data.stats.visitedTiers, discovered, REGIONS).filter((x) => !regionLock(x.region) && !tierLock(x.region, x.tier));
}

export function quickDiveMenu(ctx: UiCtx): HTMLElement | null {
  let list: TierRef[];
  try {
    list = quickDiveTargets();
  } catch {
    return null; // khối phụ không được làm hỏng màn tiêu đề
  }
  if (!list.length) return null;
  const groups: { region: RegionId; tiers: Tier[] }[] = [];
  for (const x of list) {
    const g = groups.find((q) => q.region === x.region);
    if (g) g.tiers.push(x.tier);
    else groups.push({ region: x.region, tiers: [x.tier] });
  }
  const go = (region: RegionId, tier: Tier) => {
    Sound.unlock();
    Sound.ui();
    maybeOnboarding(ctx).then(() => ctx.dive(region, tier));
  };
  return h(
    'nav',
    { class: 'quickdive', 'aria-label': t('controls.quickdive.hint') },
    h('span', { class: 'qd-title', title: t('controls.quickdive.hint') }, t('controls.quickdive.title')),
    h(
      'div',
      { class: 'qd-list' },
      groups.map((g) => {
        const r = REGION_BY_ID.get(g.region)!;
        return h(
          'span',
          { class: 'qd-group' },
          h('span', { class: 'qd-reg' }, r.short),
          g.tiers.map((tier) =>
            h(
              'button',
              {
                class: 'btn qd-tier',
                'data-qd': tierKey(g.region, tier),
                title: `${r.name} · ${TIER_INFO[tier].name}`,
                'aria-label': t('controls.quickdive.aria', { region: r.name, tier: TIER_INFO[tier].name }),
                onclick: () => go(g.region, tier),
              },
              t('controls.quickdive.tier', { n: tier }),
            ),
          ),
        );
      }),
    ),
  );
}
