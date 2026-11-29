import { expect, test, type Page } from '@playwright/test';

/**
 * Luồng J – "Nhật ký thám hiểm" (cốt truyện theo chương) + dải sự kiện theo mùa (desktop 1366×768 và mobile 390×844).
 * Cổng riêng: PW_PORT=4311 npx playwright test tests/e2e/story.spec.ts
 */

const KEY = 'lan-sau-save-v1';
const CH1 = 'ch1_tay_trang_san_ho';
const CH2 = 'ch2_dong_co_bien';

/** Bộ lưu v4 tối thiểu (migrate điền phần còn lại). */
const save = (extra: Record<string, unknown>) => ({
  version: 4,
  tutorialDone: true,
  onboardingDone: true,
  green: 10,
  greenTotal: 10,
  settings: { volume: 0, music: 0, quality: 'low', tutorial: false },
  ...extra,
});
const progress = (step: number, p: number, counted: string[] = [], done = false) => ({ step, progress: p, counted, startedAt: 1780000000000, doneAt: done ? 1780000500000 : null, claimed: false });

async function seed(page: Page, data: unknown) {
  await page.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, v);
    },
    [KEY, JSON.stringify(data)] as const,
  );
}

/** Lỗi trang + lỗi console (bỏ qua tải phông chữ Google khi máy không có mạng). */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const url = m.location()?.url ?? '';
    if (/fonts\.(googleapis|gstatic)\.com/.test(url + m.text())) return;
    errors.push(m.text());
  });
  return errors;
}

/** Ghi lại mọi toast (toast tự biến mất sau 3,6 giây, tối đa 4 cái – không bắt kịp bằng toBeVisible khi máy bận). */
async function recordToasts(page: Page) {
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { __toasts: string[] }).__toasts = seen;
    new MutationObserver((muts) => {
      for (const m of muts) m.addedNodes.forEach((n) => n instanceof HTMLElement && n.classList.contains('toast') && seen.push(n.textContent ?? ''));
    }).observe(document, { childList: true, subtree: true });
  });
}
const toasts = (page: Page) => page.evaluate(() => (window as unknown as { __toasts?: string[] }).__toasts?.join(' | ') ?? '');
const expectToast = (page: Page, text: string) => expect.poll(() => toasts(page), { timeout: 20_000 }).toContain(text);

async function openTitle(page: Page, query = '') {
  await recordToasts(page);
  await page.goto(`./${query}`);
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 60_000 });
}

const storyButton = (page: Page) => page.locator('.menu .btn', { hasText: '📜' });
const stored = (page: Page, key = KEY) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), key);

async function expectBigButtons(page: Page, scope: string) {
  for (const b of await page.locator(`${scope} button:visible`).all()) {
    const box = await b.boundingBox();
    expect(box && box.height >= 47.5 && box.width >= 47.5, await b.innerText()).toBe(true);
  }
}

