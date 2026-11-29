/**
 * FirebaseBackend – backend lớp học thật (Firestore + Auth, SDK modular) – LUỒNG G.
 * Hợp đồng: src/services/types.ts (ClassBackend), docs/HOP_DONG_GD2.md mục 4. Luật: firestore.rules.
 *
 *  - Hai app Firebase tên riêng trên cùng máy: "lan-sau-hs" (học sinh, Anonymous Auth, lưu phiên lâu dài trên máy)
 *    và "lan-sau-gv" (giáo viên, Google, phiên chỉ trong thẻ trình duyệt – máy dùng chung ở trường)
 *    → đăng nhập/đăng xuất giáo viên không làm mất uid ẩn danh của học sinh.
 *  - opts.emulator: nối Emulator Suite (src/services/config.ts EMULATOR); giáo viên "đăng nhập Google" bằng
 *    GoogleAuthProvider.credential(JSON giả) – emulator chấp nhận, không cần popup.
 *  - MỌI lệnh ghi đi qua runTransaction (lô ghi nguyên tử như writeBatch, nhưng KHÔNG vào hàng đợi offline của SDK):
 *    mất mạng → báo lỗi 'offline' thay vì treo, và không có lần ghi "ma" nào được gửi lại sau → không cộng điểm 2 lần.
 *    Lệnh ghi không lặp lại được (cộng điểm, nộp bài, biểu tượng) chạy đúng 1 lần thử (maxAttempts 1).
 *  - Mọi lệnh đọc dùng getDocFromServer / getDocsFromServer (không đọc bộ nhớ đệm), có hạn chờ READ_TIMEOUT_MS.
 *  - Không ghi email / tên Google vào Firestore (displayName chỉ giữ trên máy giáo viên).
 *  - Lỗi Firebase → BackendError đúng mã (./firebase-validate.ts toBackendError).
 * Chỉ import firebase/app, firebase/auth, firebase/firestore.
 */
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  connectAuthEmulator,
  GoogleAuthProvider,
  inMemoryPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInAnonymously,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDocFromServer,
  getDocsFromServer,
  increment,
  initializeFirestore,
  limit,
  memoryLocalCache,
  orderBy,
  query,
  runTransaction,
  where,
  type DocumentData,
  type DocumentReference,
  type Firestore,
  type Transaction,
} from 'firebase/firestore';
import { cryptoRand, generateJoinCode, isValidJoinCode, randomId } from '../core/classCode';
import { checkNickname } from '../core/filter';
import { CHEER_IDS, type CheerId } from '../core/types';
import { EMULATOR, type FirebaseWebConfig } from './config';
import { DELETE_PAGE, ID_RE, JOIN_CODE_ATTEMPTS, LEADERBOARD_MAX, READ_TIMEOUT_MS } from './firebase-limits';
import { checkProgress, checkResultInput, cleanQuizInput, stripUndefined, toBackendError, validClassName, validGoal, validQuizId } from './firebase-validate';
import { BackendError, type AuthUser, type ClassBackend, type ClassDoc, type ClassView, type PublicClass, type QuizDoc, type ResultDoc, type StudentDoc } from './types';

export interface FirebaseBackendOptions {
  emulator: boolean;
  config?: FirebaseWebConfig;
  /** CHỈ cho test: hậu tố tên app để chạy nhiều "máy" (mỗi máy một cặp app) trong cùng một tiến trình Node */
  appSuffix?: string;
  /** CHỈ cho emulator: danh tính Google giả cố định (mặc định: lưu trong localStorage của trình duyệt, hoặc ngẫu nhiên) */
  emulatorTeacher?: { sub: string; name?: string };
  /** CHỈ cho test: địa chỉ emulator khác (thử lỗi mạng) */
  emulatorHosts?: { firestoreHost: string; firestorePort: number; authUrl: string };
  /** CHỈ cho test: đồng hồ */
  now?: () => number;
}

