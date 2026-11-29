/**
 * Cơ chế đồng hồ dùng chung cho các phiên lặn có giờ: tiết học (session.ts) và bài về nhà 10 phút
 * (src/ui/class/homework.ts). Tách từ session.ts của giai đoạn 1, giữ nguyên hành vi:
 *  - Ticker: gọi hàm mỗi TICK_MS và mỗi khi thẻ trình duyệt hiện lại (đồng hồ theo thời gian thật – Date.now,
 *    tạm dừng game hay mở Sổ tay không dừng đồng hồ).
 *  - TimedSurface: hết giờ giữa lượt lặn → buộc nổi lên ('force:surface' kèm 'timeout'); cảnh lặn chưa tải xong
 *    thì chờ 'dive:ready' rồi mới buộc nổi; cảnh kẹt quá STUCK_MS → gọi onStuck để vẫn đưa học sinh tới tổng kết.
 */
import { bus } from '../../game/bus';
import type { DiveParams } from '../../scenes/DiveScene';

export const TICK_MS = 250;
/** Hết giờ mà lượt lặn chưa kết thúc sau chừng này (lỗi cảnh) → vẫn hiện tổng kết. */
export const STUCK_MS = 8000;

export class Ticker {
  private timer: number | undefined;
  private visOff: (() => void) | null = null;
  private readonly fn: () => void;
  private readonly ms: number;

  constructor(fn: () => void, ms: number = TICK_MS) {
    this.fn = fn;
    this.ms = ms;
  }

  get running(): boolean {
    return this.timer !== undefined;
  }

  start(): void {
    if (this.timer !== undefined) return;
    this.timer = window.setInterval(() => this.fn(), this.ms);
    const vis = () => this.fn();
    document.addEventListener('visibilitychange', vis);
    this.visOff = () => document.removeEventListener('visibilitychange', vis);
  }

  stop(): void {
    window.clearInterval(this.timer);
    this.timer = undefined;
    this.visOff?.();
    this.visOff = null;
  }
}

export class TimedSurface {
  /** đang trong một lượt lặn của phiên */
  diving = false;
  /** lượt lặn đã tải xong (thợ lặn đã xuất hiện) */
  ready = false;
  private pending = false;
  private stuck: number | undefined;
  private off: (() => void) | null = null;
  private readonly onStuck: () => void;
  private readonly stuckMs: number;

  constructor(onStuck: () => void, stuckMs: number = STUCK_MS) {
    this.onStuck = onStuck;
    this.stuckMs = stuckMs;
  }

  /** nghe 'dive:ready' (gọi một lần khi phiên bắt đầu) */
  attach(): void {
    if (this.off) return;
    const fn = (dp: DiveParams) => {
      if (!this.diving || !dp || dp.mode !== 'dive') return;
      this.ready = true;
      if (this.pending) {
        this.pending = false;
        bus.emit('force:surface', 'timeout');
      }
    };
    bus.on('dive:ready', fn);
    this.off = () => bus.off('dive:ready', fn);
  }

  detach(): void {
    this.off?.();
    this.off = null;
  }

  diveStarted(): void {
    this.diving = true;
    this.ready = false;
    this.pending = false;
  }

  diveEnded(): void {
    this.diving = false;
    this.ready = false;
    this.pending = false;
    window.clearTimeout(this.stuck);
  }

  /** Hết giờ khi đang lặn: buộc nổi lên (hoặc chờ cảnh sẵn sàng); phòng khi cảnh kẹt → onStuck. */
  timeUp(): void {
    if (this.ready) bus.emit('force:surface', 'timeout');
    else this.pending = true;
    window.clearTimeout(this.stuck);
    this.stuck = window.setTimeout(() => {
      if (!this.diving) return;
      this.diving = false;
      this.onStuck();
    }, this.stuckMs);
  }

  clearStuck(): void {
    window.clearTimeout(this.stuck);
  }
}
