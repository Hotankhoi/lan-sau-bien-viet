import { expect, test, type Page } from '@playwright/test';
import species from '../../src/themes/bien-viet/species.json' with { type: 'json' };

/**
 * Sổ tay 3 lớp (mục 5.4): tổng sao x/138, sao trên thẻ, tab "Chưa tìm thấy" (manh mối không lộ tên/ảnh),
 * thẻ nhanh không cần cuộn, "Đọc thêm" có mục Nguồn, Esc đóng lần lượt, trường chưa xác minh hiện "Đang cập nhật".
 * Bộ lưu riêng của mỗi test (context Playwright mới) – không đụng tiến trình thật.
 */
const PHOTO =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="210"><rect width="300" height="210" fill="#1b6f8a"/><circle cx="150" cy="105" r="60" fill="#ffd166"/></svg>');

// Bản build production + Phaser khởi động chậm khi máy bận (nhiều nhánh chạy e2e cùng lúc) → nới thời gian mỗi test.
test.describe.configure({ timeout: 240_000 });

async function openJournal(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((photo) => {
    const now = Date.now();
    const save = {
      version: 2,
      tutorialDone: true,
      onboardingDone: true,
      settings: { compareAutoShow: true },
      species: {
        ca_ngua_den: { count: 4, bestStars: 2, firstSeen: now, photo },
        rua_xanh: { count: 1, bestStars: 3, firstSeen: now },
        bach_tuoc_dom_xanh: { count: 1, bestStars: 1, firstSeen: now },
      },
    };
    window.localStorage.setItem('lan-sau-save-v1', JSON.stringify(save));
  }, PHOTO);
  await page.goto('./');
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU', { timeout: 60_000 });
  await page.locator('.menu .btn', { hasText: 'Sổ tay' }).click();
  await expect(page.locator('.journal-screen')).toBeVisible();
  return errors;
}

async function noHorizontalOverflow(page: Page, selector: string) {
  const r = await page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const b = el.getBoundingClientRect();
      return { sw: el.scrollWidth, cw: el.clientWidth, left: b.left, right: b.right, iw: window.innerWidth, doc: document.documentElement.scrollWidth };
    });
  expect(r.sw, `${selector} không cuộn ngang`).toBeLessThanOrEqual(r.cw + 1);
  expect(r.left).toBeGreaterThanOrEqual(-1);
  expect(r.right).toBeLessThanOrEqual(r.iw + 1);
  expect(r.doc).toBeLessThanOrEqual(r.iw);
}

test('đầu Sổ tay hiện tổng sao x/138, thẻ lưới hiện số sao cao nhất', async ({ page }) => {
  const errors = await openJournal(page);
  await expect(page.locator('.stars-total')).toHaveText('⭐ 6/138');
  const card = page.locator('.scard[data-species="ca_ngua_den"]');
  await expect(card.locator('.stars span:not(.off)')).toHaveCount(2);
  await expect(card.locator('.stars span')).toHaveCount(3);
  await noHorizontalOverflow(page, '.journal-screen');
  await noHorizontalOverflow(page, '.journal-screen .topbar');
  expect(errors).toEqual([]);
});

test('tab "Chưa tìm thấy": manh mối, không lộ tên/ảnh của loài chưa ghi nhận', async ({ page }) => {
  await openJournal(page);
  await page.locator('.tab[data-tab="missing"]').click();
  const cards = page.locator('.grid .scard');
  await expect(cards).toHaveCount(species.length - 3);
  await expect(page.locator('.missing-banner')).toContainText(`Còn ${species.length - 3} loài chưa tìm thấy`);
  await expect(page.locator('.grid .scard img')).toHaveCount(0);
  await expect(page.locator('.grid .scard .q-bubble').first()).toBeVisible();
  const gridText = await page.locator('.grid').innerText();
  for (const s of species.filter((x) => !['ca_ngua_den', 'rua_xanh', 'bach_tuoc_dom_xanh'].includes(x.id))) expect(gridText).not.toContain(s.nameVi);
  await expect(cards.first()).toContainText('Sống ở:');
  // bấm một loài chưa ghi nhận → thẻ manh mối
  const sa = species.find((s) => s.id === 'sa_sung')!;
  await cards.first().click();
  const clue = page.locator('.qcard.clue-card');
  await expect(clue).toBeVisible();
  await expect(clue).toContainText('Manh mối');
  await expect(clue).toContainText('Sống ở:');
  await expect(clue).not.toContainText(sa.nameVi);
  await expect(clue.locator('img')).toHaveCount(0);
  await noHorizontalOverflow(page, '.qcard');
  await page.keyboard.press('Escape');
  await expect(clue).toHaveCount(0);
  await expect(page.locator('.journal-screen')).toBeVisible();
});

