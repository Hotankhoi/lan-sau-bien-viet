/**
 * HỢP ĐỒNG BACKEND LỚP HỌC (giai đoạn 2, mục 6.2). Chỉ agent chính được sửa file này.
 *
 * Mọi giao diện (luồng H, I) chỉ dùng interface ClassBackend, lấy qua getBackend() ở src/services/index.ts:
 *  - FirebaseBackend (luồng G, src/services/firebase.ts): Firestore + Auth thật, hoặc Emulator Suite khi build có VITE_FIREBASE_EMULATOR=1.
 *  - MemoryBackend (src/services/memory.ts): bản giả trong bộ nhớ, kiểm tra quyền giống firestore.rules – cho unit test và e2e (?test=1&backend=fake).
 *  - Chưa có cấu hình Firebase → backend "unavailable": available = false, mọi lệnh báo lỗi 'not_configured' → giao diện hiện "Chưa kết nối máy chủ lớp học".
 *
 * Mô hình dữ liệu (đường dẫn Firestore):
 *   classes/{classId}                 ClassDoc (không có trường id)
 *   joinCodes/{joinCode}              { classId }
 *   classes/{classId}/students/{uid}  StudentDoc (không có trường uid – uid là id của document)
 *   classes/{classId}/results/{auto}  ResultDoc
 *   classes/{classId}/quizzes/{id}    QuizDoc
 *   publicClasses/{classId}           PublicClass – chỉ khi giáo viên bật "hiện trên bảng xếp hạng giữa các lớp"
 * Thời gian lưu dạng số mili giây (Date.now()) do client ghi; Firestore Timestamp không dùng để bản giả và bản thật giống nhau.
 */
import type { AnswerRecord, BankQuestion, CheerId, ClassGoal, QuizSettings } from '../core/types';

export interface ClassDoc {
  id: string;
  ownerUid: string;
  joinCode: string;
  name: string;
  createdAt: number;
  greenPointsTotal: number;
  /** tổng số rác cả lớp nhặt (cho mục tiêu kiểu "1.000 rác") */
  trashTotal: number;
  goal: ClassGoal;
  /** giáo viên cho lớp hiện trên bảng xếp hạng giữa các lớp (mặc định tắt) */
  public: boolean;
  /** số lần bấm từng biểu tượng cảm xúc soạn sẵn (không có chat) */
  cheers: Partial<Record<CheerId, number>>;
}

export interface StudentDoc {
  uid: string;
  nickname: string;
  speciesCount: number;
  /** tổng số sao cao nhất của các loài */
  stars: number;
  /** Điểm Xanh em đã góp cho lớp (từ lúc vào lớp) */
  greenPoints: number;
  /** số rác em đã nhặt cho lớp (từ lúc vào lớp) */
  trash: number;
  /** id các loài đã ghi nhận – để giáo viên xem "loài ít người tìm thấy nhất" */
  found: string[];
  firstSeen: number;
  lastSeen: number;
}

export interface ResultDoc {
  id: string;
  uid: string;
  nickname: string;
  quizId: string;
  /** điểm (có thể lẻ khi có câu true_false_4) */
  score: number;
  /** điểm tối đa */
  total: number;
  durationSec: number;
  answers: AnswerRecord[];
  createdAt: number;
  /** bài làm trên lớp hay bài về nhà */
  kind: 'quiz' | 'homework';
  /** bài về nhà: số loài mới ghi nhận trong 10 phút lặn */
  newSpecies?: number;
}

export interface QuizDoc {
  id: string;
  title: string;
  /** id câu trong src/themes/bien-viet/questions.json */
  questionIds: string[];
  /** câu giáo viên tự soạn / nhập CSV (id riêng của đề, bắt đầu bằng "c_") */
  customQuestions: BankQuestion[];
  settings: QuizSettings;
  createdAt: number;
}

export interface PublicClass {
  id: string;
  name: string;
  greenPointsTotal: number;
}

/** Người dùng đang đăng nhập (không lưu email). */
export interface AuthUser {
  uid: string;
  /** true = học sinh (Anonymous Auth); false = giáo viên (Google) */
  anonymous: boolean;
  /** tên hiển thị Google của giáo viên – chỉ hiện trên máy giáo viên, không ghi vào Firestore */
  displayName: string | null;
}

/** Học sinh xem lớp mình: không có danh sách học sinh/kết quả. */
export type ClassView = Pick<ClassDoc, 'id' | 'name' | 'joinCode' | 'goal' | 'greenPointsTotal' | 'trashTotal' | 'cheers' | 'public'>;

export interface ProgressSync {
  speciesCount: number;
  stars: number;
  found: string[];
  /** Điểm Xanh / rác MỚI kể từ lần đồng bộ trước (0…MAX_*_PER_SYNC; phần dư gửi lần sau) */
  greenDelta: number;
  trashDelta: number;
}

