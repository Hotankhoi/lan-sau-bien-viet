import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

/**
 * Luồng A – "Mục tiêu" và "Sao lưu / Khôi phục" (chạy cả desktop 1366×768 và mobile 390×844).
 * Cổng riêng: PW_PORT=4181 npx playwright test tests/e2e/progress.spec.ts
 */

const KEY = 'lan-sau-save-v1';

/** Bộ lưu đúng định dạng game trước giai đoạn 1 (v1) → kiểm tra luôn migrate khi mở game. */
const V1_SAVE = {
  version: 1,
  research: 321,
  researchTotal: 500,
  green: 123,
  species: {
    ca_khoang_co: { count: 3, bestStars: 2, firstSeen: 1762700000000 },
    sao_bien_gai: { count: 1, bestStars: 1, firstSeen: 1762700001000 },
  },
  upgrades: { scanner: 1 },
  achievements: { first_dive: 1762700000000 },
  stats: { dives: 4, divesByRegion: { mien_trung: 4 }, trashTotal: 12, noCoralStreak: 1, touchedDanger: [], scanned: [], deepestTier: 1, photos: 6 },
  settings: { volume: 0, music: 0, quality: 'low', tutorial: false },
  tutorialDone: true,
};

async function seed(page: Page, data: unknown) {
  await page.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, v);
    },
    [KEY, JSON.stringify(data)] as const,
  );
}

async function openTitle(page: Page) {
  await page.goto('./');
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU', { timeout: 60_000 });
}

const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), KEY);

async function openBackupScreen(page: Page) {
  await page.getByRole('button', { name: '⚙️ Cài đặt', exact: true }).click();
  await page.getByRole('button', { name: 'Sao lưu / Khôi phục', exact: true }).click();
  await expect(page.getByRole('heading', { name: '💾 Sao lưu / Khôi phục' })).toBeVisible();
}

