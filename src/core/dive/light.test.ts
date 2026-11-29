import { describe, expect, it } from 'vitest';
import { CONFIG } from '../../config';
import { lampLight } from './light';

const L = CONFIG.lamp;

describe('ánh sáng – vòng sáng theo cấp đèn', () => {
  it('đèn thường: tầm/nón cơ bản, vòng sáng cơ bản', () => {
    expect(lampLight(L, 0, 1, false)).toEqual({ range: L.range, cone: L.cone, halo: L.halo });
    expect(lampLight(L, 0, 1, true).halo).toBe(L.haloSub);
  });
  it('đèn công suất cao: chùm xa hơn, rộng hơn, vòng sáng lớn hơn', () => {
    const lo = lampLight(L, 0, 1, true);
    const hi = lampLight(L, 1, 1, true);
    expect(hi.range).toBeGreaterThan(lo.range);
    expect(hi.cone).toBeGreaterThan(lo.cone);
    expect(hi.halo).toBeCloseTo(L.haloSub * (1 + L.haloPerLevel), 6);
    expect(hi.halo).toBeGreaterThan(lo.halo);
  });
  it('thiết bị pin đèn nhân tầm đèn và vòng sáng; giá trị lạ bị kẹp', () => {
    expect(lampLight(L, 1, 1.21, false).range).toBeCloseTo(L.rangeHi * 1.21, 6);
    expect(lampLight(L, 0, 0.1, false).range).toBeCloseTo(L.range * 0.5, 6);
    expect(lampLight(L, 0, Number.NaN, false).range).toBe(L.range);
    expect(lampLight(L, -3, 1, false).halo).toBe(L.halo);
  });
});
