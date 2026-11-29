/**
 * "Trang thử tạm" của luồng H cho e2e (docs/HOP_DONG_GD2.md mục 5 H): học sinh vào lớp bằng mã + làm bài bằng playQuiz
 * trong khi giao diện "Lớp của em" của luồng I chưa ghép vào. CHỈ có khi URL có ?test=1&backend=fake (bản giả MemoryBackend).
 *
 *   await window.__lanSauTeacherTest.playAsStudent('K7M2QX', 'So 07', quizId, { failTimes: 1 })
 *     → ensureStudent + joinClass + getQuiz → playQuiz (nộp: submitResult; failTimes lần đầu báo lỗi mạng giả để thử nút "Thử lại")
 */
import { normalizeJoinCode } from '../../core/classCode';
import { getBackend } from '../../services';
import { BackendError } from '../../services/types';
import { TEST_MODE } from '../../systems/testFlag';
import type { UiCtx } from '../ctx';
import { playQuiz } from '../quiz';

export interface TeacherTestApi {
  playAsStudent(joinCode: string, nickname: string, quizId: string, opts?: { failTimes?: number; kind?: 'quiz' | 'homework'; newSpecies?: number }): Promise<string>;
}

export function installTestHook(ctx: UiCtx): void {
  if (!TEST_MODE) return;
  let fake = false;
  try {
    fake = new URLSearchParams(window.location.search).get('backend') === 'fake';
  } catch {
    fake = false;
  }
  if (!fake) return;
  const api: TeacherTestApi = {
    async playAsStudent(joinCode, nickname, quizId, o = {}) {
      const b = await getBackend();
      if (b.kind !== 'memory') throw new Error('chỉ dùng với backend=fake');
      const uid = await b.ensureStudent();
      const view = await b.joinClass(normalizeJoinCode(joinCode), nickname);
      const quiz = await b.getQuiz(view.id, quizId);
      if (!quiz) throw new Error('không có đề ' + quizId);
      let fails = Math.max(0, o.failTimes ?? 0);
      playQuiz(ctx, {
        quiz,
        uid,
        nickname,
        kind: o.kind ?? 'quiz',
        newSpecies: o.newSpecies,
        subtitle: view.name,
        onSubmit: async (r) => {
          if (fails > 0) {
            fails--;
            throw new BackendError('offline');
          }
          await b.submitResult(view.id, r);
        },
        onExit: () => ctx.title(),
      });
      return uid;
    },
  };
  (window as unknown as { __lanSauTeacherTest?: TeacherTestApi }).__lanSauTeacherTest = api;
}