test('Mục tiêu: 3 nhiệm vụ hôm nay, huy hiệu, cửa hàng, rạn san hô', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await openTitle(page);
  await page.getByRole('button', { name: '🎯 Mục tiêu', exact: true }).click();
  await expect(page.getByRole('heading', { name: '🎯 Mục tiêu' })).toBeVisible();
  await expect(page.locator('.pg-mission')).toHaveCount(3);
  await expect(page.locator('.pg-mission .pg-m-title').first()).not.toBeEmpty();
  await expect(page.locator('.pg-streak')).toContainText('Chuỗi ngày chơi');
  await expect(page.locator('.pg-rumor')).toContainText('Tin đồn hôm nay');

  // mọi nút bấm trên màn ≥ 48×48 CSS px
  for (const b of await page.locator('.pg-screen button:visible').all()) {
    const box = await b.boundingBox();
    expect(box && box.height >= 47.5 && box.width >= 47.5, await b.innerText()).toBe(true);
  }

  await page.locator('.pg-tabs [data-tab="badges"]').click();
  expect(await page.locator('.pg-badge').count()).toBeGreaterThanOrEqual(14);

  await page.locator('.pg-tabs [data-tab="shop"]').click();
  await expect(page.locator('.pg-shop-card')).not.toHaveCount(0);
  // người chơi mới chưa có Điểm Xanh → nút mua bị vô hiệu
  await expect(page.locator('[data-item="o2_reserve"]')).toBeDisabled();

  await page.locator('.pg-tabs [data-tab="reef"]').click();
  await expect(page.locator('.pg-reef-art svg')).toBeVisible();

  await page.locator('.topbar .btn.icon').click();
  await expect(page.locator('.title-wrap h1')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Sao lưu / Khôi phục: mã sai báo lỗi không ghi đè, mã đúng khôi phục được', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await seed(page, V1_SAVE);
  await openTitle(page);
  await expect(page.locator('.title-foot')).toContainText('123 Điểm Xanh');

  // 1) tạo mã
  await openBackupScreen(page);
  await expect(page.getByText('không chứa tên hay thông tin cá nhân')).toBeVisible();
  await page.getByTestId('backup-create').click();
  const code = await page.getByTestId('backup-code').inputValue();
  expect(code).toMatch(/^LSBV4\.[A-Za-z0-9_-]+\.[0-9a-f]{8}$/); // SaveData v4 (giai đoạn 3); mã LSBV2., LSBV3. cũ vẫn nhập được (backup.test.ts)
  await page.getByRole('button', { name: '📋 Sao chép mã' }).click();
  await expect(page.locator('.toast').last()).toContainText(/sao chép/i);

  // 2) đổi tiến trình: mua một món trong Cửa hàng Xanh (123 → 73 Điểm Xanh)
  await page.locator('.topbar .btn.icon').click(); // về Cài đặt
  await page.locator('.topbar .btn.icon').click(); // về tiêu đề
  await page.getByRole('button', { name: '🎯 Mục tiêu', exact: true }).click();
  await page.locator('.pg-tabs [data-tab="shop"]').click();
  await page.locator('[data-item="reef_branch"]').click();
  await expect(page.locator('.topbar .pg-green')).toContainText('73');
  expect((await stored(page)).green).toBe(73);
  await page.locator('.topbar .btn.icon').click();

  // 3) mã sai → báo lỗi, KHÔNG ghi đè
  await openBackupScreen(page);
  const input = page.getByTestId('restore-input');
  const i = code.indexOf('.') + 10;
  const broken = code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1);
  await input.fill(broken);
  await page.getByTestId('restore-check').click();
  await expect(page.getByRole('alert')).toContainText('Mã bị sai hoặc thiếu ký tự');
  await expect(page.getByRole('alert')).toContainText('không bị thay đổi');
  await input.fill('xin chào');
  await page.getByTestId('restore-check').click();
  await expect(page.getByRole('alert')).toContainText('không đúng định dạng');
  await input.fill('');
  await page.getByTestId('restore-check').click();
  await expect(page.getByRole('alert')).toContainText('chưa dán mã');
  expect((await stored(page)).green).toBe(73);
  expect((await stored(page)).shop).toEqual({ reef_branch: 1 });

  // 4) mã đúng (có xuống dòng thừa khi dán) → tóm tắt → xác nhận 2 bước → khôi phục
  await input.fill(`\n  ${code.slice(0, 30)}\n${code.slice(30)}  \n`);
  await page.getByTestId('restore-check').click();
  const summary = page.getByTestId('restore-summary');
  await expect(summary).toContainText('2 loài đã ghi nhận');
  await expect(summary).toContainText('123 Điểm Xanh');
  await page.getByTestId('restore-start').click();
  await expect(page.getByRole('alertdialog')).toContainText('Thay tiến trình hiện tại?');
  await page.getByTestId('restore-confirm').click();
  await expect(page.locator('.toast').filter({ hasText: 'Đã khôi phục tiến trình' })).toBeVisible();
  await expect(page.locator('.title-wrap h1')).toBeVisible();
  await expect(page.locator('.title-foot')).toContainText('123 Điểm Xanh');
  const after = await stored(page);
  expect(after.version).toBe(4);
  expect(after.green).toBe(123);
  expect(after.shop).toEqual({});
  expect(Object.keys(after.species).sort()).toEqual(['ca_khoang_co', 'sao_bien_gai']);
  expect(errors).toEqual([]);
});

test('Sao lưu ra file .txt (giữ ảnh) và khôi phục từ file', async ({ page }) => {
  await seed(page, {
    ...V1_SAVE,
    species: { ...V1_SAVE.species, rua_xanh: { count: 1, bestStars: 3, photo: 'data:image/jpeg;base64,' + 'A'.repeat(400), firstSeen: 1762700002000 } },
  });
  await openTitle(page);
  await openBackupScreen(page);
  await page.getByTestId('backup-create').click();
  const shortCode = await page.getByTestId('backup-code').inputValue();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Tải file \.txt/ }).click()]);
  expect(download.suggestedFilename()).toMatch(/^lan-sau-sao-luu-\d{8}\.txt$/);
  const file = await download.path();
  const text = readFileSync(file, 'utf8').trim();
  expect(text).toMatch(/^LSBV4\./);
  // file giữ ảnh nên dài hơn mã ngắn
  expect(text.length).toBeGreaterThan(shortCode.length);

  await page.evaluate((k) => {
    const d = JSON.parse(localStorage.getItem(k)!);
    d.green = 5;
    localStorage.setItem(k, JSON.stringify(d));
  }, KEY);
  await page.locator('.pg-file').setInputFiles(file);
  await expect(page.getByTestId('restore-summary')).toContainText('1 ảnh chụp');
  await page.getByTestId('restore-start').click();
  await page.getByTestId('restore-confirm').click();
  await expect(page.locator('.title-wrap h1')).toBeVisible();
  const after = await stored(page);
  expect(after.green).toBe(123);
  expect(after.species.rua_xanh.photo).toContain('data:image/jpeg;base64,');
});
