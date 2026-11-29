/**
 * Test Security Rules (firestore.rules) trên Firestore Emulator – mục 6.2, docs/HOP_DONG_GD2.md mục 4.
 * Đủ ca được phép + bị từ chối cho mọi collection. 4 ca BẮT BUỘC (MASTER PROMPT 6.2) đánh dấu [BẮT BUỘC].
 * Chạy: npm run test:rules
 */
import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, deleteField, doc, getDoc, getDocs, increment, limit, orderBy, query, setDoc, updateDoc, where, writeBatch, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { CHEER_IDS, CLASS_NAME_MAX, MAX_GREEN_PER_SYNC, MAX_TRASH_PER_SYNC, NICKNAME_MAX, QUIZ_MAX_CUSTOM, QUIZ_MAX_QUESTIONS, QUIZ_TITLE_MAX, RESULT_DURATION_MAX, SPECIES_MAX } from '../../src/core/types';
import { asNobody, asStudent, asTeacher, makeEnv, mustFail, seedRaw } from './helpers';

const NOW = 1_700_000_000_000;
const X = 'lopXxxxxxxxxxxxxxxxxxx01'; // ≥ CLASS_ID_MIN_LEN ký tự
const Y = 'lopYyyyyyyyyyyyyyyyyyy02';
const Z = 'lopZzzzzzzzzzzzzzzzzzz03'; // lớp tạo mới trong test
const CODE_X = 'KMNPQR';
const CODE_Y = 'XYZ234';
const CODE_Z = 'ABC789';
const GV_X = 'gv_x';
const GV_Y = 'gv_y';
const HS_A = 'hs_a';
const HS_B = 'hs_b';
const HS_OUT = 'hs_ngoai';

const classDoc = (owner: string, code: string, name: string, pub: boolean) => ({
  ownerUid: owner,
  joinCode: code,
  name,
  createdAt: NOW,
  greenPointsTotal: 0,
  trashTotal: 0,
  goal: { kind: 'trash', target: 1000 },
  public: pub,
  cheers: {},
});
const studentDoc = (nickname: string) => ({ nickname, speciesCount: 0, stars: 0, greenPoints: 0, trash: 0, found: [] as string[], firstSeen: NOW, lastSeen: NOW });
const answers = (n: number) => Array.from({ length: n }, (_, i) => ({ qid: `q_${i}`, points: i % 2 ? 1 : 0.25, max: 1, correct: i % 2 === 1 }));
const resultDoc = (uid: string, nickname: string, extra: Record<string, unknown> = {}) => ({
  uid,
  nickname,
  quizId: 'quiz1',
  score: 3,
  total: 5,
  durationSec: 60,
  answers: answers(5),
  createdAt: NOW,
  kind: 'quiz',
  ...extra,
});
const customQ = (i: number) => ({
  id: `c_${i}`,
  level: 'thong_hieu',
  type: 'true_false_4',
  stem: 'Câu tự soạn '.padEnd(300, '.'),
  options: ['Mệnh đề 1', 'Mệnh đề 2', 'Mệnh đề 3', 'Mệnh đề 4'],
  answer: [true, false, true, false],
  explanation: 'Giải thích'.padEnd(400, '.'),
  reviewed: true,
  origin: 'teacher',
});
const quizDoc = (extra: Record<string, unknown> = {}) => ({
  title: 'Đề 1',
  questionIds: ['q_a', 'q_b'],
  customQuestions: [] as unknown[],
  settings: { minutes: 10, homework: false },
  createdAt: NOW,
  ...extra,
});

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await makeEnv();
});
afterAll(async () => {
  await env?.cleanup();
});

/** Lớp X (của gv_x, công khai, có hs_a + hs_b, 1 đề, 1 kết quả của hs_b) và lớp Y (của gv_y, riêng tư). */
beforeEach(async () => {
  await env.clearFirestore();
  await seedRaw(env, async (db) => {
    await setDoc(doc(db, 'classes', X), classDoc(GV_X, CODE_X, '10A1', true));
    await setDoc(doc(db, 'joinCodes', CODE_X), { classId: X });
    await setDoc(doc(db, 'publicClasses', X), { name: '10A1', greenPointsTotal: 0 });
    await setDoc(doc(db, 'classes', Y), classDoc(GV_Y, CODE_Y, '10A2', false));
    await setDoc(doc(db, 'joinCodes', CODE_Y), { classId: Y });
    await setDoc(doc(db, 'classes', X, 'students', HS_A), studentDoc('Cá Heo 01'));
    await setDoc(doc(db, 'classes', X, 'students', HS_B), studentDoc('Rùa Xanh 02'));
    await setDoc(doc(db, 'classes', X, 'quizzes', 'quiz1'), quizDoc());
    await setDoc(doc(db, 'classes', X, 'results', 'ketquaB0000000000001'), resultDoc(HS_B, 'Rùa Xanh 02'));
  });
});

/** Tạo lớp Z như client thật: lớp + mã (+ mục bảng xếp hạng) trong một lô. */
function createClassBatch(db: Firestore, over: { cls?: Record<string, unknown>; code?: string; codeDoc?: Record<string, unknown> | null; pub?: Record<string, unknown> | null; owner?: string } = {}) {
  const code = over.code ?? CODE_Z;
  const cls = { ...classDoc(over.owner ?? GV_X, code, 'Lớp 6A', false), ...over.cls };
  const b = writeBatch(db);
  b.set(doc(db, 'classes', Z), cls);
  if (over.codeDoc !== null) b.set(doc(db, 'joinCodes', code), over.codeDoc ?? { classId: Z });
  if (over.pub) b.set(doc(db, 'publicClasses', Z), over.pub);
  return b.commit();
}

