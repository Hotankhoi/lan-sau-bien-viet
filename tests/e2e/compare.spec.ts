import { expect, test, type Page } from '@playwright/test';
import credits from '../../src/themes/bien-viet/image-credits.json' with { type: 'json' };
import species from '../../src/themes/bien-viet/species.json' with { type: 'json' };

/**
 * Màn "So sánh: Trong game – Ngoài đời" (mục 5.9): hai khung cùng cỡ, đủ nhãn, dòng ghi nguồn ảnh mở tab mới an toàn,
 * ảnh thật chỉ tải khi mở màn, không tràn/cuộn ngang ở 1366×768 và 390×844, loài chưa có ảnh thật hiện "đang cập nhật".
 */
const PHOTO =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="210"><rect width="300" height="210" fill="#1b6f8a"/><circle cx="150" cy="105" r="60" fill="#ffd166"/></svg>');
const NO_REAL = 'Chưa có ảnh thật – đang cập nhật';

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

async function openCompareFor(page: Page, id: string) {
  await page.locator(`.scard[data-species="${id}"]`).click();
  const q = page.locator(`.qcard[data-species="${id}"]`);
  await expect(q).toBeVisible();
  await q.locator('.qc-compare').click();
  const cmp = page.locator('.cmp.compare');
  await expect(cmp).toBeVisible();
  return { q, cmp };
}

/** Không cuộn ngang: trang, khung panel; mọi khung nằm trong màn hình. */
async function expectNoOverflow(page: Page) {
  const r = await page.evaluate(() => {
    const panel = document.querySelector('.cmp.compare .cmp-panel') as HTMLElement;
    const frames = [...document.querySelectorAll('.cmp.compare .cmp-frame')].map((f) => f.getBoundingClientRect());
    return {
      doc: document.documentElement.scrollWidth,
      iw: window.innerWidth,
      panelSw: panel.scrollWidth,
      panelCw: panel.clientWidth,
      frames: frames.map((b) => ({ left: b.left, right: b.right })),
    };
  });
  expect(r.doc, 'trang không cuộn ngang').toBeLessThanOrEqual(r.iw);
  expect(r.panelSw, 'panel không tràn ngang').toBeLessThanOrEqual(r.panelCw + 1);
  for (const f of r.frames) {
    expect(f.left).toBeGreaterThanOrEqual(-1);
    expect(f.right).toBeLessThanOrEqual(r.iw + 1);
  }
}

