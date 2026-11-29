/** Luật mở khóa vùng/tầng (MASTER_PROMPT mục 6.2) – đọc từ theme.json (regions[].unlock, tiers.<n>.unlock). */
import { SPECIES, type RegionId, type Tier } from '../data/types';
import { Save } from './Save';
import { t } from '../core/i18n';
import { unlockGap, type UnlockGap } from '../core/theme';
import { THEME_DEFAULT_REGION, regionUnlock, tierUnlock } from '../theme';

/** "Cần A" / "Cần A và B" / "Cần A + B" (chữ: gear.lock.*) */
function needText(need: string[], joiner: 'needAnd' | 'needPlus'): string | null {
  if (!need.length) return null;
  return need.length === 1 ? t('gear.lock.needOne', { a: need[0] }) : t(`gear.lock.${joiner}`, { a: need[0], b: need.slice(1).join(', ') });
}

export function totalFound(): number {
  return SPECIES.filter((s) => Save.discovered(s.id)).length;
}

export function regionFound(r: RegionId): { found: number; total: number } {
  const list = SPECIES.filter((s) => s.region === r);
  return { found: list.filter((s) => Save.discovered(s.id)).length, total: list.length };
}

/** Chữ cho phần còn thiếu: chỉ thiếu loài → "Ghi nhận N loài để mở (n/N)"; còn lại → "Cần A và B" / "Cần A + B". */
function gapText(g: UnlockGap, joiner: 'needAnd' | 'needPlus'): string | null {
  if (g.species && !g.upgrades.length) return t('gear.lock.species', { n: g.species.have, need: g.species.need });
  const need: string[] = [];
  if (g.species) need.push(t('gear.lock.speciesPart', { n: g.species.have, need: g.species.need }));
  for (const u of g.upgrades) need.push(u.need > 1 ? t('gear.lock.level', { name: t(`gear.${u.id}.name`), lv: u.need }) : t(`gear.${u.id}.name`));
  return needText(need, joiner);
}

/** null = đã mở; chuỗi = lý do còn khóa. Vùng mặc định của chủ đề luôn mở. */
export function regionLock(r: RegionId): string | null {
  if (r === THEME_DEFAULT_REGION) return null;
  const g = unlockGap(regionUnlock(r), totalFound(), (id) => Save.level(id));
  return g ? gapText(g, 'needAnd') : null;
}

export function tierLock(r: RegionId, tier: Tier): string | null {
  const rl = regionLock(r);
  if (rl) return rl;
  const g = unlockGap(tierUnlock(tier), totalFound(), (id) => Save.level(id));
  return g ? gapText(g, 'needPlus') : null;
}
