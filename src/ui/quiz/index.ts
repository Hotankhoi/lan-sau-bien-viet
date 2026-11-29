/**
 * TRÌNH LÀM BÀI cho học sinh (mục 6.5) – LUỒNG H sở hữu thư mục src/ui/quiz/.
 * Luồng I gọi playQuiz cho bài của lớp và bài về nhà. Chữ ký giữ nguyên theo hợp đồng (docs/HOP_DONG_GD2.md).
 *
 *  - lấy câu: quiz.questionIds (src/themes/bien-viet/questions.json) + quiz.customQuestions
 *  - xáo câu + xáo đáp án theo seed uid + quizId (tải lại trang → cùng đề; hai học sinh → thứ tự khác)
 *  - chấm: mcq4, true_false_4 (chấm từng mệnh đề), short_answer
 *  - nộp: opts.onSubmit(kết quả) – I ghi vào results qua backend.submitResult; lỗi mạng → cho thử lại, không mất bài làm
 *  - xong: hiện điểm + đáp án có giải thích; câu chưa duyệt (reviewed: false) có nhãn "Câu tự động – chờ giáo viên duyệt"
 *
 * Phần thân: ./player.ts (bài đang làm lưu nháp trên máy theo đề + uid; nộp lỗi → nút Thử lại; thoát giữa chừng → giữ nháp).
 */
import type { ResultDoc, QuizDoc } from '../../services/types';
import type { UiCtx } from '../ctx';
import { runQuiz } from './player';

export interface PlayQuizOptions {
  quiz: QuizDoc;
  /** uid ẩn danh của học sinh – cùng với quiz.id làm seed xáo đề */
  uid: string;
  nickname: string;
  kind: 'quiz' | 'homework';
  /** bài về nhà: số loài mới trong lượt lặn trước bài (ghi kèm kết quả) */
  newSpecies?: number;
  /** tiêu đề phụ (ví dụ tên lớp) */
  subtitle?: string;
  onSubmit(result: Omit<ResultDoc, 'id' | 'uid' | 'createdAt'>): Promise<void>;
  /** rời trình làm bài (sau khi xem kết quả, hoặc bấm quay lại trước khi nộp) */
  onExit(): void;
}

export function playQuiz(ctx: UiCtx, opts: PlayQuizOptions): void {
  runQuiz(ctx, opts);
}
