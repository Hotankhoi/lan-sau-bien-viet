/**
 * LỚP CỦA EM (mục 6.3, 6.4) – LUỒNG I sở hữu thư mục src/ui/class/.
 * App.ts / Journal.ts gọi các hàm dưới đây (chữ ký giữ nguyên theo hợp đồng docs/HOP_DONG_GD2.md); phần thân ở các file cùng thư mục:
 *
 *  - hub.ts: vào lớp (mã lớp + biệt danh qua checkNickname) → Save.data.classLink; mục tiêu chung + thanh tiến độ,
 *    8 biểu tượng cảm xúc soạn sẵn khi đạt mốc (CHEER_IDS, CLASS_MILESTONES) – không chat; bảng xếp hạng giữa các lớp
 *    (không có bảng cá nhân); bài của lớp → playQuiz; loài bí ẩn đang chờ; chứng nhận; rời lớp
 *  - state.ts: backend (chỉ qua ClassBackend) + đồng bộ tiến trình (src/core/class/sync.ts) sau lượt lặn / lúc mở game
 *  - homework.ts: bài về nhà 10 phút (?mode=homework&join=…&quiz=…) → lặn → làm đề → kết quả vào results
 *  - challenge.ts: thách đấu ?challenge=<loài>&stars=<n>
 *  - shareCard.ts: thẻ ảnh PNG có khung "Lặn Sâu" + nút "Thách bạn" trên thẻ nhanh Sổ tay
 *  - certificate.ts: chứng nhận "Nhà nghiên cứu biển nhí" (PNG + trang in)
 */
import './class.css';
import type { UiCtx } from '../ctx';
import type { DiveSummaryLite } from '../../core/types';
import { foundMysteries } from '../../core/class/mysteryHint';
import { markMysteryFound } from '../../core/mystery';
import { Save } from '../../systems/Save';
import { openHub } from './hub';
import { syncSoon, usableBackend } from './state';
import { clearOwnParams } from './common';
import * as Homework from './homework';
import * as Challenge from './challenge';
import { shareCardButton as shareButton } from './shareCard';

/** Mở trang "Lớp của em" từ màn tiêu đề (chưa vào lớp → ô nhập mã lớp + biệt danh). */
export function openClassHub(ctx: UiCtx): void {
  openHub(ctx, { homework: (quiz) => void openHomeworkFromHub(ctx, quiz) });
}

async function openHomeworkFromHub(ctx: UiCtx, quiz: import('../../services/types').QuizDoc): Promise<void> {
  const link = Save.data.classLink;
  const b = await usableBackend();
  if (!b || !link) return openClassHub(ctx);
  Homework.openHomework(ctx, b, link.classId, link.className, quiz);
}

/** ?join=<MÃ> – mở form vào lớp với mã điền sẵn (xóa ?join khỏi địa chỉ, giữ test=1 / backend=fake). */
export function startJoin(ctx: UiCtx, joinCode: string): void {
  clearOwnParams();
  openHub(ctx, { code: joinCode, homework: (quiz) => void openHomeworkFromHub(ctx, quiz) });
}

/** ?mode=homework&join=<MÃ>&quiz=<id> – bài về nhà. */
export function startHomework(ctx: UiCtx, joinCode: string, quizId: string): void {
  void Homework.startHomework(ctx, joinCode, quizId);
}

/** ?challenge=<speciesId>&stars=<n> – màn nhận thách đấu. */
export function startChallenge(ctx: UiCtx, speciesId: string, stars: number): void {
  Challenge.startChallenge(ctx, speciesId, stars);
}

/** Lúc mở game: đồng bộ phần điểm chưa gửi (không chặn giao diện), khôi phục thách đấu đang chạy của thẻ này. */
export function onAppStart(ctx: UiCtx): void {
  Challenge.restoreChallenge(ctx);
  if (Save.data.classLink) void syncSoon();
}

/** Sau mỗi lượt lặn thường (không phải tiết học/bài về nhà): đánh dấu loài bí ẩn đã tìm, đồng bộ lên lớp, chúc mừng thách đấu. */
export function onDiveEnd(ctx: UiCtx, dive: DiveSummaryLite): void {
  const found = foundMysteries(Save.data.mystery, dive.photos);
  if (found.length) {
    const now = Date.now();
    Save.update((d) => {
      for (const id of found) d.mystery = markMysteryFound(d.mystery, id, now);
    });
  }
  if (Save.data.classLink) void syncSoon();
  Challenge.challengeAfterDive(ctx);
}

/** Đang làm bài về nhà (đã bấm Bắt đầu) không – App dùng để thay màn tổng kết thường; luồng F dùng để không cho loài bí ẩn xuất hiện. */
export function isHomeworkActive(): boolean {
  return Homework.isHomeworkActive();
}

/** Màn sau lượt lặn của bài về nhà (→ làm đề → nộp kết quả). */
export function homeworkSummary(ctx: UiCtx, dive: DiveSummaryLite): HTMLElement {
  return Homework.homeworkSummary(ctx, dive);
}

/** Nút nhỏ "Tải thẻ ảnh" + "Thách bạn" trên thẻ nhanh Sổ tay (null = loài chưa có ảnh tự chụp). Không làm thẻ nhanh phải cuộn trên 390×844. */
export function shareCardButton(speciesId: string): HTMLElement | null {
  return shareButton(speciesId);
}
