/**
 * Đo lường cho đợt thử nghiệm (mục 5.8) – LUỒNG E sở hữu file này.
 * Chỉ ghi cục bộ, ẩn danh, không gửi đi đâu. Hàm thuần: nhận dữ liệu cũ, trả dữ liệu mới (không sửa đối số).
 *
 * Bảng CSV (xem metricsCsvRows) – một file cho một máy:
 *   Dòng 1 = tiêu đề, dòng 2 = số liệu tổng hợp của máy (1 dòng = 1 máy → gộp nhiều máy chỉ cần chép dòng 2).
 *   Sau một dòng trống là các bảng chi tiết, mỗi bảng có dòng tên bảng + dòng tiêu đề riêng:
 *   lượt lặn, "Đọc thêm" theo loài, câu trả lời bài kiểm tra trước/sau.
 * Mọi số đều là số nguyên (Excel tiếng Việt dùng dấu phẩy làm dấu thập phân → tránh số lẻ).
 * Tiêu đề cột là định dạng file cố định (không dịch theo ngôn ngữ giao diện) để gộp file của nhiều máy.
 */
import { METRICS_MAX_DIVES, type DayKey, type DiveLogEntry, type DiveSummaryLite, type Metrics, type Question, type SaveData, type TestScore } from './types';
import { answerCorrectness, isTestScore, OPTION_LETTERS, type TestMode } from './prepost';

export function defaultMetrics(): Metrics {
  return { firstDay: null, days: [], dives: 0, diveLog: [], readMore: {} };
}

const DAY_RE = /^\d{8}$/;
const isDay = (d: unknown): d is DayKey => typeof d === 'string' && DAY_RE.test(d);
const int = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0);

/** Ghi nhận một ngày có mở game chơi: firstDay = ngày sớm nhất, days không trùng, tăng dần. */
export function recordPlayDay(m: Metrics, day: DayKey): Metrics {
  if (!isDay(day)) return m;
  const days = [...new Set([...m.days.filter(isDay), day])].sort();
  const firstDay = [m.firstDay, day].filter(isDay).sort()[0];
  return { ...m, firstDay, days };
}

/**
 * Ghi nhận một lượt lặn: dives + 1, thêm một dòng nhật ký (giữ tối đa METRICS_MAX_DIVES dòng gần nhất).
 * Ngày lặn cũng tính là ngày có chơi (trường hợp để máy mở qua nửa đêm).
 */
export function recordDive(m: Metrics, dive: DiveSummaryLite, day: DayKey): Metrics {
  const entry: DiveLogEntry = {
    day,
    seconds: int(dive.seconds),
    region: dive.region,
    tier: dive.tier,
    newSpecies: dive.newSpecies.length,
    photos: dive.photos.filter((p) => p.speciesId !== null).length,
  };
  const diveLog = [...m.diveLog, entry];
  if (diveLog.length > METRICS_MAX_DIVES) diveLog.splice(0, diveLog.length - METRICS_MAX_DIVES);
  return { ...recordPlayDay(m, day), dives: int(m.dives) + 1, diveLog };
}

/** Ghi nhận một lần mở "Đọc thêm". */
export function recordReadMore(m: Metrics, speciesId: string): Metrics {
  if (!speciesId) return m;
  return { ...m, readMore: { ...m.readMore, [speciesId]: int(m.readMore[speciesId]) + 1 } };
}

// ---------------------------------------------------------------------------
// Tổng hợp + CSV
// ---------------------------------------------------------------------------

/** "20261126" → "2026-11-26" (Excel nhận là ngày). Khóa sai → chuỗi rỗng. */
export function isoDay(k: DayKey | null | undefined): string {
  return isDay(k) ? `${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6, 8)}` : '';
}