/** Đồng bộ tiến trình như client thật: bản ghi học sinh + lớp (+ bảng xếp hạng) với increment() trong một lô. */
function syncBatch(
  db: Firestore,
  uid: string,
  o: { g: number; t: number; classG?: number; classT?: number; pubG?: number | null; extraStudent?: Record<string, unknown>; extraClass?: Record<string, unknown>; classId?: string },
) {
  const classId = o.classId ?? X;
  const b = writeBatch(db);
  b.update(doc(db, 'classes', classId, 'students', uid), {
    speciesCount: 3,
    stars: 6,
    found: ['rua_xanh', 'ca_heo_trang', 'oc_anh_vu'],
    greenPoints: increment(o.g),
    trash: increment(o.t),
    lastSeen: NOW + 1,
    ...o.extraStudent,
  });
  b.update(doc(db, 'classes', classId), { greenPointsTotal: increment(o.classG ?? o.g), trashTotal: increment(o.classT ?? o.t), ...o.extraClass });
  if (o.pubG !== null) b.update(doc(db, 'publicClasses', classId), { greenPointsTotal: increment(o.pubG ?? o.g) });
  return b.commit();
}

// ======================================================================================
describe('classes – tạo lớp', () => {
  it('giáo viên (Google) tạo lớp + mã vào lớp trong một lô', async () => {
    await assertSucceeds(createClassBatch(asTeacher(env, GV_X)));
  });
  it('lớp công khai: phải tạo kèm mục bảng xếp hạng đúng tên + 0 điểm', async () => {
    const db = asTeacher(env, GV_X);
    await assertFails(createClassBatch(db, { cls: { public: true } }));
    await assertFails(createClassBatch(db, { cls: { public: true }, pub: { name: 'Lớp 6A', greenPointsTotal: 500 } }));
    await assertFails(createClassBatch(db, { cls: { public: true }, pub: { name: 'Tên khác', greenPointsTotal: 0 } }));
    await assertSucceeds(createClassBatch(db, { cls: { public: true }, pub: { name: 'Lớp 6A', greenPointsTotal: 0 } }));
  });
  it('lớp riêng tư không được có mục bảng xếp hạng', async () => {
    await assertFails(createClassBatch(asTeacher(env, GV_X), { pub: { name: 'Lớp 6A', greenPointsTotal: 0 } }));
  });
  it('giáo viên đăng nhập ẩn danh KHÔNG tạo được lớp', async () => {
    await assertFails(createClassBatch(asStudent(env, GV_X)));
  });
  it('chưa đăng nhập không tạo được lớp', async () => {
    await assertFails(createClassBatch(asNobody(env)));
  });
  it('ownerUid phải là chính mình', async () => {
    await assertFails(createClassBatch(asTeacher(env, GV_X), { owner: GV_Y }));
  });
  it('thiếu mã vào lớp, hoặc mã trỏ sang lớp khác → từ chối', async () => {
    const db = asTeacher(env, GV_X);
    await assertFails(createClassBatch(db, { codeDoc: null }));
    await assertFails(createClassBatch(db, { codeDoc: { classId: Y } }));
  });
  it('mã vào lớp phải đúng 6 ký tự của bảng chữ (không 0/O/1/I/L)', async () => {
    const db = asTeacher(env, GV_X);
    await assertFails(createClassBatch(db, { code: 'ABC780' }));
    await assertFails(createClassBatch(db, { code: 'ABCDE' }));
    await assertFails(createClassBatch(db, { code: 'ABCDEFG' }));
    await assertFails(createClassBatch(db, { code: 'abc789' }));
  });
  it('không lấy được mã đã có của lớp khác', async () => {
    await assertFails(createClassBatch(asTeacher(env, GV_X), { code: CODE_Y }));
  });
  it('classId phải ≥ 20 ký tự chữ/số', async () => {
    const db = asTeacher(env, GV_X);
    const b = writeBatch(db);
    b.set(doc(db, 'classes', 'ngan'), classDoc(GV_X, CODE_Z, 'Lớp 6A', false));
    b.set(doc(db, 'joinCodes', CODE_Z), { classId: 'ngan' });
    await assertFails(b.commit());
  });
  it('tên lớp 2–40 ký tự, không xuống dòng', async () => {
    const db = asTeacher(env, GV_X);
    await assertFails(createClassBatch(db, { cls: { name: 'A' } }));
    await assertFails(createClassBatch(db, { cls: { name: 'A'.repeat(CLASS_NAME_MAX + 1) } }));
    await assertFails(createClassBatch(db, { cls: { name: 'Lớp\n6A' } }));
    await assertFails(createClassBatch(db, { cls: { name: 123 } }));
    await assertSucceeds(createClassBatch(db, { cls: { name: 'A'.repeat(CLASS_NAME_MAX) } }));
  });
  it('trường lạ (ví dụ email giáo viên) → từ chối', async () => {
    await assertFails(createClassBatch(asTeacher(env, GV_X), { cls: { email: 'gv@example.com' } }));
  });
  it('điểm khởi đầu phải là 0, cheers rỗng, mục tiêu hợp lệ', async () => {
    const db = asTeacher(env, GV_X);
    await assertFails(createClassBatch(db, { cls: { greenPointsTotal: 100 } }));
    await assertFails(createClassBatch(db, { cls: { trashTotal: 5 } }));
    await assertFails(createClassBatch(db, { cls: { cheers: { clap: 3 } } }));
    await assertFails(createClassBatch(db, { cls: { goal: { kind: 'trash', target: 0 } } }));
    await assertFails(createClassBatch(db, { cls: { goal: { kind: 'tien', target: 10 } } }));
    await assertFails(createClassBatch(db, { cls: { goal: { kind: 'green', target: 10, extra: 1 } } }));
    await assertFails(createClassBatch(db, { cls: { goal: { kind: 'green', target: 1.5 } } }));
    await assertFails(createClassBatch(db, { cls: { public: 'yes' } }));
    await assertFails(createClassBatch(db, { cls: { createdAt: 'hôm nay' } }));
  });
});