const EMULATOR_WEB_CONFIG: FirebaseWebConfig = {
  apiKey: 'demo-api-key',
  authDomain: `${EMULATOR.projectId}.firebaseapp.com`,
  projectId: EMULATOR.projectId,
  appId: 'demo-app-id',
};
const EMU_TEACHER_KEY = 'lan-sau-emu-teacher-v1';

const isBrowser = () => typeof window !== 'undefined' && typeof document !== 'undefined';

interface Side {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

/** mỗi appSuffix một backend (createFirebaseBackend gọi lại → trả lại đúng backend đó) */
const instances = new Map<string, Promise<ClassBackend>>();
const createdApps: FirebaseApp[] = [];

export function createFirebaseBackend(opts: FirebaseBackendOptions): Promise<ClassBackend> {
  const key = opts.appSuffix ?? '';
  let p = instances.get(key);
  if (!p) {
    p = build(opts);
    instances.set(key, p);
    p.catch(() => instances.delete(key));
  }
  return p;
}

/** CHỈ cho test: đóng mọi app Firebase đã tạo (để tiến trình Node thoát gọn). */
export async function disposeFirebaseBackends(): Promise<void> {
  instances.clear();
  const apps = createdApps.splice(0);
  await Promise.all(apps.map((a) => deleteApp(a).catch(() => undefined)));
}

function side(name: string, opts: FirebaseBackendOptions, persistence: 'local' | 'session'): Side {
  const config = opts.emulator ? EMULATOR_WEB_CONFIG : opts.config;
  if (!config) throw new BackendError('not_configured');
  const app = initializeApp(config, name);
  createdApps.push(app);
  const browser = isBrowser();
  const auth = initializeAuth(app, {
    persistence: browser ? (persistence === 'local' ? browserLocalPersistence : browserSessionPersistence) : inMemoryPersistence,
    ...(browser ? { popupRedirectResolver: browserPopupRedirectResolver } : {}),
  });
  // memoryLocalCache: không lưu dữ liệu lớp học xuống máy (máy dùng chung ở trường)
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: memoryLocalCache() });
  if (opts.emulator) {
    const h = opts.emulatorHosts ?? EMULATOR;
    connectAuthEmulator(auth, h.authUrl, { disableWarnings: true });
    connectFirestoreEmulator(db, h.firestoreHost, h.firestorePort);
  }
  return { app, auth, db };
}

