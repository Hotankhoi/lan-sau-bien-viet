import { describe, expect, it } from 'vitest';
import { CONFIG } from '../../config';
import { applyGreen, coralCooldownLeft, coralHit, newCoralGuard, touchesCoral, type CoralConfig } from './coral';

const cfg: CoralConfig = { penalty: -CONFIG.green.coralHit, cooldownSec: CONFIG.coral.cooldownSec };

describe('Điểm Xanh không xuống dưới 0', () => {
  it('cộng/trừ bình thường', () => {
    expect(applyGreen(10, 5)).toEqual({ green: 15, delta: 5 });
    expect(applyGreen(10, -3)).toEqual({ green: 7, delta: -3 });
  });
  it('trừ quá số đang có → về 0, delta = phần thật sự bị trừ', () => {
    expect(applyGreen(2, -3)).toEqual({ green: 0, delta: -2 });
    expect(applyGreen(0, -3)).toEqual({ green: 0, delta: 0 });
  });
  it('giá trị hỏng (âm, NaN) coi như 0', () => {
    expect(applyGreen(-5, -3)).toEqual({ green: 0, delta: 0 });
    expect(applyGreen(Number.NaN, 4)).toEqual({ green: 4, delta: 4 });
  });
});

describe('san hô – hình phạt có thời gian chờ', () => {
  it('hằng số: trừ một số dương, thời gian chờ > 0', () => {
    expect(cfg.penalty).toBeGreaterThan(0);
    expect(cfg.cooldownSec).toBeGreaterThan(0);
  });
  it('lần chạm đầu: trừ đúng penalty và được đếm', () => {
    const r = coralHit(newCoralGuard(), 12, 50, cfg);
    expect(r.counted).toBe(true);
    expect(r.delta).toBe(-cfg.penalty);
    expect(r.green).toBe(50 - cfg.penalty);
    expect(r.guard.lastAt).toBe(12);
  });
  it('chạm liên tục trong thời gian chờ: chỉ bị trừ MỘT lần', () => {
    let g = newCoralGuard();
    let green = 50;
    let counted = 0;
    // mô phỏng 60 khung/giây trong (cooldown − 0,1) giây, thợ lặn cọ mãi vào san hô
    for (let t = 0; t < cfg.cooldownSec - 0.1; t += 1 / 60) {
      const r = coralHit(g, 5 + t, green, cfg);
      g = r.guard;
      green = r.green;
      if (r.counted) counted++;
    }
    expect(counted).toBe(1);
    expect(green).toBe(50 - cfg.penalty);
  });
  it('hết thời gian chờ thì lần chạm sau lại bị trừ', () => {
    const a = coralHit(newCoralGuard(), 10, 50, cfg);
    const b = coralHit(a.guard, 10 + cfg.cooldownSec - 0.01, a.green, cfg);
    expect(b.counted).toBe(false);
    expect(b.delta).toBe(0);
    expect(b.guard).toBe(a.guard);
    const c = coralHit(b.guard, 10 + cfg.cooldownSec, b.green, cfg);
    expect(c.counted).toBe(true);
    expect(c.green).toBe(50 - 2 * cfg.penalty);
  });
  it('thời gian chờ tính chung cho mọi khóm san hô', () => {
    // khóm khác ngay sau đó cũng không trừ thêm: hàm không phân biệt khóm nào
    const a = coralHit(newCoralGuard(), 0, 50, cfg);
    expect(coralHit(a.guard, 0.5, a.green, cfg).counted).toBe(false);
    expect(coralCooldownLeft(a.guard, 0.5, cfg)).toBeCloseTo(cfg.cooldownSec - 0.5, 6);
    expect(coralCooldownLeft(a.guard, 99, cfg)).toBe(0);
    expect(coralCooldownLeft(newCoralGuard(), 0, cfg)).toBe(0);
  });
  it('đã hết Điểm Xanh: vẫn đếm va chạm (hiện lời nhắc) nhưng không xuống dưới 0', () => {
    const r = coralHit(newCoralGuard(), 3, 1, cfg);
    expect(r.counted).toBe(true);
    expect(r.green).toBe(0);
    expect(r.delta).toBe(-1);
    const z = coralHit(newCoralGuard(), 3, 0, cfg);
    expect(z.green).toBe(0);
    expect(z.delta).toBe(0);
  });
});

describe('san hô – vùng va chạm', () => {
  const c = { ex: 500, ey: 300, erx: 100, ery: 50 };
  it('trong ellipse (nới theo bán kính thợ lặn) thì chạm, ngoài thì không', () => {
    expect(touchesCoral(500, 300, 30, c)).toBe(true);
    expect(touchesCoral(500 + 100 + 30 * 0.6 - 1, 300, 30, c)).toBe(true);
    expect(touchesCoral(500 + 100 + 30 * 0.6 + 1, 300, 30, c)).toBe(false);
    expect(touchesCoral(500, 300 - 50 - 18 - 1, 30, c)).toBe(false);
  });
});