describe('classes – đọc', () => {
  it('[BẮT BUỘC] giáo viên lớp X KHÔNG đọc được lớp Y', async () => {
    await assertFails(getDoc(doc(asTeacher(env, GV_X), 'classes', Y)));
  });
  it('chủ lớp đọc được lớp của mình', async () => {
    await assertSucceeds(getDoc(doc(asTeacher(env, GV_X), 'classes', X)));
  });
  it('giáo viên chỉ liệt kê được lớp của mình (truy vấn where ownerUid)', async () => {
    const db = asTeacher(env, GV_X);
    await assertSucceeds(getDocs(query(collection(db, 'classes'), where('ownerUid', '==', GV_X))));
    await assertFails(getDocs(collection(db, 'classes')));
    await assertFails(getDocs(query(collection(db, 'classes'), where('ownerUid', '==', GV_Y))));
  });
  it('học sinh trong lớp đọc được lớp; ngoài lớp thì không; không liệt kê được', async () => {
    await assertSucceeds(getDoc(doc(asStudent(env, HS_A), 'classes', X)));
    await assertFails(getDoc(doc(asStudent(env, HS_OUT), 'classes', X)));
    await assertFails(getDoc(doc(asStudent(env, HS_A), 'classes', Y)));
    await assertFails(getDocs(collection(asStudent(env, HS_A), 'classes')));
  });
  it('lớp không tồn tại: đã đăng nhập thì biết là không có; chưa đăng nhập bị từ chối', async () => {
    await assertSucceeds(getDoc(doc(asStudent(env, HS_OUT), 'classes', Z)));
    await assertFails(getDoc(doc(asNobody(env), 'classes', Z)));
    await assertFails(getDoc(doc(asNobody(env), 'classes', X)));
  });
});

describe('classes – sửa / xóa (chủ lớp)', () => {
  it('chủ lớp sửa tên + mục tiêu (lớp công khai: sửa kèm tên trên bảng xếp hạng)', async () => {
    const db = asTeacher(env, GV_X);
    const b = writeBatch(db);
    b.update(doc(db, 'classes', X), { name: '10A1 mới', goal: { kind: 'green', target: 5000 } });
    b.set(doc(db, 'publicClasses', X), { name: '10A1 mới', greenPointsTotal: 0 });
    await assertSucceeds(b.commit());
  });
  it('lớp công khai đổi tên mà không đổi tên trên bảng xếp hạng → từ chối', async () => {
    await assertFails(updateDoc(doc(asTeacher(env, GV_X), 'classes', X), { name: '10A1 mới' }));
  });
  it('lớp riêng tư: chủ lớp sửa tên, mục tiêu', async () => {
    await assertSucceeds(updateDoc(doc(asTeacher(env, GV_Y), 'classes', Y), { name: '10A2 mới', goal: { kind: 'green', target: 50 } }));
  });
  it('bật bảng xếp hạng phải tạo mục publicClasses đúng số; tắt phải xóa mục', async () => {
    const db = asTeacher(env, GV_Y);
    await assertFails(updateDoc(doc(db, 'classes', Y), { public: true }));
    const bad = writeBatch(db);
    bad.update(doc(db, 'classes', Y), { public: true });
    bad.set(doc(db, 'publicClasses', Y), { name: '10A2', greenPointsTotal: 999 });
    await assertFails(bad.commit());
    const on = writeBatch(db);
    on.update(doc(db, 'classes', Y), { public: true });
    on.set(doc(db, 'publicClasses', Y), { name: '10A2', greenPointsTotal: 0 });
    await assertSucceeds(on.commit());

    const gx = asTeacher(env, GV_X);
    await assertFails(updateDoc(doc(gx, 'classes', X), { public: false })); // còn để lại mục bảng xếp hạng
    const off = writeBatch(gx);
    off.update(doc(gx, 'classes', X), { public: false });
    off.delete(doc(gx, 'publicClasses', X));
    await assertSucceeds(off.commit());
  });
  it('chủ lớp không sửa được ownerUid, joinCode, điểm, cheers, createdAt; không thêm trường lạ', async () => {
    const db = asTeacher(env, GV_Y);
    await assertFails(updateDoc(doc(db, 'classes', Y), { ownerUid: GV_X }));
    await assertFails(updateDoc(doc(db, 'classes', Y), { joinCode: 'ABC789' }));
    await assertFails(updateDoc(doc(db, 'classes', Y), { greenPointsTotal: 100 }));
    await assertFails(updateDoc(doc(db, 'classes', Y), { cheers: { clap: 1 } }));
    await assertFails(updateDoc(doc(db, 'classes', Y), { createdAt: 1 }));
    await assertFails(updateDoc(doc(db, 'classes', Y), { ghiChu: 'x' }));
    await assertFails(updateDoc(doc(db, 'classes', Y), { name: 'A' }));
    await assertFails(updateDoc(doc(db, 'classes', Y), { goal: { kind: 'trash', target: 0 } }));
  });
  it('giáo viên khác và học sinh không sửa được tên lớp', async () => {
    await assertFails(updateDoc(doc(asTeacher(env, GV_X), 'classes', Y), { name: 'Chiếm lớp' }));
    await assertFails(updateDoc(doc(asStudent(env, HS_A), 'classes', X), { name: 'Lớp vui' }));
  });
  it('chỉ chủ lớp xóa được lớp', async () => {
    await assertFails(deleteDoc(doc(asTeacher(env, GV_X), 'classes', Y)));
    await assertFails(deleteDoc(doc(asStudent(env, HS_A), 'classes', X)));
    await assertSucceeds(deleteDoc(doc(asTeacher(env, GV_Y), 'classes', Y)));
  });
});

