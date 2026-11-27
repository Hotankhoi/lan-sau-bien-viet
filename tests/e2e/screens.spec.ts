import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';

/**
 * Chụp ảnh màn hình cho báo cáo giai đoạn 1 → docs/anh-giai-doan-1/<project>-<tên>.jpg
 * Không chạy trong bộ e2e thường: SCREENS=1 PW_PORT=4191 npx playwright test tests/e2e/screens.spec.ts
 * Dùng bộ lưu mẫu (2 loài đã ghi nhận) đặt trước khi tải trang – không đụng tiến trình thật của ai.
 */
test.skip(!process.env.SCREENS, 'chỉ chạy khi SCREENS=1');
test.describe.configure({ timeout: 600_000 });

const OUT = 'docs/anh-giai-doan-1';

/** Bộ lưu mẫu không kèm ảnh chụp → Sổ tay và màn So sánh hiện hình vẽ của loài trong game. */
async function seed(page: Page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => {
    if (sessionStorage.getItem('screens-seeded')) return;
    sessionStorage.setItem('screens-seeded', '1');
    const now = Date.now();
    const save = {
      version: 2,
      tutorialDone: true,
      onboardingDone: true,
      green: 120,
      greenTotal: 180,
      settings: { compareAutoShow: true },
      species: {
        ca_ngua_den: { count: 4, bestStars: 2, firstSeen: now },
        rua_xanh: { count: 1, bestStars: 3, firstSeen: now },
      },
    };
    localStorage.setItem('lan-sau-save-v1', JSON.stringify(save));
  });
}

async function shot(page: Page, name: string) {
  fs.mkdirSync(OUT, { recursive: true });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${test.info().project.name}-${name}.jpg`, type: 'jpeg', quality: 72 });
}

async function title(page: Page) {
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU', { timeout: 90_000 });
  await page
    .locator('.loading')
    .waitFor({ state: 'detached', timeout: 90_000 })
    .catch(() => {});
}

test('ảnh màn hình giai đoạn 1', async ({ page }) => {
  await seed(page);
  await title(page);
  await shot(page, '01-tieu-de');

  await page.getByRole('button', { name: '🎯 Mục tiêu', exact: true }).click();
  await expect(page.locator('.pg-mission').first()).toBeVisible();
  await shot(page, '02-muc-tieu');

  await title(page);
  await page.locator('.menu .btn', { hasText: 'Sổ tay' }).click();
  await expect(page.locator('.journal-screen')).toBeVisible();
  await shot(page, '03-so-tay');
  await page.locator('.scard[data-species="ca_ngua_den"]').click();
  const q = page.locator('.qcard[data-species="ca_ngua_den"]');
  await expect(q).toBeVisible();
  await shot(page, '04-the-nhanh');
  await q.locator('.qc-compare').click();
  await expect(page.locator('.cmp.compare')).toBeVisible();
  await page.waitForTimeout(1500);
  await shot(page, '05-so-sanh');

  await title(page);
  await page.locator('.menu .btn', { hasText: 'Tạo tiết học' }).click();
  await page.waitForTimeout(1500);
  await shot(page, '06-tao-tiet-hoc');

  await title(page);
  await page.locator('.menu .btn', { hasText: 'Nguồn và thẩm định' }).click();
  await expect(page.locator('.pg-sources')).toBeVisible();
  await shot(page, '07-nguon-tham-dinh');

  await title(page);
  await page.locator('.menu .btn', { hasText: 'Các gói' }).click();
  await shot(page, '08-cac-goi');

  await page.goto('./?mode=projector', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(4000);
  await shot(page, '09-chieu-chung');

  await page.goto('./?mode=lesson&task=mien_trung_3_loai&class=7A&minutes=15', { waitUntil: 'domcontentloaded' });
  const intro = page.locator('.lesson-intro');
  await expect(intro).toBeVisible({ timeout: 90_000 });
  await shot(page, '10-tiet-hoc-gioi-thieu');
  await intro.locator('.lesson-start').click();
  await expect(page.locator('.hud')).toBeVisible({ timeout: 90_000 });
  await page.waitForTimeout(4000);
  await shot(page, '11-tiet-hoc-dang-lan');
});
