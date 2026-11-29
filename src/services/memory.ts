/**
 * MemoryBackend – bản giả của backend lớp học, chạy hoàn toàn trên máy (không mạng).
 * Kiểm tra quyền GIỐNG firestore.rules (mục 6.2) để giao diện được thử đúng các ca bị từ chối:
 *  - chỉ chủ lớp (ownerUid) đọc học sinh/kết quả, tạo/sửa/xóa đề, sửa/xóa lớp;
 *  - học sinh chỉ ghi students/{uid} của mình, chỉ nộp kết quả của mình, chỉ cộng điểm lớp trong giới hạn;
 *  - biệt danh qua đủ bộ lọc checkNickname; mã vào lớp chỉ tra từng mã (không liệt kê được);
 *  - kiểm dữ liệu bằng CÙNG các hàm của bản thật (src/services/firebase-validate.ts) → báo 'invalid' giống nhau.
 * Dùng cho: unit test (createMemoryBackend()) và e2e của các luồng (?test=1&backend=fake → createBrowserFakeBackend()).
 * KHÔNG dùng cho người chơi thật.
 */
import { generateJoinCode, isValidJoinCode, randomId } from '../core/classCode';
import { t } from '../core/i18n';
import { checkNickname } from '../core/filter';
import { CHEER_IDS, CLASS_GOAL_MAX, LEADERBOARD_MAX, MAX_GREEN_PER_SYNC, MAX_TRASH_PER_SYNC, type CheerId, type ClassGoal } from '../core/types';
import { checkProgress, checkResultInput, cleanQuizInput, validClassName, validQuizId } from './firebase-validate';
import { BackendError, type AuthUser, type ClassBackend, type ClassDoc, type ClassView, type ProgressSync, type PublicClass, type QuizDoc, type ResultDoc, type StudentDoc } from './types';

type NoId<T, K extends keyof T> = Omit<T, K>;

export interface MemoryDb {
  classes: Record<string, NoId<ClassDoc, 'id'>>;
  joinCodes: Record<string, { classId: string }>;
  students: Record<string, Record<string, NoId<StudentDoc, 'uid'>>>;
  results: Record<string, Record<string, NoId<ResultDoc, 'id'>>>;
  quizzes: Record<string, Record<string, NoId<QuizDoc, 'id'>>>;
  publicClasses: Record<string, NoId<PublicClass, 'id'>>;
}

export const emptyDb = (): MemoryDb => ({ classes: {}, joinCodes: {}, students: {}, results: {}, quizzes: {}, publicClasses: {} });

/** Nơi giữ dữ liệu (mặc định: chỉ trong bộ nhớ). */
export interface MemoryStore {
  load(): MemoryDb | null;
  save(db: MemoryDb): void;
}

/** Danh tính trên "máy" này (mặc định: chỉ trong bộ nhớ). */
export interface MemoryIdentity {
  teacher: AuthUser | null;
  student: string | null;
}

export interface MemoryOptions {
  store?: MemoryStore;
  identity?: { load(): MemoryIdentity; save(id: MemoryIdentity): void };
  rand?: () => number;
  now?: () => number;
  /** tên hiển thị khi "đăng nhập Google" giả */
  teacherName?: string;
}

const clone = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));
const isInt = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

export function validGoal(g: unknown): g is ClassGoal {
  const o = g as ClassGoal;
  return !!o && (o.kind === 'trash' || o.kind === 'green') && isInt(o.target, 1, CLASS_GOAL_MAX);
}

/** Độ dài biệt danh (giữ export cho code cũ – hàm nằm ở src/core/filter.ts). */
export { nicknameLengthOk } from '../core/filter';

