/**
 * FirebaseBackend THẬT (src/services/firebase.ts) trên Emulator Suite – chạy lại đúng các kịch bản của
 * src/services/memory.test.ts → bản giả và bản thật cư xử giống nhau (mục 6.2). Thêm vài ca riêng của Firebase.
 * Mỗi "máy" = một cặp app Firebase riêng (appSuffix). Dữ liệu emulator xóa giữa các test.
 * Chạy: npm run test:rules
 */
import type { RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, setDoc, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MAX_GREEN_PER_SYNC, NICKNAME_MAX } from '../../src/core/types';
import { createFirebaseBackend, disposeFirebaseBackends, type FirebaseBackendOptions } from '../../src/services/firebase';
import { BATCH_MAX } from '../../src/services/firebase-limits';
import type { ClassBackend } from '../../src/services/types';
import { makeEnv, seedRaw } from './helpers';

const NOW = 1_700_000_000_000;
let env: RulesTestEnvironment;
let n = 0;

/** một "máy": danh tính học sinh + giáo viên riêng */
const device = (o: Partial<FirebaseBackendOptions> = {}): Promise<ClassBackend> => {
  n += 1;
  return createFirebaseBackend({ emulator: true, appSuffix: `-may${n}`, emulatorTeacher: { sub: `gv-thu-${n}-${Date.now()}` }, now: () => NOW, ...o });
};

beforeAll(async () => {
  env = await makeEnv();
});
afterAll(async () => {
  await disposeFirebaseBackends();
  await env?.cleanup();
});
beforeEach(async () => {
  await env.clearFirestore();
});

async function setup() {
  const [gvX, gvY, hsA, hsB] = await Promise.all([device(), device(), device(), device()]);
  await gvX.signInTeacher();
  await gvY.signInTeacher();
  const lopX = await gvX.createClass({ name: '10A1', goal: { kind: 'trash', target: 1000 }, public: true });
  const lopY = await gvY.createClass({ name: '10A2', goal: { kind: 'green', target: 500 }, public: false });
  await hsA.ensureStudent();
  await hsB.ensureStudent();
  await hsA.joinClass(lopX.joinCode, 'Cá Heo 01');
  await hsB.joinClass(lopX.joinCode, 'Rùa Xanh 02');
  return { gvX, gvY, hsA, hsB, lopX, lopY };
}

const code = (p: Promise<unknown>) =>
  p.then(
    () => 'ok',
    (e: { code?: string }) => e.code ?? 'lỗi',
  );

/** đọc thẳng emulator (bỏ qua rules) để kiểm dữ liệu còn/mất */
async function rawExists(path: string): Promise<boolean> {
  let ok = false;
  await seedRaw(env, async (db) => {
    ok = (await getDoc(doc(db, path))).exists();
  });
  return ok;
}
async function rawCount(path: string): Promise<number> {
  let k = 0;
  await seedRaw(env, async (db) => {
    k = (await getDocs(collection(db, path))).size;
  });
  return k;
}

