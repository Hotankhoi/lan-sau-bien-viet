import { describe, expect, it } from 'vitest';
import { CONFIG } from '../../config';
import { currentAt, planCurrents, zoneFalloff, zoneIndexAt, type CurrentWorld, type CurrentZone } from './current';

const world = (tier: 1 | 2 | 3): CurrentWorld => {
  const H = CONFIG.worldHeight[tier];
  return { W: CONFIG.worldWidth, groundY: (x) => H * 0.82 + 60 * Math.sin(x / 700), minY: 60, spawnX: 700 };
};
const zone: CurrentZone = { x: 2000, y: 600, rx: 400, ry: 150, dirX: 1, dirY: 0, strength: 80 };

describe('dòng chảy – lực đẩy', () => {
  it('ở tâm vùng: đẩy theo hướng dòng với đúng sức đẩy', () => {
    const v = currentAt([zone], 2000, 600);
    expect(v.vx).toBeCloseTo(80, 6);
    expect(v.vy).toBeCloseTo(0, 6);
  });
  it('ngoài vùng: không đẩy', () => {
    expect(currentAt([zone], 2000 + 401, 600)).toEqual({ vx: 0, vy: 0 });
    expect(currentAt([zone], 2000, 600 + 151)).toEqual({ vx: 0, vy: 0 });
    expect(currentAt([], 0, 0)).toEqual({ vx: 0, vy: 0 });
  });
  it('yếu dần từ tâm ra mép (mượt, không giật)', () => {
    const f = [0, 100, 200, 300, 390].map((d) => zoneFalloff(zone, 2000 + d, 600));
    for (let i = 1; i < f.length; i++) expect(f[i]).toBeLessThan(f[i - 1]);
    expect(f[0]).toBe(1);
    expect(f[4]).toBeGreaterThan(0);
    expect(f[4]).toBeLessThan(0.1);
  });
  it('dòng chảy sang trái đẩy sang trái; dòng chéo có cả thành phần dọc', () => {
    const left = { ...zone, dirX: -1 };
    expect(currentAt([left], 2000, 600).vx).toBeCloseTo(-80, 6);
    const a = 0.3;
    const diag = { ...zone, dirX: Math.cos(a), dirY: Math.sin(a) };
    const v = currentAt([diag], 2000, 600);
    expect(v.vy).toBeGreaterThan(0);
    expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(80, 6);
  });
  it('đẩy một thợ lặn đứng yên trôi theo dòng (mô phỏng 2 giây)', () => {
    let x = 1900;
    for (let i = 0; i < 120; i++) x += currentAt([zone], x, 600).vx / 60;
    expect(x).toBeGreaterThan(1900 + 100);
  });
  it('sức đẩy luôn nhỏ hơn tốc độ bơi → bơi ngược dòng được', () => {
    expect(CONFIG.current.strength[1]).toBeLessThan(CONFIG.diver.maxSpeed);
  });
  it('zoneIndexAt: chỉ số vùng chứa điểm, -1 khi ngoài', () => {
    const z2 = { ...zone, x: 4000 };
    expect(zoneIndexAt([zone, z2], 4000, 600)).toBe(1);
    expect(zoneIndexAt([zone, z2], 3000, 600)).toBe(-1);
  });
});

describe('dòng chảy – vị trí theo seed', () => {
  it('cùng seed → cùng vùng; khác seed → khác', () => {
    const a = planCurrents(12345, 2, world(2), CONFIG.current);
    const b = planCurrents(12345, 2, world(2), CONFIG.current);
    const c = planCurrents(54321, 2, world(2), CONFIG.current);
    expect(a.length).toBeGreaterThan(0);
    expect(b).toEqual(a);
    expect(c).not.toEqual(a);
  });
  it('số vùng theo tầng; vùng nằm trong thế giới, ở giữa nước, tránh điểm xuất phát, không chồng nhau', () => {
    for (const tier of [1, 2, 3] as const) {
      for (let s = 1; s <= 40; s++) {
        const w = world(tier);
        const zs = planCurrents(s * 7919, tier, w, CONFIG.current);
        expect(zs.length).toBeLessThanOrEqual(CONFIG.current.perTier[tier]);
        expect(zs.length).toBeGreaterThanOrEqual(1);
        for (const z of zs) {
          expect(z.x - z.rx).toBeGreaterThan(0);
          expect(z.x + z.rx).toBeLessThan(w.W);
          expect(z.y - z.ry).toBeGreaterThanOrEqual(w.minY - 1e-6);
          expect(z.y + z.ry).toBeLessThanOrEqual(w.groundY(z.x) - CONFIG.current.groundGap + 1e-6);
          expect(Math.abs(z.x - w.spawnX)).toBeGreaterThanOrEqual(CONFIG.current.safeR + z.rx);
          expect(z.strength).toBeGreaterThanOrEqual(CONFIG.current.strength[0]);
          expect(z.strength).toBeLessThanOrEqual(CONFIG.current.strength[1]);
          expect(Math.hypot(z.dirX, z.dirY)).toBeCloseTo(1, 6);
          // gần như nằm ngang (nghiêng tối đa ±0,25 rad)
          expect(Math.abs(z.dirY)).toBeLessThan(Math.sin(0.26));
        }
        for (let i = 0; i < zs.length; i++)
          for (let j = i + 1; j < zs.length; j++) {
            const p = zs[i];
            const q = zs[j];
            const apartX = Math.abs(p.x - q.x) >= p.rx + q.rx + 80;
            const apartY = Math.abs(p.y - q.y) >= p.ry + q.ry + 40;
            expect(apartX || apartY).toBe(true);
          }
      }
    }
  });
  it('thế giới quá hẹp → không có vùng nào (không treo)', () => {
    expect(planCurrents(1, 1, { W: 800, groundY: () => 1000, minY: 60, spawnX: 400 }, CONFIG.current)).toEqual([]);
  });
});