export function createMemoryBackend(opts: MemoryOptions = {}): ClassBackend & { readonly db: MemoryDb; reset(): void } {
  const rand = opts.rand ?? Math.random;
  const now = opts.now ?? (() => Date.now());
  let db: MemoryDb = opts.store?.load() ?? emptyDb();
  const ident: MemoryIdentity = opts.identity?.load() ?? { teacher: null, student: null };
  const listeners = new Set<(u: AuthUser | null) => void>();

  const reload = () => {
    const fresh = opts.store?.load();
    if (fresh) db = fresh;
  };
  const commit = () => opts.store?.save(db);
  const saveIdent = () => opts.identity?.save(ident);
  const deny = (msg: string): never => {
    throw new BackendError('permission', msg);
  };
  const invalid = (msg: string): never => {
    throw new BackendError('invalid', msg);
  };
  const needTeacher = (): AuthUser => ident.teacher ?? (() => { throw new BackendError('not_signed_in'); })();
  const needStudent = (): string => ident.student ?? (() => { throw new BackendError('not_signed_in'); })();
  const ownerOf = (classId: string) => {
    const c = db.classes[classId];
    if (!c) throw new BackendError('not_found');
    const t = needTeacher();
    if (c.ownerUid !== t.uid) deny('không phải chủ lớp');
    return c;
  };
  const memberOf = (classId: string) => {
    const uid = needStudent();
    const c = db.classes[classId];
    if (!c) throw new BackendError('not_found');
    if (!db.students[classId]?.[uid]) deny('chưa vào lớp');
    return { c, uid };
  };
  const view = (id: string, c: NoId<ClassDoc, 'id'>): ClassView => clone({ id, name: c.name, joinCode: c.joinCode, goal: c.goal, greenPointsTotal: c.greenPointsTotal, trashTotal: c.trashTotal, cheers: c.cheers, public: c.public });
  const run = async <T>(fn: () => T): Promise<T> => {
    reload();
    return clone(fn());
  };

  const backend: ClassBackend & { readonly db: MemoryDb; reset(): void } = {
    kind: 'memory',
    available: true,
    get db() {
      return db;
    },
    reset() {
      db = emptyDb();
      commit();
    },

    teacher: () => clone(ident.teacher),
    studentUid: () => ident.student,
    onTeacherChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    async signInTeacher() {
      if (!ident.teacher) {
        ident.teacher = { uid: 'gv_' + randomId(rand, 24), anonymous: false, displayName: opts.teacherName ?? t('backend.demoTeacher') };
        saveIdent();
      }
      listeners.forEach((f) => f(clone(ident.teacher)));
      return clone(ident.teacher)!;
    },
    async signOutTeacher() {
      ident.teacher = null;
      saveIdent();
      listeners.forEach((f) => f(null));
    },
    async ensureStudent() {
      if (!ident.student) {
        ident.student = 'hs_' + randomId(rand, 24);
        saveIdent();
      }
      return ident.student;
    },

    // ---------------- giáo viên ----------------
    createClass: (input) =>
      run(() => {
        const t = needTeacher();
        if (!validClassName(input.name?.trim())) invalid('tên lớp');
        if (!validGoal(input.goal)) invalid('mục tiêu');
        let code = generateJoinCode(rand);
        for (let i = 0; db.joinCodes[code] && i < 50; i++) code = generateJoinCode(rand);
        const id = randomId(rand, 20);
        const doc: NoId<ClassDoc, 'id'> = { ownerUid: t.uid, joinCode: code, name: input.name.trim(), createdAt: now(), greenPointsTotal: 0, trashTotal: 0, goal: { ...input.goal }, public: !!input.public, cheers: {} };
        db.classes[id] = doc;
        db.joinCodes[code] = { classId: id };
        if (doc.public) db.publicClasses[id] = { name: doc.name, greenPointsTotal: 0 };
        commit();
        return { id, ...doc };
      }),
    listMyClasses: () =>
      run(() => {
        const t = needTeacher();
        return Object.entries(db.classes)
          .filter(([, c]) => c.ownerUid === t.uid)
          .map(([id, c]) => ({ id, ...c }))
          .sort((a, b) => b.createdAt - a.createdAt);
      }),
    getClassAsTeacher: (classId) =>
      run(() => {
        if (!db.classes[classId]) return null;
        return { id: classId, ...ownerOf(classId) };
      }),
    updateClass: (classId, patch) =>
      run(() => {
        const c = ownerOf(classId);
        if (patch.name !== undefined && !validClassName(patch.name.trim())) invalid('tên lớp');
        if (patch.goal !== undefined && !validGoal(patch.goal)) invalid('mục tiêu');
        if (patch.name !== undefined) c.name = patch.name.trim();
        if (patch.goal !== undefined) c.goal = { ...patch.goal };
        if (patch.public !== undefined) c.public = !!patch.public;
        if (c.public) db.publicClasses[classId] = { name: c.name, greenPointsTotal: c.greenPointsTotal };
        else delete db.publicClasses[classId];
        commit();
      }),
    deleteClass: (classId) =>
      run(() => {
        const c = ownerOf(classId);
        delete db.joinCodes[c.joinCode];
        delete db.students[classId];
        delete db.results[classId];
        delete db.quizzes[classId];
        delete db.publicClasses[classId];
        delete db.classes[classId];
        commit();
      }),
    listStudents: (classId) =>
      run(() => {
        ownerOf(classId);
        return Object.entries(db.students[classId] ?? {}).map(([uid, s]) => ({ uid, ...s }));
      }),
    listResults: (classId, quizId) =>
      run(() => {
        ownerOf(classId);
        return Object.entries(db.results[classId] ?? {})
          .map(([id, r]) => ({ id, ...r }))
          .filter((r) => !quizId || r.quizId === quizId)
          .sort((a, b) => a.createdAt - b.createdAt);
      }),
    saveQuiz: (classId, quiz) =>
      run(() => {
        ownerOf(classId);
        const clean = cleanQuizInput(quiz);
        const id = validQuizId(quiz.id) ? quiz.id : randomId(rand, 20);
        const prev = db.quizzes[classId]?.[id];
        const doc: NoId<QuizDoc, 'id'> = { title: clean.title, questionIds: [...clean.questionIds], customQuestions: clone(clean.customQuestions), settings: clone(clean.settings), createdAt: prev?.createdAt ?? now() };
        (db.quizzes[classId] ??= {})[id] = doc;
        commit();
        return { id, ...doc };
      }),
    listQuizzes: (classId) =>
      run(() => {
        ownerOf(classId);
        return Object.entries(db.quizzes[classId] ?? {})
          .map(([id, q]) => ({ id, ...q }))
          .sort((a, b) => b.createdAt - a.createdAt);
      }),
    deleteQuiz: (classId, quizId) =>
      run(() => {
        ownerOf(classId);
        delete db.quizzes[classId]?.[quizId];
        commit();
      }),

    // ---------------- học sinh ----------------
    resolveJoinCode: (joinCode) => run(() => (isValidJoinCode(joinCode) ? (db.joinCodes[joinCode]?.classId ?? null) : null)),
    joinClass: (joinCode, nickname) =>
      run(() => {
        const uid = needStudent();
        const classId = isValidJoinCode(joinCode) ? db.joinCodes[joinCode]?.classId : undefined;
        if (!classId || !db.classes[classId]) throw new BackendError('join_code_not_found');
        const chk = checkNickname(nickname);
        if (!chk.ok) throw new BackendError('nickname_rejected', chk.reason);
        const nick = chk.nickname;
        const prev = db.students[classId]?.[uid];
        const t = now();
        (db.students[classId] ??= {})[uid] = prev
          ? { ...prev, nickname: nick, lastSeen: t }
          : { nickname: nick, speciesCount: 0, stars: 0, greenPoints: 0, trash: 0, found: [], firstSeen: t, lastSeen: t };
        commit();
        return view(classId, db.classes[classId]);
      }),
    getClass: (classId) =>
      run(() => {
        if (!db.classes[classId]) return null;
        const t = ident.teacher;
        if (t && db.classes[classId].ownerUid === t.uid) return view(classId, db.classes[classId]);
        const { c } = memberOf(classId);
        return view(classId, c);
      }),
    leaveClass: (classId) =>
      run(() => {
        const uid = needStudent();
        delete db.students[classId]?.[uid];
        commit();
      }),
    syncProgress: (classId, p: ProgressSync) =>
      run(() => {
        const { c, uid } = memberOf(classId);
        if (!isInt(p.greenDelta, 0, MAX_GREEN_PER_SYNC) || !isInt(p.trashDelta, 0, MAX_TRASH_PER_SYNC)) deny('tăng điểm quá mức');
        checkProgress(p);
        const s = db.students[classId][uid];
        s.speciesCount = p.speciesCount;
        s.stars = p.stars;
        s.found = [...p.found];
        s.greenPoints += p.greenDelta;
        s.trash += p.trashDelta;
        s.lastSeen = now();
        c.greenPointsTotal += p.greenDelta;
        c.trashTotal += p.trashDelta;
        if (c.public && db.publicClasses[classId]) db.publicClasses[classId].greenPointsTotal = c.greenPointsTotal;
        commit();
      }),
    getQuiz: (classId, quizId) =>
      run(() => {
        const t = ident.teacher;
        if (!(t && db.classes[classId]?.ownerUid === t.uid)) memberOf(classId);
        const q = db.quizzes[classId]?.[quizId];
        return q ? { id: quizId, ...q } : null;
      }),
    listClassQuizzes: (classId) =>
      run(() => {
        const t = ident.teacher;
        if (!(t && db.classes[classId]?.ownerUid === t.uid)) memberOf(classId);
        return Object.entries(db.quizzes[classId] ?? {})
          .map(([id, q]) => ({ id, ...q }))
          .sort((a, b) => b.createdAt - a.createdAt);
      }),
    submitResult: (classId, r) =>
      run(() => {
        const { uid } = memberOf(classId);
        checkResultInput(r);
        // biệt danh trên bài làm = biệt danh đang lưu của em (như bản thật: không mạo danh bằng biệt danh khác)
        const nickname = db.students[classId][uid].nickname;
        (db.results[classId] ??= {})[randomId(rand, 20)] = { ...clone(r), nickname, uid, createdAt: now() };
        commit();
      }),
    cheer: (classId, cheer: CheerId) =>
      run(() => {
        const { c } = memberOf(classId);
        if (!(CHEER_IDS as readonly string[]).includes(cheer)) invalid('biểu tượng');
        c.cheers[cheer] = (c.cheers[cheer] ?? 0) + 1;
        commit();
      }),

    // ---------------- công khai ----------------
    leaderboard: (limit = 20) =>
      run(() =>
        Object.entries(db.publicClasses)
          .map(([id, p]) => ({ id, ...p }))
          .sort((a, b) => b.greenPointsTotal - a.greenPointsTotal || a.name.localeCompare(b.name))
          .slice(0, Math.max(1, Math.min(LEADERBOARD_MAX, limit))),
      ),
  };
  return backend;
}

