import { describe, expect, it } from 'vitest';
import { buy, gearBonus, levelOf, maxLevel, nextCost, ownedReefPieces } from './shop';
import { reefStage } from './reef';
import { hasKey } from './i18n';
import type { ReefStage, ShopItem } from './types';
import shopJson from '../data/shop.json';

const ITEMS = shopJson.items as ShopItem[];
const STAGES = shopJson.reefStages as ReefStage[];

const O2: ShopItem = { id: 'o2', icon: '🫧', nameKey: 'x', descKey: 'x', costs: [60, 140, 260], effect: { kind: 'oxygen_bonus', seconds: 15 }, category: 'gear' };
const LAMP: ShopItem = { id: 'lamp', icon: '🔋', nameKey: 'x', descKey: 'x', costs: [90, 200], effect: { kind: 'lamp_bonus', rangeMul: 1.1 }, category: 'gear' };
const FINS: ShopItem = { id: 'fins', icon: '🦶', nameKey: 'x', descKey: 'x', costs: [80, 180], effect: { kind: 'speed_bonus', mul: 1.05 }, category: 'gear' };
const O2B: ShopItem = { ...O2, id: 'o2b', effect: { kind: 'oxygen_bonus', seconds: 20 }, costs: [100] };
const CORAL: ShopItem = { id: 'coral', icon: '🪸', nameKey: 'x', descKey: 'x', costs: [50], effect: { kind: 'reef_piece', piece: 'branch' }, category: 'reef' };

describe('nextCost / levelOf', () => {
  it('giá theo cấp, tối đa → null', () => {
    expect(levelOf({}, 'o2')).toBe(0);
    expect(nextCost(O2, 0)).toBe(60);
    expect(nextCost(O2, 2)).toBe(260);
    expect(nextCost(O2, 3)).toBeNull();
    expect(nextCost(CORAL, 1)).toBeNull();
    expect(maxLevel(O2)).toBe(3);
  });
});

describe('buy', () => {
  it('đủ điểm → trừ điểm, tăng cấp, không sửa trạng thái cũ', () => {
    const st = { green: 100, shop: { coral: 1 } };
    const r = buy(st, O2);
    expect(r).toEqual({ ok: true, green: 40, shop: { coral: 1, o2: 1 } });
    expect(st).toEqual({ green: 100, shop: { coral: 1 } });
  });
  it('vừa đủ điểm vẫn mua được', () => {
    expect(buy({ green: 60, shop: {} }, O2)).toEqual({ ok: true, green: 0, shop: { o2: 1 } });
  });
  it('không đủ điểm → không mua được, trạng thái không đổi', () => {
    const st = { green: 59, shop: { o2: 0 } };
    const snapshot = structuredClone(st);
    expect(buy(st, O2)).toEqual({ ok: false, reason: 'not_enough' });
    expect(st).toEqual(snapshot);
    expect(buy({ green: 139, shop: { o2: 1 } }, O2)).toEqual({ ok: false, reason: 'not_enough' });
  });
  it('mua đủ cấp → từ chối', () => {
    let st: { green: number; shop: Record<string, number> } = { green: 1000, shop: {} };
    for (let i = 0; i < 3; i++) {
      const r = buy(st, O2);
      expect(r.ok).toBe(true);
      if (r.ok) st = { green: r.green, shop: r.shop };
    }
    expect(st).toEqual({ green: 1000 - 60 - 140 - 260, shop: { o2: 3 } });
    expect(buy(st, O2)).toEqual({ ok: false, reason: 'max_level' });
    expect(buy({ green: 1000, shop: { coral: 1 } }, CORAL)).toEqual({ ok: false, reason: 'max_level' });
  });
  it('món không hợp lệ → unknown_item', () => {
    expect(buy({ green: 1000, shop: {} }, undefined as unknown as ShopItem)).toEqual({ ok: false, reason: 'unknown_item' });
    expect(buy({ green: 1000, shop: {} }, { ...O2, id: '' })).toEqual({ ok: false, reason: 'unknown_item' });
  });
});

describe('gearBonus', () => {
  const items = [O2, LAMP, FINS, O2B, CORAL];
  it('chưa mua gì → trung tính', () => {
    expect(gearBonus({}, items)).toEqual({ oxygenSec: 0, lampMul: 1, speedMul: 1 });
    expect(gearBonus({ o2: 2 }, [])).toEqual({ oxygenSec: 0, lampMul: 1, speedMul: 1 });
  });
  it('cộng dồn theo cấp và theo nhiều món', () => {
    expect(gearBonus({ o2: 1 }, items).oxygenSec).toBe(15);
    expect(gearBonus({ o2: 3 }, items).oxygenSec).toBe(45);
    expect(gearBonus({ o2: 2, o2b: 1 }, items).oxygenSec).toBe(50);
    const b = gearBonus({ lamp: 2, fins: 1, coral: 1 }, items);
    expect(b.lampMul).toBeCloseTo(1.21, 10);
    expect(b.speedMul).toBeCloseTo(1.05, 10);
    expect(b.oxygenSec).toBe(0);
  });
  it('cấp vượt số cấp của món bị chặn; đồ trang trí không có hiệu ứng thiết bị', () => {
    expect(gearBonus({ o2: 99 }, items).oxygenSec).toBe(45);
    expect(gearBonus({ coral: 1 }, items)).toEqual({ oxygenSec: 0, lampMul: 1, speedMul: 1 });
  });
  it('đồ trang trí đã mua', () => {
    expect(ownedReefPieces({ coral: 1, o2: 2 }, items)).toEqual(['branch']);
    expect(ownedReefPieces({}, items)).toEqual([]);
  });
});

