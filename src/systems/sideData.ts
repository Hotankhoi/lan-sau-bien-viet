/**
 * Dữ liệu phụ trên máy, nằm ngoài bộ lưu chính (giai đoạn 2):
 *   localStorage  lan-sau-quiz-draft-v1[_test]:<quizId>:<uid>  – bài làm dở (src/ui/quiz/player.ts)
 *   localStorage  lan-sau-cheer-v1[_test]                     – mốc cổ vũ đã xem (src/ui/class/state.ts)
 *   sessionStorage lan-sau-homework-v1, lan-sau-challenge-v1  – bài về nhà / thách đấu đang chạy (src/ui/class/)
 * Đổi tên khóa ở các file trên thì sửa cả danh sách này.
 */
import { TEST_MODE } from './testFlag';

const DRAFT_PREFIX = 'lan-sau-quiz-draft-v1';
const LOCAL_PREFIXES = [DRAFT_PREFIX, 'lan-sau-cheer-v1'];
const SESSION_KEYS = ['lan-sau-homework-v1', 'lan-sau-challenge-v1'];

function keysOf(store: Storage): string[] {
  const out: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k) out.push(k);
  }
  return out;
}

/** khóa thuộc đúng chế độ đang chạy (chế độ thử chỉ xóa khóa _test, chơi thật không đụng khóa _test) */
function sameMode(key: string, prefix: string): boolean {
  if (!key.startsWith(prefix)) return false;
  const isTest = key.slice(prefix.length).startsWith('_test');
  return TEST_MODE ? isTest : !isTest;
}

/** Xóa toàn bộ dữ liệu phụ – gọi cùng "Xóa dữ liệu lưu". */
export function clearSideData(): void {
  try {
    const ls = window.localStorage;
    for (const k of keysOf(ls)) if (LOCAL_PREFIXES.some((p) => sameMode(k, p))) ls.removeItem(k);
  } catch {
    /* bỏ qua */
  }
  try {
    for (const k of SESSION_KEYS) window.sessionStorage.removeItem(k);
  } catch {
    /* bỏ qua */
  }
}

/** Xóa các bài làm dở của một học sinh (khi rời lớp). */
export function clearQuizDrafts(uid: string): void {
  if (!uid) return;
  try {
    const ls = window.localStorage;
    const head = `${DRAFT_PREFIX}${TEST_MODE ? '_test' : ''}:`;
    for (const k of keysOf(ls)) if (k.startsWith(head) && k.endsWith(`:${uid}`)) ls.removeItem(k);
  } catch {
    /* bỏ qua */
  }
}
