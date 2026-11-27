import { expect, test } from '@playwright/test';

/** Chế độ chiếu chung (mục 5.5): "Đây là loài gì?" + 4 lựa chọn, giáo viên hiện đáp án, điều khiển bằng nút/phím. */

// Phông Google (bên thứ ba) không cần cho test và có thể làm sự kiện "load" chậm → chặn, game dùng phông dự phòng.
test.beforeEach(async ({ context }) => {
  // máy chạy nhiều trình duyệt cùng lúc (các luồng song song) có thể rất chậm → gấp 3 thời gian chờ
  test.slow();
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

test('chiếu chung: câu hỏi + 4 lựa chọn → hiện đáp án + "Bạn có biết?" → chuyển câu bằng phím → thoát', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('./?mode=projector', { waitUntil: 'domcontentloaded' });
  const pj = page.locator('.projector');
  await expect(pj.locator('.pj-start')).toBeVisible({ timeout: 60_000 });
  await expect(pj).toContainText('Câu hỏi sinh tự động');
  await pj.locator('[data-region="mien_trung"]').click();
  await pj.locator('.pj-counts').getByRole('button', { name: '5', exact: true }).click();
  await pj.locator('.pj-start').click();

  await expect(pj.locator('.pj-stem')).toHaveText('Đây là loài gì?');
  await expect(pj.locator('.pj-count')).toHaveText('Câu 1/5');
  await expect(pj.locator('.pj-auto')).toBeVisible();
  await expect(pj.locator('.pj-opt')).toHaveCount(4);
  await expect(pj.locator('.pj-opt .ql')).toHaveText(['A', 'B', 'C', 'D']);
  await expect(pj.locator('.pj-art img')).toHaveAttribute('src', /^data:image\/svg\+xml/);
  const texts = await pj.locator('.pj-opt').allTextContents();
  expect(new Set(texts).size).toBe(4);
  await expect(pj.locator('.pj-opt.right')).toHaveCount(0);
  await expect(pj.locator('.pj-fact')).toHaveCount(0);

  await pj.locator('.pj-reveal').click();
  await expect(pj.locator('.pj-opt.right')).toHaveCount(1);
  await expect(pj.locator('.pj-opt.dim')).toHaveCount(3);
  await expect(pj.locator('.pj-fact')).toContainText('Bạn có biết?');

  // phím: → câu tiếp, Space hiện đáp án, Space lần nữa sang câu tiếp, ← quay lại
  await page.keyboard.press('ArrowRight');
  await expect(pj.locator('.pj-count')).toHaveText('Câu 2/5');
  await expect(pj.locator('.pj-opt.right')).toHaveCount(0);
  await page.keyboard.press('Space');
  await expect(pj.locator('.pj-opt.right')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(pj.locator('.pj-count')).toHaveText('Câu 3/5');
  await page.keyboard.press('ArrowLeft');
  await expect(pj.locator('.pj-count')).toHaveText('Câu 2/5');

  // tới hết bộ câu
  for (let i = 2; i <= 5; i++) await page.keyboard.press('ArrowRight');
  await expect(pj).toContainText('Hết câu hỏi!');

  await pj.locator('.pj-exit').click();
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU');
  expect(page.url()).not.toContain('mode=');
  expect(errors).toEqual([]);
});
