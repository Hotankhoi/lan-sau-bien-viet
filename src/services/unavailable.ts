/** Backend khi chưa có cấu hình Firebase: available = false, mọi lệnh báo 'not_configured'. */
import { BackendError, type ClassBackend } from './types';

export function unavailableBackend(): ClassBackend {
  const no = async (): Promise<never> => {
    throw new BackendError('not_configured');
  };
  return {
    kind: 'unavailable',
    available: false,
    teacher: () => null,
    studentUid: () => null,
    onTeacherChange: () => () => {},
    signInTeacher: no,
    signOutTeacher: no,
    ensureStudent: no,
    createClass: no,
    listMyClasses: no,
    getClassAsTeacher: no,
    updateClass: no,
    deleteClass: no,
    listStudents: no,
    listResults: no,
    saveQuiz: no,
    listQuizzes: no,
    deleteQuiz: no,
    resolveJoinCode: no,
    joinClass: no,
    getClass: no,
    leaveClass: no,
    syncProgress: no,
    getQuiz: no,
    listClassQuizzes: no,
    submitResult: no,
    cheer: no,
    leaderboard: no,
  };
}