describe('classes – cộng Điểm Xanh / rác (thành viên)', () => {
  it('thành viên cộng điểm trong giới hạn: học sinh + lớp + bảng xếp hạng cùng một lô', async () => {
    await assertSucceeds(syncBatch(asStudent(env, HS_A), HS_A, { g: 40, t: 8 }));
    await assertSucceeds(syncBatch(asStudent(env, HS_A), HS_A, { g: MAX_GREEN_PER_SYNC, t: MAX_TRASH_PER_SYNC }));
  });
  it('[BẮT BUỘC] tăng điểm quá mức (Điểm Xanh hoặc rác) → từ chối', async () => {
    const db = asStudent(env, HS_A);
    await assertFails(syncBatch(db, HS_A, { g: MAX_GREEN_PER_SYNC + 1, t: 0 }));
    await assertFails(syncBatch(db, HS_A, { g: 0, t: MAX_TRASH_PER_SYNC + 1 }));
    await assertFails(syncBatch(db, HS_A, { g: 10_000, t: 0 }));
  });
  it('giảm điểm → từ chối', async () => {
    await seedRaw(env, async (db) => {
      await updateDoc(doc(db, 'classes', X), { greenPointsTotal: 100, trashTotal: 20 });
      await updateDoc(doc(db, 'classes', X, 'students', HS_A), { greenPoints: 100, trash: 20 });
      await updateDoc(doc(db, 'publicClasses', X), { greenPointsTotal: 100 });
    });
    const db = asStudent(env, HS_A);
    await assertFails(syncBatch(db, HS_A, { g: -5, t: 0 }));
    await assertFails(syncBatch(db, HS_A, { g: 0, t: -1 }));
  });
  it('số lẻ (không phải số nguyên) → từ chối', async () => {
    await assertFails(syncBatch(asStudent(env, HS_A), HS_A, { g: 1.5, t: 0 }));
  });
  it('phần tăng của lớp phải đúng bằng phần tăng của bản ghi học sinh (và của bảng xếp hạng)', async () => {
    const db = asStudent(env, HS_A);
    await assertFails(syncBatch(db, HS_A, { g: 10, t: 0, classG: 50 }));
    await assertFails(syncBatch(db, HS_A, { g: 10, t: 2, classT: 5 }));
    await assertFails(syncBatch(db, HS_A, { g: 10, t: 0, pubG: 200 }));
    // chỉ cộng cho lớp, không cộng bản ghi học sinh
    await assertFails(updateDoc(doc(db, 'classes', X), { greenPointsTotal: increment(10) }));
    // chỉ cộng cho bản ghi học sinh
    await assertFails(updateDoc(doc(db, 'classes', X, 'students', HS_A), { greenPoints: increment(10) }));
  });
  it('lần ghi cộng điểm không được đụng trường khác của lớp', async () => {
    await assertFails(syncBatch(asStudent(env, HS_A), HS_A, { g: 10, t: 0, extraClass: { name: 'Lớp vui' } }));
  });
  it('người ngoài lớp, giáo viên (kể cả chủ lớp) không cộng được điểm', async () => {
    await assertFails(updateDoc(doc(asStudent(env, HS_OUT), 'classes', X), { greenPointsTotal: increment(1) }));
    await assertFails(updateDoc(doc(asTeacher(env, GV_X), 'classes', X), { greenPointsTotal: increment(1) }));
    await assertFails(updateDoc(doc(asStudent(env, HS_A), 'publicClasses', X), { greenPointsTotal: increment(1) }));
  });
  it('lớp riêng tư: cộng điểm lớp + học sinh, không có bảng xếp hạng', async () => {
    await seedRaw(env, (db) => setDoc(doc(db, 'classes', Y, 'students', HS_OUT), studentDoc('Ốc Anh Vũ 20')));
    await assertSucceeds(syncBatch(asStudent(env, HS_OUT), HS_OUT, { g: 30, t: 3, pubG: null, classId: Y }));
  });
});

describe('classes – biểu tượng cảm xúc', () => {
  it('thành viên bấm +1 một biểu tượng soạn sẵn', async () => {
    const db = asStudent(env, HS_A);
    for (const id of CHEER_IDS) await assertSucceeds(updateDoc(doc(db, 'classes', X), { [`cheers.${id}`]: increment(1) }));
    await assertSucceeds(updateDoc(doc(db, 'classes', X), { 'cheers.clap': increment(1) }));
  });
  it('+2, id lạ, hai id một lúc, giảm, người ngoài lớp → từ chối', async () => {
    const db = asStudent(env, HS_A);
    await assertFails(updateDoc(doc(db, 'classes', X), { 'cheers.clap': increment(2) }));
    await assertFails(updateDoc(doc(db, 'classes', X), { 'cheers.chui_bay': increment(1) }));
    await assertFails(updateDoc(doc(db, 'classes', X), { 'cheers.clap': increment(1), 'cheers.wave': increment(1) }));
    await assertFails(updateDoc(doc(db, 'classes', X), { 'cheers.clap': 'xin chào' }));
    await assertFails(updateDoc(doc(db, 'classes', X), { 'cheers.clap': increment(1), greenPointsTotal: increment(1) }));
    await seedRaw(env, (raw) => updateDoc(doc(raw, 'classes', X), { 'cheers.star': 5 }));
    await assertFails(updateDoc(doc(db, 'classes', X), { 'cheers.star': increment(-1) }));
    await assertFails(updateDoc(doc(db, 'classes', X), { 'cheers.star': deleteField() }));
    await assertFails(updateDoc(doc(asStudent(env, HS_OUT), 'classes', X), { 'cheers.clap': increment(1) }));
  });
});

