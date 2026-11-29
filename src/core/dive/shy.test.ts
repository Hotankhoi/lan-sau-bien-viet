import { describe, expect, it } from 'vitest';
import { CONFIG } from '../../config';
import { closingSpeed, shyReaction, type ShyConfig } from './shy';

const cfg: ShyConfig = { radius: CONFIG.shy.radius, fleeSpeed: CONFIG.shy.fleeSpeed, calmSpeed: CONFIG.diver.calmSpeed };
const fish = { x: 1000, y: 500 };
/** thợ lặn cách sinh vật `d` px về bên trái, bơi sang phải với tốc độ v */
const towards = (d: number, v: number) => ({ x: fish.x - d, y: fish.y, vx: v, vy: 0 });

describe('loài nhút nhát – tốc độ lại gần', () => {
  it('bơi thẳng về phía sinh vật = toàn bộ tốc độ; ra xa = âm; bơi ngang = 0', () => {
    expect(closingSpeed(towards(200, 150), fish)).toBeCloseTo(150, 6);
    expect(closingSpeed({ x: fish.x - 200, y: fish.y, vx: -150, vy: 0 }, fish)).toBeCloseTo(-150, 6);
    expect(closingSpeed({ x: fish.x - 200, y: fish.y, vx: 0, vy: 300 }, fish)).toBeCloseTo(0, 6);
    expect(closingSpeed({ x: fish.x, y: fish.y, vx: 300, vy: 0 }, fish)).toBe(0);
  });
  it('bơi chéo: chỉ tính phần hướng về sinh vật', () => {
    const c = closingSpeed({ x: fish.x - 300, y: fish.y - 400, vx: 100, vy: 100 }, fish);
    expect(c).toBeCloseTo((100 * 300 + 100 * 400) / 500, 6);
  });
});

describe('loài nhút nhát – bỏ chạy', () => {
  it('ngưỡng và bán kính là hằng số trong src/config.ts', () => {
    expect(CONFIG.shy.radius).toBeGreaterThan(0);
    expect(CONFIG.shy.fleeSpeed).toBeGreaterThan(CONFIG.diver.calmSpeed);
    // bơi thường tối đa thì vượt ngưỡng, vừa ngắm vừa bơi (×0,55) thì dưới ngưỡng – kể cả có chân vịt cấp 2 + thiết bị
    expect(CONFIG.diver.maxSpeed).toBeGreaterThan(CONFIG.shy.fleeSpeed);
    expect(CONFIG.diver.maxSpeed * 1.24 * 1.1025 * 0.55).toBeLessThan(CONFIG.shy.fleeSpeed);
  });
  it('lại gần NHANH hơn ngưỡng trong bán kính R → bỏ chạy', () => {
    const r = shyReaction(towards(cfg.radius - 40, cfg.fleeSpeed + 20), fish, cfg);
    expect(r.inside).toBe(true);
    expect(r.flee).toBe(true);
    expect(r.nervous).toBe(1);
    expect(shyReaction(towards(50, CONFIG.diver.maxSpeed), fish, cfg).flee).toBe(true);
  });
  it('lại gần CHẬM trong bán kính R → không chạy (kể cả sát bên)', () => {
    for (const d of [cfg.radius - 1, 200, 80, 20]) {
      expect(shyReaction(towards(d, cfg.fleeSpeed - 5), fish, cfg).flee).toBe(false);
      expect(shyReaction(towards(d, CONFIG.diver.calmSpeed), fish, cfg).flee).toBe(false);
    }
  });
  it('đúng bằng ngưỡng chưa chạy; nhỉnh hơn ngưỡng thì chạy', () => {
    expect(shyReaction(towards(100, cfg.fleeSpeed), fish, cfg).flee).toBe(false);
    expect(shyReaction(towards(100, cfg.fleeSpeed + 0.5), fish, cfg).flee).toBe(true);
  });
  it('lao tới nhanh nhưng còn NGOÀI bán kính R → chưa chạy', () => {
    expect(shyReaction(towards(cfg.radius + 1, 400), fish, cfg).flee).toBe(false);
    expect(shyReaction(towards(cfg.radius + 1, 400), fish, cfg).nervous).toBe(0);
  });
  it('bơi nhanh nhưng ra xa hoặc lướt ngang qua → không chạy', () => {
    expect(shyReaction({ x: fish.x - 100, y: fish.y, vx: -400, vy: 0 }, fish, cfg).flee).toBe(false);
    expect(shyReaction({ x: fish.x - 100, y: fish.y, vx: 0, vy: 400 }, fish, cfg).flee).toBe(false);
  });
  it('độ lo lắng: 0 khi lại gần chậm hơn calmSpeed, tăng dần tới 1 ở ngưỡng', () => {
    expect(shyReaction(towards(150, cfg.calmSpeed), fish, cfg).nervous).toBe(0);
    const mid = shyReaction(towards(150, (cfg.calmSpeed + cfg.fleeSpeed) / 2), fish, cfg).nervous;
    expect(mid).toBeCloseTo(0.5, 6);
    expect(shyReaction(towards(150, cfg.fleeSpeed), fish, cfg).nervous).toBe(1);
  });
});
