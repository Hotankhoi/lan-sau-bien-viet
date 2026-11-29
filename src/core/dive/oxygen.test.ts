import { describe, expect, it } from 'vitest';
import { CONFIG } from '../../config';
import { finishDive, isLowOxygen, mustSurface, oxygenCapacity, oxygenDrainRate, secondsLeft, stepOxygen, type DrainInput } from './oxygen';

const O = CONFIG.oxygen;
const base: DrainInput = { tier: 1, speed: 0, sprint: false, finsLevel: 0, calmSpeed: CONFIG.diver.calmSpeed, maxSpeed: CONFIG.diver.maxSpeed };

/** Mô phỏng: số giây (bước 0,1 s) tới khi hết oxy */
function timeToEmpty(rate: number, cap: number): number {
  let o2 = 1;
  let t = 0;
  while (!mustSurface(o2) && t < 10_000) {
    o2 = stepOxygen(o2, 0.1, rate, cap);
    t += 0.1;
  }
  return t;
}

describe('oxy – dung tích', () => {
  it('bình cấp 0 = baseSeconds; mỗi cấp bình cộng perTankLevel giây', () => {
    expect(oxygenCapacity(O, 0)).toBe(O.baseSeconds);
    expect(oxygenCapacity(O, 1)).toBe(O.baseSeconds + O.perTankLevel);
    expect(oxygenCapacity(O, 3)).toBe(O.baseSeconds + 3 * O.perTankLevel);
  });
  it('thiết bị Điểm Xanh cộng thêm giây; giá trị âm/lạ bị bỏ qua', () => {
    expect(oxygenCapacity(O, 0, 15)).toBe(O.baseSeconds + 15);
    expect(oxygenCapacity(O, 0, -40)).toBe(O.baseSeconds);
    expect(oxygenCapacity(O, -2)).toBe(O.baseSeconds);
    expect(oxygenCapacity(O, Number.NaN, Number.NaN)).toBe(O.baseSeconds);
  });
});

describe('oxy – tốc độ tiêu', () => {
  it('đứng yên / bơi chậm ở Tầng 1 = 1 giây oxy mỗi giây', () => {
    expect(oxygenDrainRate(O, base)).toBe(1);
    expect(oxygenDrainRate(O, { ...base, speed: CONFIG.diver.calmSpeed })).toBe(1);
  });
  it('bơi nhanh tốn hơn bơi chậm, tối đa +fastSwimExtra ở tốc độ tối đa', () => {
    const slow = oxygenDrainRate(O, { ...base, speed: 60 });
    const mid = oxygenDrainRate(O, { ...base, speed: 140 });
    const fast = oxygenDrainRate(O, { ...base, speed: CONFIG.diver.maxSpeed });
    expect(mid).toBeGreaterThan(slow);
    expect(fast).toBeGreaterThan(mid);
    expect(fast).toBeCloseTo(1 + O.fastSwimExtra, 6);
    // vượt tốc độ tối đa (bị dòng chảy/va chạm đẩy) không tốn hơn nữa
    expect(oxygenDrainRate(O, { ...base, speed: 999 })).toBeCloseTo(1 + O.fastSwimExtra, 6);
  });
  it('tăng tốc tốn nhất; chân vịt carbon giảm phần tốn thêm nhưng không dưới mức thường', () => {
    const fast = oxygenDrainRate(O, { ...base, speed: CONFIG.diver.maxSpeed });
    const sprint = oxygenDrainRate(O, { ...base, sprint: true, speed: CONFIG.diver.sprintSpeed });
    expect(sprint).toBeCloseTo(O.sprintMul, 6);
    expect(sprint).toBeGreaterThan(fast);
    const fins2 = oxygenDrainRate(O, { ...base, sprint: true, finsLevel: 2 });
    expect(fins2).toBeCloseTo(O.sprintMul * (1 - 2 * O.finsSprintSave), 6);
    expect(fins2).toBeLessThan(sprint);
    expect(oxygenDrainRate(O, { ...base, sprint: true, finsLevel: 50 })).toBeGreaterThanOrEqual(1);
  });
  it('theo tầng: Tầng 2 tốn hơn Tầng 1', () => {
    const t1 = oxygenDrainRate(O, base);
    const t2 = oxygenDrainRate(O, { ...base, tier: 2 });
    expect(t2).toBeCloseTo(t1 * O.tierMul[2], 6);
    expect(t2).toBeGreaterThan(t1);
  });
});