test('Nhật ký: mở từ màn tiêu đề, thấy chương 1 + nhà khoa học, bắt đầu chương, chương 2 còn khóa', async ({ page }) => {
  const errors = watchErrors(page);
  await openTitle(page);
  await storyButton(page).click();
  await expect(page.getByRole('heading', { name: '📜 Nhật ký thám hiểm' })).toBeVisible();

  const ch1 = page.locator(`.sty-chapter[data-chapter="${CH1}"]`);
  await expect(ch1).toHaveAttribute('data-status', 'available');
  await expect(ch1).toContainText('Chương 1');
  await expect(ch1).toContainText('Những mảng san hô trắng');
  await expect(ch1).toContainText('Tiến sĩ Lam');
  const ch2 = page.locator(`.sty-chapter[data-chapter="${CH2}"]`);
  await expect(ch2).toHaveAttribute('data-status', 'locked');
  await expect(ch2).toContainText('Xong chương “Những mảng san hô trắng” để mở');
  await expect(ch2.locator('button')).toHaveCount(0);
  await expect(page.locator('.sty-foot')).toContainText('hư cấu');
  await expectBigButtons(page, '.sty-screen');

  // bắt đầu chương → vào màn chương: nhà khoa học, hội thoại, nhiệm vụ 0/3, nút lặn ngay
  await ch1.locator(`[data-open="${CH1}"]`).click();
  await expectToast(page, 'Bắt đầu chương');
  await expect(page.getByTestId('story-character')).toContainText('Tiến sĩ Lam');
  await expect(page.getByTestId('story-character')).toContainText('Nhà sinh học biển');
  await expect(page.locator('.sty-hero .sty-unverified')).toContainText('đang chờ chuyên gia');
  await expect(page.locator('.sty-current .sty-line[data-speaker="ong_tu"]')).toContainText('san hô trắng bệch');
  await expect(page.locator('.sty-current .sty-task')).toContainText('Chụp ảnh 3 loài khác nhau');
  await expect(page.getByTestId('story-progress')).toHaveText('0/3');
  await expect(page.locator('.sty-current .sty-hint').last()).toContainText('Biển miền Trung');
  await expect(page.getByTestId('story-dive')).toBeVisible();
  await expect(page.locator('.sty-steps .sty-step')).toHaveCount(6);
  await expect(page.locator('.sty-steps .sty-step.now')).toHaveCount(1);
  await expectBigButtons(page, '.sty-screen');

  const s = await stored(page);
  expect(s.story.active).toBe(CH1);
  expect(s.story.chapters[CH1]).toMatchObject({ step: 0, progress: 0, claimed: false, doneAt: null });

  // quay lại: danh sách (đang làm) → màn tiêu đề
  await page.locator('.topbar .btn.icon').click();
  await expect(page.locator(`.sty-chapter[data-chapter="${CH1}"]`)).toHaveAttribute('data-status', 'active');
  await page.locator('.topbar .btn.icon').click();
  await expect(page.locator('.title-wrap h1')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Nhật ký: tiến độ hiển thị đúng khi bộ lưu đã có tiến độ (bước 5/6, 1/2; danh sách loài đã chụp)', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, save({ story: { chapters: { [CH1]: progress(4, 1, ['#1780000400000']) }, active: CH1 } }));
  await openTitle(page);
  await storyButton(page).click();

  const ch1 = page.locator(`.sty-chapter[data-chapter="${CH1}"]`);
  await expect(ch1).toHaveAttribute('data-status', 'active');
  await expect(ch1).toContainText('Bước 5/6: Lặn nhẹ nhàng');
  await expect(ch1.locator('.sty-count')).toHaveText('1/2');
  await expect(ch1).toContainText('Đang làm · bước 5/6');

  await ch1.locator(`[data-open="${CH1}"]`).click();
  await expect(page.locator('.sty-steps .sty-step.done')).toHaveCount(4);
  await expect(page.locator('.sty-steps .sty-step.now')).toContainText('Lặn nhẹ nhàng');
  await expect(page.getByTestId('story-progress')).toHaveText('1/2');
  await expect(page.locator('.sty-current .sty-bar i')).toHaveAttribute('style', 'width:50%');
  await expect(page.locator('.sty-current')).toContainText('Kết quả bước trước');
  await expect(page.locator('.sty-current')).toContainText('ít nhất 20 giây');
  // đọc lại các bước đã xong
  await expect(page.locator('.sty-log-item')).toHaveCount(4);
  await page.locator('.sty-log-item summary').first().click();
  await expect(page.locator('.sty-log-item').first()).toContainText('Ông Tư');
  expect(errors).toEqual([]);
});

test('Nhật ký: bước "chụp loài trong danh sách" đánh dấu loài đã chụp', async ({ page }) => {
  const errors = watchErrors(page);
  // chương 2, bước 1 (cá ngựa đen ở Bắc Bộ – vùng còn khóa với bộ lưu mới → nút mở bản đồ + lý do khóa)
  await seed(page, save({ story: { chapters: { [CH1]: { ...progress(6, 0, [], true), claimed: true }, [CH2]: progress(0, 0) }, active: CH2 } }));
  await openTitle(page);
  await storyButton(page).click();
  await page.locator(`[data-open="${CH2}"]`).click();
  await expect(page.locator('.sty-hero')).toContainText('Đồng cỏ dưới nước');
  await expect(page.locator('.sty-sp[data-species="ca_ngua_den"]')).toContainText('📷');
  await expect(page.locator('.sty-lock')).toContainText('chưa mở');
  await expect(page.getByTestId('story-dive')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '🗺️ Mở bản đồ' })).toBeVisible();
  // danh hiệu chương 1 hiện trên danh sách
  await page.locator('.topbar .btn.icon').click();
  await expect(page.locator('.sty-titles')).toContainText('Thám tử rạn san hô');
  expect(errors).toEqual([]);
});

