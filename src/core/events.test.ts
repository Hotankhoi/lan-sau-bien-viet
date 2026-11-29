import { describe, expect, it } from 'vitest';
import speciesJson from '../themes/bien-viet/species.json';
import ecosystemsJson from '../themes/bien-viet/ecosystems.json';
import themeJson from '../themes/bien-viet/theme.json';
import eventsJson from '../themes/bien-viet/events.json';
import type { DiveSummaryLite, EventState, Tier } from './types';
import { defaultEvents, migrateEvents } from './save';
import {
  activeEvents,
  applyEventDive,
  claimEvent,
  claimEventKey,
  endOf,
  eventKey,
  eventProgress,
  isActiveOn,
  isMonthDay,
  markSeen,
  nextStart,
  occurrenceYear,
  parseEventKey,
  parseTodayParam,
  unclaimedPastRewards,
  unseenActive,
  upcomingEvents,
  validateEvents,
  type SeasonEvent,
} from './events';
import type { StoryRefs } from './story';

const EVENTS = eventsJson as SeasonEvent[];
const REFS: StoryRefs = {
  species: (speciesJson as { id: string; region: string; tier: Tier; ecosystem: string }[]).map((s) => ({ id: s.id, region: s.region, tier: s.tier, ecosystem: s.ecosystem })),
  regions: themeJson.regions.map((r) => ({ id: r.id, tiers: r.tiers as Tier[] })),
  ecosystems: ecosystemsJson.map((e) => e.id),
  characters: [],
};

let clock = 1_900_000_000_000;
function dive(over: Partial<DiveSummaryLite> = {}): DiveSummaryLite {
  clock += 600_000;
  return { region: 'mien_trung', tier: 1, photos: [], newSpecies: [], trash: 0, coralHits: 0, seconds: 120, startedAt: clock, night: false, reason: 'surface', ...over };
}
const ids = (day: string) => activeEvents(EVENTS, day).map((e) => e.id);

function ev(id: string, start: string, end: string, mission?: SeasonEvent['mission']): SeasonEvent {
  return { id, icon: '🎉', start, end, title: { vi: id }, summary: { vi: 'Giới thiệu' }, mission, reviewed: false, scienceStatus: 'CAN_XAC_MINH', sources: [] };
}

describe('events – dữ liệu thật', () => {
  it('events.json hợp lệ: Tuần lễ Biển và Hải đảo Việt Nam 1–8/6, Ngày Đại dương Thế giới 8/6, chưa duyệt, có tiếng Anh', () => {
    expect(validateEvents(EVENTS, REFS)).toEqual([]);
    const week = EVENTS.find((e) => e.id === 'tuan_le_bien_dao')!;
    const day = EVENTS.find((e) => e.id === 'ngay_dai_duong')!;
    expect([week.start, week.end]).toEqual(['06-01', '06-08']);
    expect([day.start, day.end]).toEqual(['06-08', '06-08']);
    expect(week.title.vi).toBe('Tuần lễ Biển và Hải đảo Việt Nam');
    expect(day.title.vi).toBe('Ngày Đại dương Thế giới');
    for (const e of EVENTS) {
      expect(e.reviewed).toBe(false);
      expect(e.scienceStatus).toBe('CAN_XAC_MINH');
      for (const tx of [e.title, e.summary, ...(e.body ?? []), ...(e.mission ? [e.mission.text] : [])]) expect(tx.en?.trim()).toBeTruthy();
      // khóa lưu "<id>:<năm>" phải qua được migrate của save.ts
      const st: EventState = { ...defaultEvents(), progress: { [`${e.id}:2027`]: 3 } };
      expect(migrateEvents(st).progress).toEqual(st.progress);
    }
  });
  it('biên ngày: 31/5 không có, 1/6 và 7/6 có tuần lễ, 8/6 cả hai cùng bật, 9/6 hết', () => {
    expect(ids('20270531')).toEqual([]);
    expect(ids('20270601')).toEqual(['tuan_le_bien_dao']);
    expect(ids('20270603')).toEqual(['tuan_le_bien_dao']);
    expect(ids('20270607')).toEqual(['tuan_le_bien_dao']);
    expect(ids('20270608')).toEqual(['tuan_le_bien_dao', 'ngay_dai_duong']);
    expect(ids('20270609')).toEqual([]);
  });
  it('ngoài mùa không có gì; lặp lại mỗi năm (kể cả năm nhuận)', () => {
    for (const d of ['20261128', '20270101', '20271231', '20280229', '20270815']) expect(ids(d)).toEqual([]);
    expect(ids('20280608')).toEqual(['tuan_le_bien_dao', 'ngay_dai_duong']);
    expect(ids('20310601')).toEqual(['tuan_le_bien_dao']);
  });
});