// ======================================================================================
describe('students', () => {
  it('học sinh (ẩn danh) tạo bản ghi của chính mình trong lớp có thật', async () => {
    await assertSucceeds(setDoc(doc(asStudent(env, HS_OUT), 'classes', X, 'students', HS_OUT), studentDoc('Ốc Anh Vũ 20')));
  });
  it('không tạo được bản ghi cho uid khác; giáo viên (Google) không tạo được', async () => {
    await assertFails(setDoc(doc(asStudent(env, HS_OUT), 'classes', X, 'students', 'hs_khac'), studentDoc('Cá Mập 03')));
    await assertFails(setDoc(doc(asTeacher(env, GV_X), 'classes', X, 'students', GV_X), studentDoc('Cô Giáo')));
  });
  it('lớp không tồn tại → từ chối', async () => {
    await assertFails(setDoc(doc(asStudent(env, HS_OUT), 'classes', Z, 'students', HS_OUT), studentDoc('Cá Mập 03')));
  });
  it('[BẮT BUỘC] biệt danh quá dài → từ chối', async () => {
    const db = asStudent(env, HS_OUT);
    await assertFails(setDoc(doc(db, 'classes', X, 'students', HS_OUT), studentDoc('x'.repeat(NICKNAME_MAX + 1))));
    await assertFails(setDoc(doc(db, 'classes', X, 'students', HS_OUT), studentDoc('Cá Heo Mũi Chai Siêu Nhanh')));
    await assertFails(updateDoc(doc(asStudent(env, HS_A), 'classes', X, 'students', HS_A), { nickname: 'y'.repeat(NICKNAME_MAX + 1) }));
  });
  it('biệt danh: quá ngắn, ký tự lạ, khoảng trắng thừa → từ chối; 20 ký tự có dấu → được', async () => {
    const db = asStudent(env, HS_OUT);
    const ref = doc(db, 'classes', X, 'students', HS_OUT);
    for (const bad of ['x', '', ' Cá Heo', 'Cá  Heo', 'Cá Heo ', 'Cá\nHeo', 'Cá Heo 🐬', 'фуфайка', 'a​b', 'Cá@Heo', 'Ốc', 42]) {
      await assertFails(setDoc(ref, studentDoc(bad as string)));
    }
    await assertSucceeds(setDoc(ref, studentDoc('Ốc Anh Vũ Đỏ Rực Rỡ.')));
    await assertSucceeds(setDoc(ref, studentDoc('Cá_Heo-07')));
  });
  it('bản ghi mới phải có điểm 0; không có trường lạ', async () => {
    const db = asStudent(env, HS_OUT);
    const ref = doc(db, 'classes', X, 'students', HS_OUT);
    await assertFails(setDoc(ref, { ...studentDoc('Cá Mập 03'), greenPoints: 50 }));
    await assertFails(setDoc(ref, { ...studentDoc('Cá Mập 03'), trash: 1 }));
    await assertFails(setDoc(ref, { ...studentDoc('Cá Mập 03'), email: 'em@example.com' }));
    await assertFails(setDoc(ref, { ...studentDoc('Cá Mập 03'), hoTen: 'Nguyễn Văn A' }));
    const { found: _f, ...noFound } = studentDoc('Cá Mập 03');
    await assertFails(setDoc(ref, noFound));
  });
  it('tiến trình: số loài, sao, danh sách loài trong giới hạn', async () => {
    const ref = doc(asStudent(env, HS_A), 'classes', X, 'students', HS_A);
    await assertSucceeds(updateDoc(ref, { speciesCount: SPECIES_MAX, stars: SPECIES_MAX * 3, found: Array.from({ length: SPECIES_MAX }, (_, i) => `loai_${i}`) }));
    await assertFails(updateDoc(ref, { speciesCount: SPECIES_MAX + 1 }));
    await assertFails(updateDoc(ref, { stars: SPECIES_MAX * 3 + 1 }));
    await assertFails(updateDoc(ref, { speciesCount: -1 }));
    await assertFails(updateDoc(ref, { found: Array.from({ length: SPECIES_MAX + 1 }, (_, i) => `loai_${i}`) }));
    await assertFails(updateDoc(ref, { found: ['rua_xanh', 7] }));
    await assertFails(updateDoc(ref, { found: ['rua xanh'] }));
    await assertFails(updateDoc(ref, { found: ['x'.repeat(41)] }));
    await assertFails(updateDoc(ref, { found: 'rua_xanh' }));
  });
  it('học sinh đổi biệt danh của mình; không sửa firstSeen, không thêm trường', async () => {
    const ref = doc(asStudent(env, HS_A), 'classes', X, 'students', HS_A);
    await assertSucceeds(updateDoc(ref, { nickname: 'Cá Heo 99', lastSeen: NOW + 5 }));
    await assertFails(updateDoc(ref, { firstSeen: 1 }));
    await assertFails(updateDoc(ref, { soDienThoai: '0900000000' }));
  });
  it('không sửa được bản ghi của bạn khác', async () => {
    await assertFails(updateDoc(doc(asStudent(env, HS_A), 'classes', X, 'students', HS_B), { nickname: 'Bị Đổi Tên' }));
  });
  it('đọc: học sinh đọc bản ghi của mình, không đọc của bạn, không liệt kê; chủ lớp đọc + liệt kê; giáo viên khác thì không', async () => {
    await assertSucceeds(getDoc(doc(asStudent(env, HS_A), 'classes', X, 'students', HS_A)));
    await assertFails(getDoc(doc(asStudent(env, HS_A), 'classes', X, 'students', HS_B)));
    await assertFails(getDocs(collection(asStudent(env, HS_A), 'classes', X, 'students')));
    await assertSucceeds(getDocs(collection(asTeacher(env, GV_X), 'classes', X, 'students')));
    await assertSucceeds(getDoc(doc(asTeacher(env, GV_X), 'classes', X, 'students', HS_B)));
    await assertFails(getDocs(collection(asTeacher(env, GV_Y), 'classes', X, 'students')));
    await assertFails(getDoc(doc(asTeacher(env, GV_Y), 'classes', X, 'students', HS_A)));
  });
  it('xóa: học sinh rời lớp (bản ghi của mình), chủ lớp xóa; không xóa được bản ghi của bạn', async () => {
    await assertFails(deleteDoc(doc(asStudent(env, HS_A), 'classes', X, 'students', HS_B)));
    await assertFails(deleteDoc(doc(asTeacher(env, GV_Y), 'classes', X, 'students', HS_B)));
    await assertSucceeds(deleteDoc(doc(asStudent(env, HS_A), 'classes', X, 'students', HS_A)));
    await assertSucceeds(deleteDoc(doc(asTeacher(env, GV_X), 'classes', X, 'students', HS_B)));
  });
});

