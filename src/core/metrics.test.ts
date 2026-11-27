import { describe, expect, it } from 'vitest';
import {
  CSV_ANSWERS_HEADER,
  CSV_DIVES_HEADER,
  CSV_READMORE_HEADER,
  CSV_SUMMARY_HEADER,
  CSV_TABLE_ANSWERS,
  CSV_TABLE_DIVES,
  CSV_TABLE_READMORE,
  defaultMetrics,
  isoDay,
  localDateTime,
  metricsCsvRows,
  recordDive,
  recordPlayDay,
  recordReadMore,
  summarizeMetrics,
} from './metrics';
import { buildTestForm, scoreTest } from './prepost';
import { defaultSave } from './save';
import { parseCsv, toCsv } from './csv';
import { METRICS_MAX_DIVES, type DiveSummaryLite, type Question } from './types';

const dive = (o: Partial<DiveSummaryLite> = {}): DiveSummaryLite => ({
  region: 'mien_trung',
  tier: 1,
  photos: [
    { speciesId: 'ca_khoang_co', stars: 2, isNew: true },
    { speciesId: null, stars: 0, isNew: false },
  ],
  newSpecies: ['ca_khoang_co'],
  trash: 1,
  coralHits: 0,
  seconds: 95.6,
  startedAt: 0,
  night: false,
  reason: 'surface',
  ...o,
});

describe('defaultMetrics', () => {
  it('giữ nguyên dạng mặc định', () => {
    expect(defaultMetrics()).toEqual({ firstDay: null, days: [], dives: 0, diveLog: [], readMore: {} });
  });
});

describe('recordPlayDay', () => {
  it('ngày đầu tiên, không trùng, tăng dần', () => {
    let m = defaultMetrics();
    m = recordPlayDay(m, '20261126');
    m = recordPlayDay(m, '20261126');
    m = recordPlayDay(m, '20261128');
    m = recordPlayDay(m, '20261127');
    expect(m.firstDay).toBe('20261126');
    expect(m.days).toEqual(['20261126', '20261127', '20261128']);
  });
  it('đồng hồ máy lùi ngày → firstDay vẫn là ngày sớm nhất', () => {
    const m = recordPlayDay(recordPlayDay(defaultMetrics(), '20261126'), '20261120');
    expect(m.firstDay).toBe('20261120');
    expect(m.days).toEqual(['20261120', '20261126']);
  });
  it('khóa ngày sai → bỏ qua; không sửa đối số', () => {
    const m0 = defaultMetrics();
    expect(recordPlayDay(m0, 'hôm nay')).toBe(m0);
    recordPlayDay(m0, '20261126');
    expect(m0).toEqual(defaultMetrics());
  });
});

describe('recordDive', () => {
  it('đếm lượt, ghi nhật ký, cộng ngày chơi', () => {
    const m = recordDive(defaultMetrics(), dive(), '20261126');
    expect(m.dives).toBe(1);
    expect(m.diveLog).toEqual([{ day: '20261126', seconds: 96, region: 'mien_trung', tier: 1, newSpecies: 1, photos: 1 }]);
    expect(m.days).toEqual(['20261126']);
    expect(m.firstDay).toBe('20261126');
  });
  it(`giữ tối đa ${METRICS_MAX_DIVES} lượt gần nhất, dives vẫn đếm đủ`, () => {
    let m = defaultMetrics();
    for (let i = 0; i < METRICS_MAX_DIVES + 7; i++) m = recordDive(m, dive({ seconds: i }), '20261126');
    expect(m.dives).toBe(METRICS_MAX_DIVES + 7);
    expect(m.diveLog).toHaveLength(METRICS_MAX_DIVES);
    expect(m.diveLog[0].seconds).toBe(7);
    expect(m.diveLog[METRICS_MAX_DIVES - 1].seconds).toBe(METRICS_MAX_DIVES + 6);
  });
  it('không sửa đối số', () => {
    const m0 = defaultMetrics();
    recordDive(m0, dive(), '20261126');
    expect(m0).toEqual(defaultMetrics());
  });
});

describe('recordReadMore', () => {
  it('đếm theo loài', () => {
    let m = recordReadMore(defaultMetrics(), 'rua_xanh');
    m = recordReadMore(m, 'rua_xanh');
    m = recordReadMore(m, 'bo_bien');
    expect(m.readMore).toEqual({ rua_xanh: 2, bo_bien: 1 });
    expect(recordReadMore(m, '')).toBe(m);
  });
});

