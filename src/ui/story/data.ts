/**
 * Dữ liệu cốt truyện + sự kiện của chủ đề (nạp JSON một lần qua bí danh @theme) và vài tiện ích hiển thị.
 * Chương / sự kiện / nhân vật hỏng bị bỏ qua lúc nạp (game vẫn chạy) – lỗi được Vitest bắt (src/core/story.test.ts).
 * Chủ đề không có thư mục story/ hoặc events.json → danh sách rỗng (không lỗi build).
 */
import { ECOSYSTEMS, REGIONS, SPECIES } from '../../data/types';
import { getLang, t } from '../../core/i18n';
import { localeOf } from '../../core/lang';
import { dayKey } from '../../core/date';
import { localText, usableChapters, validateCharacters, type StoryChapter, type StoryCharacter, type StoryRefs } from '../../core/story';
import { parseTodayParam, validateEvents, type SeasonEvent } from '../../core/events';
import type { DayKey, LocalText } from '../../core/types';
import { TEST_MODE } from '../../systems/testFlag';

const chapterFiles = import.meta.glob('@theme/story/chapters/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const characterFiles = import.meta.glob('@theme/story/characters.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const eventFiles = import.meta.glob('@theme/events.json', { eager: true, import: 'default' }) as Record<string, unknown>;

const firstArray = (files: Record<string, unknown>): unknown[] => {
  const v = Object.values(files)[0];
  return Array.isArray(v) ? v : [];
};
const uniqueById = <T extends { id: string }>(xs: T[]) => xs.filter((x, i) => xs.findIndex((y) => y.id === x.id) === i);

export const CHARACTERS: StoryCharacter[] = uniqueById(firstArray(characterFiles).filter((c) => validateCharacters([c]).length === 0) as StoryCharacter[]);
export const CHARACTER_BY_ID = new Map(CHARACTERS.map((c) => [c.id, c]));

export const REFS: StoryRefs = {
  species: SPECIES.map((s) => ({ id: s.id, region: s.region, tier: s.tier, ecosystem: s.ecosystem })),
  regions: REGIONS.map((r) => ({ id: r.id, tiers: r.tiers })),
  ecosystems: ECOSYSTEMS.map((e) => e.id),
  characters: CHARACTERS.map((c) => c.id),
};

const loadedChapters = usableChapters(Object.values(chapterFiles), REFS);
/** chương hợp lệ, đã sắp theo order */
export const CHAPTERS: StoryChapter[] = loadedChapters.chapters;

const rawEvents = firstArray(eventFiles);
/** sự kiện hợp lệ (giữ thứ tự trong file) */
export const EVENTS: SeasonEvent[] = uniqueById(rawEvents.filter((e) => validateEvents([e], REFS).length === 0) as SeasonEvent[]);

if (import.meta.env.DEV) {
  const errs = [...loadedChapters.errors, ...validateEvents(rawEvents, REFS), ...validateCharacters(firstArray(characterFiles))];
  if (errs.length) console.warn('[story] dữ liệu cốt truyện/sự kiện có lỗi:\n' + errs.join('\n'));
}

const SPECIES_ECO = new Map(SPECIES.map((s) => [s.id, s.ecosystem]));
export const ecosystemOf = (id: string): string | undefined => SPECIES_ECO.get(id);

/** Nội dung ô Điểm Xanh trên thanh trên cùng: bản đầy đủ + bản gọn (chỉ biểu tượng + số) cho màn hẹp (story.css). */
export function greenPillContent(n: string): Node[] {
  const full = document.createElement('span');
  full.className = 'sty-g-full';
  full.textContent = t('story.green', { n });
  const short = document.createElement('span');
  short.className = 'sty-g-short';
  short.setAttribute('aria-hidden', 'true');
  short.textContent = `♻️ ${n}`;
  return [full, short];
}

/** Chữ nội dung theo ngôn ngữ đang dùng (thiếu tiếng Anh → tiếng Việt). */
export const lt = (text: LocalText | undefined | null): string => localText(text, getLang());

/** Ngày giả (chỉ chế độ kiểm thử: ?test=1&today=YYYYMMDD) – đọc một lần lúc nạp trang. */
const FAKE_TODAY: DayKey | null = (() => {
  try {
    return parseTodayParam(window.location.search, TEST_MODE);
  } catch {
    return null;
  }
})();

/** "Hôm nay" cho sự kiện: giờ máy, hoặc ngày giả trong chế độ kiểm thử. */
export const storyToday = (): DayKey => FAKE_TODAY ?? dayKey();

/** "MM-DD" → "1 tháng 6" / "1 June" theo ngôn ngữ (Intl, không viết cứng tên tháng). */
export function monthDayLabel(md: string): string {
  const [m, d] = md.split('-').map(Number);
  try {
    return new Date(2000, m - 1, d).toLocaleDateString(localeOf(getLang()), { day: 'numeric', month: 'long' });
  } catch {
    return `${d}/${m}`;
  }
}
