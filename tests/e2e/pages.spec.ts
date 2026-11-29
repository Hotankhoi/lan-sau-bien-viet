import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { CSV_SUMMARY_HEADER } from '../../src/core/metrics';
import { csvCell } from '../../src/core/csv';
import { buildTestForm } from '../../src/core/prepost';
import type { Question } from '../../src/core/types';

const BANK = JSON.parse(readFileSync('src/themes/bien-viet/prepost-questions.json', 'utf8')) as Question[];

/**
 * Luồng E: trang Nguồn và thẩm định, Các gói, Xuất dữ liệu thử nghiệm (?research=1), bài kiểm tra trước/sau.
 * Chạy: PW_PORT=4185 npx playwright test tests/e2e/pages.spec.ts
 */

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(String(e)));
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});

/** Mở game, chờ màn tiêu đề (hoặc màn của ?mode=…) và chờ lớp "đang tải" biến mất. */
async function open(page: Page, query = '') {
  await page.goto('./' + query);
  await page.locator('#ui .screen').first().waitFor({ timeout: 60_000 });
  await page
    .locator('.loading')
    .waitFor({ state: 'attached', timeout: 5_000 })
    .catch(() => {});
  await expect(page.locator('.loading')).toHaveCount(0, { timeout: 60_000 });
}

async function menu(page: Page, label: string) {
  const btn = page.locator('.menu .btn', { hasText: label });
  await btn.scrollIntoViewIfNeeded().catch(() => {});
  await btn.click();
}

/** Không có phần tử nào tràn ra ngoài chiều ngang màn hình. */
async function noHorizontalOverflow(page: Page, screen: string) {
  const r = await page.evaluate((sel) => {
    const scr = document.querySelector(sel)!;
    const body = scr.querySelector('.pg-body') as HTMLElement;
    const right = Math.max(...[...scr.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right));
    return { vw: window.innerWidth, doc: document.documentElement.scrollWidth, right, bodySW: body.scrollWidth, bodyCW: body.clientWidth };
  }, screen);
  expect(r.doc).toBeLessThanOrEqual(r.vw);
  expect(r.right).toBeLessThanOrEqual(r.vw + 1);
  expect(r.bodySW).toBeLessThanOrEqual(r.bodyCW + 1);
}

test('Nguồn và thẩm định: theo vùng, "Đang chờ thẩm định"', async ({ page }) => {
  await open(page);
  await menu(page, 'Nguồn và thẩm định');
  const scr = page.locator('.pg-sources');
  await expect(scr).toBeVisible();
  await expect(scr.getByText('Đang chờ thẩm định').first()).toBeVisible();
  await expect(scr.locator('.src-region')).toHaveCount(4);
  await expect(scr.locator('.src-row')).toHaveCount(46);
  await expect(scr.locator('.src-row .pg-pending')).toHaveCount(46);
  await expect(scr.getByText('Chưa thẩm định').first()).toBeAttached();
  await noHorizontalOverflow(page, '.pg-sources');
});

test('Các gói: 4 gói, không giá, không cuộn ngang', async ({ page }) => {
  await open(page);
  await menu(page, 'Các gói');
  const scr = page.locator('.pg-packages');
  await expect(scr).toBeVisible();
  await expect(scr.locator('.pg-card')).toHaveCount(4);
  for (const name of ['Cơ bản', 'Lớp học', 'Trường học', 'Trưng bày']) await expect(scr.locator('.pg-card h3', { hasText: name })).toBeVisible();
  await expect(scr.getByText('Miễn phí trong giai đoạn thí điểm')).toBeAttached();
  await expect(scr.locator('.pg-feats li.planned').first()).toBeAttached();
  await noHorizontalOverflow(page, '.pg-packages');
});