describe('reefStage', () => {
  const st: ReefStage[] = [
    { minGreenTotal: 0, nameKey: 'a' },
    { minGreenTotal: 50, nameKey: 'b' },
    { minGreenTotal: 150, nameKey: 'c' },
  ];
  it('giai đoạn theo mốc, tiến độ tới mốc kế tiếp', () => {
    expect(reefStage(0, st)).toEqual({ index: 0, next: st[1], progress: 0 });
    expect(reefStage(25, st)).toEqual({ index: 0, next: st[1], progress: 0.5 });
    expect(reefStage(50, st)).toEqual({ index: 1, next: st[2], progress: 0 });
    expect(reefStage(100, st)).toEqual({ index: 1, next: st[2], progress: 0.5 });
    expect(reefStage(150, st)).toEqual({ index: 2, next: null, progress: 1 });
    expect(reefStage(9999, st)).toEqual({ index: 2, next: null, progress: 1 });
  });
  it('giá trị lạ → an toàn', () => {
    expect(reefStage(-5, st).index).toBe(0);
    expect(reefStage(NaN, st).index).toBe(0);
    expect(reefStage(10, [])).toEqual({ index: 0, next: null, progress: 0 });
  });
});

describe('src/data/shop.json', () => {
  it('món hợp lệ: id duy nhất, nameKey/descKey có trong i18n, giá tăng dần', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    for (const it of ITEMS) {
      expect(it.id).toMatch(/^[a-z0-9_]+$/);
      expect(hasKey(it.nameKey), it.nameKey).toBe(true);
      expect(hasKey(it.descKey), it.descKey).toBe(true);
      expect(it.costs.length).toBeGreaterThan(0);
      for (let i = 0; i < it.costs.length; i++) {
        expect(Number.isInteger(it.costs[i]) && it.costs[i] > 0).toBe(true);
        if (i) expect(it.costs[i]).toBeGreaterThan(it.costs[i - 1]);
      }
      expect(['gear', 'reef']).toContain(it.category);
      expect(it.category === 'reef').toBe(it.effect.kind === 'reef_piece');
    }
  });
  it('có đủ 3 thiết bị phụ (oxy, đèn, chân vịt) với hiệu ứng trong khoảng đã chốt', () => {
    const gear = ITEMS.filter((i) => i.category === 'gear');
    const o2 = gear.find((i) => i.effect.kind === 'oxygen_bonus')!;
    const lamp = gear.find((i) => i.effect.kind === 'lamp_bonus')!;
    const fins = gear.find((i) => i.effect.kind === 'speed_bonus')!;
    expect(o2.id).toBe('o2_reserve');
    expect(o2.costs.length).toBeGreaterThan(1);
    if (o2.effect.kind === 'oxygen_bonus') (expect(o2.effect.seconds).toBeGreaterThanOrEqual(15), expect(o2.effect.seconds).toBeLessThanOrEqual(20));
    if (lamp.effect.kind === 'lamp_bonus') (expect(lamp.effect.rangeMul).toBeGreaterThanOrEqual(1.1), expect(lamp.effect.rangeMul).toBeLessThanOrEqual(1.2));
    if (fins.effect.kind === 'speed_bonus') (expect(fins.effect.mul).toBeGreaterThanOrEqual(1.05), expect(fins.effect.mul).toBeLessThanOrEqual(1.08));
  });
  it('món rẻ nhất 50–70 Điểm Xanh (mua được trong ngày chơi đầu tiên)', () => {
    const cheapest = Math.min(...ITEMS.map((i) => i.costs[0]));
    expect(cheapest).toBeGreaterThanOrEqual(50);
    expect(cheapest).toBeLessThanOrEqual(70);
  });
  it('đồ trang trí có mảnh khác nhau, có ≥ 6 loại', () => {
    const pieces = ITEMS.filter((i) => i.category === 'reef').map((i) => (i.effect.kind === 'reef_piece' ? i.effect.piece : ''));
    expect(pieces.length).toBeGreaterThanOrEqual(6);
    expect(new Set(pieces).size).toBe(pieces.length);
  });
  it('reefStages: 5–7 mốc, bắt đầu từ 0, tăng dần, nameKey có trong i18n', () => {
    expect(STAGES.length).toBeGreaterThanOrEqual(5);
    expect(STAGES.length).toBeLessThanOrEqual(7);
    expect(STAGES[0].minGreenTotal).toBe(0);
    for (let i = 1; i < STAGES.length; i++) expect(STAGES[i].minGreenTotal).toBeGreaterThan(STAGES[i - 1].minGreenTotal);
    for (const s of STAGES) expect(hasKey(s.nameKey), s.nameKey).toBe(true);
  });
});
