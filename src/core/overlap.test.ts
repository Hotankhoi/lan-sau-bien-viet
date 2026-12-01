import { describe, expect, it } from 'vitest';
import { overlapArea, shouldMove } from './overlap';

const r = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });

describe('overlap – chỗ đặt khung nổi', () => {
  it('diện tích chồng nhau; chạm mép hoặc rời nhau là 0', () => {
    expect(overlapArea(r(0, 0, 10, 10), r(5, 5, 10, 10))).toBe(25);
    expect(overlapArea(r(0, 0, 10, 10), r(10, 0, 5, 5))).toBe(0);
    expect(overlapArea(r(0, 0, 10, 10), r(50, 50, 5, 5))).toBe(0);
  });

  it('chỉ dời khi đang che và chỗ kia che ít hơn hẳn', () => {
    const bottom = r(0, 80, 100, 20);
    const top = r(0, 10, 100, 20);
    expect(shouldMove(bottom, top, [])).toBe(false);
    expect(shouldMove(bottom, top, [r(40, 40, 10, 10)])).toBe(false);
    expect(shouldMove(bottom, top, [r(40, 85, 10, 10)])).toBe(true);
    // che cả hai chỗ như nhau → ở yên
    expect(shouldMove(bottom, top, [r(40, 0, 10, 100)])).toBe(false);
    // dời rồi thì không dời ngược khi chỗ mới đang trống
    expect(shouldMove(top, bottom, [r(40, 85, 10, 10)])).toBe(false);
  });
});