// ======================================================================================
describe('results', () => {
  const R = 'ketquaA0000000000001';
  it('học sinh trong lớp nộp bài của chính mình (40 câu – trong ngân sách 1.000 biểu thức)', async () => {
    const db = asStudent(env, HS_A);
    await assertSucceeds(setDoc(doc(db, 'classes', X, 'results', R), resultDoc(HS_A, 'Cá Heo 01', { answers: answers(QUIZ_MAX_QUESTIONS), total: QUIZ_MAX_QUESTIONS, score: 12.85 })));
    await assertSucceeds(setDoc(doc(db, 'classes', X, 'results', 'ketquaA0000000000002'), resultDoc(HS_A, 'Cá Heo 01', { kind: 'homework', newSpecies: 3, answers: [] })));
  });
  it('[BẮT BUỘC] học sinh A KHÔNG đọc được kết quả của học sinh B', async () => {
    const db = asStudent(env, HS_A);
    await assertFails(getDoc(doc(db, 'classes', X, 'results', 'ketquaB0000000000001')));
    await assertFails(getDocs(collection(db, 'classes', X, 'results')));
    await assertFails(getDocs(query(collection(db, 'classes', X, 'results'), where('uid', '==', HS_B))));
  });
  it('học sinh cũng không đọc lại được kết quả của chính mình (chỉ giáo viên xem)', async () => {
    const db = asStudent(env, HS_B);
    await assertFails(getDoc(doc(db, 'classes', X, 'results', 'ketquaB0000000000001')));
    await assertFails(getDocs(query(collection(db, 'classes', X, 'results'), where('uid', '==', HS_B))));
  });
  it('chủ lớp đọc + liệt kê kết quả; giáo viên lớp khác thì không', async () => {
    await assertSucceeds(getDocs(collection(asTeacher(env, GV_X), 'classes', X, 'results')));
    await assertSucceeds(getDocs(query(collection(asTeacher(env, GV_X), 'classes', X, 'results'), where('quizId', '==', 'quiz1'))));
    await assertFails(getDocs(collection(asTeacher(env, GV_Y), 'classes', X, 'results')));
    await assertFails(getDoc(doc(asTeacher(env, GV_Y), 'classes', X, 'results', 'ketquaB0000000000001')));
  });
  it('học sinh không sửa, không xóa được kết quả (kể cả của mình); chủ lớp xóa được', async () => {
    const db = asStudent(env, HS_B);
    await assertFails(updateDoc(doc(db, 'classes', X, 'results', 'ketquaB0000000000001'), { score: 5 }));
    await assertFails(setDoc(doc(db, 'classes', X, 'results', 'ketquaB0000000000001'), resultDoc(HS_B, 'Rùa Xanh 02', { score: 5 })));
    await assertFails(deleteDoc(doc(db, 'classes', X, 'results', 'ketquaB0000000000001')));
    await assertFails(updateDoc(doc(asTeacher(env, GV_X), 'classes', X, 'results', 'ketquaB0000000000001'), { score: 5 }));
    await assertSucceeds(deleteDoc(doc(asTeacher(env, GV_X), 'classes', X, 'results', 'ketquaB0000000000001')));
  });
  it('người ngoài lớp nộp kết quả → từ chối', async () => {
    await assertFails(setDoc(doc(asStudent(env, HS_OUT), 'classes', X, 'results', R), resultDoc(HS_OUT, 'Cá Mập 03')));
  });
  it('nộp thay người khác (uid khác) hoặc mạo danh biệt danh của bạn → từ chối', async () => {
    const db = asStudent(env, HS_A);
    await assertFails(setDoc(doc(db, 'classes', X, 'results', R), resultDoc(HS_B, 'Rùa Xanh 02')));
    await assertFails(setDoc(doc(db, 'classes', X, 'results', R), resultDoc(HS_A, 'Rùa Xanh 02')));
  });
  it('giáo viên không nộp kết quả', async () => {
    await assertFails(setDoc(doc(asTeacher(env, GV_X), 'classes', X, 'results', R), resultDoc(GV_X, 'Cô Giáo')));
  });
  it('kiểu + giới hạn từng trường', async () => {
    const db = asStudent(env, HS_A);
    const ref = doc(db, 'classes', X, 'results', R);
    const bad: Record<string, unknown>[] = [
      { score: 6 }, // > total
      { score: -1 },
      { total: QUIZ_MAX_QUESTIONS + 1, score: 1 },
      { durationSec: -1 },
      { durationSec: 1.5 },
      { durationSec: RESULT_DURATION_MAX + 1 },
      { kind: 'thi_that' },
      { quizId: '' },
      { quizId: 'có dấu cách' },
      { quizId: 'q'.repeat(41) },
      { createdAt: 'hôm nay' },
      { newSpecies: -1 },
      { newSpecies: SPECIES_MAX + 1 },
      { answers: answers(QUIZ_MAX_QUESTIONS + 1) },
      { answers: 'không phải mảng' },
      { ghiChu: 'trường lạ' },
      { email: 'em@example.com' },
    ];
    // (từng phần tử của answers do client kiểm – rules vượt ngân sách 1.000 biểu thức nếu kiểm; xem firestore.rules)
    for (const extra of bad) await mustFail(setDoc(ref, resultDoc(HS_A, 'Cá Heo 01', extra)), JSON.stringify(extra));
    const { answers: _a, ...noAnswers } = resultDoc(HS_A, 'Cá Heo 01');
    await assertFails(setDoc(ref, noAnswers));
  });
});