const pad = (n: number) => String(n).padStart(2, '0');
/** ISO (UTC) → "YYYY-MM-DD HH:MM" theo giờ máy. Sai → chuỗi rỗng. */
export function localDateTime(iso: string | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export interface MetricsSummary {
  firstDay: string;
  lastDay: string;
  playDays: number;
  days: string[];
  dives: number;
  /** số lượt có trong nhật ký (≤ METRICS_MAX_DIVES) – cơ sở tính thời gian */
  loggedDives: number;
  totalSeconds: number;
  avgSeconds: number;
  speciesFound: number;
  totalSpecies: number;
  totalStars: number;
  readMoreTotal: number;
  readMoreSpecies: number;
  pre: TestScore | null;
  post: TestScore | null;
}

/** Số liệu chính (dùng cho màn xem trước và dòng tổng hợp CSV). Đọc phòng thủ: dữ liệu hỏng → 0/rỗng. */
export function summarizeMetrics(save: SaveData, totalSpecies: number): MetricsSummary {
  const m = save.metrics ?? defaultMetrics();
  const days = (Array.isArray(m.days) ? m.days.filter(isDay) : []).sort();
  const log = Array.isArray(m.diveLog) ? m.diveLog : [];
  const totalSeconds = log.reduce((s, e) => s + int(e?.seconds), 0);
  const readMore = m.readMore ?? {};
  const pp = save.prepost ?? {};
  return {
    firstDay: isoDay(isDay(m.firstDay) ? m.firstDay : days[0]),
    lastDay: isoDay(days[days.length - 1]),
    playDays: days.length,
    days: days.map(isoDay),
    dives: int(m.dives),
    loggedDives: log.length,
    totalSeconds,
    avgSeconds: log.length ? Math.round(totalSeconds / log.length) : 0,
    speciesFound: Object.keys(save.species ?? {}).length,
    totalSpecies: int(totalSpecies),
    totalStars: Object.values(save.species ?? {}).reduce((s, r) => s + int(r?.bestStars), 0),
    readMoreTotal: Object.values(readMore).reduce((s, n) => s + int(n), 0),
    readMoreSpecies: Object.values(readMore).filter((n) => int(n) > 0).length,
    pre: isTestScore(pp.pre) ? pp.pre : null,
    post: isTestScore(pp.post) ? pp.post : null,
  };
}

/** Phiên bản định dạng bảng CSV (tăng khi đổi cột). */
export const METRICS_CSV_VERSION = 1;

export const CSV_SUMMARY_HEADER = [
  'Phiên bản bảng',
  'Ngày chơi đầu tiên',
  'Ngày chơi gần nhất',
  'Số ngày có chơi',
  'Các ngày có chơi',
  'Số lượt lặn',
  'Số lượt trong bảng lượt lặn',
  'Tổng thời gian lặn (giây)',
  'Thời gian lặn trung bình (giây)',
  'Số loài đã ghi nhận',
  'Tổng số loài',
  'Tổng sao',
  'Số lần mở Đọc thêm',
  'Số loài đã mở Đọc thêm',
  'Pretest - điểm',
  'Pretest - tổng số câu',
  'Pretest - thời điểm làm',
  'Pretest - thời gian làm (giây)',
  'Posttest - điểm',
  'Posttest - tổng số câu',
  'Posttest - thời điểm làm',
  'Posttest - thời gian làm (giây)',
] as const;

export const CSV_TABLE_DIVES = 'Bảng: Lượt lặn';
export const CSV_DIVES_HEADER = ['Lượt', 'Ngày', 'Thời gian (giây)', 'Vùng biển', 'Tầng', 'Số loài mới', 'Số ảnh có sinh vật'] as const;
export const CSV_TABLE_READMORE = 'Bảng: Đọc thêm theo loài';
export const CSV_READMORE_HEADER = ['Mã loài', 'Số lần mở Đọc thêm'] as const;
export const CSV_TABLE_ANSWERS = 'Bảng: Câu trả lời bài kiểm tra';
export const CSV_ANSWERS_HEADER = ['Bài', 'Thứ tự câu', 'Mã câu', 'Lựa chọn', 'Đúng (1/0)'] as const;

type Row = (string | number | null)[];

function testCells(t: TestScore | null): Row {
  return t ? [int(t.score), int(t.total), localDateTime(t.at), int(t.durationSec)] : [null, null, null, null];
}

/**
 * Các dòng CSV (đã gồm dòng tiêu đề) cho màn "Xuất dữ liệu thử nghiệm".
 * @param bank ngân hàng câu bài kiểm tra trước/sau – có thì điền cột "Đúng (1/0)" từng câu.
 */
export function metricsCsvRows(save: SaveData, totalSpecies: number, bank?: readonly Question[]): Row[] {
  const s = summarizeMetrics(save, totalSpecies);
  const rows: Row[] = [
    [...CSV_SUMMARY_HEADER],
    [
      METRICS_CSV_VERSION,
      s.firstDay,
      s.lastDay,
      s.playDays,
      s.days.join('; '),
      s.dives,
      s.loggedDives,
      s.totalSeconds,
      s.avgSeconds,
      s.speciesFound,
      s.totalSpecies,
      s.totalStars,
      s.readMoreTotal,
      s.readMoreSpecies,
      ...testCells(s.pre),
      ...testCells(s.post),
    ],
  ];

  // lượt lặn: số thứ tự lượt tính cả các lượt cũ đã bị cắt khỏi nhật ký
  const log = Array.isArray(save.metrics?.diveLog) ? save.metrics.diveLog : [];
  const offset = Math.max(0, s.dives - log.length);
  rows.push([], [CSV_TABLE_DIVES], [...CSV_DIVES_HEADER]);
  log.forEach((e, i) => rows.push([offset + i + 1, isoDay(e?.day), int(e?.seconds), e?.region ?? '', int(e?.tier), int(e?.newSpecies), int(e?.photos)]));

  rows.push([], [CSV_TABLE_READMORE], [...CSV_READMORE_HEADER]);
  const rm = Object.entries(save.metrics?.readMore ?? {})
    .filter(([, n]) => int(n) > 0)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  for (const [id, n] of rm) rows.push([id, int(n)]);

  rows.push([], [CSV_TABLE_ANSWERS], [...CSV_ANSWERS_HEADER]);
  const tests: [TestMode, TestScore | null][] = [
    ['pretest', s.pre],
    ['posttest', s.post],
  ];
  for (const [mode, t] of tests) {
    if (!t) continue;
    const ok = bank ? answerCorrectness(t, bank, mode) : t.order.map(() => null);
    t.order.forEach((id, i) => {
      const a = t.answers[i];
      const letter = typeof a === 'number' && a >= 0 ? (OPTION_LETTERS[a] ?? String(a + 1)) : '';
      rows.push([mode, i + 1, id, letter, ok[i] === null || ok[i] === undefined ? null : ok[i] ? 1 : 0]);
    });
  }
  return rows;
}