describe('FirebaseBackend (emulator) – cùng kịch bản với memory.test.ts', () => {
  it('học sinh A không đọc được kết quả (của B hay của ai) – chỉ chủ lớp đọc', async () => {
    const { hsA, hsB, gvX, lopX } = await setup();
    await hsB.submitResult(lopX.id, { nickname: 'Rùa Xanh 02', quizId: 'q1', score: 3, total: 5, durationSec: 60, answers: [], kind: 'quiz' });
    expect(await code(hsA.listResults(lopX.id))).toBe('not_signed_in');
    await hsA.signInTeacher();
    expect(await code(hsA.listResults(lopX.id))).toBe('permission');
    expect(await code(hsA.listStudents(lopX.id))).toBe('permission');
    const rs = await gvX.listResults(lopX.id);
    expect(rs).toHaveLength(1);
    expect(rs[0].nickname).toBe('Rùa Xanh 02');
  });
  it('giáo viên lớp X không đọc được lớp Y', async () => {
    const { gvX, lopY } = await setup();
    expect(await code(gvX.getClassAsTeacher(lopY.id))).toBe('permission');
    expect(await code(gvX.listStudents(lopY.id))).toBe('permission');
    expect(await code(gvX.listResults(lopY.id))).toBe('permission');
    expect(await code(gvX.saveQuiz(lopY.id, { title: 'x', questionIds: ['a'], customQuestions: [], settings: { minutes: 0, homework: false } }))).toBe('permission');
    expect(await code(gvX.deleteClass(lopY.id))).toBe('permission');
    expect((await gvX.listMyClasses()).map((c) => c.name)).toEqual(['10A1']);
  });
  it('tăng điểm quá mức bị từ chối; trong giới hạn thì cộng cho lớp + bảng xếp hạng', async () => {
    const { hsA, gvX, lopX } = await setup();
    const base = { speciesCount: 3, stars: 6, found: ['a', 'b', 'c'], trashDelta: 0 };
    expect(await code(hsA.syncProgress(lopX.id, { ...base, greenDelta: MAX_GREEN_PER_SYNC + 1 }))).toBe('permission');
    expect(await code(hsA.syncProgress(lopX.id, { ...base, greenDelta: -5 }))).toBe('permission');
    await hsA.syncProgress(lopX.id, { ...base, greenDelta: 40, trashDelta: 8 });
    const c = await gvX.getClassAsTeacher(lopX.id);
    expect(c?.greenPointsTotal).toBe(40);
    expect(c?.trashTotal).toBe(8);
    expect(await hsA.leaderboard()).toEqual([{ id: lopX.id, name: '10A1', greenPointsTotal: 40 }]);
  });
  it('biệt danh quá dài (hoặc quá ngắn) bị từ chối', async () => {
    const { lopX } = await setup();
    const hsC = await device();
    await hsC.ensureStudent();
    expect(await code(hsC.joinClass(lopX.joinCode, 'x'.repeat(NICKNAME_MAX + 1)))).toBe('nickname_rejected');
    expect(await code(hsC.joinClass(lopX.joinCode, 'x'))).toBe('nickname_rejected');
    expect(await code(hsC.joinClass(lopX.joinCode, 'Ốc Anh Vũ 20'))).toBe('ok');
  });
  it('mã vào lớp sai → join_code_not_found; chưa vào lớp thì không đọc được lớp', async () => {
    const { lopX } = await setup();
    const hsC = await device();
    await hsC.ensureStudent();
    expect(await code(hsC.joinClass('ZZZZZZ', 'An Nhiên'))).toBe('join_code_not_found');
    expect(await hsC.resolveJoinCode('ZZZZZZ')).toBeNull();
    expect(await hsC.resolveJoinCode(lopX.joinCode)).toBe(lopX.id);
    expect(await code(hsC.getClass(lopX.id))).toBe('permission');
    expect(await code(hsC.syncProgress(lopX.id, { speciesCount: 0, stars: 0, found: [], greenDelta: 1, trashDelta: 0 }))).toBe('permission');
  });
  it('đăng nhập giáo viên không làm mất danh tính học sinh trên cùng máy', async () => {
    const { hsA } = await setup();
    const uid = hsA.studentUid();
    expect(uid).toBeTruthy();
    await hsA.signInTeacher();
    expect(hsA.teacher()?.uid).not.toBe(uid);
    await hsA.signOutTeacher();
    expect(hsA.studentUid()).toBe(uid);
    expect(hsA.teacher()).toBeNull();
  });
  it('xóa lớp xóa hết dữ liệu của lớp (học sinh, kết quả, đề, mã, bảng xếp hạng)', async () => {
    const { gvX, hsA, lopX } = await setup();
    await gvX.saveQuiz(lopX.id, { title: 'Đề 1', questionIds: ['q_a'], customQuestions: [], settings: { minutes: 10, homework: false } });
    await hsA.submitResult(lopX.id, { nickname: 'Cá Heo 01', quizId: 'q', score: 1, total: 1, durationSec: 5, answers: [], kind: 'quiz' });
    expect(await rawCount(`classes/${lopX.id}/results`)).toBe(1);
    await gvX.deleteClass(lopX.id);
    expect(await rawExists(`classes/${lopX.id}`)).toBe(false);
    expect(await rawExists(`joinCodes/${lopX.joinCode}`)).toBe(false);
    expect(await rawCount(`classes/${lopX.id}/students`)).toBe(0);
    expect(await rawCount(`classes/${lopX.id}/results`)).toBe(0);
    expect(await rawCount(`classes/${lopX.id}/quizzes`)).toBe(0);
    expect(await rawExists(`publicClasses/${lopX.id}`)).toBe(false);
    expect(await hsA.resolveJoinCode(lopX.joinCode)).toBeNull();
  });
  it('học sinh rời lớp: chỉ xóa bản ghi của mình', async () => {
    const { hsA, gvX, lopX } = await setup();
    await hsA.leaveClass(lopX.id);
    expect((await gvX.listStudents(lopX.id)).map((s) => s.nickname)).toEqual(['Rùa Xanh 02']);
  });
  it('đề: chủ lớp tạo/sửa; học sinh trong lớp đọc được để làm bài, học sinh ngoài lớp thì không', async () => {
    const { gvX, hsA, lopX } = await setup();
    const q = await gvX.saveQuiz(lopX.id, { title: 'Đề 1', questionIds: ['q_a', 'q_b'], customQuestions: [], settings: { minutes: 10, homework: true } });
    expect((await hsA.getQuiz(lopX.id, q.id))?.questionIds).toEqual(['q_a', 'q_b']);
    expect((await hsA.listClassQuizzes(lopX.id)).map((x) => x.title)).toEqual(['Đề 1']);
    const out = await device();
    await out.ensureStudent();
    expect(await code(out.getQuiz(lopX.id, q.id))).toBe('permission');
    expect(await code(out.listClassQuizzes(lopX.id))).toBe('permission');
    expect(await code(hsA.saveQuiz(lopX.id, { title: 'x', questionIds: ['a'], customQuestions: [], settings: { minutes: 0, homework: false } }))).toBe('not_signed_in');
  });
  it('biểu tượng cảm xúc: chỉ id soạn sẵn', async () => {
    const { hsA, lopX } = await setup();
    await hsA.cheer(lopX.id, 'clap');
    await hsA.cheer(lopX.id, 'clap');
    expect(await code(hsA.cheer(lopX.id, 'chui_bay' as 'clap'))).toBe('invalid');
    expect((await hsA.getClass(lopX.id))?.cheers).toEqual({ clap: 2 });
  });
});

