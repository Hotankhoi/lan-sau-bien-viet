import { expect, test, type Page } from '@playwright/test';

/**
 * Trang tin cậy (luồng I, mục 6.7): Quyền riêng tư (?mode=privacy; rời lớp và xóa bản ghi có hộp xác nhận)
 * và Thư gửi phụ huynh in được (?mode=parents). Máy chủ giả: ?test=1&backend=fake.
 */

test.beforeEach(async ({ context }) => {
  test.slow();
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

const SAVE_KEY = 'lan-sau-save-v1_test';
const DB_KEY = 'lan-sau-fake-backend-v1';
const CODE = 'K7M2QX';
const CLASS_A = 'classAAAAAAAAAAAAAAAAAAAA';
const Q = '?test=1&backend=fake';

function fakeDb() {
  const now = Date.now();
  return {
    classes: {
      [CLASS_A]: { ownerUid: 'teacher-uid-0000000001', joinCode: CODE, name: 'Lớp 6A1', createdAt: now, greenPointsTotal: 0, trashTotal: 0, goal: { kind: 'green', target: 1000 }, public: false, cheers: {} },
    },
    joinCodes: { [CODE]: { classId: CLASS_A } },
    students: {},
    results: {},
    quizzes: {},
    publicClasses: {},
  };
}

async function seed(page: Page) {
  const save = { version: 2, tutorialDone: true, onboardingDone: true, settings: {}, species: { rua_xanh: { count: 1, bestStars: 3, firstSeen: Date.now() } } };
  await page.addInitScript(
    ({ save, db, saveKey, dbKey }) => {
      if (sessionStorage.getItem('e2e-seeded')) return;
      sessionStorage.setItem('e2e-seeded', '1');
      localStorage.setItem(saveKey, JSON.stringify(save));
      localStorage.setItem(dbKey, JSON.stringify(db));
    },
    { save, db: fakeDb(), saveKey: SAVE_KEY, dbKey: DB_KEY },
  );
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}

const open = (page: Page, url: string) => page.goto(url, { waitUntil: 'domcontentloaded' });
const readDb = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), DB_KEY);

test('Quyền riêng tư (?mode=privacy): đủ các mục, URL sạch; chưa vào lớp → không có bản ghi; có nút Trang giáo viên', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page);
  await open(page, `./${Q}&mode=privacy`);
  const pv = page.locator('.tr-privacy');
  await expect(pv).toBeVisible({ timeout: 60_000 });
  await expect.poll(() => new URL(page.url()).search).toBe(Q);
  for (const sel of ['.tr-lead', '.tr-collect', '.tr-where', '.tr-who', '.tr-no', '.tr-delete', '.tr-contact']) await expect(pv.locator(sel)).toBeVisible();
  await expect(pv.locator('.tr-collect')).toContainText('Biệt danh');
  await expect(pv.locator('.tr-collect')).toContainText('KHÔNG thu');
  await expect(pv.locator('.tr-where')).toContainText('Firebase');
  await expect(pv.locator('.tr-who')).toContainText('Giáo viên của lớp');
  await expect(pv.locator('.tr-no')).toContainText('Không có quảng cáo');
  await expect(pv.locator('.tr-not-joined')).toBeVisible();
  await expect(pv.locator('.tr-leave-btn')).toHaveCount(0);
  await expect(pv.locator('.tr-teacher')).toBeVisible();
  // không có ô nhập nào trên trang
  await expect(pv.locator('input, textarea')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Rời lớp và xóa bản ghi của em: hộp xác nhận – Hủy giữ nguyên, Đồng ý xóa bản ghi trên máy chủ; tiến trình trên máy không mất', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page);
  await open(page, `./${Q}&join=${CODE}`);
  const hub = page.locator('.cls-hub');
  await expect(hub.locator('.cls-code')).toHaveValue(CODE, { timeout: 60_000 });
  await hub.locator('.cls-nick').fill('So 3 Sao bien');
  await hub.locator('.cls-join').click();
  await expect(hub.locator('.cls-name')).toHaveText('Lớp 6A1', { timeout: 30_000 });
  await expect(hub.locator('.cls-board-private')).toBeVisible();
  expect(Object.keys((await readDb(page)).students[CLASS_A])).toHaveLength(1);

  // từ "Lớp của em" sang trang Quyền riêng tư
  await hub.locator('.cls-privacy').click();
  const pv = page.locator('.tr-privacy');
  await expect(pv).toBeVisible();
  await expect(pv.locator('.tr-leave')).toContainText('Lớp 6A1');
  await expect(pv.locator('.tr-leave')).toContainText('So 3 Sao bien');

  // Hủy → không đổi gì
  await pv.locator('.tr-leave-btn').click();
  const dlg = page.locator('.cls-leave-dialog');
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText('Lớp 6A1');
  await expect(dlg).toContainText('KHÔNG mất');
  await dlg.locator('.cls-confirm-cancel').click();
  await expect(dlg).toHaveCount(0);
  expect(Object.keys((await readDb(page)).students[CLASS_A])).toHaveLength(1);

  // Đồng ý → bản ghi bị xóa, máy này không còn liên kết lớp, Sổ tay vẫn còn
  await pv.locator('.tr-leave-btn').click();
  await page.locator('.cls-leave-dialog .cls-confirm-ok').click();
  await expect(page.locator('.tr-privacy .tr-not-joined')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.toasts')).toContainText('Em đã rời lớp');
  expect(Object.keys((await readDb(page)).students[CLASS_A] ?? {})).toHaveLength(0);
  const save = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), SAVE_KEY);
  expect(save.classLink ?? null).toBeNull();
  expect(save.species.rua_xanh).toBeTruthy();
  expect(errors).toEqual([]);
});

test('Thư gửi phụ huynh (?mode=parents): ô trống trường/lớp/giáo viên, nội dung an toàn, nút In gọi window.print, khi in chỉ còn lá thư', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page);
  await open(page, `./${Q}&mode=parents`);
  const letter = page.locator('.tr-letter');
  await expect(letter).toBeVisible({ timeout: 60_000 });
  await expect.poll(() => new URL(page.url()).search).toBe(Q);
  await expect(letter.locator('.tr-letter-head .print-blank')).toHaveCount(3);
  await expect(letter).toContainText('Kính gửi Quý phụ huynh');
  await expect(letter).toContainText('Không có quảng cáo');
  await expect(letter).toContainText('Không có mua bán');
  await expect(letter).toContainText('biệt danh');
  await expect(letter).toContainText('15–20 phút');
  await expect(letter).toContainText('gợi ý của nhóm');
  await expect(letter).toContainText('giáo viên chủ nhiệm');
  await page.evaluate(() => {
    (window as unknown as { __printed: number }).__printed = 0;
    window.print = () => void ((window as unknown as { __printed: number }).__printed += 1);
  });
  await page.locator('.tr-print').click();
  expect(await page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(1);
  await page.emulateMedia({ media: 'print' });
  await expect(letter).toBeVisible();
  await expect(page.locator('.tr-print')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  expect(errors).toEqual([]);
});

test('Màn chính có nút Quyền riêng tư; quay lại về màn chính', async ({ page }) => {
  await seed(page);
  await open(page, `./${Q}`);
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU', { timeout: 60_000 });
  await page.locator('.menu .btn', { hasText: 'Quyền riêng tư' }).click();
  await expect(page.locator('.tr-privacy')).toBeVisible();
  await page.locator('.tr-privacy .topbar .btn').first().click();
  await expect(page.locator('.title-wrap')).toBeVisible();
});