test('so sánh loài có ảnh thật: hai khung cùng cỡ, đủ nhãn, dòng ghi nguồn đúng, ảnh chỉ tải khi mở', async ({ page }, info) => {
  const credit = credits.find((c) => c.speciesId === 'ca_ngua_den')!;
  const sp = species.find((s) => s.id === 'ca_ngua_den')!;
  const realReq: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/' + credit.file)) realReq.push(r.url());
  });
  const errors = await openJournal(page);
  await page.locator('.scard[data-species="ca_ngua_den"]').click();
  await expect(page.locator('.qcard[data-species="ca_ngua_den"]')).toBeVisible();
  expect(realReq, 'chưa mở màn so sánh thì chưa tải ảnh thật').toEqual([]);

  const imgResp = page.waitForResponse((r) => r.url().endsWith('/' + credit.file));
  await page.locator('.qcard .qc-compare').click();
  const cmp = page.locator('.cmp.compare');
  await expect(cmp).toBeVisible();
  expect((await imgResp).status()).toBe(200);

  const game = cmp.locator('.cmp-frame.game');
  const real = cmp.locator('.cmp-frame.real');
  await expect(game.locator('.cmp-label')).toContainText('Trong game');
  await expect(real.locator('.cmp-label')).toContainText('Ngoài đời');
  // khung "Trong game" dùng ảnh người chơi đã chụp + số sao
  await expect(game.locator('.cmp-media img')).toHaveAttribute('src', /^data:image\/svg\+xml/);
  await expect(game.locator('.stars span:not(.off)')).toHaveCount(2);
  // khung "Ngoài đời": ảnh thật tải xong
  const realImg = real.locator('.cmp-media img');
  await expect(realImg).toHaveAttribute('src', new RegExp(`/lan-sau-bien-viet/${credit.file.replace('.', '\\.')}$`));
  await expect.poll(() => realImg.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  await expect(real.locator('.cmp-none')).toHaveCount(0);

  // tên, tên khoa học, điều thú vị lấy từ species.json
  await expect(cmp.locator('.cmp-name')).toHaveText(sp.nameVi);
  await expect(cmp.locator('.cmp-sci')).toHaveText(sp.nameSci);
  await expect(cmp.locator('.cmp-fact')).toContainText(sp.funFact);

  // dòng ghi nguồn "Ảnh: <tác giả> · <giấy phép>" → trang nguồn, tab mới, an toàn
  const link = cmp.locator('a.cmp-credit');
  await expect(link).toHaveText(`Ảnh: ${credit.author} · ${credit.license}`);
  await expect(link).toHaveAttribute('href', credit.sourceUrl);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');

  // hai khung cùng kích thước; ngang: cạnh nhau, dọc: chồng lên nhau
  const [a, b] = await Promise.all([game.locator('.cmp-media').boundingBox(), real.locator('.cmp-media').boundingBox()]);
  expect(a && b).toBeTruthy();
  expect(Math.abs(a!.width - b!.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(a!.height - b!.height)).toBeLessThanOrEqual(1);
  if (info.project.name === 'mobile') expect(b!.y).toBeGreaterThanOrEqual(a!.y + a!.height - 1);
  else expect(Math.abs(a!.y - b!.y)).toBeLessThanOrEqual(1);
  await expectNoOverflow(page);
  // nút đóng nằm trong màn hình (không phải cuộn mới thấy ở 390×844)
  const done = await cmp.locator('.cmp-done').boundingBox();
  const vp = page.viewportSize()!;
  expect(done!.y + done!.height).toBeLessThanOrEqual(vp.height + 1);

  // Esc đóng màn so sánh, quay lại thẻ nhanh
  await page.keyboard.press('Escape');
  await expect(cmp).toHaveCount(0);
  await expect(page.locator('.qcard[data-species="ca_ngua_den"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('loài chưa có ảnh thật: khung "Ngoài đời" hiện "Chưa có ảnh thật – đang cập nhật"', async ({ page }) => {
  expect(credits.find((c) => c.speciesId === 'bach_tuoc_dom_xanh')).toBeUndefined();
  const errors = await openJournal(page);
  const { cmp } = await openCompareFor(page, 'bach_tuoc_dom_xanh');
  const real = cmp.locator('.cmp-frame.real');
  await expect(real.locator('.cmp-label')).toContainText('Ngoài đời');
  await expect(cmp.locator('.cmp-frame.game .cmp-label')).toContainText('Trong game');
  await expect(real.locator('.cmp-none')).toHaveText(NO_REAL);
  await expect(real.locator('img')).toHaveCount(0);
  await expect(cmp.locator('.cmp-credit.none')).toHaveText(NO_REAL);
  await expect(cmp.locator('a.cmp-credit')).toHaveCount(0);
  // chưa chụp ảnh → hình vẽ trong game
  await expect(cmp.locator('.cmp-frame.game .cmp-media img.art')).toBeVisible();
  const [a, b] = await Promise.all([cmp.locator('.cmp-frame.game .cmp-media').boundingBox(), real.locator('.cmp-media').boundingBox()]);
  expect(Math.abs(a!.width - b!.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(a!.height - b!.height)).toBeLessThanOrEqual(1);
  await expectNoOverflow(page);
  await cmp.locator('.cmp-done').click();
  await expect(cmp).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('ảnh thật lỗi tải → chữ "đang cập nhật" thay vì ảnh vỡ', async ({ page }) => {
  await page.route('**/species/ca_ngua_den.webp', (r) => r.abort());
  await openJournal(page);
  const { cmp } = await openCompareFor(page, 'ca_ngua_den');
  const real = cmp.locator('.cmp-frame.real');
  await expect(real.locator('.cmp-none')).toHaveText(NO_REAL);
  await expect(real.locator('img')).toHaveCount(0);
  await expectNoOverflow(page);
});

test('"Xem nguồn tất cả ảnh": mỗi ảnh một dòng đủ tác giả, giấy phép, nguồn; Esc đóng từng lớp', async ({ page }) => {
  const errors = await openJournal(page);
  const { cmp } = await openCompareFor(page, 'ca_ngua_den');
  await cmp.locator('.cmp-all').click();
  const list = page.locator('.cmp.credits');
  await expect(list).toBeVisible();
  await expect(list.locator('.ic-row')).toHaveCount(credits.length);
  const row = list.locator('.ic-row[data-species="ca_ngua_den"]');
  const c = credits.find((x) => x.speciesId === 'ca_ngua_den')!;
  await expect(row).toContainText(c.author);
  await expect(row).toContainText('Đã thu nhỏ và chuyển sang WebP');
  await expect(row.locator(`a[href="${c.licenseUrl}"]`)).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(row.locator(`a[href="${c.sourceUrl}"]`)).toHaveAttribute('target', '_blank');
  const missing = species.length - credits.length;
  await expect(list.locator('.ic-count')).toContainText(String(missing));
  const r = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(r.doc).toBeLessThanOrEqual(r.iw);
  await page.keyboard.press('Escape');
  await expect(list).toHaveCount(0);
  await expect(cmp).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(cmp).toHaveCount(0);
  expect(errors).toEqual([]);
});
