/**
 * Mảng "Mục tiêu dài hạn" (mục 5.1, 5.3) – LUỒNG A sở hữu thư mục src/ui/progress/.
 * Nhiệm vụ hằng ngày, chuỗi ngày chơi, huy hiệu, cửa hàng Điểm Xanh, "Rạn san hô của tôi", sao lưu/khôi phục.
 * App.ts gọi các hàm dưới đây; chữ ký giữ nguyên.
 */
import './progress.css';
import type { UiCtx } from '../ctx';
import type { DiveSummaryLite } from '../../core/types';
import { t } from '../../core/i18n';
import { BADGES, missionTitle } from './data';
import { awardBadges, processDive, syncDaily } from './state';
import { openGoals as openGoalsScreen } from './goals';
import { openBackup as openBackupScreen } from './backup';
import { buildTitlePanel } from './titlePanel';

/** Màn "Mục tiêu" (tab: nhiệm vụ hôm nay, huy hiệu, cửa hàng Xanh, rạn san hô của tôi). */
export function openGoals(ctx: UiCtx, tab?: 'missions' | 'badges' | 'shop' | 'reef'): void {
  openGoalsScreen(ctx, tab);
}

/** Màn "Sao lưu / Khôi phục tiến trình". */
export function openBackup(ctx: UiCtx): void {
  openBackupScreen(ctx);
}

/** Khối nhỏ trên màn tiêu đề: 3 nhiệm vụ hôm nay + chuỗi ngày. null = không hiện. */
export function titlePanel(ctx: UiCtx): HTMLElement | null {
  try {
    return buildTitlePanel(() => openGoals(ctx));
  } catch {
    // không để lỗi của khối phụ làm hỏng màn tiêu đề
    return null;
  }
}

/** Gọi một lần khi mở game: sinh nhiệm vụ hôm nay nếu cần, trao huy hiệu người chơi cũ đã đủ điều kiện. */
export function onAppStart(ctx: UiCtx): void {
  try {
    syncDaily();
    const fresh = awardBadges();
    if (fresh.length) setTimeout(() => ctx.toast(t('progress.badges.startNew', { n: fresh.length }), 'ach'), 1800);
  } catch {
    /* bỏ qua – không chặn khởi động game */
  }
}

/** Gọi sau mỗi lượt lặn (trước khi hiện màn tổng kết): cộng nhiệm vụ, chuỗi ngày, huy hiệu. */
export function onDiveEnd(ctx: UiCtx, dive: DiveSummaryLite): void {
  let out: ReturnType<typeof processDive>;
  try {
    out = processDive(dive);
  } catch {
    return;
  }
  for (const r of out.rewards) ctx.toast(t('progress.missions.toastDone', { title: missionTitle(r.id) ?? r.id, n: r.reward }), 'good');
  if (out.badges.length > 2) ctx.toast(t('progress.badges.startNew', { n: out.badges.length }), 'ach');
  else
    for (const id of out.badges) {
      const b = BADGES.find((x) => x.id === id);
      if (b) ctx.toast(t('progress.badges.toastNew', { icon: b.icon, name: t(b.nameKey) }), 'ach');
    }
}