describe('events – lịch', () => {
  it('isMonthDay: chỉ "MM-DD" có thật (cho phép 02-29)', () => {
    expect(isMonthDay('06-01')).toBe(true);
    expect(isMonthDay('02-29')).toBe(true);
    for (const s of ['6-1', '13-01', '02-30', '04-31', '00-10', '06-00', 601, null]) expect(isMonthDay(s)).toBe(false);
  });
  it('ngày sai → không bật', () => {
    expect(isActiveOn(ev('x', '06-01', '06-08'), '2027063')).toBe(false);
    expect(isActiveOn(ev('x', '06-01', '06-08'), '20270631')).toBe(false);
    expect(isActiveOn(ev('x', '6-1', '06-08'), '20270603')).toBe(false);
  });
  it('năm nhuận: khoảng 28/2–1/3 gồm 29/2; sự kiện "02-29" chỉ bật năm nhuận', () => {
    const feb = ev('feb', '02-28', '03-01');
    expect(isActiveOn(feb, '20280229')).toBe(true);
    expect(isActiveOn(feb, '20270301')).toBe(true);
    expect(isActiveOn(feb, '20270302')).toBe(false);
    const leap = ev('leap', '02-29', '02-29');
    expect(isActiveOn(leap, '20280229')).toBe(true);
    expect(isActiveOn(leap, '20270228')).toBe(false);
    expect(nextStart(leap, '20270101')).toBe('20280229');
    expect(endOf(leap, '20280229')).toBe('20280229');
  });
  it('khoảng vắt qua năm mới: khóa theo năm bắt đầu đợt', () => {
    const tet = ev('cuoi_nam', '12-28', '01-03');
    expect(isActiveOn(tet, '20271230')).toBe(true);
    expect(isActiveOn(tet, '20280102')).toBe(true);
    expect(isActiveOn(tet, '20280104')).toBe(false);
    expect(occurrenceYear(tet, '20280102')).toBe(2027);
    expect(eventKey(tet, '20271230')).toBe('cuoi_nam:2027');
    expect(eventKey(tet, '20280103')).toBe('cuoi_nam:2027');
    expect(nextStart(tet, '20280102')).toBe('20271228');
    expect(endOf(tet, '20271228')).toBe('20280103');
  });
  it('khóa trạng thái "<id>:<năm>"', () => {
    const week = EVENTS[0];
    expect(eventKey(week, '20270603')).toBe('tuan_le_bien_dao:2027');
    expect(parseEventKey('tuan_le_bien_dao:2027')).toEqual({ id: 'tuan_le_bien_dao', year: 2027 });
    expect(parseEventKey('x')).toBeNull();
  });
  it('sự kiện sắp tới theo thứ tự ngày bắt đầu', () => {
    expect(upcomingEvents(EVENTS, '20270115').map((x) => [x.event.id, x.start])).toEqual([
      ['tuan_le_bien_dao', '20270601'],
      ['ngay_dai_duong', '20270608'],
    ]);
    expect(upcomingEvents(EVENTS, '20270603').map((x) => [x.event.id, x.start])).toEqual([['ngay_dai_duong', '20270608']]);
    expect(upcomingEvents(EVENTS, '20270610').map((x) => x.start)).toEqual(['20280601', '20280608']);
  });
  it('giả ngày chỉ trong chế độ kiểm thử, ngày phải có thật', () => {
    expect(parseTodayParam('?test=1&today=20270603', true)).toBe('20270603');
    expect(parseTodayParam('?test=1&today=20270603', false)).toBeNull();
    expect(parseTodayParam('?test=1&today=20270631', true)).toBeNull();
    expect(parseTodayParam('?test=1', true)).toBeNull();
  });
});