async function build(opts: FirebaseBackendOptions): Promise<ClassBackend> {
  const suffix = opts.appSuffix ?? '';
  const hs = side('lan-sau-hs' + suffix, opts, 'local');
  const gv = side('lan-sau-gv' + suffix, opts, 'session');
  await Promise.all([hs.auth.authStateReady(), gv.auth.authStateReady()]);
  const now = opts.now ?? (() => Date.now());

  // ---------------- tiện ích ----------------
  const guard = async <T>(fn: () => Promise<T>): Promise<T> => {
    try {
      return await fn();
    } catch (e) {
      throw toBackendError(e);
    }
  };
  /** đọc có hạn chờ: quá hạn → 'offline' (đọc không có tác dụng phụ nên bỏ dở an toàn) */
  const read = <T>(p: Promise<T>): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new BackendError('offline', 'quá thời gian chờ')), READ_TIMEOUT_MS);
      p.then(
        (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        (e) => {
          clearTimeout(timer);
          reject(e);
        },
      );
    });
  /** lô ghi nguyên tử, không vào hàng đợi offline. once = không tự thử lại (lệnh cộng dồn/tạo mới không lặp lại được). */
  const commit = (db: Firestore, fn: (tx: Transaction) => void, once = true) =>
    runTransaction(
      db,
      async (tx) => {
        fn(tx);
      },
      { maxAttempts: once ? 1 : 5 },
    );
  const safeId = (s: unknown): s is string => typeof s === 'string' && ID_RE.test(s);
  const classRef = (db: Firestore, id: string) => doc(db, 'classes', id);
  const sub = (db: Firestore, id: string, c: 'students' | 'results' | 'quizzes') => collection(db, 'classes', id, c);
  const data = <T>(d: DocumentData | undefined) => d as T;

  const teacherUser = (): User | null => {
    const u = gv.auth.currentUser;
    return u && !u.isAnonymous ? u : null;
  };
  const toAuthUser = (u: User): AuthUser => ({ uid: u.uid, anonymous: false, displayName: u.displayName ?? null });
  const needTeacher = (): User =>
    teacherUser() ??
    (() => {
      throw new BackendError('not_signed_in');
    })();
  const needStudent = (): User =>
    hs.auth.currentUser ??
    (() => {
      throw new BackendError('not_signed_in');
    })();

  // theo dõi giáo viên: chỉ báo khi danh tính đổi (giống bản giả: không gọi ngay lúc đăng ký)
  const listeners = new Set<(u: AuthUser | null) => void>();
  let lastTeacher: string | null = teacherUser()?.uid ?? null;
  const emitTeacher = () => {
    const u = teacherUser();
    const id = u?.uid ?? null;
    if (id === lastTeacher) return;
    lastTeacher = id;
    const v = u ? toAuthUser(u) : null;
    listeners.forEach((f) => f(v ? { ...v } : null));
  };
  onAuthStateChanged(gv.auth, () => emitTeacher());

  const emulatorSub = (): string => {
    if (opts.emulatorTeacher) return opts.emulatorTeacher.sub;
    if (isBrowser()) {
      try {
        let s = localStorage.getItem(EMU_TEACHER_KEY);
        if (!s) localStorage.setItem(EMU_TEACHER_KEY, (s = 'gv-emu-' + randomId(cryptoRand, 16)));
        return s;
      } catch {
        /* bỏ qua */
      }
    }
    return 'gv-emu-' + randomId(cryptoRand, 16);
  };

  const view = (id: string, c: Omit<ClassDoc, 'id'>): ClassView => ({
    id,
    name: c.name,
    joinCode: c.joinCode,
    goal: { ...c.goal },
    greenPointsTotal: c.greenPointsTotal,
    trashTotal: c.trashTotal,
    cheers: { ...(c.cheers ?? {}) },
    public: c.public,
  });

  /** lớp của chủ lớp đang đăng nhập (không có → not_found, của người khác → permission) */
  const ownerClass = async (classId: string) => {
    const t = needTeacher();
    if (!safeId(classId)) throw new BackendError('not_found');
    const s = await read(getDocFromServer(classRef(gv.db, classId)));
    if (!s.exists()) throw new BackendError('not_found');
    const c = data<Omit<ClassDoc, 'id'>>(s.data());
    if (c.ownerUid !== t.uid) throw new BackendError('permission');
    return { t, c };
  };
  /** lớp mà học sinh trên máy này là thành viên (không có → not_found, chưa vào lớp → permission do rules) */
  const memberClass = async (classId: string) => {
    const u = needStudent();
    if (!safeId(classId)) throw new BackendError('not_found');
    const s = await read(getDocFromServer(classRef(hs.db, classId)));
    if (!s.exists()) throw new BackendError('not_found');
    return { uid: u.uid, c: data<Omit<ClassDoc, 'id'>>(s.data()) };
  };
  /** đọc lớp/đề bằng danh tính giáo viên nếu là chủ lớp, không thì bằng danh tính học sinh (giống memory.ts) */
  const readerDb = async (classId: string): Promise<Firestore> => {
    if (teacherUser() && safeId(classId)) {
      try {
        const s = await read(getDocFromServer(classRef(gv.db, classId)));
        if (s.exists() && data<ClassDoc>(s.data()).ownerUid === teacherUser()?.uid) return gv.db;
      } catch (e) {
        if (toBackendError(e).code !== 'permission') throw e;
      }
    }
    await memberClass(classId);
    return hs.db;
  };
  const quizFrom = (id: string, d: DocumentData): QuizDoc => ({ id, ...data<Omit<QuizDoc, 'id'>>(d) });
  const byNewest = <T extends { createdAt: number }>(a: T, b: T) => b.createdAt - a.createdAt;

  const backend: ClassBackend = {
    kind: opts.emulator ? 'emulator' : 'firebase',
    available: true,

    // ---------------- danh tính ----------------
    teacher: () => {
      const u = teacherUser();
      return u ? toAuthUser(u) : null;
    },
    studentUid: () => hs.auth.currentUser?.uid ?? null,
    onTeacherChange(fn) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    signInTeacher: () =>
      guard(async () => {
        if (!teacherUser()) {
          if (opts.emulator) {
            const sub = emulatorSub();
            // chỉ emulator: token Google giả (không chữ ký). Email giả chỉ nằm trong Auth Emulator, không ghi vào Firestore.
            const fake = { sub, email: `${sub}@example.com`, email_verified: true, name: opts.emulatorTeacher?.name ?? 'Giáo viên (emulator)' };
            await signInWithCredential(gv.auth, GoogleAuthProvider.credential(JSON.stringify(fake)));
          } else {
            const provider = new GoogleAuthProvider();
            provider.setCustomParameters({ prompt: 'select_account' });
            await signInWithPopup(gv.auth, provider);
          }
        }
        emitTeacher();
        return toAuthUser(needTeacher());
      }),
    signOutTeacher: () =>
      guard(async () => {
        await signOut(gv.auth);
        emitTeacher();
      }),
    ensureStudent: (() => {
      let pending: Promise<string> | null = null;
      return () =>
        guard(async () => {
          const u = hs.auth.currentUser;
          if (u) return u.uid;
          pending ??= signInAnonymously(hs.auth)
            .then((c) => c.user.uid)
            .finally(() => {
              pending = null;
            });
          return pending;
        });
    })(),

    // ---------------- giáo viên ----------------
    createClass: (input) =>
      guard(async () => {
        const t = needTeacher();
        const name = typeof input.name === 'string' ? input.name.trim() : '';
        if (!validClassName(name)) throw new BackendError('invalid', 'tên lớp');
        if (!validGoal(input.goal)) throw new BackendError('invalid', 'mục tiêu');
        const ref = doc(collection(gv.db, 'classes'));
        const pub = !!input.public;
        for (let i = 0; i < JOIN_CODE_ATTEMPTS; i++) {
          const code = generateJoinCode(cryptoRand);
          const d: Omit<ClassDoc, 'id'> = {
            ownerUid: t.uid,
            joinCode: code,
            name,
            createdAt: now(),
            greenPointsTotal: 0,
            trashTotal: 0,
            goal: { kind: input.goal.kind, target: input.goal.target },
            public: pub,
            cheers: {},
          };
          // giao dịch: mã đã có người dùng → thử mã khác; hai giáo viên cùng lúc lấy một mã → một bên bị rules từ chối/thử lại
          const ok = await runTransaction(gv.db, async (tx) => {
            const codeRef = doc(gv.db, 'joinCodes', code);
            if ((await tx.get(codeRef)).exists()) return false;
            tx.set(ref, d);
            tx.set(codeRef, { classId: ref.id });
            if (pub) tx.set(doc(gv.db, 'publicClasses', ref.id), { name, greenPointsTotal: 0 });
            return true;
          });
          if (ok) return { id: ref.id, ...d };
        }
        throw new BackendError('unknown', 'không sinh được mã lớp chưa dùng');
      }),
    listMyClasses: () =>
      guard(async () => {
        const t = needTeacher();
        const snap = await read(getDocsFromServer(query(collection(gv.db, 'classes'), where('ownerUid', '==', t.uid))));
        return snap.docs.map((d) => ({ id: d.id, ...data<Omit<ClassDoc, 'id'>>(d.data()) })).sort(byNewest);
      }),
    getClassAsTeacher: (classId) =>
      guard(async () => {
        const t = needTeacher();
        if (!safeId(classId)) return null;
        const s = await read(getDocFromServer(classRef(gv.db, classId)));
        if (!s.exists()) return null;
        const c = data<Omit<ClassDoc, 'id'>>(s.data());
        if (c.ownerUid !== t.uid) throw new BackendError('permission');
        return { id: classId, ...c };
      }),
    updateClass: (classId, patch) =>
      guard(async () => {
        const t = needTeacher();
        if (!safeId(classId)) throw new BackendError('not_found');
        const ref = classRef(gv.db, classId);
        const pubRef = doc(gv.db, 'publicClasses', classId);
        // giao dịch: đọc lớp rồi ghi lớp + mục bảng xếp hạng đúng tổng điểm hiện tại (học sinh cộng điểm xen giữa → tự thử lại)
        await runTransaction(gv.db, async (tx) => {
          const s = await tx.get(ref);
          if (!s.exists()) throw new BackendError('not_found');
          const c = data<Omit<ClassDoc, 'id'>>(s.data());
          if (c.ownerUid !== t.uid) throw new BackendError('permission');
          const upd: Partial<Pick<ClassDoc, 'name' | 'goal' | 'public'>> = {};
          if (patch.name !== undefined) {
            const name = typeof patch.name === 'string' ? patch.name.trim() : '';
            if (!validClassName(name)) throw new BackendError('invalid', 'tên lớp');
            upd.name = name;
          }
          if (patch.goal !== undefined) {
            if (!validGoal(patch.goal)) throw new BackendError('invalid', 'mục tiêu');
            upd.goal = { kind: patch.goal.kind, target: patch.goal.target };
          }
          if (patch.public !== undefined) upd.public = !!patch.public;
          const next = { ...c, ...upd };
          if (Object.keys(upd).length) tx.update(ref, upd);
          if (next.public) tx.set(pubRef, { name: next.name, greenPointsTotal: next.greenPointsTotal });
          else tx.delete(pubRef);
        });
      }),
    deleteClass: (classId) =>
      guard(async () => {
        const { c } = await ownerClass(classId);
        // 1) mọi tài liệu con, mỗi lượt DELETE_PAGE (≤ BATCH_MAX) tài liệu
        for (const name of ['students', 'results', 'quizzes'] as const) {
          for (;;) {
            const snap = await read(getDocsFromServer(query(sub(gv.db, classId, name), limit(DELETE_PAGE))));
            if (snap.empty) break;
            const refs: DocumentReference[] = snap.docs.map((d) => d.ref);
            await commit(gv.db, (tx) => refs.forEach((r) => tx.delete(r)), false);
            if (snap.size < DELETE_PAGE) break;
          }
        }
        // 2) lô cuối: mã vào lớp, mục bảng xếp hạng, lớp (lớp xóa sau cùng → bị ngắt giữa chừng thì xóa lại được)
        await commit(
          gv.db,
          (tx) => {
            if (isValidJoinCode(c.joinCode)) tx.delete(doc(gv.db, 'joinCodes', c.joinCode));
            tx.delete(doc(gv.db, 'publicClasses', classId));
            tx.delete(classRef(gv.db, classId));
          },
          false,
        );
      }),
    listStudents: (classId) =>
      guard(async () => {
        await ownerClass(classId);
        const snap = await read(getDocsFromServer(sub(gv.db, classId, 'students')));
        return snap.docs.map((d) => ({ uid: d.id, ...data<Omit<StudentDoc, 'uid'>>(d.data()) }));
      }),
    listResults: (classId, quizId) =>
      guard(async () => {
        await ownerClass(classId);
        const col = sub(gv.db, classId, 'results');
        const snap = await read(getDocsFromServer(quizId ? query(col, where('quizId', '==', quizId)) : col));
        return snap.docs.map((d) => ({ id: d.id, ...data<Omit<ResultDoc, 'id'>>(d.data()) })).sort((a, b) => a.createdAt - b.createdAt);
      }),
    saveQuiz: (classId, quiz) =>
      guard(async () => {
        await ownerClass(classId);
        const clean = cleanQuizInput(quiz);
        const id = validQuizId(quiz.id) ? quiz.id : randomId(cryptoRand, 20);
        const ref = doc(sub(gv.db, classId, 'quizzes'), id);
        return runTransaction(gv.db, async (tx) => {
          const prev = await tx.get(ref);
          const createdAt = prev.exists() ? data<QuizDoc>(prev.data()).createdAt : now();
          const d: Omit<QuizDoc, 'id'> = { ...clean, createdAt };
          tx.set(ref, d);
          return { id, ...d };
        });
      }),
    listQuizzes: (classId) =>
      guard(async () => {
        await ownerClass(classId);
        const snap = await read(getDocsFromServer(sub(gv.db, classId, 'quizzes')));
        return snap.docs.map((d) => quizFrom(d.id, d.data())).sort(byNewest);
      }),
    deleteQuiz: (classId, quizId) =>
      guard(async () => {
        await ownerClass(classId);
        if (!safeId(quizId)) return;
        await commit(gv.db, (tx) => tx.delete(doc(sub(gv.db, classId, 'quizzes'), quizId)), false);
      }),

    // ---------------- học sinh ----------------
    resolveJoinCode: (joinCode) =>
      guard(async () => {
        if (!isValidJoinCode(joinCode)) return null;
        // rules: phải đăng nhập mới tra được mã (bản giả không cần) → chưa có danh tính nào thì tạo danh tính học sinh
        const db = hs.auth.currentUser ? hs.db : teacherUser() ? gv.db : (await backend.ensureStudent(), hs.db);
        const s = await read(getDocFromServer(doc(db, 'joinCodes', joinCode)));
        return s.exists() ? (data<{ classId: string }>(s.data()).classId ?? null) : null;
      }),
    joinClass: (joinCode, nickname) =>
      guard(async () => {
        const u = needStudent();
        if (!isValidJoinCode(joinCode)) throw new BackendError('join_code_not_found');
        const code = await read(getDocFromServer(doc(hs.db, 'joinCodes', joinCode)));
        const classId = code.exists() ? data<{ classId?: string }>(code.data()).classId : undefined;
        if (!safeId(classId)) throw new BackendError('join_code_not_found');
        // lớp có thật không? (chưa vào lớp: rules cho biết "không có" nhưng chặn đọc lớp đang có → permission = có lớp)
        try {
          const probe = await read(getDocFromServer(classRef(hs.db, classId)));
          if (!probe.exists()) throw new BackendError('join_code_not_found');
        } catch (e) {
          if (toBackendError(e).code !== 'permission') throw e;
        }
        // biệt danh: kiểm lại bằng bộ lọc (giao diện đã kiểm; rules chỉ kiểm độ dài + ký tự)
        const nick = checkNickname(nickname);
        if (!nick.ok) throw new BackendError('nickname_rejected', nick.reason);
        const ref = doc(sub(hs.db, classId, 'students'), u.uid);
        const t = now();
        await runTransaction(hs.db, async (tx) => {
          const prev = await tx.get(ref);
          if (prev.exists()) tx.update(ref, { nickname: nick.nickname, lastSeen: t });
          else tx.set(ref, { nickname: nick.nickname, speciesCount: 0, stars: 0, greenPoints: 0, trash: 0, found: [], firstSeen: t, lastSeen: t } satisfies Omit<StudentDoc, 'uid'>);
        });
        const s = await read(getDocFromServer(classRef(hs.db, classId)));
        if (!s.exists()) throw new BackendError('join_code_not_found');
        return view(classId, data<Omit<ClassDoc, 'id'>>(s.data()));
      }),
    getClass: (classId) =>
      guard(async () => {
        if (!safeId(classId)) return null;
        if (teacherUser()) {
          try {
            const s = await read(getDocFromServer(classRef(gv.db, classId)));
            if (!s.exists()) return null;
            const c = data<Omit<ClassDoc, 'id'>>(s.data());
            if (c.ownerUid === teacherUser()?.uid) return view(classId, c);
          } catch (e) {
            if (toBackendError(e).code !== 'permission') throw e;
          }
        }
        needStudent();
        const s = await read(getDocFromServer(classRef(hs.db, classId)));
        return s.exists() ? view(classId, data<Omit<ClassDoc, 'id'>>(s.data())) : null;
      }),
    leaveClass: (classId) =>
      guard(async () => {
        const u = needStudent();
        if (!safeId(classId)) return;
        await commit(hs.db, (tx) => tx.delete(doc(sub(hs.db, classId, 'students'), u.uid)), false);
      }),
    syncProgress: (classId, p) =>
      guard(async () => {
        const { uid, c } = await memberClass(classId);
        checkProgress(p);
        const g = p.greenDelta;
        const tr = p.trashDelta;
        // mức tăng (0…MAX_*_PER_SYNC, chỉ tăng, số nguyên) do rules kiểm → vượt mức = 'permission' (giống memory.ts)
        await commit(hs.db, (tx) => {
          tx.update(doc(sub(hs.db, classId, 'students'), uid), { speciesCount: p.speciesCount, stars: p.stars, found: [...p.found], greenPoints: increment(g), trash: increment(tr), lastSeen: now() });
          if (g !== 0 || tr !== 0) {
            tx.update(classRef(hs.db, classId), { greenPointsTotal: increment(g), trashTotal: increment(tr) });
            if (c.public && g !== 0) tx.update(doc(hs.db, 'publicClasses', classId), { greenPointsTotal: increment(g) });
          }
        });
      }),
    getQuiz: (classId, quizId) =>
      guard(async () => {
        const db = await readerDb(classId);
        if (!safeId(quizId)) return null;
        const s = await read(getDocFromServer(doc(sub(db, classId, 'quizzes'), quizId)));
        return s.exists() ? quizFrom(s.id, s.data()) : null;
      }),
    listClassQuizzes: (classId) =>
      guard(async () => {
        const db = await readerDb(classId);
        const snap = await read(getDocsFromServer(sub(db, classId, 'quizzes')));
        return snap.docs.map((d) => quizFrom(d.id, d.data())).sort(byNewest);
      }),
    submitResult: (classId, r) =>
      guard(async () => {
        const { uid } = await memberClass(classId);
        checkResultInput(r);
        // biệt danh trên bài làm = biệt danh đang lưu trong bản ghi của em (rules từ chối biệt danh khác → không mạo danh)
        const me = await read(getDocFromServer(doc(sub(hs.db, classId, 'students'), uid)));
        if (!me.exists()) throw new BackendError('permission', 'chưa vào lớp');
        const nickname = data<StudentDoc>(me.data()).nickname;
        const ref = doc(sub(hs.db, classId, 'results'));
        const d: Omit<ResultDoc, 'id'> = stripUndefined({
          uid,
          nickname,
          quizId: r.quizId,
          score: r.score,
          total: r.total,
          durationSec: r.durationSec,
          answers: r.answers.map((a) => ({ qid: a.qid, points: a.points, max: a.max, correct: a.correct })),
          createdAt: now(),
          kind: r.kind,
          newSpecies: r.newSpecies,
        });
        await commit(hs.db, (tx) => tx.set(ref, d));
      }),
    cheer: (classId, cheer: CheerId) =>
      guard(async () => {
        if (!(CHEER_IDS as readonly string[]).includes(cheer)) throw new BackendError('invalid', 'biểu tượng');
        await memberClass(classId);
        await commit(hs.db, (tx) => tx.update(classRef(hs.db, classId), { [`cheers.${cheer}`]: increment(1) }));
      }),

    // ---------------- công khai ----------------
    leaderboard: (n = 20) =>
      guard(async () => {
        const k = Math.max(1, Math.min(LEADERBOARD_MAX, Math.floor(Number.isFinite(n) ? n : 20)));
        const snap = await read(getDocsFromServer(query(collection(hs.db, 'publicClasses'), orderBy('greenPointsTotal', 'desc'), limit(k))));
        const rows: PublicClass[] = snap.docs.map((d) => ({ id: d.id, ...data<Omit<PublicClass, 'id'>>(d.data()) }));
        // cùng điểm → theo tên (giống memory.ts); chỉ mục trường đơn là đủ, không cần chỉ mục ghép
        return rows.sort((a, b) => b.greenPointsTotal - a.greenPointsTotal || a.name.localeCompare(b.name));
      }),
  };
  return backend;
}