/**
 * Bản giả cho trình duyệt (chỉ khi ?test=1&backend=fake): dữ liệu "máy chủ" chung trong localStorage
 * (các thẻ cùng trình duyệt thấy chung), danh tính riêng từng thẻ trong sessionStorage
 * → e2e mở một thẻ giáo viên và một thẻ học sinh trong cùng context là đủ.
 */
export const FAKE_DB_KEY = 'lan-sau-fake-backend-v1';
export const FAKE_ID_KEY = 'lan-sau-fake-identity-v1';

export function createBrowserFakeBackend(): ClassBackend {
  const store: MemoryStore = {
    load: () => {
      try {
        const raw = localStorage.getItem(FAKE_DB_KEY);
        return raw ? ({ ...emptyDb(), ...JSON.parse(raw) } as MemoryDb) : null;
      } catch {
        return null;
      }
    },
    save: (d) => {
      try {
        localStorage.setItem(FAKE_DB_KEY, JSON.stringify(d));
      } catch {
        /* bỏ qua */
      }
    },
  };
  const identity = {
    load: (): MemoryIdentity => {
      try {
        return { teacher: null, student: null, ...JSON.parse(sessionStorage.getItem(FAKE_ID_KEY) ?? '{}') };
      } catch {
        return { teacher: null, student: null };
      }
    },
    save: (id: MemoryIdentity) => {
      try {
        sessionStorage.setItem(FAKE_ID_KEY, JSON.stringify(id));
      } catch {
        /* bỏ qua */
      }
    },
  };
  return createMemoryBackend({ store, identity });
}
