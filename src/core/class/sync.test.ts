import { describe, expect, it } from 'vitest';
import { applySynced, clampInt, computeSync, linkStatus, newClassLink, pendingDeltas, type SyncSource } from './sync';
import { MAX_GREEN_PER_SYNC, MAX_TRASH_PER_SYNC, SPECIES_MAX } from '../types';

const save = (over: Partial<SyncSource> = {}): SyncSource => ({
  species: { ca_ngua_den: { bestStars: 2 }, rua_xanh: { bestStars: 3 }, bach_tuoc_dom_xanh: { bestStars: 1 } },
  greenTotal: 120,
  stats: { trashTotal: 14 },
  ...over,
});

describe('computeSync', () => {
  it('số loài, tổng sao cao nhất, danh sách loài (sắp xếp), phần điểm mới kể từ lần trước', () => {
    const p = computeSync(save(), { syncedGreen: 100, syncedTrash: 10 });
    expect(p).toEqual({ speciesCount: 3, stars: 6, found: ['bach_tuoc_dom_xanh', 'ca_ngua_den', 'rua_xanh'], greenDelta: 20, trashDelta: 4 });
  });

  it('kẹp phần tăng theo MAX_*_PER_SYNC (phần dư gửi lần sau)', () => {
    const s = save({ greenTotal: MAX_GREEN_PER_SYNC * 2 + 7, stats: { trashTotal: MAX_TRASH_PER_SYNC + 5 } });
    const link = { syncedGreen: 0, syncedTrash: 0 };
    const p1 = computeSync(s, link);
    expect(p1.greenDelta).toBe(MAX_GREEN_PER_SYNC);
    expect(p1.trashDelta).toBe(MAX_TRASH_PER_SYNC);
    const l2 = applySynced(link, p1);
    const p2 = computeSync(s, l2);
    expect(p2.greenDelta).toBe(MAX_GREEN_PER_SYNC);
    expect(p2.trashDelta).toBe(5);
    const l3 = applySynced(l2, p2);
    expect(computeSync(s, l3).greenDelta).toBe(7);
    const l4 = applySynced(l3, computeSync(s, l3));
    expect(pendingDeltas(s, l4)).toEqual({ green: 0, trash: 0 });
    expect(computeSync(s, l4)).toMatchObject({ greenDelta: 0, trashDelta: 0 });
  });

  it('điểm ít hơn lúc đã đồng bộ (khôi phục bản sao lưu cũ) → không gửi số âm', () => {
    const p = computeSync(save({ greenTotal: 10, stats: { trashTotal: 1 } }), { syncedGreen: 100, syncedTrash: 10 });
    expect(p.greenDelta).toBe(0);
    expect(p.trashDelta).toBe(0);
  });

  it('bỏ id loài lạ/không hợp lệ, sao ngoài 0–3 bị kẹp, tối đa SPECIES_MAX loài', () => {
    const species: SyncSource['species'] = { ca_ngua_den: { bestStars: 9 }, 'Không-hợp-lệ': { bestStars: 3 }, la_lam: { bestStars: 2 }, rua_xanh: { bestStars: -1 } };
    const p = computeSync(save({ species }), { syncedGreen: 0, syncedTrash: 0 }, (id) => id !== 'la_lam');
    expect(p.found).toEqual(['ca_ngua_den', 'rua_xanh']);
    expect(p.stars).toBe(3);
    const many: SyncSource['species'] = {};
    for (let i = 0; i < SPECIES_MAX + 20; i++) many[`loai_${String(i).padStart(3, '0')}`] = { bestStars: 3 };
    const q = computeSync(save({ species: many }), { syncedGreen: 0, syncedTrash: 0 });
    expect(q.speciesCount).toBe(SPECIES_MAX);
    expect(q.found).toHaveLength(SPECIES_MAX);
    expect(q.stars).toBe(SPECIES_MAX * 3);
  });

  it('mọi số đều là số nguyên không âm (rules kiểm tra kiểu)', () => {
    const p = computeSync(save({ greenTotal: 10.7, stats: { trashTotal: Number.NaN } }), { syncedGreen: 0.2, syncedTrash: 0 });
    expect(Number.isInteger(p.greenDelta)).toBe(true);
    expect(p.trashDelta).toBe(0);
  });
});

describe('applySynced', () => {
  it('chỉ cộng phần đã gửi, giữ nguyên các trường khác, không sửa bản cũ', () => {
    const link = { classId: 'x', syncedGreen: 5, syncedTrash: 1 };
    const out = applySynced(link, { greenDelta: 10, trashDelta: 2 });
    expect(out).toEqual({ classId: 'x', syncedGreen: 15, syncedTrash: 3 });
    expect(link.syncedGreen).toBe(5);
  });
});

describe('newClassLink', () => {
  it('điểm đang có KHÔNG cộng cho lớp: synced* = số hiện có', () => {
    const l = newClassLink({ id: 'c'.repeat(20), joinCode: 'K7M2QX', name: '10A1' }, 'Cá Heo 07', 'uid1', 1000, { greenTotal: 250, stats: { trashTotal: 33 } });
    expect(l).toEqual({ classId: 'c'.repeat(20), joinCode: 'K7M2QX', className: '10A1', nickname: 'Cá Heo 07', uid: 'uid1', joinedAt: 1000, syncedGreen: 250, syncedTrash: 33 });
    expect(computeSync(save({ greenTotal: 250, stats: { trashTotal: 33 } }), l)).toMatchObject({ greenDelta: 0, trashDelta: 0 });
  });
});

describe('linkStatus', () => {
  it('chưa vào lớp / uid khớp / uid khác (đổi máy) hoặc chưa có uid', () => {
    expect(linkStatus(null, 'a')).toBe('none');
    expect(linkStatus({ uid: 'a' }, 'a')).toBe('ok');
    expect(linkStatus({ uid: 'a' }, 'b')).toBe('stale');
    expect(linkStatus({ uid: 'a' }, null)).toBe('stale');
  });
});

describe('clampInt', () => {
  it('kẹp và làm tròn xuống', () => {
    expect(clampInt(5.9, 0, 10)).toBe(5);
    expect(clampInt(-3, 0, 10)).toBe(0);
    expect(clampInt(99, 0, 10)).toBe(10);
    expect(clampInt('7', 0, 10)).toBe(0);
  });
});
