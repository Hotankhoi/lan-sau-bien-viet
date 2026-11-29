import { describe, expect, it } from 'vitest';
import { canCheer, cheerCounts, classGoalProgress, currentMilestone, isCheerId, parseCheerLog, rankBoard, reachedMilestones } from './progress';
import { CHEER_IDS, CLASS_MILESTONES } from '../types';

describe('classGoalProgress', () => {
  it('mục tiêu rác so với trashTotal, mục tiêu Điểm Xanh so với greenPointsTotal', () => {
    expect(classGoalProgress({ goal: { kind: 'trash', target: 1000 }, trashTotal: 250, greenPointsTotal: 9999 })).toEqual({ value: 250, target: 1000, pct: 25, done: false });
    expect(classGoalProgress({ goal: { kind: 'green', target: 20 }, trashTotal: 0, greenPointsTotal: 10 })).toEqual({ value: 10, target: 20, pct: 50, done: false });
  });
  it('vượt mục tiêu → 100 %, done; dữ liệu hỏng không làm lỗi', () => {
    expect(classGoalProgress({ goal: { kind: 'green', target: 10 }, trashTotal: 0, greenPointsTotal: 35 })).toMatchObject({ pct: 100, done: true, value: 35 });
    expect(classGoalProgress({ goal: { kind: 'trash', target: 0 }, trashTotal: Number.NaN, greenPointsTotal: 0 })).toEqual({ value: 0, target: 1, pct: 0, done: false });
  });
  it('làm tròn xuống: 24,9 % chưa tới mốc 25', () => {
    expect(classGoalProgress({ goal: { kind: 'trash', target: 1000 }, trashTotal: 249, greenPointsTotal: 0 }).pct).toBe(24);
  });
});

describe('mốc cổ vũ', () => {
  it('các mốc đã đạt + mốc cao nhất', () => {
    expect(reachedMilestones(0)).toEqual([]);
    expect(reachedMilestones(24)).toEqual([]);
    expect(reachedMilestones(25)).toEqual([25]);
    expect(reachedMilestones(80)).toEqual([25, 50, 75]);
    expect(reachedMilestones(100)).toEqual([...CLASS_MILESTONES]);
    expect(currentMilestone(10)).toBeNull();
    expect(currentMilestone(60)).toBe(50);
  });
  it('mỗi máy cổ vũ một lần cho mỗi mốc mới', () => {
    expect(canCheer(null, 10)).toBe(false);
    expect(canCheer(null, 30)).toBe(true);
    expect(canCheer(25, 30)).toBe(false);
    expect(canCheer(25, 55)).toBe(true);
    expect(canCheer(100, 100)).toBe(false);
  });
  it('đếm biểu tượng theo đúng thứ tự CHEER_IDS, bỏ id lạ', () => {
    const c = cheerCounts({ clap: 3, heart: 1, la: 99 } as Record<string, number>);
    expect(c.map((x) => x.id)).toEqual([...CHEER_IDS]);
    expect(c.find((x) => x.id === 'clap')?.n).toBe(3);
    expect(c.find((x) => x.id === 'wave')?.n).toBe(0);
    expect(c.some((x) => (x.id as string) === 'la')).toBe(false);
    expect(isCheerId('turtle')).toBe(true);
    expect(isCheerId('xin chao')).toBe(false);
  });
  it('đọc nhật ký cổ vũ: chỉ giữ giá trị là mốc hợp lệ', () => {
    expect(parseCheerLog({ a: 25, b: 33, c: 'x', d: 100 })).toEqual({ a: 25, d: 100 });
    expect(parseCheerLog(null)).toEqual({});
    expect(parseCheerLog([25])).toEqual({});
  });
});

describe('rankBoard', () => {
  it('xếp giảm dần theo Điểm Xanh, cùng điểm cùng hạng, đánh dấu lớp mình', () => {
    const rows = rankBoard(
      [
        { id: 'a', name: '10A1', greenPointsTotal: 40 },
        { id: 'b', name: '10A2', greenPointsTotal: 90 },
        { id: 'c', name: '11B1', greenPointsTotal: 40 },
        { id: 'd', name: '12C', greenPointsTotal: 5 },
      ],
      'c',
    );
    expect(rows.map((r) => [r.rank, r.name, r.points, r.mine])).toEqual([
      [1, '10A2', 90, false],
      [2, '10A1', 40, false],
      [2, '11B1', 40, true],
      [4, '12C', 5, false],
    ]);
  });
  it('chỉ có tên lớp + điểm (không trường nào khác)', () => {
    const [r] = rankBoard([{ id: 'a', name: '10A1', greenPointsTotal: 1 }], null);
    expect(Object.keys(r).sort()).toEqual(['id', 'mine', 'name', 'points', 'rank']);
  });
});
