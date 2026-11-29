import { expect, test, type Page } from '@playwright/test';
import jsQR from 'jsqr';
import sharp from 'sharp';

/** Chế độ tiết học (mục 5.5): link → giới thiệu → lặn có đồng hồ → hết giờ → tổng kết; link sai; trang tạo tiết học + QR. */

// Phông Google (bên thứ ba) không cần cho test và có thể làm sự kiện "load" chậm → chặn, game dùng phông dự phòng.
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

/** Cảnh lặn đã tải xong và thợ lặn đã xuất hiện. */
async function waitDiveReady(page: Page) {
  await page.waitForFunction(
    () => {
      const g = (window as unknown as { __game?: { scene: { getScene(k: string): { ready?: boolean; diver?: unknown; params?: { mode: string } } | null } } }).__game;
      const s = g?.scene.getScene('Dive');
      return !!s && !!s.ready && !!s.diver && s.params?.mode === 'dive';
    },
    null,
    { timeout: 60_000 },
  );
}

test('link tiết học: giới thiệu đúng nhiệm vụ → Bắt đầu → đồng hồ và nhiệm vụ khi lặn → nổi lên chỉ có "Lặn tiếp"', async ({ page }, info) => {
  const errors = watchErrors(page);
  await open(page, './?mode=lesson&class=10A1&task=mien_trung_3_loai&minutes=15');
  const intro = page.locator('.lesson-intro');
  await expect(intro).toBeVisible({ timeout: 60_000 });
  await expect(intro.locator('.lesson-kicker')).toHaveText('TIẾT HỌC · LỚP 10A1');
  await expect(intro.locator('.lesson-task-title')).toHaveText('Nhà thám hiểm rạn san hô miền Trung');
  await expect(intro.locator('.lesson-goal')).toContainText('Chụp ảnh 3 loài khác nhau');
  await expect(intro.locator('.lesson-minutes')).toContainText('15 phút');
  await expect(intro).toContainText('Biển miền Trung');

  await intro.locator('.lesson-start').click();
  await expect(page.locator('.hud')).toBeVisible({ timeout: 60_000 });
  const timer = page.locator('.lesson-timer');
  await expect(timer).toBeVisible();
  await expect(timer.locator('.lt-clock')).toHaveText(/^1[45]:\d\d$/);
  await expect(timer.locator('.lt-task')).toContainText('Chụp ảnh 3 loài khác nhau');
  await expect(timer.locator('.lt-num')).toHaveText('0/3');
  // đồng hồ chạy
  const first = await timer.locator('.lt-clock').textContent();
  await expect(timer.locator('.lt-clock')).not.toHaveText(first ?? '', { timeout: 5_000 });

  await waitDiveReady(page);
  if (info.project.name === 'mobile') {
    // người mới: khung hướng dẫn không đè đồng hồ tiết học hay nút bấm (dọc, dọc nhỏ, ngang, máy tính bảng)
    await expect(page.locator('.tutorial')).toBeVisible();
    for (const [width, height] of [
      [390, 844],
      [360, 640],
      [844, 390],
      [667, 375],
      [820, 1180],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(1200); // đồng hồ canh lại vị trí mỗi giây
      const hits = await page.evaluate(() => {
        const a = document.querySelector('.tutorial')!.getBoundingClientRect();
        return ['.lesson-timer', '.hud-tl', '.hud-tr', '.hud-pause', '.joy', '.tbtns'].filter((sel) => {
          const b = document.querySelector(sel)!.getBoundingClientRect();
          return a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        });
      });
      expect(hits, `${width}×${height}`).toEqual([]);
    }
    await page.setViewportSize({ width: 390, height: 844 });
  }

  // nổi lên giữa giờ (menu tạm dừng) → màn tiết học: chỉ "Lặn tiếp", không bản đồ/nâng cấp
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Nổi lên ngay/ }).click();
  const mid = page.locator('.lesson-mid');
  await expect(mid).toBeVisible({ timeout: 30_000 });
  await expect(mid.locator('.lesson-left')).toContainText(/Còn 1[45]:\d\d/);
  await expect(mid.locator('button')).toHaveCount(1);
  await expect(mid.locator('.lesson-again')).toBeVisible();
  await expect(page.getByRole('button', { name: /Bản đồ|Nâng cấp|Cửa hàng/ })).toHaveCount(0);
  await expect(timer).toBeHidden();

  // lặn tiếp → đúng vùng/tầng, đồng hồ hiện lại
  await mid.locator('.lesson-again').click();
  await expect(page.locator('.hud')).toBeVisible({ timeout: 60_000 });
  await expect(timer).toBeVisible();
  await waitDiveReady(page);
  const params = await page.evaluate(() => (window as unknown as { __game: { scene: { getScene(k: string): { params: { region: string; tier: number } } } } }).__game.scene.getScene('Dive').params);
  expect(params).toMatchObject({ region: 'mien_trung', tier: 1 });
  expect(errors).toEqual([]);
});

