import { describe, expect, it } from 'vitest';
import {
  AIM_SLOW_FACTOR,
  APPROACH_MIN_SPEED,
  CALM_ALARM_MAX,
  centerOffset,
  creatureSpeedFactor,
  expandHitArea,
  fillRatio,
  fitFrameWidth,
  frameAt,
  FRAME_ASPECT,
  intersectArea,
  isApproaching,
  isCalm,
  isCloseup,
  isEmerged,
  isGroup,
  isInFrame,
  isLit,
  isSideOn,
  isSteady,
  MIN_TOUCH_PX,
  photoInput,
  rectContains,
  specialActive,
  unionRect,
  visibleFrac,
  type Rect,
  type SpecialState,
} from './aim';
import { CLOSEUP_FILL, scorePhoto, SPECIAL_BY_BEHAVIOR } from './photoScore';

const R = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });

describe('hình chữ nhật', () => {
  it('giao, chứa điểm, bao', () => {
    expect(intersectArea(R(0, 0, 10, 10), R(5, 5, 10, 10))).toBe(25);
    expect(intersectArea(R(0, 0, 10, 10), R(20, 0, 5, 5))).toBe(0);
    expect(rectContains(R(0, 0, 10, 10), 10, 0)).toBe(true);
    expect(rectContains(R(0, 0, 10, 10), 11, 0)).toBe(false);
    expect(unionRect([R(0, 0, 2, 2), R(5, 5, 1, 1)])).toEqual(R(0, 0, 6, 6));
    expect(unionRect([])).toBeNull();
  });
});

describe('expandHitArea', () => {
  it('phóng to quanh tâm, không lệch tâm', () => {
    const out = expandHitArea(R(100, 100, 100, 40), { scale: 1.5, minPx: 0, pxPerUnit: 1 });
    expect(out.w).toBe(150);
    expect(out.h).toBe(60);
    expect(out.x + out.w / 2).toBe(150);
    expect(out.y + out.h / 2).toBe(120);
  });
  it('sinh vật nhỏ: vùng chạm tối thiểu 48 CSS px đổi ra đơn vị thế giới theo zoom', () => {
    // zoom 0,55 (điện thoại dọc): 48 CSS px = 87,3 đơn vị thế giới
    const out = expandHitArea(R(0, 0, 20, 10), { scale: 1.3, minPx: MIN_TOUCH_PX, pxPerUnit: 0.55 });
    expect(out.w * 0.55).toBeCloseTo(MIN_TOUCH_PX, 5);
    expect(out.h * 0.55).toBeCloseTo(MIN_TOUCH_PX, 5);
    // zoom 2: chỉ cần 24 đơn vị; hình vẽ 20×10 ×1,3 = 26×13 → rộng giữ 26, cao nâng lên 24
    const big = expandHitArea(R(0, 0, 20, 10), { scale: 1.3, minPx: MIN_TOUCH_PX, pxPerUnit: 2 });
    expect(big.w).toBeCloseTo(26, 5);
    expect(big.h).toBeCloseTo(24, 5);
  });
  it('luôn lớn hơn hoặc bằng hình vẽ, kể cả khi scale < 1', () => {
    const out = expandHitArea(R(0, 0, 200, 100), { scale: 0.5, minPx: 48, pxPerUnit: 1 });
    expect(out.w).toBeGreaterThanOrEqual(200);
    expect(out.h).toBeGreaterThanOrEqual(100);
  });
  it('pxPerUnit không hợp lệ thì chỉ phóng theo scale', () => {
    expect(expandHitArea(R(0, 0, 10, 10), { scale: 2, minPx: 48, pxPerUnit: 0 }).w).toBe(20);
  });
});

