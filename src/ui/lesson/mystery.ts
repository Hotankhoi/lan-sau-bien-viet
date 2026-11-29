/**
 * Loài bí ẩn sau tiết học (mục 6.4 – HS5 nối lớp học với ở nhà) – LUỒNG I.
 * Hoàn thành nhiệm vụ tiết học → mở khóa MỘT loài CÓ SẴN trong species.json mà học sinh chưa ghi nhận
 * (src/core/mystery.ts: pickMystery + unlockMystery), chỉ trong vùng/tầng học sinh vào được ở chế độ thường.
 * Màn tổng kết chỉ báo vùng + tầng nơi loài sống – KHÔNG lộ tên/ảnh. Loài xuất hiện khi chơi thường (luồng F).
 */
import { SPECIES, SPECIES_BY_ID } from '../../data/types';
import { pickMystery, unlockMystery, type MysteryCandidate } from '../../core/mystery';
import type { LessonTask } from '../../core/types';
import { t } from '../../core/i18n';
import { Save } from '../../systems/Save';
import { tierLock } from '../../systems/Progress';
import { h } from '../dom';
import { regionName, tierName } from './common';

const CANDIDATES: MysteryCandidate[] = SPECIES.map((s) => ({ id: s.id, region: s.region, tier: s.tier, rarity: s.rarity }));

/** Chọn + lưu loài bí ẩn cho nhiệm vụ vừa hoàn thành. Trả id loài, hoặc null nếu không còn loài phù hợp / đã đủ loài đang chờ. */
export function unlockLessonMystery(task: Pick<LessonTask, 'id' | 'region'>, rand: () => number = Math.random): string | null {
  const id = pickMystery(task.region, CANDIDATES, (sid) => Save.discovered(sid), Save.data.mystery, (r, tier) => !tierLock(r, tier), rand);
  if (!id) return null;
  Save.update((d) => {
    d.mystery = unlockMystery(d.mystery, id, task.id, Date.now());
  });
  return id;
}

/** Hộp thông báo trên màn tổng kết tiết học: gợi ý vùng/tầng, không lộ tên. */
export function mysteryNote(speciesId: string): HTMLElement | null {
  const sp = SPECIES_BY_ID.get(speciesId);
  if (!sp) return null;
  return h(
    'div',
    { class: 'science lesson-mystery', role: 'status' },
    h('b', {}, t('lesson.mystery.unlocked')),
    ' ',
    t('lesson.mystery.hint', { region: regionName(sp.region), tier: tierName(sp.tier) }),
  );
}