// ======================================================================================
describe('quizzes', () => {
  it('chủ lớp tạo đề (40 câu tự soạn dài nhất – trong ngân sách biểu thức)', async () => {
    const db = asTeacher(env, GV_X);
    await assertSucceeds(setDoc(doc(db, 'classes', X, 'quizzes', 'de_2'), quizDoc({ questionIds: [], customQuestions: Array.from({ length: QUIZ_MAX_CUSTOM }, (_, i) => customQ(i)) })));
    await assertSucceeds(
      setDoc(
        doc(db, 'classes', X, 'quizzes', 'de_3'),
        quizDoc({
          questionIds: Array.from({ length: QUIZ_MAX_QUESTIONS }, (_, i) => `q.loai_${i}:nb`),
          settings: { minutes: 15, homework: true, region: 'mien_trung', tier: 2, filter: { regions: ['mien_trung', 'khoi_xa'], levels: ['nhan_biet'], types: ['mcq4'], count: 40 } },
        }),
      ),
    );
  });
  it('giáo viên lớp khác, học sinh không tạo/sửa/xóa được đề', async () => {
    await assertFails(setDoc(doc(asTeacher(env, GV_Y), 'classes', X, 'quizzes', 'de_2'), quizDoc()));
    await assertFails(setDoc(doc(asStudent(env, HS_A), 'classes', X, 'quizzes', 'de_2'), quizDoc()));
    await assertFails(updateDoc(doc(asStudent(env, HS_A), 'classes', X, 'quizzes', 'quiz1'), { title: 'Đề dễ' }));
    await assertFails(deleteDoc(doc(asStudent(env, HS_A), 'classes', X, 'quizzes', 'quiz1')));
    await assertFails(deleteDoc(doc(asTeacher(env, GV_Y), 'classes', X, 'quizzes', 'quiz1')));
  });
  it('kiểu + giới hạn từng trường của đề', async () => {
    const ref = doc(asTeacher(env, GV_X), 'classes', X, 'quizzes', 'de_2');
    const bad: Record<string, unknown>[] = [
      { title: '' },
      { title: 'T'.repeat(QUIZ_TITLE_MAX + 1) },
      { title: 'Đề\n1' },
      { questionIds: [], customQuestions: [] }, // 0 câu
      { questionIds: Array.from({ length: QUIZ_MAX_QUESTIONS + 1 }, (_, i) => `q_${i}`) },
      { questionIds: Array.from({ length: 30 }, (_, i) => `q_${i}`), customQuestions: Array.from({ length: 11 }, (_, i) => customQ(i)) }, // tổng 41
      { questionIds: ['q a'] },
      { questionIds: ['q_a', 3] },
      { questionIds: ['q'.repeat(41)] },
      { customQuestions: 'x' },
      { settings: { minutes: 241, homework: false } },
      { settings: { minutes: -1, homework: false } },
      { settings: { minutes: 10 } },
      { settings: { minutes: 10, homework: false, region: 'sao_hoa' } },
      { settings: { minutes: 10, homework: false, tier: 4 } },
      { settings: { minutes: 10, homework: false, filter: { types: ['essay'] } } },
      { settings: { minutes: 10, homework: false, filter: { count: 41 } } },
      { settings: { minutes: 10, homework: false, extra: 1 } },
      { createdAt: -5 },
      { ghiChu: 'trường lạ' },
    ];
    for (const extra of bad) await mustFail(setDoc(ref, quizDoc(extra)), JSON.stringify(extra).slice(0, 120));
  });
  it('id đề phải là chữ/số/_/- (1–40 ký tự)', async () => {
    await assertFails(setDoc(doc(asTeacher(env, GV_X), 'classes', X, 'quizzes', 'đề 2'), quizDoc()));
    await assertFails(setDoc(doc(asTeacher(env, GV_X), 'classes', X, 'quizzes', 'q'.repeat(41)), quizDoc()));
  });
  it('sửa đề giữ nguyên createdAt', async () => {
    const ref = doc(asTeacher(env, GV_X), 'classes', X, 'quizzes', 'quiz1');
    await assertSucceeds(setDoc(ref, quizDoc({ title: 'Đề 1 (sửa)' })));
    await assertFails(setDoc(ref, quizDoc({ title: 'Đề 1 (sửa)', createdAt: NOW + 1 })));
  });
  it('đọc đề: chủ lớp và học sinh trong lớp (get + list); ngoài lớp thì không', async () => {
    await assertSucceeds(getDoc(doc(asStudent(env, HS_A), 'classes', X, 'quizzes', 'quiz1')));
    await assertSucceeds(getDocs(collection(asStudent(env, HS_A), 'classes', X, 'quizzes')));
    await assertSucceeds(getDocs(collection(asTeacher(env, GV_X), 'classes', X, 'quizzes')));
    await assertFails(getDoc(doc(asStudent(env, HS_OUT), 'classes', X, 'quizzes', 'quiz1')));
    await assertFails(getDocs(collection(asStudent(env, HS_OUT), 'classes', X, 'quizzes')));
    await assertFails(getDocs(collection(asTeacher(env, GV_Y), 'classes', X, 'quizzes')));
    await assertFails(getDocs(collection(asNobody(env), 'classes', X, 'quizzes')));
  });
  it('chủ lớp xóa đề', async () => {
    await assertSucceeds(deleteDoc(doc(asTeacher(env, GV_X), 'classes', X, 'quizzes', 'quiz1')));
  });
});