describe('sinh vật chậm lại khi ngắm', () => {
  it('chỉ chậm khi vừa ngắm vừa nằm trong khung', () => {
    expect(creatureSpeedFactor(true, true)).toBe(AIM_SLOW_FACTOR);
    expect(AIM_SLOW_FACTOR).toBe(0.5);
    expect(creatureSpeedFactor(true, false)).toBe(1);
    expect(creatureSpeedFactor(false, true)).toBe(1);
    expect(creatureSpeedFactor(false, false)).toBe(1);
  });
  it('isInFrame: tâm trong khung hoặc ≥ 30% thân trong khung', () => {
    const f = R(0, 0, 100, 70);
    expect(isInFrame(R(40, 30, 10, 10), f)).toBe(true);
    expect(isInFrame(R(90, 0, 40, 20), f)).toBe(false); // 25% trong khung, tâm ngoài
    expect(isInFrame(R(80, 0, 40, 20), f)).toBe(true); // 50% trong khung
    expect(isInFrame(R(300, 300, 10, 10), f)).toBe(false);
  });
});

describe('khung ngắm tự lấy khung', () => {
  const opts = { minW: 130, maxW: 900 };
  it('sinh vật đúng tâm: khung vừa đủ chứa, có lề', () => {
    const fish = R(-100, -15, 200, 30);
    const w = fitFrameWidth(fish, 0, 0, opts);
    const f = frameAt(0, 0, w);
    expect(visibleFrac(fish, f)).toBe(1);
    expect(fish.w / f.w).toBeCloseTo(0.78, 5);
    expect(f.w / f.h).toBeCloseTo(FRAME_ASPECT, 5);
  });
  it('sinh vật lệch tâm: khung rộng ra để vẫn chứa nó', () => {
    const fish = R(150, -15, 100, 30);
    const w = fitFrameWidth(fish, 0, 0, opts);
    expect(visibleFrac(fish, frameAt(0, 0, w))).toBe(1);
    expect(w).toBeGreaterThan(fitFrameWidth(R(-50, -15, 100, 30), 0, 0, opts));
  });
  it('kẹp trong [minW, maxW]', () => {
    expect(fitFrameWidth(R(-1, -1, 2, 2), 0, 0, opts)).toBe(130);
    expect(fitFrameWidth(R(-2000, -10, 4000, 20), 0, 0, opts)).toBe(900);
    expect(fitFrameWidth(R(-1, -1, 2, 2), 0, 0, { minW: 130, maxW: 50 })).toBe(130);
  });
  it('sinh vật cao (cá ngựa) dùng chiều cao để lấy khung', () => {
    const tall = R(-10, -40, 20, 80);
    const f = frameAt(0, 0, fitFrameWidth(tall, 0, 0, { minW: 10, maxW: 1000 }));
    expect(tall.h / f.h).toBeCloseTo(0.78, 5);
  });
});

describe('PhotoScoreInput', () => {
  it('chuẩn hóa tâm theo nửa đường chéo', () => {
    const f = R(0, 0, 100, 100);
    expect(centerOffset(R(45, 45, 10, 10), f)).toBe(0);
    expect(centerOffset(R(-5, -5, 10, 10), f)).toBeCloseTo(1, 5);
    expect(centerOffset(R(-500, -500, 10, 10), f)).toBe(1);
  });
  it('fill và visibleFrac', () => {
    const f = R(0, 0, 100, 100);
    expect(fillRatio(R(0, 0, 50, 20), f)).toBeCloseTo(0.1, 5);
    expect(visibleFrac(R(90, 0, 20, 10), f)).toBeCloseTo(0.5, 5);
  });
  it('ghép với scorePhoto: lấy khung đúng tâm → 2 sao; thêm hành vi đặc biệt → 3 sao; ngoài khung → 0', () => {
    const fish = R(-50, -15, 100, 30);
    const f = frameAt(0, 0, fitFrameWidth(fish, 0, 0, { minW: 130, maxW: 900 }));
    expect(scorePhoto(photoInput(fish, f, 'side', false))).toBe(2);
    expect(scorePhoto(photoInput(fish, f, 'side', true))).toBe(3);
    expect(scorePhoto(photoInput(fish, f, undefined, true))).toBe(2);
    expect(scorePhoto(photoInput(R(1000, 1000, 10, 10), f, 'side', true))).toBe(0);
  });
  it('cá rất nhỏ trong khung lớn: chụp được nhưng chỉ 1 sao', () => {
    const f = frameAt(0, 0, 300);
    const input = photoInput(R(-5, -2, 10, 4), f, 'calm', true);
    expect(input.captured).toBe(true);
    expect(scorePhoto(input)).toBe(1);
  });
  it('sinh vật rất lớn phủ kín khung vẫn tính là chụp được', () => {
    const f = frameAt(0, 0, 300);
    const whale = R(-800, -300, 1600, 600);
    const input = photoInput(whale, f, 'side', true);
    expect(input.captured).toBe(true);
    expect(input.visibleFrac).toBeLessThan(0.6);
    expect(scorePhoto(input)).toBe(1);
  });
});