test('hết giờ (minutes=1 kẹp thành 5, tua đồng hồ) → tự nổi lên → tổng kết tiết học → trắc nghiệm → về màn chính', async ({ page }) => {
  const errors = watchErrors(page);
  await page.clock.install();
  await open(page, './?mode=lesson&class=10A1&task=mien_trung_nhat_rac&minutes=1');
  const intro = page.locator('.lesson-intro');
  await expect(intro).toBeVisible({ timeout: 60_000 });
  await expect(intro.locator('.lesson-minutes')).toContainText('5 phút');
  await expect(intro.locator('.lesson-task-title')).toHaveText('Làm sạch rạn san hô miền Trung');
  await intro.locator('.lesson-start').click();
  await expect(page.locator('.lesson-timer .lt-clock')).toHaveText(/^0[45]:\d\d$/, { timeout: 60_000 });
  await expect(page.locator('.lesson-timer .lt-task')).toContainText('Nhặt 5 món rác');
  await waitDiveReady(page);

  await page.clock.fastForward('05:02');
  const final = page.locator('.lesson-final');
  await expect(final).toBeVisible({ timeout: 30_000 });
  await expect(final).toContainText('Hết giờ – Tổng kết tiết học');
  await expect(final.locator('.lesson-kicker')).toHaveText('TIẾT HỌC · LỚP 10A1');
  await expect(final.locator('.lesson-verdict')).toHaveText(/Chưa đạt nhiệm vụ \(\d\/5\)|Đạt nhiệm vụ/);
  await expect(final.locator('.stat')).toHaveCount(4);
  await expect(final).toContainText('Rác đã nhặt');
  await expect(final).toContainText('Lần chạm san hô');
  await expect(final).toContainText('Ảnh đẹp nhất');
  await expect(final.locator('.stat').nth(3)).toContainText('05:00');
  await expect(page.getByRole('button', { name: /Bản đồ|Nâng cấp|Cửa hàng|Lặn tiếp/ })).toHaveCount(0);
  await expect(page.locator('.lesson-timer')).toBeHidden();

  // 5 câu trắc nghiệm rồi quay về tổng kết
  await final.getByRole('button', { name: /trắc nghiệm/ }).click();
  const quiz = page.locator('.lesson-quiz');
  await expect(quiz).toBeVisible();
  await expect(quiz.locator('.quiz-head .pill')).toHaveText(/^Câu 1\/[45]$/);
  const n = Number(((await quiz.locator('.quiz-head .pill').textContent()) ?? '').split('/')[1]);
  for (let i = 0; i < n; i++) {
    await quiz.locator('.quiz-opt').first().click();
    await quiz.getByRole('button', { name: i < n - 1 ? /Câu tiếp theo/ : /Xem kết quả/ }).click();
  }
  await expect(quiz.locator('.quiz-score')).toBeVisible();
  await quiz.getByRole('button', { name: /Về tổng kết tiết học/ }).click();
  await expect(page.locator('.lesson-final')).toBeVisible();

  await page.locator('.lesson-final .lesson-home').click();
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU');
  expect(page.url()).not.toContain('mode=');
  expect(errors).toEqual([]);
});

test('link sai (nhiệm vụ không tồn tại) → màn báo lỗi thân thiện → về màn chính', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, './?mode=lesson&class=10A1&task=khong_co_that&minutes=15');
  const err = page.locator('.lesson-error');
  await expect(err).toBeVisible({ timeout: 60_000 });
  await expect(err).toContainText('Không mở được tiết học');
  await expect(err).toContainText('khong_co_that');
  await err.getByRole('button', { name: /Về màn hình chính/ }).click();
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU');
  expect(page.url()).not.toContain('mode=');
  expect(errors).toEqual([]);
});

test('trang tạo tiết học: chọn nhiệm vụ + mã lớp → link đúng, mã QR giải ra đúng link', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, './');
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU', { timeout: 60_000 });
  await page.getByRole('button', { name: /Tạo tiết học/ }).click();
  const b = page.locator('.lesson-builder');
  await expect(b).toBeVisible();
  await expect(b.locator('.lb-task')).toHaveCount(6);
  await b.locator('[data-task="bac_bo_3_loai"]').click();
  await expect(b.locator('[data-task="bac_bo_3_loai"]')).toHaveClass(/\bon\b/);
  await b.locator('.lb-class').fill('lớp 10a2');
  await expect(b.locator('.lb-class-shown')).toHaveText('Mã lớp trong link: LOP-10A2');
  await b.locator('.lb-num').fill('20');
  const base = new URL('./', page.url()).href;
  const expected = `${base}?mode=lesson&class=LOP-10A2&task=bac_bo_3_loai&minutes=20`;
  await expect(b.locator('.lb-link')).toHaveValue(expected);
  await expect(b.locator('.lb-projector-link')).toHaveAttribute('href', `${base}?mode=projector`);

  // ảnh QR trên trang giải ra đúng link
  const qr = b.locator('.lb-qr');
  await expect(qr).toHaveAttribute('src', /^data:image\/png;base64,/);
  await expect
    .poll(async () => {
      const src = (await qr.getAttribute('src')) ?? '';
      const { data, info } = await sharp(Buffer.from(src.split(',')[1] ?? '', 'base64'))
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data;
    })
    .toBe(expected);

  // số phút ngoài khoảng bị kẹp
  await b.locator('.lb-num').fill('90');
  await b.locator('.lb-num').blur();
  await expect(b.locator('.lb-num')).toHaveValue('45');
  await expect(b.locator('.lb-link')).toHaveValue(/minutes=45$/);

  // phóng to mã QR rồi đóng
  await b.locator('.lb-zoom').click();
  await expect(page.locator('.lb-qr-modal .lb-qr-big')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.lb-qr-modal')).toHaveCount(0);
  expect(errors).toEqual([]);
});