// ======================================================================================
describe('joinCodes', () => {
  it('ai đã đăng nhập (kể cả ẩn danh) tra được từng mã; chưa đăng nhập thì không', async () => {
    await assertSucceeds(getDoc(doc(asStudent(env, HS_OUT), 'joinCodes', CODE_X)));
    await assertSucceeds(getDoc(doc(asStudent(env, HS_OUT), 'joinCodes', 'ZZZZZZ')));
    await assertSucceeds(getDoc(doc(asTeacher(env, GV_Y), 'joinCodes', CODE_X)));
    await assertFails(getDoc(doc(asNobody(env), 'joinCodes', CODE_X)));
  });
  it('KHÔNG ai liệt kê được mã (kể cả chủ lớp)', async () => {
    await assertFails(getDocs(collection(asStudent(env, HS_A), 'joinCodes')));
    await assertFails(getDocs(collection(asTeacher(env, GV_X), 'joinCodes')));
    await assertFails(getDocs(query(collection(asTeacher(env, GV_X), 'joinCodes'), where('classId', '==', X))));
    await assertFails(getDocs(query(collection(asNobody(env), 'joinCodes'), limit(1))));
  });
  it('không tạo được mã trỏ vào lớp của người khác; không sửa được mã', async () => {
    await assertFails(setDoc(doc(asTeacher(env, GV_X), 'joinCodes', CODE_Z), { classId: Y }));
    await assertFails(setDoc(doc(asStudent(env, HS_A), 'joinCodes', CODE_Z), { classId: X }));
    await assertFails(setDoc(doc(asTeacher(env, GV_X), 'joinCodes', CODE_X), { classId: X }));
    await assertFails(updateDoc(doc(asTeacher(env, GV_X), 'joinCodes', CODE_X), { classId: Y }));
  });
  it('xóa mã: chỉ chủ lớp', async () => {
    await assertFails(deleteDoc(doc(asTeacher(env, GV_Y), 'joinCodes', CODE_X)));
    await assertFails(deleteDoc(doc(asStudent(env, HS_A), 'joinCodes', CODE_X)));
    await assertSucceeds(deleteDoc(doc(asTeacher(env, GV_X), 'joinCodes', CODE_X)));
  });
});

describe('publicClasses (bảng xếp hạng giữa các lớp)', () => {
  it('ai cũng đọc được (kể cả chưa đăng nhập), mỗi lần tối đa 50 lớp', async () => {
    await assertSucceeds(getDoc(doc(asNobody(env), 'publicClasses', X)));
    await assertSucceeds(getDocs(query(collection(asNobody(env), 'publicClasses'), orderBy('greenPointsTotal', 'desc'), limit(20))));
    await assertSucceeds(getDocs(query(collection(asStudent(env, HS_OUT), 'publicClasses'), orderBy('greenPointsTotal', 'desc'), limit(50))));
    await assertFails(getDocs(query(collection(asNobody(env), 'publicClasses'), limit(51))));
    await assertFails(getDocs(collection(asNobody(env), 'publicClasses')));
  });
  it('chủ lớp ghi đúng tên + tổng Điểm Xanh của lớp; số khác → từ chối', async () => {
    await seedRaw(env, (db) => updateDoc(doc(db, 'classes', X), { greenPointsTotal: 70 }));
    const db = asTeacher(env, GV_X);
    await assertFails(setDoc(doc(db, 'publicClasses', X), { name: '10A1', greenPointsTotal: 9999 }));
    await assertFails(setDoc(doc(db, 'publicClasses', X), { name: 'Lớp Giỏi Nhất', greenPointsTotal: 70 }));
    await assertFails(setDoc(doc(db, 'publicClasses', X), { name: '10A1', greenPointsTotal: 70, extra: 1 }));
    await assertSucceeds(setDoc(doc(db, 'publicClasses', X), { name: '10A1', greenPointsTotal: 70 }));
  });
  it('lớp riêng tư không được có mục bảng xếp hạng; giáo viên khác/học sinh không ghi được', async () => {
    await assertFails(setDoc(doc(asTeacher(env, GV_Y), 'publicClasses', Y), { name: '10A2', greenPointsTotal: 0 }));
    await assertFails(setDoc(doc(asTeacher(env, GV_Y), 'publicClasses', X), { name: '10A1', greenPointsTotal: 0 }));
    await assertFails(updateDoc(doc(asStudent(env, HS_A), 'publicClasses', X), { name: 'Lớp Vui' }));
  });
  it('xóa: chỉ chủ lớp', async () => {
    await assertFails(deleteDoc(doc(asTeacher(env, GV_Y), 'publicClasses', X)));
    await assertFails(deleteDoc(doc(asStudent(env, HS_A), 'publicClasses', X)));
    await assertFails(deleteDoc(doc(asNobody(env), 'publicClasses', X)));
    await assertSucceeds(deleteDoc(doc(asTeacher(env, GV_X), 'publicClasses', X)));
  });
});

describe('xóa lớp theo lô (như deleteClass của client)', () => {
  it('chủ lớp xóa mọi tài liệu con, rồi mã + bảng xếp hạng + lớp trong lô cuối', async () => {
    const db = asTeacher(env, GV_X);
    const sub = writeBatch(db);
    for (const c of ['students', 'results', 'quizzes'] as const) {
      const snap = await getDocs(collection(db, 'classes', X, c));
      snap.forEach((d) => sub.delete(d.ref));
    }
    await assertSucceeds(sub.commit());
    const last = writeBatch(db);
    last.delete(doc(db, 'joinCodes', CODE_X));
    last.delete(doc(db, 'publicClasses', X));
    last.delete(doc(db, 'classes', X));
    await assertSucceeds(last.commit());
  });
});

describe('mặc định: chặn hết', () => {
  it('collection không có trong mô hình → từ chối đọc/ghi', async () => {
    for (const db of [asNobody(env), asStudent(env, HS_A), asTeacher(env, GV_X)]) {
      await assertFails(getDoc(doc(db, 'users', 'u1')));
      await assertFails(setDoc(doc(db, 'users', 'u1'), { a: 1 }));
      await assertFails(setDoc(doc(db, 'classes', X, 'chat', 'm1'), { text: 'xin chào' }));
      await assertFails(getDocs(collection(db, 'classes', X, 'chat')));
    }
  });
});