test('thẻ nhanh không cần cuộn; nội dung lấy đúng từ species.json; "Đọc thêm" có Nguồn; Esc đóng lần lượt', async ({ page }) => {
  const errors = await openJournal(page);
  const sp = species.find((s) => s.id === 'ca_ngua_den')!;
  await page.locator('.scard[data-species="ca_ngua_den"]').click();
  const q = page.locator('.qcard[data-species="ca_ngua_den"]');
  await expect(q).toBeVisible();
  await expect(q.locator('h2')).toHaveText(sp.nameVi);
  await expect(q.locator('.qc-fact p')).toHaveText(sp.funFact);
  await expect(q.locator('.qc-img img')).toHaveAttribute('src', /^data:image\/svg\+xml/);
  await expect(q.locator('.qc-stars')).toContainText('2/3 sao');
  await expect(q.locator('.qc-iucn')).toContainText(`IUCN:`);
  await expect(q.locator('.qc-iucn')).toContainText(`(${sp.iucn})`);
  await expect(q.locator('.badge.redbook')).toContainText('Sách Đỏ VN · dự kiến');
  await expect(q.locator('.qc-more')).toBeVisible();
  await expect(q.locator('.qc-compare')).toBeVisible();
  // contact.json chưa có email → nút "Báo lỗi nội dung" ẩn
  await expect(q.locator('.qc-report')).toHaveCount(0);
  const m = await q.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, bottom: el.getBoundingClientRect().bottom, ih: window.innerHeight }));
  expect(m.sh, 'thẻ nhanh không cần cuộn').toBeLessThanOrEqual(m.ch + 1);
  expect(m.bottom).toBeLessThanOrEqual(m.ih + 1);
  await noHorizontalOverflow(page, '.qcard');

  // Đọc thêm
  await q.locator('.qc-more').click();
  const full = page.locator('.detail.full');
  await expect(full).toBeVisible();
  await expect(full.locator('.src-box')).toContainText('Nguồn');
  for (const s of ['IUCN Red List', 'FishBase', 'WoRMS', 'Sách Đỏ Việt Nam']) await expect(full.locator('.src-box')).toContainText(s);
  await expect(full.locator('.src-box')).toContainText('Ngày kiểm chứng: Đang cập nhật');
  await expect(full).toContainText(sp.appearance);
  await expect(full).toContainText(sp.ecoRole);
  await expect(full).toContainText(sp.description);
  await expect(full.locator('.src-box a[href="https://www.iucnredlist.org"]')).toHaveAttribute('rel', 'noopener noreferrer');

  // Esc đóng lần lượt: Đọc thêm → thẻ nhanh → Sổ tay
  await page.keyboard.press('Escape');
  await expect(full).toHaveCount(0);
  await expect(q).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(q).toHaveCount(0);
  await expect(page.locator('.journal-screen')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.journal-screen')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('trường chưa xác minh hiện "Đang cập nhật" (Sách Đỏ của loài chưa tra)', async ({ page }) => {
  await openJournal(page);
  await page.locator('.scard[data-species="bach_tuoc_dom_xanh"]').click();
  const q = page.locator('.qcard[data-species="bach_tuoc_dom_xanh"]');
  await expect(q).toBeVisible();
  await expect(q.locator('.qc-red')).toHaveText('Sách Đỏ VN: Đang cập nhật');
  // chưa chụp ảnh → hình vẽ trong game
  await expect(q.locator('.qc-photo figcaption')).toContainText('Hình vẽ');
  const m = await q.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight }));
  expect(m.sh).toBeLessThanOrEqual(m.ch + 1);
});

test('giữ hành vi cũ: tab vùng, tab Cần bảo vệ, bộ lọc, màn "Biển Đông cần chúng"', async ({ page }) => {
  const errors = await openJournal(page);
  await page.locator('.tab[data-tab="mien_trung"]').click();
  const n = species.filter((s) => s.region === 'mien_trung').length;
  await expect(page.locator('.grid .scard')).toHaveCount(n);
  await page.locator('.tab[data-tab="protect"]').click();
  await expect(page.locator('.protect-banner')).toBeVisible();
  await page.locator('.tab[data-tab="all"]').click();
  await page.locator('.filters select').first().selectOption('3');
  await expect(page.locator('.grid .scard')).toHaveCount(species.filter((s) => s.tier === 3).length);
  await page.locator('.sea-btn').click();
  await expect(page.locator('.seaneeds')).toBeVisible();
  await expect(page.locator('.seaneeds .sn-quote')).toContainText('Mỗi loài là một mắt xích');
  // bấm loài đã gặp trong màn Biển Đông → thẻ nhanh
  await page.locator('.seaneeds .ec-tile[aria-label="Cá ngựa đen"]').click();
  await expect(page.locator('.qcard[data-species="ca_ngua_den"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.locator('.seaneeds')).toHaveCount(0);
  await expect(page.locator('.journal-screen')).toBeVisible();
  expect(errors).toEqual([]);
});
