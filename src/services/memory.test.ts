/**
 * Bản giả MemoryBackend phải từ chối đúng các ca firestore.rules từ chối (mục 6.2) – để giao diện
 * được thử với cùng hành vi. Test luật thật trên emulator nằm ở tests/rules/ (luồng G).
 */
import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../core/rng';
import { MAX_GREEN_PER_SYNC, NICKNAME_MAX } from '../core/types';
import { createMemoryBackend, emptyDb, type MemoryDb, type MemoryIdentity } from './memory';
import type { ClassBackend } from './types';

/** Một "máy chủ" chung + nhiều "máy" (mỗi máy một danh tính). */
function world() {
  let db: MemoryDb = emptyDb();
  const store = { load: () => JSON.parse(JSON.stringify(db)) as MemoryDb, save: (d: MemoryDb) => (db = JSON.parse(JSON.stringify(d))) };
  let seed = 1;
  const device = (): ClassBackend => {
    let id: MemoryIdentity = { teacher: null, student: null };
    return createMemoryBackend({ store, identity: { load: () => id, save: (x) => (id = x) }, rand: mulberry32(seed++), now: () => 1_700_000_000_000 });
  };
  return { device, get db() {
    return db;
  } };
}

async function setup() {
  const w = world();
  const gvX = w.device();
  const gvY = w.device();
  const hsA = w.device();
  const hsB = w.device();
  await gvX.signInTeacher();
  await gvY.signInTeacher();
  const lopX = await gvX.createClass({ name: '10A1', goal: { kind: 'trash', target: 1000 }, public: true });
  const lopY = await gvY.createClass({ name: '10A2', goal: { kind: 'green', target: 500 }, public: false });
  await hsA.ensureStudent();
  await hsB.ensureStudent();
  await hsA.joinClass(lopX.joinCode, 'Cá Heo 01');
  await hsB.joinClass(lopX.joinCode, 'Rùa Xanh 02');
  return { w, gvX, gvY, hsA, hsB, lopX, lopY };
}

const code = (p: Promise<unknown>) => p.then(() => 'ok', (e: { code?: string }) => e.code ?? 'lỗi');

describe('MemoryBackend – quyền giống firestore.rules', () => {
  it('học sinh A không đọc được kết quả (của B hay của ai) – chỉ chủ lớp đọc', async () => {
    const { hsA, hsB, gvX, lopX } = await setup();
    await hsB.submitResult(lopX.id, { nickname: 'Rùa Xanh 02', quizId: 'q1', score: 3, total: 5, durationSec: 60, answers: [], kind: 'quiz' });
    expect(await code(hsA.listResults(lopX.id))).toBe('not_signed_in'); // A không có danh tính giáo viên
    await hsA.signInTeacher(); // A có đăng nhập Google cũng không phải chủ lớp X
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
    const { w, lopX } = await setup();
    const hsC = w.device();
    await hsC.ensureStudent();
    expect(await code(hsC.joinClass(lopX.joinCode, 'x'.repeat(NICKNAME_MAX + 1)))).toBe('nickname_rejected');
    expect(await code(hsC.joinClass(lopX.joinCode, 'x'))).toBe('nickname_rejected');
    expect(await code(hsC.joinClass(lopX.joinCode, 'Ốc Anh Vũ 20'))).toBe('ok');
  });
  it('mã vào lớp sai → join_code_not_found; chưa vào lớp thì không đọc được lớp', async () => {
    const { w, lopX } = await setup();
    const hsC = w.device();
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
    await hsA.signInTeacher();
    await hsA.signOutTeacher();
    expect(hsA.studentUid()).toBe(uid);
  });
  it('xóa lớp xóa hết dữ liệu của lớp (học sinh, kết quả, đề, mã, bảng xếp hạng)', async () => {
    const { w, gvX, hsA, lopX } = await setup();
    await gvX.saveQuiz(lopX.id, { title: 'Đề 1', questionIds: ['q_a'], customQuestions: [], settings: { minutes: 10, homework: false } });
    await hsA.submitResult(lopX.id, { nickname: 'Cá Heo 01', quizId: 'q', score: 1, total: 1, durationSec: 5, answers: [], kind: 'quiz' });
    await gvX.deleteClass(lopX.id);
    const db = w.db;
    expect(db.classes[lopX.id]).toBeUndefined();
    expect(db.joinCodes[lopX.joinCode]).toBeUndefined();
    expect(db.students[lopX.id]).toBeUndefined();
    expect(db.results[lopX.id]).toBeUndefined();
    expect(db.quizzes[lopX.id]).toBeUndefined();
    expect(db.publicClasses[lopX.id]).toBeUndefined();
    expect(await hsA.resolveJoinCode(lopX.joinCode)).toBeNull();
  });
  it('học sinh rời lớp: chỉ xóa bản ghi của mình', async () => {
    const { hsA, gvX, lopX } = await setup();
    await hsA.leaveClass(lopX.id);
    expect((await gvX.listStudents(lopX.id)).map((s) => s.nickname)).toEqual(['Rùa Xanh 02']);
  });
  it('đề: chủ lớp tạo/sửa; học sinh trong lớp đọc được để làm bài, học sinh ngoài lớp thì không', async () => {
    const { w, gvX, hsA, lopX } = await setup();
    const q = await gvX.saveQuiz(lopX.id, { title: 'Đề 1', questionIds: ['q_a', 'q_b'], customQuestions: [], settings: { minutes: 10, homework: true } });
    expect((await hsA.getQuiz(lopX.id, q.id))?.questionIds).toEqual(['q_a', 'q_b']);
    expect((await hsA.listClassQuizzes(lopX.id)).map((x) => x.title)).toEqual(['Đề 1']);
    const out = w.device();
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