test('?research=1: xuất CSV có BOM và đúng tiêu đề', async ({ page }) => {
  await open(page, '?research=1');
  await menu(page, 'Xuất dữ liệu thử nghiệm');
  const scr = page.locator('.pg-research');
  await expect(scr).toBeVisible();
  await expect(scr.getByText('Dữ liệu chỉ nằm trên máy này')).toBeVisible();
  await expect(scr.locator('[data-stat="playDays"] .v')).toHaveText('1');
  const [dl] = await Promise.all([page.waitForEvent('download'), scr.locator('.pg-download').click()]);
  expect(dl.suggestedFilename()).toMatch(/^lan-sau-thu-nghiem-\d{8}\.csv$/);
  const buf = readFileSync((await dl.path())!);
  expect([...buf.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const lines = buf.toString('utf8').slice(1).split('\r\n');
  expect(lines[0]).toBe(CSV_SUMMARY_HEADER.map((x) => csvCell(x)).join(','));
  expect(lines[0]).toContain('Số lần mở Đọc thêm');
  // dòng 2: phiên bản bảng 1, đã có 1 ngày chơi (mở game hôm nay)
  expect(lines[1].split(',')[0]).toBe('1');
  expect(lines).toContain('Bảng: Lượt lặn');
  await noHorizontalOverflow(page, '.pg-research');
});

/** Làm hết bài kiểm tra (chọn đáp án đầu tiên mỗi câu), trả về id câu theo thứ tự đã hiện. */
async function takeTest(page: Page): Promise<string[]> {
  const ids: string[] = [];
  for (let i = 0; i < 10; i++) {
    await expect(page.locator('.pp-count')).toHaveText(`Câu ${i + 1}/10`);
    ids.push((await page.locator('.pp-stem').getAttribute('data-qid'))!);
    await page.locator('.quiz-opt').first().click();
    await expect(page.locator('.quiz-opt.sel')).toHaveCount(1);
    // không hiện đáp án đúng/sai trong lúc làm
    await expect(page.locator('.quiz-opt.right, .quiz-opt.wrong, .science')).toHaveCount(0);
    await page.locator(i < 9 ? '.pp-next' : '.pp-submit').click();
  }
  await expect(page.locator('.pp-score')).toContainText('/10');
  return ids;
}

/** Thứ tự câu mà mọi học sinh cùng mode thấy (seed cố định theo mode). */
const ORDER = (mode: 'pretest' | 'posttest') => buildTestForm(BANK, mode).map((q) => q.id);

test('?mode=pretest: không hỏi tên, làm 10 câu, thấy điểm, lưu kết quả', async ({ page }) => {
  test.setTimeout(240_000);
  await open(page, '?mode=pretest');
  await expect(page.locator('.pp-screen[data-mode="pretest"]')).toBeVisible();
  await expect(page.getByText('Không cần ghi họ tên', { exact: false })).toBeVisible();
  await expect(page.locator('input, textarea')).toHaveCount(0);
  await page.locator('.pp-start').click();
  const pre = await takeTest(page);
  expect(new Set(pre).size).toBe(10);
  expect(pre).toEqual(ORDER('pretest'));
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('lan-sau-save-v1') ?? '{}').prepost);
  expect(saved.pre.order).toEqual(pre);
  expect(saved.pre.total).toBe(10);
  expect(saved.post).toBeUndefined();
  // màn che kín thì canvas Phaser được ẩn; về màn tiêu đề thì hiện lại
  await expect(page.locator('#game')).toBeHidden();
  await page.locator('.pp-home').click();
  await expect(page.locator('.pp-screen')).toHaveCount(0);
  await expect(page.locator('#game')).toBeVisible();
});

test('?mode=posttest: cùng 10 câu nhưng thứ tự khác pretest; làm lại phải xác nhận ghi đè', async ({ page }) => {
  test.setTimeout(240_000);
  await open(page, '?mode=posttest');
  await expect(page.locator('.pp-screen[data-mode="posttest"]')).toBeVisible();
  await page.locator('.pp-start').click();
  const post = await takeTest(page);
  expect(post).toEqual(ORDER('posttest'));
  expect(new Set(post)).toEqual(new Set(ORDER('pretest')));
  expect(post).not.toEqual(ORDER('pretest'));
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('lan-sau-save-v1') ?? '{}').prepost);
  expect(saved.post.order).toEqual(post);

  await open(page, '?mode=posttest');
  await expect(page.locator('.pp-old')).toBeVisible();
  await page.locator('.pp-start').click();
  await expect(page.locator('.pp-confirm')).toBeVisible();
  await page.locator('.pp-confirm .btn', { hasText: 'Không' }).click();
  await expect(page.locator('.pp-confirm')).toHaveCount(0);
  await expect(page.locator('.pp-start')).toBeVisible();
});