test('Nhật ký: nhận thưởng chương (một lần), mở chương 2', async ({ page }) => {
  test.slow(); // mở game hai lần (tải lại trang)
  const errors = watchErrors(page);
  await seed(page, save({ story: { chapters: { [CH1]: progress(6, 0, [], true) }, active: CH1 } }));
  await openTitle(page);
  await storyButton(page).click();

  const ch1 = page.locator(`.sty-chapter[data-chapter="${CH1}"]`);
  await expect(ch1).toHaveAttribute('data-status', 'done');
  await expect(page.locator(`.sty-chapter[data-chapter="${CH2}"]`)).toHaveAttribute('data-status', 'available');
  await ch1.locator(`[data-open="${CH1}"]`).click();

  const reward = page.getByTestId('story-reward');
  await expect(reward).toContainText('Hoàn thành chương');
  await expect(reward).toContainText('+60 Điểm Xanh');
  await expect(reward).toContainText('Thám tử rạn san hô');
  await expect(page.locator('.sty-steps .sty-step.done')).toHaveCount(6);
  await expectBigButtons(page, '.sty-screen');
  await page.getByTestId('story-claim').click();
  await expectToast(page, 'Nhận 60 Điểm Xanh');
  await expect(page.getByTestId('story-claim')).toHaveCount(0);
  await expect(reward).toContainText('Đã nhận thưởng');
  await expect(page.locator('.topbar .sty-green')).toContainText('70');
  const s = await stored(page);
  expect(s.green).toBe(70);
  expect(s.greenTotal).toBe(70);
  expect(s.story.chapters[CH1].claimed).toBe(true);

  // sang chương 2
  await reward.locator(`[data-open="${CH2}"]`).click();
  await expect(page.locator('.sty-hero')).toContainText('Đồng cỏ dưới nước');
  await expect(page.getByTestId('story-progress')).toHaveText('0/1');
  expect((await stored(page)).story.active).toBe(CH2);

  // tải lại trang: thưởng không nhận lại được
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 60_000 });
  await storyButton(page).click();
  await expect(page.locator(`.sty-chapter[data-chapter="${CH1}"]`)).toHaveAttribute('data-status', 'claimed');
  expect((await stored(page)).green).toBe(70);
  expect(errors).toEqual([]);
});

test('Sự kiện: dải hiện trong Tuần lễ Biển và Hải đảo (giả ngày 3/6/2027), thẻ sự kiện có nhiệm vụ; không chặn menu', async ({ page }) => {
  test.slow(); // ?test=1: bộ lưu kiểm thử + tạo ảnh mẫu cho mọi loài
  const errors = watchErrors(page);
  await openTitle(page, '?test=1&today=20270603');
  const banner = page.getByTestId('event-banner');
  await expect(banner).toBeVisible();
  await expect(banner.locator('button')).toHaveCount(1);
  await expect(banner).toContainText('Tuần lễ Biển và Hải đảo Việt Nam');
  await expect(banner).toContainText('0/10');
  // không chồng lên menu
  const menu = await page.locator('.title-wrap .menu').boundingBox();
  const bb = await banner.boundingBox();
  expect(menu && bb && bb.y >= menu.y + menu.height - 1).toBe(true);
  await expectBigButtons(page, '[data-testid="event-banner"]');
  await expectToast(page, 'Sự kiện đang diễn ra: 🏝️ Tuần lễ Biển và Hải đảo Việt Nam');

  await banner.locator('[data-event="tuan_le_bien_dao"]').click();
  const card = page.locator('.sty-event[data-event="tuan_le_bien_dao"]');
  await expect(card).toContainText('Từ ngày 1 đến ngày 8 tháng 6');
  await expect(card).toContainText('1 tháng 6 – 8 tháng 6');
  await expect(page.getByTestId('event-progress')).toHaveText('0/10');
  await expect(card).toContainText('+30 Điểm Xanh');
  await expect(card.locator('.sty-unverified')).toBeVisible();
  await expectBigButtons(page, '.sty-screen');
  await page.locator('.topbar .btn.icon').click();
  await expect(page.getByTestId('event-banner')).toBeVisible();

  // Nhật ký cũng liệt kê sự kiện đang diễn ra + sắp tới
  await storyButton(page).click();
  await expect(page.locator('.sty-events [data-event="tuan_le_bien_dao"]')).toBeVisible();
  await expect(page.locator('.sty-ev-soon')).toContainText('Ngày Đại dương Thế giới');
  expect(errors).toEqual([]);
});