describe('events – nhiệm vụ sự kiện', () => {
  const week = EVENTS.find((e) => e.id === 'tuan_le_bien_dao')!;
  const oceans = EVENTS.find((e) => e.id === 'ngay_dai_duong')!;

  it('chỉ cộng khi sự kiện đang bật; không đếm trùng loài; cùng lượt gọi lại không đổi', () => {
    let st = defaultEvents();
    const off = applyEventDive(st, EVENTS, dive({ trash: 4 }), '20270520');
    expect(off.state).toBe(st);
    const d1 = dive({ trash: 4, photos: [{ speciesId: 'ca_khoang_co', stars: 1, isNew: false }] });
    let r = applyEventDive(st, EVENTS, d1, '20270608');
    expect(r.progressed).toEqual([
      { id: 'tuan_le_bien_dao', have: 4, need: 10 },
      { id: 'ngay_dai_duong', have: 1, need: 5 },
    ]);
    st = r.state;
    expect(applyEventDive(st, EVENTS, d1, '20270608').state).toBe(st);
    r = applyEventDive(st, EVENTS, dive({ photos: [{ speciesId: 'ca_khoang_co', stars: 3, isNew: false }] }), '20270608');
    expect(r.state).toBe(st); // cùng loài → không tính lại
    st = applyEventDive(st, EVENTS, dive({ trash: 20 }), '20270605').state;
    expect(eventProgress(st, week, '20270605')).toEqual({ key: 'tuan_le_bien_dao:2027', have: 10, need: 10, done: true, claimed: false });
    expect(eventProgress(st, oceans, '20270608')?.have).toBe(1);
    // đã xong → không đổi
    expect(applyEventDive(st, EVENTS, dive({ trash: 2 }), '20270606').done).toEqual([]);
  });

  it('nhận thưởng một lần mỗi năm; năm sau làm lại được', () => {
    let st: EventState = { ...defaultEvents(), progress: { 'tuan_le_bien_dao:2027': 10 } };
    expect(claimEvent(st, EVENTS, 'tuan_le_bien_dao', '20270520', 1).reward).toBe(0); // chưa tới đợt
    const c = claimEvent(st, EVENTS, 'tuan_le_bien_dao', '20270607', 5);
    expect(c.reward).toBe(30);
    expect(c.state.claimed).toEqual({ 'tuan_le_bien_dao:2027': 5 });
    expect(st.claimed).toEqual({}); // không sửa đầu vào
    st = c.state;
    expect(claimEvent(st, EVENTS, 'tuan_le_bien_dao', '20270608', 6).reward).toBe(0);
    expect(eventProgress(st, week, '20280601')).toEqual({ key: 'tuan_le_bien_dao:2028', have: 0, need: 10, done: false, claimed: false });
    // chưa xong → không nhận
    expect(claimEvent(st, EVENTS, 'ngay_dai_duong', '20270608', 7).reward).toBe(0);
    expect(claimEventKey(st, EVENTS, 'khong_co:2027', 7).reward).toBe(0);
  });

  it('đợt đã kết thúc mà chưa nhận thưởng → liệt kê để tự nhận (không mất thưởng)', () => {
    const st: EventState = { ...defaultEvents(), progress: { 'tuan_le_bien_dao:2027': 10, 'ngay_dai_duong:2027': 2, 'khong_co:2027': 99 } };
    expect(unclaimedPastRewards(st, EVENTS, '20270605')).toEqual([]); // đang diễn ra: người chơi tự bấm nhận
    expect(unclaimedPastRewards(st, EVENTS, '20270701')).toEqual([{ id: 'tuan_le_bien_dao', key: 'tuan_le_bien_dao:2027', reward: 30 }]);
    // năm sau, đợt mới đang chạy: đợt cũ vẫn được trả
    expect(unclaimedPastRewards(st, EVENTS, '20280602')).toEqual([{ id: 'tuan_le_bien_dao', key: 'tuan_le_bien_dao:2027', reward: 30 }]);
  });

  it('báo sự kiện mới một lần mỗi đợt', () => {
    let st = defaultEvents();
    expect(unseenActive(st, EVENTS, '20270608').map((e) => e.id)).toEqual(['tuan_le_bien_dao', 'ngay_dai_duong']);
    st = markSeen(st, ['tuan_le_bien_dao:2027'], 9);
    expect(unseenActive(st, EVENTS, '20270608').map((e) => e.id)).toEqual(['ngay_dai_duong']);
    expect(markSeen(st, ['tuan_le_bien_dao:2027'], 10).seen['tuan_le_bien_dao:2027']).toBe(9);
    expect(markSeen(st, [], 10)).toBe(st);
    expect(unseenActive(st, EVENTS, '20280601').map((e) => e.id)).toEqual(['tuan_le_bien_dao']);
  });

  it('kiểm tra lược đồ bắt lỗi ngày, id trùng, nhiệm vụ sai', () => {
    const bad = [ev('x', '13-01', '06-31'), ev('x', '06-01', '06-02', { goal: { kind: 'photo_list', species: ['khong_co'] }, reward: -5, text: { vi: '' } })];
    const errs = validateEvents(bad, REFS).join('\n');
    expect(errs).toContain('start');
    expect(errs).toContain('end');
    expect(errs).toContain('trùng id');
    expect(errs).toContain('khong_co');
    expect(errs).toContain('reward');
    expect(errs).toContain('mission.text.vi');
    expect(validateEvents({}, REFS)).not.toEqual([]);
  });
});
