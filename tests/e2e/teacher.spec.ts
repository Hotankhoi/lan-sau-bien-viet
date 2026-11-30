import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import jsQR from 'jsqr';
import sharp from 'sharp';

/**
 * Trang giáo viên + trình làm bài (luồng H, mục 6.5/6.6) với backend giả (?test=1&backend=fake):
 * dữ liệu "máy chủ" chung trong localStorage, danh tính riêng từng thẻ (sessionStorage) → thẻ giáo viên và thẻ học sinh
 * trong CÙNG một browser context.
 */

const FAKE_DB_KEY = 'lan-sau-fake-backend-v1';
const TEACHER_URL = './?test=1&backend=fake&mode=teacher';

test.beforeEach(async ({ context }) => {
  // máy chạy nhiều trình duyệt cùng lúc (các luồng song song) có thể rất chậm → gấp 3 thời gian chờ
  test.slow();
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

const open = (page: Page, url: string) => page.goto(url, { waitUntil: 'domcontentloaded' });

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}

/** Trang không cuộn ngang (kể cả vùng cuộn của màn giáo viên / làm bài). */
async function expectNoHScroll(page: Page) {
  const over = await page.evaluate(() => {
    const out: string[] = [];
    const de = document.documentElement;
    if (de.scrollWidth > window.innerWidth + 1) out.push(`html ${de.scrollWidth}>${window.innerWidth}`);
    for (const el of document.querySelectorAll<HTMLElement>('.tq-body')) if (el.scrollWidth > el.clientWidth + 1) out.push(`.tq-body ${el.scrollWidth}>${el.clientWidth}`);
    return out;
  });
  expect(over).toEqual([]);
}

async function decodeQr(page: Page, sel: string): Promise<string | null> {
  const img = page.locator(sel).first();
  await expect(img).toHaveAttribute('src', /^data:image\/png;base64,/);
  const src = (await img.getAttribute('src'))!;
  const { data, info } = await sharp(Buffer.from(src.split(',')[1], 'base64'))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength), info.width, info.height)?.data ?? null;
}

/** File CSV của giáo viên: 3 câu đúng, 2 dòng lỗi (dòng 6, 7), ô xuống dòng trong ngoặc kép, dòng trống, CRLF. */
const CSV = [
  'dang,muc_do,cau_hoi,A,B,C,D,dap_an,giai_thich,ma_loai',
  'mcq4,nhan_biet,"Câu thử có',
  'hai dòng?",Một,Hai,Ba,Bốn,B,Giải thích thử,',
  '',
  'true_false_4,thong_hieu,Câu thử đúng sai,Ý một,Ý hai,Ý ba,Ý bốn,"Đ,S,Đ,S",,',
  'mcq4,nhan_biet,Câu thử sai đáp án,1,2,3,4,E,,',
  ',nhan_biet,Câu thử thiếu dạng,1,2,3,4,A,,',
  'short_answer,van_dung,Câu thử trả lời ngắn,,,,,xin chào | chào,,',
].join('\r\n');