describe('FirebaseBackend (emulator) – ca riêng của bản thật', () => {
  it('kind = emulator, available = true; tạo lớp sinh mã 6 ký tự tra được, id lớp ≥ 20 ký tự', async () => {
    const gv = await device();
    expect(gv.kind).toBe('emulator');
    expect(gv.available).toBe(true);
    await gv.signInTeacher();
    const c = await gv.createClass({ name: '  Lớp 7B  ', goal: { kind: 'green', target: 300 }, public: false });
    expect(c.name).toBe('Lớp 7B');
    expect(c.id.length).toBeGreaterThanOrEqual(20);
    expect(c.joinCode).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
    const hs = await device();
    expect(await hs.resolveJoinCode(c.joinCode)).toBe(c.id); // tự tạo danh tính học sinh để tra mã
    expect(await gv.leaderboard()).toEqual([]); // lớp riêng tư không lên bảng xếp hạng
  });
  it('dữ liệu không hợp lệ → invalid (trước khi gửi lên máy chủ)', async () => {
    const gv = await device();
    await gv.signInTeacher();
    expect(await code(gv.createClass({ name: 'A', goal: { kind: 'trash', target: 10 }, public: false }))).toBe('invalid');
    expect(await code(gv.createClass({ name: 'Lớp 8', goal: { kind: 'trash', target: 0 }, public: false }))).toBe('invalid');
    const c = await gv.createClass({ name: 'Lớp 8', goal: { kind: 'trash', target: 10 }, public: false });
    expect(await code(gv.saveQuiz(c.id, { title: '', questionIds: ['a'], customQuestions: [], settings: { minutes: 0, homework: false } }))).toBe('invalid');
    expect(await code(gv.saveQuiz(c.id, { title: 'Đề', questionIds: [], customQuestions: [], settings: { minutes: 0, homework: false } }))).toBe('invalid');
    const badQ = { id: 'c_1', level: 'nhan_biet', type: 'mcq4', stem: 'Câu?', options: ['a', 'b'], answer: 0, explanation: '', reviewed: false } as const;
    expect(await code(gv.saveQuiz(c.id, { title: 'Đề', questionIds: [], customQuestions: [{ ...badQ, options: [...badQ.options] }], settings: { minutes: 0, homework: false } }))).toBe('invalid');
    expect(await code(gv.updateClass(c.id, { name: 'x' }))).toBe('invalid');
  });
  it('bật/tắt bảng xếp hạng, đổi tên lớp → bảng xếp hạng cập nhật', async () => {
    const { gvY, hsA, lopY } = await setup();
    await gvY.updateClass(lopY.id, { public: true });
    expect((await hsA.leaderboard()).map((r) => r.name).sort()).toEqual(['10A1', '10A2']);
    await gvY.updateClass(lopY.id, { name: '10A2 Xanh' });
    expect((await hsA.leaderboard()).find((r) => r.id === lopY.id)?.name).toBe('10A2 Xanh');
    await gvY.updateClass(lopY.id, { public: false });
    expect((await hsA.leaderboard()).map((r) => r.id)).not.toContain(lopY.id);
    expect(await code(gvY.updateClass('khongCoLopNayDauNhe1234', { name: 'Lớp ma' }))).toBe('not_found');
  });
  it('kết quả bài làm luôn mang biệt danh đang lưu của em (không mạo danh); sửa biệt danh khi vào lại lớp', async () => {
    const { gvX, hsA, lopX } = await setup();
    await hsA.submitResult(lopX.id, { nickname: 'Rùa Xanh 02', quizId: 'q1', score: 1, total: 2, durationSec: 30, answers: [{ qid: 'q_a', points: 1, max: 1, correct: true }], kind: 'homework', newSpecies: 2 });
    await hsA.joinClass(lopX.joinCode, 'Cá Heo 99');
    await hsA.submitResult(lopX.id, { nickname: 'Cá Heo 99', quizId: 'q1', score: 2, total: 2, durationSec: 40, answers: [], kind: 'quiz' });
    const rs = await gvX.listResults(lopX.id, 'q1');
    expect(rs.map((r) => `${r.kind}:${r.nickname}`).sort()).toEqual(['homework:Cá Heo 01', 'quiz:Cá Heo 99']);
    expect(rs.find((r) => r.kind === 'homework')?.newSpecies).toBe(2);
    expect(rs.find((r) => r.kind === 'quiz')?.newSpecies).toBeUndefined();
    expect(rs.every((r) => r.uid === hsA.studentUid())).toBe(true);
    expect((await gvX.listStudents(lopX.id)).map((s) => s.nickname).sort()).toEqual(['Cá Heo 99', 'Rùa Xanh 02']);
  });
  it('câu trả lời sai dạng bị chặn ở client (rules không kiểm từng phần tử)', async () => {
    const { hsA, lopX } = await setup();
    const r = { nickname: 'Cá Heo 01', quizId: 'q1', score: 1, total: 1, durationSec: 5, kind: 'quiz' as const };
    expect(await code(hsA.submitResult(lopX.id, { ...r, answers: [{ qid: 'q', points: 2, max: 1, correct: true }] }))).toBe('invalid');
    expect(await code(hsA.submitResult(lopX.id, { ...r, answers: [{ qid: 'q', points: 1, max: 1, correct: true, loiNhan: 'chào cô' } as never] }))).toBe('invalid');
  });
  it('đồng bộ nhiều lần cộng dồn đúng; lớp riêng tư không ghi bảng xếp hạng', async () => {
    const { gvY, lopY } = await setup();
    const hs = await device();
    await hs.ensureStudent();
    await hs.joinClass(lopY.joinCode, 'Sao Biển 05');
    for (let i = 0; i < 3; i++) await hs.syncProgress(lopY.id, { speciesCount: i, stars: i, found: [], greenDelta: 100, trashDelta: 10 });
    await hs.syncProgress(lopY.id, { speciesCount: 4, stars: 9, found: ['rua_xanh'], greenDelta: 0, trashDelta: 0 });
    const c = await gvY.getClassAsTeacher(lopY.id);
    expect([c?.greenPointsTotal, c?.trashTotal]).toEqual([300, 30]);
    const [s] = await gvY.listStudents(lopY.id);
    expect([s.greenPoints, s.trash, s.speciesCount, s.stars, s.found]).toEqual([300, 30, 4, 9, ['rua_xanh']]);
    expect(await rawExists(`publicClasses/${lopY.id}`)).toBe(false);
  });
  it('xóa lớp lớn hơn một lô (> BATCH_MAX tài liệu con)', async () => {
    const gv = await device();
    await gv.signInTeacher();
    const c = await gv.createClass({ name: 'Lớp đông', goal: { kind: 'trash', target: 10 }, public: true });
    await seedRaw(env, async (db) => {
      for (let start = 0; start < BATCH_MAX + 20; start += 400) {
        const b = writeBatch(db);
        for (let i = start; i < Math.min(start + 400, BATCH_MAX + 20); i++)
          b.set(doc(db, 'classes', c.id, 'results', `kq${String(i).padStart(18, '0')}`), { uid: 'u', nickname: 'Cá Heo 01', quizId: 'q', score: 0, total: 0, durationSec: 0, answers: [], createdAt: NOW, kind: 'quiz' });
        await b.commit();
      }
      await setDoc(doc(db, 'classes', c.id, 'students', 'hs_x'), { nickname: 'Cá Heo 01', speciesCount: 0, stars: 0, greenPoints: 0, trash: 0, found: [], firstSeen: NOW, lastSeen: NOW });
    });
    expect(await rawCount(`classes/${c.id}/results`)).toBe(BATCH_MAX + 20);
    await gv.deleteClass(c.id);
    expect(await rawCount(`classes/${c.id}/results`)).toBe(0);
    expect(await rawCount(`classes/${c.id}/students`)).toBe(0);
    expect(await rawExists(`classes/${c.id}`)).toBe(false);
    expect(await code(gv.deleteClass(c.id))).toBe('not_found');
  });
  it('onTeacherChange báo khi đăng nhập / đăng xuất (không báo ngay lúc đăng ký); cùng tài khoản Google → cùng uid', async () => {
    const sub = `gv-co-dinh-${Date.now()}`;
    const gv = await device({ emulatorTeacher: { sub, name: 'Cô Lan' } });
    const seen: (string | null)[] = [];
    const off = gv.onTeacherChange((u) => seen.push(u ? (u.displayName ?? '?') : null));
    await new Promise((r) => setTimeout(r, 50));
    expect(seen).toEqual([]);
    const a = await gv.signInTeacher();
    expect(a.anonymous).toBe(false);
    await gv.signOutTeacher();
    const b = await gv.signInTeacher();
    expect(b.uid).toBe(a.uid);
    off();
    await gv.signOutTeacher();
    expect(seen).toEqual(['Cô Lan', null, 'Cô Lan']);
  });
  it('không ghi email / tên Google vào Firestore', async () => {
    const gv = await device({ emulatorTeacher: { sub: `gv-email-${Date.now()}`, name: 'Cô Giáo Tên Thật' } });
    await gv.signInTeacher();
    const c = await gv.createClass({ name: 'Lớp 9C', goal: { kind: 'green', target: 100 }, public: true });
    let dump = '';
    await seedRaw(env, async (db) => {
      for (const p of [`classes/${c.id}`, `joinCodes/${c.joinCode}`, `publicClasses/${c.id}`]) dump += JSON.stringify((await getDoc(doc(db, p))).data());
    });
    expect(dump).not.toMatch(/@|example\.com|Cô Giáo Tên Thật/);
  });
  it('máy chủ không tới được → offline (không treo)', async () => {
    const dead = await device({ emulatorHosts: { firestoreHost: '127.0.0.1', firestorePort: 1, authUrl: 'http://127.0.0.1:1' } });
    expect(await code(dead.ensureStudent())).toBe('offline');
    expect(await code(dead.signInTeacher())).toBe('offline');
  });
});
