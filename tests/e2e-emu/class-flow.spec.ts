import { expect, test, type Browser, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * Toàn luồng lớp học trên Firebase Emulator Suite (MASTER PROMPT mục 6.8), máy chủ THẬT chạy trên máy (Auth + Firestore + Security Rules):
 *   giáo viên đăng nhập → tạo lớp → tạo đề từ ngân hàng → học sinh (máy khác = browser context khác, đăng nhập ẩn danh)
 *   vào lớp bằng mã + biệt danh → làm bài → nộp → giáo viên xem kết quả → xuất CSV → xóa lớp.
 * Chạy: `npm run e2e:emu` (bản build có VITE_FIREBASE_EMULATOR=1, không bao giờ deploy).
 */

// Emulator vừa bật: lệnh đầu tiên phải chờ Firestore dịch luật (có khi > 15 giây = hạn chờ đọc của game → báo "Không kết nối được").
// Gọi trước một lệnh đọc qua REST (bị luật từ chối cũng được) để lượt test đầu không vấp lúc khởi động.
test.beforeAll(async ({ request }) => {
  test.setTimeout(120_000);
  for (let i = 0; i < 3; i++) {
    const r = await request.get('http://127.0.0.1:8080/v1/projects/demo-lan-sau/databases/(default)/documents/classes/khoi-dong', { timeout: 60_000 }).catch(() => null);
    if (r) break;
  }
});

test.beforeEach(async ({ context }) => {
  test.slow();
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

/** Chờ `target` hiện; nếu trang báo mất kết nối (hạn chờ đọc) thì bấm "Thử lại" một lần – như giáo viên sẽ làm. */
async function visibleWithRetry(page: Page, target: ReturnType<Page['locator']>) {
  const retry = page.locator('[role="alert"].tq-err + button');
  await expect(target.or(retry).first()).toBeVisible({ timeout: 45_000 });
  if (await retry.isVisible()) await retry.click();
  await expect(target).toBeVisible({ timeout: 45_000 });
}

const open = (page: Page, url: string) => page.goto(url, { waitUntil: 'domcontentloaded' });

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}

/** "Máy" thứ hai của học sinh: context riêng (danh tính ẩn danh riêng), cùng cỡ màn hình với project đang chạy. */
async function studentDevice(browser: Browser) {
  const u = test.info().project.use;
  const ctx = await browser.newContext({ viewport: u.viewport, hasTouch: u.hasTouch, isMobile: u.isMobile, deviceScaleFactor: u.deviceScaleFactor });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  return ctx;
}

test('giáo viên tạo lớp + đề → học sinh vào lớp, làm bài, nộp → giáo viên xem kết quả + xuất CSV → xóa lớp (Firebase Emulator)', async ({ page, browser }, info) => {
  const errors = watchErrors(page);
  const className = `Lớp thử ${info.project.name} ${Date.now() % 100000}`;

  // ---------- giáo viên đăng nhập (emulator: tài khoản Google giả, không mở cửa sổ Google) ----------
  await open(page, './?mode=teacher');
  await expect(page.locator('[data-act="sign-in"]')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('[data-role="not-configured"]')).toHaveCount(0);
  await page.locator('[data-act="sign-in"]').click();
  await visibleWithRetry(page, page.locator('[data-field="class-name"]'));
  await expect(page.locator('[data-tab="classes"]')).toHaveClass(/\bon\b/);

  // ---------- tạo lớp ----------
  await page.locator('[data-field="class-name"]').fill(className);
  await page.locator('[data-field="goal-target"]').fill('50');
  await page.locator('[data-act="save-class"]').click();
  const codeEl = page.locator('[data-role="join-code"]');
  await expect(codeEl).toBeVisible({ timeout: 30_000 });
  const code = (await codeEl.textContent())!.replace(/\s+/g, '');
  expect(code).toMatch(/^[A-Z0-9]{6}$/);
  await expect(page.locator('[data-role="no-students"]')).toBeVisible();

  // ---------- tạo đề 3 câu trắc nghiệm từ ngân hàng ----------
  await page.locator('[data-tab="quiz"]').click();
  await page.locator('[data-field="quiz-title"]').fill('Đề thử emulator');
  await page.locator('[data-level="nhan_biet"]').click();
  await page.locator('[data-field="count"]').fill('3');
  await page.locator('[data-field="count"]').blur();
  await page.locator('[data-act="pick"]').click();
  await expect(page.locator('.th-q')).toHaveCount(3);
  await page.locator('[data-act="save-quiz"]').click();
  const quizRow = page.locator('[data-quiz]');
  await expect(quizRow).toHaveCount(1, { timeout: 30_000 });
  const quizId = (await quizRow.getAttribute('data-quiz'))!;
  expect(quizId).toBeTruthy();

  // ---------- học sinh: máy khác, link ?join= ----------
  const sCtx = await studentDevice(browser);
  const student = await sCtx.newPage();
  const sErrors = watchErrors(student);
  await open(student, `./?join=${code}`);
  const hub = student.locator('.cls-hub');
  await expect(hub.locator('.cls-code')).toHaveValue(code, { timeout: 60_000 });
  await hub.locator('.cls-nick').fill('So 3 Ca map');
  await hub.locator('.cls-join').click();
  await expect(hub.locator('.cls-name')).toHaveText(className, { timeout: 30_000 });
  await expect(hub.locator('.cls-nickname')).toContainText('So 3 Ca map');

  // ---------- làm bài của lớp ----------
  const qItem = hub.locator(`.cls-quiz[data-quiz="${quizId}"]`);
  await expect(qItem).toBeVisible({ timeout: 30_000 });
  await qItem.locator('.cls-quiz-go').click();
  await expect(student.locator('[data-screen="quiz-play"]')).toBeVisible();
  await expect(student.locator('.tq-dot')).toHaveCount(3);
  for (let i = 0; i < 3; i++) {
    if (await student.locator('[data-opt="0"]').count()) await student.locator('[data-opt="0"]').click();
    else if (await student.locator('[data-tf]').count()) for (let k = 0; k < 4; k++) await student.locator(`[data-tf="${k}"] [data-tf-v="true"]`).click();
    else await student.locator('input[data-short]').fill('ca');
    if (i < 2) await student.locator('[data-act="next"]').click();
  }
  await student.locator('[data-act="submit"]').click();
  await student.locator('.tq-modal [data-act="confirm"]').click();
  await expect(student.locator('[data-role="score"]')).toBeVisible({ timeout: 30_000 });
  await expect(student.locator('[data-role="send-error"]')).toHaveCount(0);

  // ---------- giáo viên: học sinh trong danh sách, kết quả, CSV ----------
  await page.locator('[data-tab="classes"]').click();
  await expect(page.locator('[data-role="students"] tbody tr', { hasText: 'So 3 Ca map' })).toHaveCount(1, { timeout: 30_000 });
  await page.locator('[data-tab="results"]').click();
  await page.locator('[data-role="quiz-picker"]').selectOption(quizId);
  const rows = page.locator('[data-role="results"] tbody tr');
  await expect(rows).toHaveCount(1, { timeout: 30_000 });
  await expect(rows.first()).toContainText('So 3 Ca map');
  await expect(page.locator('[data-role="summary"]')).toContainText('1 bài nộp');

  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act="export"]').click()]);
  expect(dl.suggestedFilename()).toMatch(/^lan-sau-ket-qua-de-thu-emulator-\d{8}\.csv$/);
  const buf = readFileSync((await dl.path())!);
  expect([...buf.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]); // BOM UTF-8 cho Excel
  const lines = buf.toString('utf8').slice(1).split('\r\n').filter(Boolean);
  expect(lines).toHaveLength(2);
  expect(lines[0].startsWith('Biệt danh,Đề,Loại bài,Điểm,Điểm tối đa,')).toBe(true);
  expect(lines[1].startsWith('So 3 Ca map,Đề thử emulator,Trên lớp,')).toBe(true);

  // ---------- xóa lớp (giáo viên gõ lại mã) → học sinh không còn đọc được lớp ----------
  await page.locator('[data-tab="classes"]').click();
  await page.locator('[data-act="delete-class"]').click();
  const modal = page.locator('.tq-modal');
  await modal.locator('input').fill(code);
  await modal.locator('[data-act="confirm"]').click();
  await expect(page.locator('[data-field="class-name"]')).toBeVisible({ timeout: 30_000 });

  await open(student, './');
  await student.locator('.menu .btn', { hasText: 'Lớp của em' }).click();
  await expect(student.locator('.cls-hub')).toBeVisible();
  await expect(student.locator('.cls-hub .cls-name')).toHaveCount(0, { timeout: 30_000 });

  await sCtx.close();
  expect(errors).toEqual([]);
  expect(sErrors).toEqual([]);
});