test('Sự kiện: 8/6 cả hai sự kiện cùng hiện; nhiệm vụ đã xong thì nhận thưởng được', async ({ page }) => {
  test.slow(); // ?test=1: bộ lưu kiểm thử + tạo ảnh mẫu cho mọi loài
  const errors = watchErrors(page);
  await page.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, v);
    },
    [KEY + '_test', JSON.stringify(save({ green: 5, greenTotal: 5, events: { seen: {}, progress: { 'tuan_le_bien_dao:2027': 10 }, counted: {}, claimed: {} } }))] as const,
  );
  await openTitle(page, '?test=1&today=20270608');
  const banner = page.getByTestId('event-banner');
  await expect(banner.locator('button')).toHaveCount(2);
  await expect(banner).toContainText('Ngày Đại dương Thế giới');
  await banner.locator('[data-event="tuan_le_bien_dao"]').click();
  await page.getByTestId('event-claim').click();
  await expectToast(page, '+30 Điểm Xanh');
  await expect(page.locator('.sty-event')).toContainText('Đã nhận thưởng đợt này');
  await expectToast(page, 'Ngày Đại dương Thế giới');
  const s = await stored(page, KEY + '_test');
  expect(Object.keys(s.events.seen).sort()).toEqual(['ngay_dai_duong:2027', 'tuan_le_bien_dao:2027']);
  expect(s.events.claimed['tuan_le_bien_dao:2027']).toBeGreaterThan(0);
  expect(s.green).toBe(35);
  expect(errors).toEqual([]);
});

test('Sự kiện: ngày thường không có dải sự kiện', async ({ page }) => {
  test.slow(); // ?test=1: bộ lưu kiểm thử + tạo ảnh mẫu cho mọi loài
  const errors = watchErrors(page);
  await openTitle(page, '?test=1&today=20270115');
  await expect(page.locator('.menu .btn.primary')).toBeVisible();
  await expect(page.getByTestId('event-banner')).toHaveCount(0);
  await storyButton(page).click();
  await expect(page.locator('.sty-events')).toContainText('Hôm nay không có sự kiện nào');
  await expect(page.locator('.sty-ev-soon')).toContainText('Tuần lễ Biển và Hải đảo Việt Nam');
  expect(errors).toEqual([]);
});

test('Nhật ký bằng tiếng Anh (?lang=en): nội dung chương đọc bản "en"', async ({ page }) => {
  const errors = watchErrors(page);
  await openTitle(page, '?lang=en');
  await storyButton(page).click();
  await expect(page.getByRole('heading', { name: '📜 Expedition Log' })).toBeVisible();
  const ch1 = page.locator(`.sty-chapter[data-chapter="${CH1}"]`);
  await expect(ch1).toContainText('The White Patches on the Reef');
  await expect(ch1).toContainText('Dr. Lam');
  await ch1.locator(`[data-open="${CH1}"]`).click();
  await expect(page.locator('.sty-current .sty-task')).toContainText('Photograph 3 different reef species');
  expect(errors).toEqual([]);
});
