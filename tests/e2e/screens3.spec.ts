import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';

/**
 * Ảnh màn hình cho báo cáo giai đoạn 3 → docs/anh-giai-doan-3/<project>-<tên>.jpg
 * Không chạy trong bộ e2e thường: SCREENS=1 PW_PORT=4192 npx playwright test tests/e2e/screens3.spec.ts
 * (Ảnh chủ đề mẫu: tests/e2e/theme-screens.spec.ts, chạy bằng playwright.theme.config.ts.)
 */
test.skip(!process.env.SCREENS, 'chỉ chạy khi SCREENS=1');
test.describe.configure({ timeout: 300_000 });

const OUT = 'docs/anh-giai-doan-3';
const CH1 = 'ch1_tay_trang_san_ho';

async function prepare(page: Page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => {
    if (sessionStorage.getItem('screens-seeded')) return;
    sessionStorage.setItem('screens-seeded', '1');
    const now = Date.now();
    const save = {
      version: 3,
      tutorialDone: true,
      onboardingDone: true,
      green: 120,
      greenTotal: 180,
      settings: { compareAutoShow: false, tutorial: false },
      species: {
        ca_ngua_den: { count: 4, bestStars: 2, firstSeen: now },
        rua_xanh: { count: 1, bestStars: 3, firstSeen: now },
        ca_khoang_co: { count: 2, bestStars: 2, firstSeen: now },
      },
    };
    localStorage.setItem('lan-sau-save-v1', JSON.stringify(save));
    localStorage.setItem('lan-sau-save-v1_test', JSON.stringify(save));
  });
}

async function shot(page: Page, name: string) {
  fs.mkdirSync(OUT, { recursive: true });
  // điện thoại dọc: đóng dải "Xoay ngang điện thoại" (tính năng GĐ 1) để thấy màn bên dưới
  const rotate = page.locator('.rotate-hint:not([hidden]) button');
  if (await rotate.isVisible().catch(() => false)) await rotate.click();
  // chờ thông báo nhỏ (toast) tắt để ảnh không bị che
  await expect
    .poll(() => page.locator('.toast').count(), { timeout: 10_000 })
    .toBe(0)
    .catch(() => {});
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${test.info().project.name}-${name}.jpg`, type: 'jpeg', quality: 72 });
}

async function loaded(page: Page) {
  await page
    .locator('.loading')
    .waitFor({ state: 'detached', timeout: 90_000 })
    .catch(() => {});
}

async function openTitle(page: Page, query: string) {
  await page.goto(`./${query}`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
  await loaded(page);
}

const back = (page: Page) => page.locator('.topbar .btn.icon').first().click();
const menu = (page: Page, icon: string) => page.locator('.menu .btn', { hasText: icon }).first();

test('ảnh màn hình giai đoạn 3', async ({ page }) => {
  await prepare(page);

  // ---------- tiếng Việt, giả ngày 3/6/2027 (Tuần lễ Biển và Hải đảo Việt Nam) ----------
  await openTitle(page, '?test=1&today=20270603');
  await expect(page.getByTestId('event-banner')).toBeVisible();
  await page.getByTestId('event-banner').scrollIntoViewIfNeeded();
  await shot(page, '01-tieu-de-su-kien');

  await page.getByTestId('event-banner').locator('[data-event="tuan_le_bien_dao"]').click();
  await expect(page.locator('.sty-event[data-event="tuan_le_bien_dao"]')).toBeVisible();
  await shot(page, '02-the-su-kien');
  await back(page);

  await menu(page, '📜').click();
  await expect(page.locator(`.sty-chapter[data-chapter="${CH1}"]`)).toBeVisible();
  await shot(page, '03-nhat-ky-danh-sach-chuong');

  await page.locator(`[data-open="${CH1}"]`).click();
  await expect(page.getByTestId('story-character')).toBeVisible();
  await shot(page, '04-chuong-1-nha-khoa-hoc');
  await back(page);
  await back(page);

  // ---------- tiếng Anh, giả ngày 8/6/2027 (cả hai sự kiện) ----------
  await openTitle(page, '?test=1&lang=en&today=20270608');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await shot(page, '05-en-tieu-de');

  await menu(page, '⚙️').click();
  await expect(page.locator('.setting-row.lang-row')).toBeVisible();
  await page.locator('.setting-row.lang-row').scrollIntoViewIfNeeded();
  await shot(page, '06-en-cai-dat-ngon-ngu');
  await back(page);

  await menu(page, '📜').click();
  await page.locator(`[data-open="${CH1}"]`).click();
  await expect(page.getByTestId('story-character')).toBeVisible();
  await shot(page, '07-en-chuong-1');
  await back(page);
  await back(page);

  await page.locator('.menu .btn.primary').click();
  await expect(page.locator('svg .spot').first()).toBeVisible({ timeout: 30_000 });
  await shot(page, '08-en-ban-do');
  await back(page);

  await menu(page, '📖').click();
  await page.waitForTimeout(1200);
  await shot(page, '09-en-so-tay');
});