export type BackendErrorCode =
  | 'not_configured'
  | 'offline'
  | 'permission'
  | 'not_found'
  | 'invalid'
  | 'join_code_not_found'
  | 'nickname_rejected'
  | 'not_signed_in'
  | 'popup_closed'
  | 'unknown';

export class BackendError extends Error {
  readonly code: BackendErrorCode;
  constructor(code: BackendErrorCode, message?: string) {
    super(message ?? code);
    this.code = code;
    this.name = 'BackendError';
  }
}

export const isBackendError = (e: unknown): e is BackendError => e instanceof BackendError || (!!e && typeof e === 'object' && (e as { name?: string }).name === 'BackendError');

/**
 * Hai danh tính tách riêng trên cùng máy: giáo viên (Google) và học sinh (ẩn danh) – đăng nhập giáo viên
 * KHÔNG làm mất uid ẩn danh của học sinh (bản Firebase dùng hai app Firebase có tên khác nhau).
 * Các lệnh "giáo viên" dùng danh tính giáo viên, các lệnh "học sinh" dùng danh tính học sinh.
 */
export interface ClassBackend {
  readonly kind: 'firebase' | 'emulator' | 'memory' | 'unavailable';
  /** false = chưa có cấu hình Firebase → giao diện hiện thông báo, không gọi lệnh nào */
  readonly available: boolean;

  // ---------------- danh tính ----------------
  /** giáo viên đang đăng nhập trên máy này (null = chưa) */
  teacher(): AuthUser | null;
  /** uid ẩn danh của học sinh trên máy này (null = chưa tạo) */
  studentUid(): string | null;
  /** theo dõi giáo viên đăng nhập/đăng xuất; trả hàm hủy */
  onTeacherChange(fn: (u: AuthUser | null) => void): () => void;
  /** đăng nhập Google (popup). Emulator/bản giả: đăng nhập giả không cần mật khẩu. */
  signInTeacher(): Promise<AuthUser>;
  signOutTeacher(): Promise<void>;
  /** tạo (hoặc lấy lại) danh tính ẩn danh của học sinh */
  ensureStudent(): Promise<string>;

  // ---------------- giáo viên ----------------
  createClass(input: { name: string; goal: ClassGoal; public: boolean }): Promise<ClassDoc>;
  listMyClasses(): Promise<ClassDoc[]>;
  getClassAsTeacher(classId: string): Promise<ClassDoc | null>;
  updateClass(classId: string, patch: Partial<Pick<ClassDoc, 'name' | 'goal' | 'public'>>): Promise<void>;
  /** xóa lớp và TOÀN BỘ dữ liệu của lớp (học sinh, kết quả, đề, mã vào lớp, mục bảng xếp hạng). Không hoàn tác được. */
  deleteClass(classId: string): Promise<void>;
  listStudents(classId: string): Promise<StudentDoc[]>;
  listResults(classId: string, quizId?: string): Promise<ResultDoc[]>;
  saveQuiz(classId: string, quiz: Omit<QuizDoc, 'id' | 'createdAt'> & { id?: string }): Promise<QuizDoc>;
  listQuizzes(classId: string): Promise<QuizDoc[]>;
  deleteQuiz(classId: string, quizId: string): Promise<void>;

  // ---------------- học sinh ----------------
  /** mã vào lớp → classId (null = không có lớp nào) */
  resolveJoinCode(joinCode: string): Promise<string | null>;
  /** vào lớp: tạo/ghi đè students/{uid} với biệt danh (đã qua src/core/filter.ts). */
  joinClass(joinCode: string, nickname: string): Promise<ClassView>;
  /** lớp của học sinh (phải đã vào lớp) */
  getClass(classId: string): Promise<ClassView | null>;
  /** rời lớp: xóa students/{uid} của chính mình (kết quả bài làm cũ do giáo viên quản lý) */
  leaveClass(classId: string): Promise<void>;
  /** ghi tiến trình + cộng Điểm Xanh/rác cho lớp (FieldValue.increment, rules giới hạn mức tăng) */
  syncProgress(classId: string, p: ProgressSync): Promise<void>;
  getQuiz(classId: string, quizId: string): Promise<QuizDoc | null>;
  /** các đề của lớp (học sinh trong lớp hoặc chủ lớp) – trang "Lớp của em" liệt kê bài để làm */
  listClassQuizzes(classId: string): Promise<QuizDoc[]>;
  submitResult(classId: string, r: Omit<ResultDoc, 'id' | 'uid' | 'createdAt'>): Promise<void>;
  /** bấm một biểu tượng cảm xúc soạn sẵn (+1) */
  cheer(classId: string, cheer: CheerId): Promise<void>;

  // ---------------- công khai ----------------
  /** bảng xếp hạng giữa các lớp theo greenPointsTotal (giảm dần) */
  leaderboard(limit?: number): Promise<PublicClass[]>;
}