describe('oxy – giảm theo thời gian, hết thì tự nổi', () => {
  it('giảm đều theo thời gian và kẹp trong [0, 1]', () => {
    const cap = oxygenCapacity(O, 0);
    const a = stepOxygen(1, 10, 1, cap);
    expect(a).toBeCloseTo(1 - 10 / cap, 6);
    expect(stepOxygen(a, 10, 1, cap)).toBeCloseTo(1 - 20 / cap, 6);
    expect(stepOxygen(0.001, 100, 1, cap)).toBe(0);
    expect(stepOxygen(1, -5, 1, cap)).toBe(1);
  });
  it('bình cấp 0 bơi chậm: hết sau ~baseSeconds giây; bình to hơn lặn lâu hơn; tăng tốc hết nhanh hơn', () => {
    const t0 = timeToEmpty(1, oxygenCapacity(O, 0));
    expect(t0).toBeGreaterThan(O.baseSeconds - 0.5);
    expect(t0).toBeLessThan(O.baseSeconds + 0.5);
    const t3 = timeToEmpty(1, oxygenCapacity(O, 3));
    expect(t3).toBeGreaterThan(t0 + 3 * O.perTankLevel - 1);
    const ts = timeToEmpty(oxygenDrainRate(O, { ...base, sprint: true }), oxygenCapacity(O, 0));
    expect(ts).toBeLessThan(t0 / 2);
    expect(secondsLeft(1, 1, oxygenCapacity(O, 0))).toBeCloseTo(O.baseSeconds, 6);
  });
  it('mustSurface chỉ khi về 0; isLowOxygen dưới ngưỡng', () => {
    expect(mustSurface(0.0001)).toBe(false);
    expect(mustSurface(0)).toBe(true);
    expect(isLowOxygen(O, O.lowThreshold - 0.01)).toBe(true);
    expect(isLowOxygen(O, O.lowThreshold + 0.01)).toBe(false);
  });
});

describe('oxy – kết thúc lượt giữ nguyên ảnh và rác', () => {
  const haul = {
    photos: [
      { speciesId: 'ca_khoang_co', stars: 2 },
      { speciesId: null, stars: 0 },
    ],
    newSpecies: ['ca_khoang_co'],
    research: 30,
    green: 12,
    trash: 3,
    coralHits: 1,
    dangerHits: ['ca_mao_tien'],
  };
  it('hết oxy: lý do "oxygen", không mất ảnh / loài mới / rác / điểm', () => {
    const r = finishDive(haul, 'oxygen');
    expect(r.reason).toBe('oxygen');
    expect(r.photos).toEqual(haul.photos);
    expect(r.newSpecies).toEqual(['ca_khoang_co']);
    expect(r.trash).toBe(3);
    expect(r.research).toBe(30);
    expect(r.green).toBe(12);
    expect(r.coralHits).toBe(1);
    expect(r.dangerHits).toEqual(['ca_mao_tien']);
  });
  it('hết oxy và nổi lên chủ động cho cùng một "thu hoạch" (chỉ khác lý do)', () => {
    const a = finishDive(haul, 'oxygen');
    const b = finishDive(haul, 'surface');
    expect({ ...a, reason: 'x' }).toEqual({ ...b, reason: 'x' });
  });
  it('trả mảng mới (sửa kết quả không làm đổi phiên lặn)', () => {
    const r = finishDive(haul, 'oxygen');
    r.photos.push({ speciesId: 'x', stars: 1 });
    expect(haul.photos).toHaveLength(2);
  });
});