test('giáo viên tạo lớp + đề (ngân hàng + CSV) → học sinh làm bài (giữ bài khi tải lại, lỗi mạng → Thử lại) → kết quả + cờ nghi bấm bừa → CSV → xóa lớp', async ({ page, context }) => {
  const errors = watchErrors(page);

  // ---------- đăng nhập giả ----------
  await open(page, TEACHER_URL);
  await expect(page.locator('[data-act="sign-in"]')).toBeVisible({ timeout: 60_000 });
  // ?mode=teacher đã được xóa khỏi thanh địa chỉ, giữ test=1 và backend=fake
  await expect.poll(() => new URL(page.url()).search).toBe('?test=1&backend=fake');
  await expect(page.locator('[data-tool="lesson"]')).toBeVisible();
  await page.locator('[data-act="sign-in"]').click();
  await expect(page.locator('[data-tab="classes"]')).toHaveClass(/\bon\b/);
  await expect(page.locator('.th-note')).toContainText('không lưu tên thật');

  // ---------- tạo lớp ----------
  const pub = page.locator('[data-field="public"]');
  await expect(pub).not.toBeChecked(); // bảng xếp hạng giữa các lớp: mặc định TẮT
  await page.locator('[data-field="class-name"]').fill('X'); // quá ngắn
  await page.locator('[data-act="save-class"]').click();
  await expect(page.locator('.th-form .tq-err')).toContainText('Tên lớp cần');
  await page.locator('[data-field="class-name"]').fill('7A2 Sinh học');
  await page.locator('[data-field="goal-target"]').fill('500');
  await page.locator('[data-act="save-class"]').click();
  const codeEl = page.locator('[data-role="join-code"]');
  await expect(codeEl).toBeVisible();
  const code = (await codeEl.textContent())!.replace(/\s+/g, '');
  expect(code).toMatch(/^[A-Z0-9]{6}$/);
  await expect(page.locator('[data-role="goal"]')).toContainText('0/500 rác');
  await expect(page.locator('[data-role="no-students"]')).toBeVisible();
  const joinUrl = await decodeQr(page, '.th-join img.th-qr');
  expect(joinUrl).toMatch(new RegExp(`/lan-sau-bien-viet/\\?join=${code}$`));
  await expect(page.locator('.th-link').first()).toHaveValue(joinUrl!);
  await expectNoHScroll(page);

  // ---------- tạo đề: ngân hàng ----------
  await page.locator('[data-tab="quiz"]').click();
  await expect(page.locator('[data-field="quiz-title"]')).toBeVisible();
  await expect(page.locator('[data-role="no-quiz"]')).toBeVisible();
  await page.locator('[data-field="quiz-title"]').fill('Ôn tập rạn san hô');
  await page.locator('[data-level="nhan_biet"]').click();
  await expect(page.locator('[data-level="nhan_biet"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-role="available"]')).toContainText(/có \d+ câu/);
  await page.locator('[data-field="count"]').fill('3');
  await page.locator('[data-field="count"]').blur();
  await page.locator('[data-act="pick"]').click();
  await expect(page.locator('.th-q')).toHaveCount(3);
  await expect(page.locator('.th-q').first()).toContainText('Nhận biết');
  await expect(page.locator('.th-q').first()).toContainText('Câu tự động – chờ giáo viên duyệt');
  // đổi một câu
  const firstId = await page.locator('.th-q').first().getAttribute('data-qid');
  await page.locator('.th-q').first().locator('[data-act="replace"]').click();
  await expect(page.locator('.th-q').first()).not.toHaveAttribute('data-qid', firstId!);

  // ---------- câu tự soạn: báo lỗi khi thiếu, thêm được khi đủ ----------
  await page.locator('[data-act="new-custom"]').click();
  await page.locator('[data-act="add-custom"]').click();
  await expect(page.locator('[data-role="custom-form"] .tq-err')).toContainText('Chưa có câu dẫn');
  await page.locator('[data-field="q-stem"]').fill('Câu tự soạn thử?');
  for (const [i, v] of ['Một', 'Hai', 'Ba', 'Bốn'].entries()) await page.locator(`[data-field="q-opt-${i}"]`).fill(v);
  await page.locator('[data-field="q-correct-2"]').check();
  await page.locator('[data-act="add-custom"]').click();
  await expect(page.locator('.th-q')).toHaveCount(4);

  // ---------- nhập CSV có dòng lỗi ----------
  await page.locator('[data-role="csv-file"]').setInputFiles({ name: 'cau-hoi.csv', mimeType: 'text/csv', buffer: Buffer.from('﻿' + CSV, 'utf8') });
  await expect(page.locator('[data-role="csv-added"]')).toContainText('Đã thêm 3 câu');
  const errRows = page.locator('[data-role="csv-errors"] tbody tr');
  await expect(errRows).toHaveCount(2);
  await expect(errRows.nth(0).locator('td').first()).toHaveText('6');
  await expect(errRows.nth(0)).toContainText('Đáp án "E" không hợp lệ');
  await expect(errRows.nth(1).locator('td').first()).toHaveText('7');
  await expect(errRows.nth(1)).toContainText('Dạng câu');
  await expect(page.locator('.th-q')).toHaveCount(7);
  await expect(page.locator('.th-q', { hasText: 'Câu thử có hai dòng?' })).toContainText('Câu nhập từ file – chờ giáo viên duyệt');
  await page.locator('.th-q', { hasText: 'Câu thử có hai dòng?' }).locator('[data-act="approve"]').click();
  await expect(page.locator('.th-q', { hasText: 'Câu thử có hai dòng?' })).not.toContainText('chờ giáo viên duyệt');

  // ---------- bài về nhà + lưu ----------
  await page.locator('[data-field="homework"]').check();
  await page.locator('[data-field="hw-region"]').selectOption('mien_nam');
  await expectNoHScroll(page);
  await page.locator('[data-act="save-quiz"]').click();
  const hw = page.locator('[data-role="saved"] [data-role="homework-link"]');
  await expect(hw).toBeVisible();
  const quizRow = page.locator('[data-quiz]');
  await expect(quizRow).toHaveCount(1);
  const quizId = (await quizRow.getAttribute('data-quiz'))!;
  await expect(quizRow).toContainText('7 câu');
  const hwUrl = await decodeQr(page, '[data-role="saved"] img.th-qr');
  expect(hwUrl).toMatch(new RegExp(`\\?mode=homework&join=${code}&quiz=${quizId}$`));

  // ---------- giáo viên làm thử (không lưu) ----------
  await quizRow.locator('[data-act="preview-quiz"]').click();
  await expect(page.locator('[data-screen="quiz-play"]')).toBeVisible();
  await expect(page.locator('[data-screen="quiz-play"]')).toContainText('Làm thử – không lưu');
  await expect(page.locator('.tq-dot')).toHaveCount(7);
  await page.locator('[data-screen="quiz-play"] .topbar .btn.icon').click();
  await page.locator('.tq-modal [data-act="confirm"]').click();
  await expect(page.locator('[data-quiz]')).toHaveCount(1);

  // ---------- học sinh (thẻ thứ hai, cùng context) ----------
  const student = await context.newPage();
  const sErrors = watchErrors(student);
  await open(student, TEACHER_URL);
  await expect(student.locator('[data-act="sign-in"]')).toBeVisible({ timeout: 60_000 }); // thẻ này chưa đăng nhập giáo viên
  const play = () =>
    student.evaluate(
      ([c, q]) => (window as unknown as { __lanSauTeacherTest: { playAsStudent(a: string, b: string, c: string, o: object): Promise<string> } }).__lanSauTeacherTest.playAsStudent(c, 'So 07', q, { failTimes: 1 }),
      [code, quizId],
    );
  const uid = await play();
  const screen = student.locator('[data-screen="quiz-play"]');
  await expect(screen).toBeVisible();
  await expect(student.locator('.tq-dot')).toHaveCount(7);
  await expectNoHScroll(student);
  for (let i = 0; i < 7; i++) {
    if (await student.locator('[data-opt="0"]').count()) await student.locator('[data-opt="0"]').click();
    else if (await student.locator('[data-tf]').count()) for (let k = 0; k < 4; k++) await student.locator(`[data-tf="${k}"] [data-tf-v="true"]`).click();
    else await student.locator('input[data-short]').fill('xin chao');
    if (i < 6) await student.locator('[data-act="next"]').click();
  }
  await expect(student.locator('.tq-dot.ans')).toHaveCount(7);

  // tải lại trang (cùng thẻ: ?mode=teacher đã bị xóa khỏi địa chỉ nên mở lại link) → bài làm vẫn còn (nháp trên máy)
  await open(student, TEACHER_URL);
  await expect(student.locator('[data-act="sign-in"]')).toBeVisible({ timeout: 60_000 });
  expect(await play()).toBe(uid);
  await expect(student.locator('.tq-dot.ans')).toHaveCount(7);

  // nộp: lần đầu lỗi mạng (giả) → thông báo + Thử lại, bài không mất
  await student.locator('[data-act="submit"]').click();
  await student.locator('.tq-modal [data-act="confirm"]').click();
  const sendErr = student.locator('[data-role="send-error"]');
  await expect(sendErr).toBeVisible();
  await expect(sendErr).toContainText('Không kết nối được máy chủ');
  await sendErr.locator('[data-act="retry"]').click();
  await expect(student.locator('[data-role="score"]')).toBeVisible();
  await expect(student.locator('[data-review]')).toHaveCount(7);
  await expect(student.locator('[data-review]').first().locator('.expl, .tq-tag').first()).toBeVisible();
  expect(await student.evaluate(([q, u]) => localStorage.getItem(`lan-sau-quiz-draft-v1_test:${q}:${u}`), [quizId, uid])).toBeNull();
  await expectNoHScroll(student);

  // ---------- thêm dữ liệu học sinh trực tiếp vào "máy chủ" giả (2 bài: một bấm bừa, một bình thường) ----------
  await page.evaluate(
    ([key, c, q]) => {
      const db = JSON.parse(localStorage.getItem(key)!);
      const classId = db.joinCodes[c].classId as string;
      const quiz = db.quizzes[classId][q];
      const ids: string[] = [...quiz.questionIds, ...quiz.customQuestions.map((x: { id: string }) => x.id)];
      const now = Date.now();
      const answers = (ok: boolean) => ids.map((qid, i) => ({ qid, points: ok || i % 2 ? 1 : 0, max: 1, correct: ok || i % 2 === 1 }));
      const st = (nick: string, found: string[]) => ({ nickname: nick, speciesCount: found.length, stars: found.length, greenPoints: 10, trash: 2, found, firstSeen: now, lastSeen: now });
      db.students[classId].hs_fake_so12_xxxxxxxxxxxxxx = st('So 12', ['ca_khoang_co', 'rua_xanh']);
      db.students[classId].hs_fake_so15_xxxxxxxxxxxxxx = st('So 15', ['ca_khoang_co']);
      db.results[classId] ??= {};
      db.results[classId].r_fake_1 = {
        uid: 'hs_fake_so12_xxxxxxxxxxxxxx',
        nickname: 'So 12',
        quizId: q,
        score: 3,
        total: ids.length,
        durationSec: ids.length * 3 - 2,
        answers: answers(false),
        createdAt: now - 60_000,
        kind: 'homework',
        newSpecies: 2,
      };
      db.results[classId].r_fake_2 = {
        uid: 'hs_fake_so15_xxxxxxxxxxxxxx',
        nickname: 'So 15',
        quizId: q,
        score: ids.length,
        total: ids.length,
        durationSec: 300,
        answers: answers(true),
        createdAt: now - 30_000,
        kind: 'quiz',
      };
      localStorage.setItem(key, JSON.stringify(db));
    },
    [FAKE_DB_KEY, code, quizId],
  );

  // ---------- giáo viên xem kết quả ----------
  await page.locator('[data-tab="results"]').click();
  await page.locator('[data-role="quiz-picker"]').selectOption(quizId);
  const rows = page.locator('[data-role="results"] tbody tr');
  await expect(rows).toHaveCount(3);
  await expect(rows.filter({ hasText: 'So 12' }).locator('[data-guess]')).toHaveCount(1);
  await expect(rows.filter({ hasText: 'So 15' }).locator('[data-guess]')).toHaveCount(0);
  await expect(rows.filter({ hasText: 'So 07' })).toBeVisible();
  await expect(page.locator('[data-role="summary"]')).toContainText('3 bài nộp');
  await expect(page.locator('[data-role="missed"] li').first()).toBeVisible();
  await expect(page.locator('[data-role="rare"] li')).toHaveCount(5);
  await expect(page.locator('[data-role="rare"]')).toContainText('0/3 bạn');
  await expectNoHScroll(page);

  // ---------- xuất CSV ----------
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act="export"]').click()]);
  expect(dl.suggestedFilename()).toMatch(/^lan-sau-ket-qua-on-tap-ran-san-ho-\d{8}\.csv$/);
  const buf = readFileSync((await dl.path())!);
  expect([...buf.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const lines = buf.toString('utf8').slice(1).split('\r\n').filter(Boolean);
  expect(lines).toHaveLength(4);
  expect(lines[0].startsWith('Biệt danh,Đề,Loại bài,Điểm,Điểm tối đa,Tỉ lệ đúng (%),Thời gian làm (giây),Ngày làm,Số loài mới (bài về nhà),Nghi bấm bừa,Câu 1 (')).toBe(true);
  expect(lines[0].split(',')).toHaveLength(10 + 7);
  const so12 = lines.find((l) => l.startsWith('So 12,'))!.split(',');
  expect(so12.slice(0, 3)).toEqual(['So 12', 'Ôn tập rạn san hô', 'Về nhà']);
  expect(so12[8]).toBe('2');
  expect(so12[9]).toBe('Có');
  const so15 = lines.find((l) => l.startsWith('So 15,'))!.split(',');
  expect(so15[5]).toBe('100');
  expect(so15[9]).toBe('');
  expect(lines.some((l) => l.startsWith('So 07,Ôn tập rạn san hô,Trên lớp,'))).toBe(true);

  // ---------- danh sách học sinh ----------
  await page.locator('[data-tab="classes"]').click();
  await expect(page.locator('[data-role="students"] tbody tr')).toHaveCount(3);

  // ---------- xóa lớp: phải gõ lại đúng mã ----------
  await page.locator('[data-act="delete-class"]').click();
  const modal = page.locator('.tq-modal');
  await expect(modal).toContainText('Không hoàn tác được');
  const ok = modal.locator('[data-act="confirm"]');
  await expect(ok).toBeDisabled();
  await modal.locator('input').fill('ABCDEF');
  await expect(ok).toBeDisabled();
  await modal.locator('input').fill(`${code.slice(0, 3).toLowerCase()} ${code.slice(3)}`);
  await expect(ok).toBeEnabled();
  await ok.click();
  await expect(page.locator('[data-field="class-name"]')).toBeVisible(); // không còn lớp → biểu mẫu tạo lớp
  const left = await page.evaluate((key) => {
    const db = JSON.parse(localStorage.getItem(key)!);
    return {
      classes: Object.keys(db.classes).length,
      codes: Object.keys(db.joinCodes).length,
      results: Object.values(db.results as Record<string, object>).filter((r) => Object.keys(r).length).length,
      quizzes: Object.values(db.quizzes as Record<string, object>).filter((r) => Object.keys(r).length).length,
    };
  }, FAKE_DB_KEY);
  expect(left).toEqual({ classes: 0, codes: 0, results: 0, quizzes: 0 });

  expect(errors).toEqual([]);
  expect(sErrors).toEqual([]);
});

test('chưa kết nối máy chủ lớp học: thông báo + công cụ không cần máy chủ', async ({ page }) => {
  const errors = watchErrors(page);
  // ?test=1 không có backend=fake → không bao giờ nối máy chủ thật (src/services/index.ts)
  await open(page, './?test=1&mode=teacher');
  await expect(page.locator('[data-role="not-configured"]')).toHaveText('Chưa kết nối máy chủ lớp học. Phần chơi một mình vẫn dùng bình thường.', { timeout: 60_000 });
  await expect(page.locator('[data-act="sign-in"]')).toHaveCount(0);
  for (const tool of ['lesson', 'classroom', 'parents']) await expect(page.locator(`[data-tool="${tool}"]`)).toBeVisible();
  await expectNoHScroll(page);
  await page.locator('[data-tool="lesson"]').click();
  await expect(page.locator('.lb-tasks')).toBeVisible();
  expect(errors).toEqual([]);
});

test('đã có cấu hình máy chủ: hiện nút đăng nhập Google; mất mạng thì báo lỗi dễ hiểu, không treo', async ({ page }) => {
  const errors = watchErrors(page);
  const hit: string[] = [];
  page.on('response', (r) => {
    if (/identitytoolkit|securetoken|firestore\.googleapis|firebaseapp\.com/.test(r.url())) hit.push(r.url());
  });
  await page.addInitScript(() => localStorage.setItem('lan-sau-save-v1', JSON.stringify({ version: 3, tutorialDone: true, onboardingDone: true })));
  await open(page, './?mode=teacher');
  const btn = page.locator('[data-act="sign-in"]');
  await expect(btn).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('[data-role="not-configured"]')).toHaveCount(0);
  for (const tool of ['lesson', 'classroom', 'parents']) await expect(page.locator(`[data-tool="${tool}"]`)).toBeVisible();
  await expectNoHScroll(page);
  // playwright.config.ts chặn máy chủ thật → như máy mất mạng
  await btn.click();
  await expect(page.locator('.tq-err')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.tq-err')).toHaveText(/^(Không kết nối được máy chủ|Cửa sổ đăng nhập đã đóng)/);
  await expect(btn).toBeEnabled();
  expect(hit).toEqual([]);
  expect(errors).toEqual([]);
});
