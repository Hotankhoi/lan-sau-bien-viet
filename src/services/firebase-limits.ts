/**
 * Giới hạn riêng của FirebaseBackend (luồng G). Các số dùng chung với bản giả memory.ts và firestore.rules
 * (ID_MAX, STARS_PER_SPECIES, QUIZ_MINUTES_MAX, LEADERBOARD_MAX) nằm ở src/core/types.ts, re-export ở đây.
 * src/services/firebase-rules.test.ts kiểm firestore.rules dùng đúng các số này.
 */
import { ID_MAX } from '../core/types';

export { ID_MAX, LEADERBOARD_MAX, QUIZ_MINUTES_MAX, STARS_PER_SPECIES } from '../core/types';
/** số thao tác tối đa trong một lô ghi / giao dịch Firestore */
export const BATCH_MAX = 500;
/** số tài liệu con đọc + xóa mỗi lượt khi xóa lớp (≤ BATCH_MAX; nhỏ để mỗi lần đọc xong trong READ_TIMEOUT_MS kể cả mạng chậm) */
export const DELETE_PAGE = 100;
/** số lần thử sinh mã vào lớp chưa dùng (31^6 ≈ 887 triệu mã → trùng gần như không xảy ra) */
export const JOIN_CODE_ATTEMPTS = 20;
/** hạn chờ một lệnh đọc (ms); quá hạn → 'offline'. Lệnh ghi không có hạn chờ (tránh ghi "ma" bị gửi lại) */
export const READ_TIMEOUT_MS = 15_000;
/** số lựa chọn của câu mcq4 / số mệnh đề của câu true_false_4 */
export const QUESTION_OPTIONS = 4;
/** id đề, id kết quả, id loài trong `found` (giống idRe() của rules) */
export const ID_RE = new RegExp(`^[A-Za-z0-9_-]{1,${ID_MAX}}$`);
/** id câu hỏi trong questionIds: 1–ID_MAX ký tự, không dấu phẩy / khoảng trắng / ký tự điều khiển (giống qidListOk() của rules) */
export const QID_RE = new RegExp(`^[^,\\s\\x00-\\x1f]{1,${ID_MAX}}$`);