describe('metricsCsvRows', () => {
  const bank: Question[] = Array.from({ length: 10 }, (_, i) => ({ id: `q${i}`, speciesId: null, stem: `Câu ${i}`, options: ['a', 'b', 'c', 'd'], answer: 1, explanation: 'x', reviewed: false }));

  function sample() {
    const s = defaultSave();
    let m = s.metrics;
    m = recordPlayDay(m, '20261126');
    m = recordDive(m, dive({ seconds: 100 }), '20261126');
    m = recordDive(m, dive({ seconds: 51, region: 'khoi_xa', tier: 2, newSpecies: [], photos: [] }), '20261127');
    m = recordReadMore(recordReadMore(recordReadMore(m, 'rua_xanh'), 'rua_xanh'), 'ca_ngua_den');
    s.metrics = m;
    s.species = { ca_khoang_co: { count: 2, bestStars: 2, firstSeen: 1 }, rua_xanh: { count: 1, bestStars: 3, firstSeen: 2 } };
    const pre = buildTestForm(bank, 'pretest');
    s.prepost.pre = scoreTest(
      pre,
      pre.map((q, i) => (i < 4 ? q.answer : -1)),
      300,
      new Date(2026, 10, 26, 8, 5),
    );
    return s;
  }

  it('dòng 1 = tiêu đề, dòng 2 = tổng hợp của máy', () => {
    const rows = metricsCsvRows(sample(), 46, bank);
    expect(rows[0]).toEqual([...CSV_SUMMARY_HEADER]);
    expect(rows[1]).toHaveLength(CSV_SUMMARY_HEADER.length);
    const v = Object.fromEntries(CSV_SUMMARY_HEADER.map((h, i) => [h, rows[1][i]]));
    expect(v['Phiên bản bảng']).toBe(1);
    expect(v['Ngày chơi đầu tiên']).toBe('2026-11-26');
    expect(v['Ngày chơi gần nhất']).toBe('2026-11-27');
    expect(v['Số ngày có chơi']).toBe(2);
    expect(v['Các ngày có chơi']).toBe('2026-11-26; 2026-11-27');
    expect(v['Số lượt lặn']).toBe(2);
    expect(v['Tổng thời gian lặn (giây)']).toBe(151);
    expect(v['Thời gian lặn trung bình (giây)']).toBe(76);
    expect(v['Số loài đã ghi nhận']).toBe(2);
    expect(v['Tổng số loài']).toBe(46);
    expect(v['Tổng sao']).toBe(5);
    expect(v['Số lần mở Đọc thêm']).toBe(3);
    expect(v['Số loài đã mở Đọc thêm']).toBe(2);
    expect(v['Pretest - điểm']).toBe(4);
    expect(v['Pretest - tổng số câu']).toBe(10);
    expect(v['Pretest - thời điểm làm']).toBe('2026-11-26 08:05');
    expect(v['Pretest - thời gian làm (giây)']).toBe(300);
    expect(v['Posttest - điểm']).toBeNull();
  });

  it('các bảng chi tiết: lượt lặn, Đọc thêm, câu trả lời', () => {
    const rows = metricsCsvRows(sample(), 46, bank);
    const at = (title: string) => rows.findIndex((r) => r[0] === title);
    const d = at(CSV_TABLE_DIVES);
    expect(rows[d - 1]).toEqual([]);
    expect(rows[d + 1]).toEqual([...CSV_DIVES_HEADER]);
    expect(rows[d + 2]).toEqual([1, '2026-11-26', 100, 'mien_trung', 1, 1, 1]);
    expect(rows[d + 3]).toEqual([2, '2026-11-27', 51, 'khoi_xa', 2, 0, 0]);
    const r = at(CSV_TABLE_READMORE);
    expect(rows[r + 1]).toEqual([...CSV_READMORE_HEADER]);
    expect(rows.slice(r + 2, r + 4)).toEqual([
      ['ca_ngua_den', 1],
      ['rua_xanh', 2],
    ]);
    const a = at(CSV_TABLE_ANSWERS);
    expect(rows[a + 1]).toEqual([...CSV_ANSWERS_HEADER]);
    const ans = rows.slice(a + 2);
    expect(ans).toHaveLength(10);
    expect(ans.filter((x) => x[4] === 1)).toHaveLength(4);
    expect(ans[9][3]).toBe('');
    expect(ans[0][0]).toBe('pretest');
    expect(['A', 'B', 'C', 'D']).toContain(ans[0][3]);
  });

  it('không có ngân hàng câu → cột Đúng để trống', () => {
    const rows = metricsCsvRows(sample(), 46);
    const a = rows.findIndex((r) => r[0] === CSV_TABLE_ANSWERS);
    expect(rows.slice(a + 2).every((x) => x[4] === null)).toBe(true);
  });

  it('bộ lưu mới (chưa chơi) và dữ liệu hỏng không làm lỗi', () => {
    const rows = metricsCsvRows(defaultSave(), 46);
    expect(rows[1][1]).toBe('');
    expect(rows[1][5]).toBe(0);
    const bad = defaultSave();
    (bad.metrics as unknown as Record<string, unknown>).diveLog = [{}, null];
    (bad.prepost as Record<string, unknown>).pre = { score: 'x' };
    expect(() => metricsCsvRows(bad, 46)).not.toThrow();
    expect(summarizeMetrics(bad, 46).pre).toBeNull();
  });

  it('qua toCsv: có BOM, đọc lại được, tiếng Việt giữ nguyên', () => {
    const csv = toCsv(metricsCsvRows(sample(), 46, bank));
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const back = parseCsv(csv);
    expect(back[0][0]).toBe('Phiên bản bảng');
    expect(back[1][4]).toBe('2026-11-26; 2026-11-27');
    // mọi số là số nguyên
    for (const row of metricsCsvRows(sample(), 46, bank)) for (const c of row) if (typeof c === 'number') expect(Number.isInteger(c)).toBe(true);
  });
});

describe('định dạng ngày', () => {
  it('isoDay / localDateTime', () => {
    expect(isoDay('20261126')).toBe('2026-11-26');
    expect(isoDay('x')).toBe('');
    expect(isoDay(null)).toBe('');
    expect(localDateTime(new Date(2026, 0, 2, 3, 4).toISOString())).toBe('2026-01-02 03:04');
    expect(localDateTime('không phải ngày')).toBe('');
  });
});