describe('điều kiện ảnh 3 sao', () => {
  const base: SpecialState = {
    alarm: 0,
    fleeing: false,
    sameSpeciesInFrame: 1,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    flipping: false,
    diverX: 300,
    diverY: 0,
    diverSpeed: 100,
    approachMode: false,
    fill: 0.1,
    hidden: 1,
    litAmt: 0,
  };
  it('calm', () => {
    expect(isCalm(0, false)).toBe(true);
    expect(isCalm(CALM_ALARM_MAX, false)).toBe(false);
    expect(isCalm(0, true)).toBe(false);
    expect(specialActive('calm', base)).toBe(true);
    expect(specialActive('calm', { ...base, alarm: 0.5 })).toBe(false);
  });
  it('group', () => {
    expect(isGroup(2)).toBe(false);
    expect(isGroup(3)).toBe(true);
    expect(specialActive('group', { ...base, sameSpeciesInFrame: 4 })).toBe(true);
  });
  it('side: bơi ngang, không đang lật', () => {
    expect(isSideOn(50, 10, false)).toBe(true);
    expect(isSideOn(50, 10, true)).toBe(false);
    expect(isSideOn(10, 50, false)).toBe(false);
    expect(isSideOn(1, 0, false)).toBe(false);
  });
  it('approach: tiến về phía thợ lặn hoặc đang chủ động bơi lại gần', () => {
    expect(isApproaching(0, 0, APPROACH_MIN_SPEED + 1, 0, 300, 0)).toBe(true);
    expect(isApproaching(0, 0, -30, 0, 300, 0)).toBe(false);
    expect(isApproaching(0, 0, 0, 30, 300, 0)).toBe(false);
    expect(specialActive('approach', { ...base, approachMode: true })).toBe(true);
    expect(specialActive('approach', { ...base, vx: 40 })).toBe(true);
  });
  it('steady, closeup, emerged, lit', () => {
    expect(isSteady(10)).toBe(true);
    expect(isSteady(80)).toBe(false);
    expect(isCloseup(CLOSEUP_FILL)).toBe(true);
    expect(isCloseup(CLOSEUP_FILL - 0.01)).toBe(false);
    expect(isEmerged(0.1)).toBe(true);
    expect(isEmerged(0.25)).toBe(false);
    expect(isLit(0.7)).toBe(true);
    expect(isLit(0.5)).toBe(false);
    expect(specialActive('steady', { ...base, diverSpeed: 0 })).toBe(true);
    expect(specialActive('closeup', { ...base, fill: 0.5 })).toBe(true);
    expect(specialActive('emerged', { ...base, hidden: 0 })).toBe(true);
    expect(specialActive('lit', { ...base, litAmt: 0.9 })).toBe(true);
  });
  it('không có điều kiện → không bao giờ đúng', () => {
    expect(specialActive(undefined, base)).toBe(false);
  });
  it('mọi kiểu hành vi đều có điều kiện xét được', () => {
    for (const kind of Object.values(SPECIAL_BY_BEHAVIOR)) expect(typeof specialActive(kind, base)).toBe('boolean');
  });
});
