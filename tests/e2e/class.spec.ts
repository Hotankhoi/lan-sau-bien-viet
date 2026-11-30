import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * Lớp và tin cậy (luồng I, mục 6.3 / 6.4): vào lớp bằng mã + biệt danh → lặn nhặt rác → thanh tiến độ cả lớp tăng → cổ vũ ở mốc;
 * bảng xếp hạng giữa các lớp; bài về nhà; thẻ ảnh PNG + link thách đấu; màn thách đấu; chứng nhận.
 * Máy chủ giả: ?test=1&backend=fake (dữ liệu "máy chủ" chung trong localStorage – test ghi sẵn lớp vào đó).
 */

test.beforeEach(async ({ context }) => {
  // máy chạy nhiều trình duyệt cùng lúc (các luồng song song) có thể rất chậm → gấp 3 thời gian chờ
  test.slow();
  // phông Google (bên thứ ba) không cần cho test
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

const SAVE_KEY = 'lan-sau-save-v1_test';
const DB_KEY = 'lan-sau-fake-backend-v1';
const CODE = 'K7M2QX';
const CLASS_A = 'classAAAAAAAAAAAAAAAAAAAA';
const CLASS_B = 'classBBBBBBBBBBBBBBBBBBBB';
const Q = '?test=1&backend=fake';

const PHOTO =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="210"><rect width="300" height="210" fill="#1b6f8a"/><circle cx="150" cy="105" r="60" fill="#ffd166"/></svg>');

/** Bộ lưu nhỏ: 3 loài, có ảnh tự chụp cá ngựa đen (2★). */
function smallSave() {
  const now = Date.now();
  return {
    version: 2,
    tutorialDone: true,
    onboardingDone: true,
    settings: { compareAutoShow: false },
    species: {
      ca_ngua_den: { count: 4, bestStars: 2, firstSeen: now, photo: PHOTO },
      rua_xanh: { count: 1, bestStars: 3, firstSeen: now },
      bach_tuoc_dom_xanh: { count: 1, bestStars: 1, firstSeen: now },
    },
  };
}

/** "Máy chủ" giả: lớp 6A1 (mục tiêu 4 món rác, hiện trên bảng xếp hạng) + lớp 7B2 + 2 bài của lớp 6A1. */
function fakeDb() {
  const now = Date.now();
  const cls = (name: string, joinCode: string, greenPointsTotal: number) => ({
    ownerUid: 'teacher-uid-0000000001',
    joinCode,
    name,
    createdAt: now,
    greenPointsTotal,
    trashTotal: 0,
    goal: { kind: 'trash', target: 4 },
    public: true,
    cheers: {},
  });
  return {
    classes: { [CLASS_A]: cls('Lớp 6A1', CODE, 0), [CLASS_B]: cls('Lớp 7B2', 'P3R8TW', 500) },
    joinCodes: { [CODE]: { classId: CLASS_A }, P3R8TW: { classId: CLASS_B } },
    students: {},
    results: {},
    quizzes: {
      [CLASS_A]: {
        quiz_lop_1: { title: 'Ôn tập rạn san hô', questionIds: [], customQuestions: [], settings: { minutes: 0, homework: false }, createdAt: now - 1000 },
        bai_ve_nha_1: { title: 'Bài về nhà miền Trung', questionIds: ['q_look_sa_sung', 'q_eco_sa_sung'], customQuestions: [], settings: { minutes: 0, homework: true, region: 'mien_trung', tier: 1 }, createdAt: now },
      },
    },
    publicClasses: { [CLASS_A]: { name: 'Lớp 6A1', greenPointsTotal: 0 }, [CLASS_B]: { name: 'Lớp 7B2', greenPointsTotal: 500 } },
  };
}

/** Ghi bộ lưu + máy chủ giả MỘT lần cho thẻ này (tải lại trang không ghi đè). */
async function seed(page: Page, opts: { save?: object | null; db?: object | null }) {
  await page.addInitScript(
    ({ save, db, saveKey, dbKey }) => {
      if (sessionStorage.getItem('e2e-seeded')) return;
      sessionStorage.setItem('e2e-seeded', '1');
      if (save) localStorage.setItem(saveKey, JSON.stringify(save));
      if (db) localStorage.setItem(dbKey, JSON.stringify(db));
    },
    { save: opts.save ?? null, db: opts.db ?? null, saveKey: SAVE_KEY, dbKey: DB_KEY },
  );
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}

const open = (page: Page, url: string) => page.goto(url, { waitUntil: 'domcontentloaded' });

async function readDb(page: Page) {
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), DB_KEY);
}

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

async function diveParams(page: Page) {
  return page.evaluate(() => (window as unknown as { __game: { scene: { getScene(k: string): { params: { region: string; tier: number } } } } }).__game.scene.getScene('Dive').params);
}

/** Dịch thợ lặn tới từng món rác cho đến khi nhặt đủ n món. */
async function pickTrash(page: Page, n: number) {
  await page.waitForFunction(
    (n) => {
      type Tr = { x: number; y: number; taken: boolean };
      const s = (window as unknown as { __game: { scene: { getScene(k: string): { trash: Tr[]; dx: number; dy: number } } } }).__game.scene.getScene('Dive');
      if (s.trash.filter((t) => t.taken).length >= n) return true;
      const tr = s.trash.find((t) => !t.taken);
      if (tr) {
        s.dx = tr.x;
        s.dy = tr.y;
      }
      return false;
    },
    n,
    { timeout: 60_000, polling: 150 },
  );
}

async function surfaceNow(page: Page) {
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Nổi lên ngay/ }).click();
}

async function openHubFromTitle(page: Page) {
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU', { timeout: 60_000 });
  await page.locator('.menu .btn', { hasText: 'Lớp của em' }).click();
  await expect(page.locator('.cls-hub')).toBeVisible();
}

test('link ?join= → mã điền sẵn, URL sạch, nhắc không dùng tên thật → vào lớp → lặn nhặt rác → thanh tiến độ tăng → cổ vũ ở mốc; bảng xếp hạng giữa các lớp', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, { save: smallSave(), db: fakeDb() });
  await open(page, `./${Q}&join=${CODE.toLowerCase()}`);
  const hub = page.locator('.cls-hub');
  await expect(hub.locator('.cls-code')).toHaveValue(CODE, { timeout: 60_000 });
  // hàm tự xóa tham số của mình, giữ test=1 & backend=fake
  await expect.poll(() => new URL(page.url()).search).toBe(Q);
  await expect(hub.locator('.cls-nick-warn')).toContainText('Không dùng họ tên thật');
  // biệt danh quá ngắn → báo lỗi, không vào lớp
  await hub.locator('.cls-nick').fill('a');
  await hub.locator('.cls-join').click();
  await expect(hub.locator('.cls-error')).toContainText('ít nhất 2 ký tự');
  await hub.locator('.cls-nick').fill('So 7 Ca heo');
  await hub.locator('.cls-join').click();
  await expect(hub.locator('.cls-name')).toHaveText('Lớp 6A1', { timeout: 30_000 });
  await expect(hub.locator('.cls-nickname')).toContainText('So 7 Ca heo');
  await expect(hub.locator('.cls-goal-text')).toContainText('4 món rác');
  await expect(hub.locator('.cls-goal-num')).toHaveText('0/4 · 0%');
  // chưa đạt mốc → chưa cổ vũ được; không có ô nhập chữ tự do trong lớp
  await expect(hub.locator('.cls-cheers.locked')).toBeVisible();
  await expect(hub.locator('.cls-main input, .cls-main textarea')).toHaveCount(0);
  // bảng xếp hạng: chỉ tên lớp + Điểm Xanh, đánh dấu lớp em
  const rows = hub.locator('.cls-board-row');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('Lớp 7B2');
  await expect(rows.nth(0)).toContainText('500 Điểm Xanh');
  await expect(hub.locator('.cls-board-row.mine')).toContainText('Lớp 6A1');
  await expect(hub.locator('.cls-board-row.mine .cls-mine-tag')).toHaveText('(lớp em)');
  // bài của lớp
  await expect(hub.locator('.cls-quiz')).toHaveCount(2);
  await expect(hub.locator('.cls-quiz[data-quiz="bai_ve_nha_1"]')).toContainText('lặn 10 phút');

  let db = await readDb(page);
  const uid = Object.keys(db.students[CLASS_A])[0];
  expect(db.students[CLASS_A][uid]).toMatchObject({ nickname: 'So 7 Ca heo', greenPoints: 0, trash: 0 });

  // lặn (bảng công cụ kiểm thử) → nhặt 2 món rác → nổi lên → đồng bộ im lặng
  await page.locator('.topbar .btn').first().click();
  await expect(page.locator('.title-wrap')).toBeVisible();
  await page.locator('.tb-tools').click();
  await page.locator('[data-jump="mien_trung:1"]').click();
  await waitDiveReady(page);
  await pickTrash(page, 2);
  await surfaceNow(page);
  await expect(page.locator('.summary')).toBeVisible({ timeout: 30_000 });
  await expect.poll(async () => (await readDb(page)).classes[CLASS_A].trashTotal, { timeout: 30_000 }).toBeGreaterThanOrEqual(2);
  db = await readDb(page);
  const trash = db.classes[CLASS_A].trashTotal as number;
  expect(db.students[CLASS_A][uid].trash).toBe(trash);
  expect(db.students[CLASS_A][uid].greenPoints).toBeGreaterThan(0);
  expect(db.publicClasses[CLASS_A].greenPointsTotal).toBe(db.classes[CLASS_A].greenPointsTotal);

  // mở lại "Lớp của em": thanh tiến độ tăng, đạt mốc → 8 biểu tượng cổ vũ
  await open(page, `./${Q}`);
  await openHubFromTitle(page);
  const pct = Math.min(100, Math.round((trash / 4) * 100));
  await expect(hub.locator('.cls-goal-num')).toHaveText(`${trash}/4 · ${pct}%`);
  const width = await hub.locator('.cls-goal-bar .bar i').evaluate((el) => (el as HTMLElement).style.width);
  expect(width).toBe(`${pct}%`);
  const cheers = hub.locator('.cls-cheer');
  await expect(cheers).toHaveCount(8);
  await expect(hub.locator('.cls-cheer[data-cheer="turtle"] .cls-cheer-n')).toHaveText('0');
  await hub.locator('.cls-cheer[data-cheer="turtle"]').click();
  await expect(hub.locator('.cls-cheer[data-cheer="turtle"] .cls-cheer-n')).toHaveText('1');
  // mỗi mốc chỉ cổ vũ một lần trên máy này
  await expect(hub.locator('.cls-cheer[data-cheer="clap"]')).toBeDisabled();
  await expect(hub.locator('.cls-cheer-note')).toContainText('Em đã cổ vũ');
  expect((await readDb(page)).classes[CLASS_A].cheers).toEqual({ turtle: 1 });
  // bảng xếp hạng cập nhật điểm lớp em
  await expect(hub.locator('.cls-board-row.mine .cls-board-pts')).toContainText(String(db.classes[CLASS_A].greenPointsTotal));
  expect(errors).toEqual([]);
});

test('bài về nhà 10 phút: link → vào lớp → giới thiệu → lặn có đồng hồ đúng vùng/tầng → nổi lên → làm bài ngay → về "Lớp của em"', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, { save: smallSave(), db: fakeDb() });
  await open(page, `./${Q}&mode=homework&join=${CODE}&quiz=bai_ve_nha_1`);
  // chưa vào lớp → mời vào lớp trước (mã điền sẵn)
  const hub = page.locator('.cls-hub');
  await expect(hub.locator('.cls-code')).toHaveValue(CODE, { timeout: 60_000 });
  await expect.poll(() => new URL(page.url()).search).toBe(Q);
  await hub.locator('.cls-nick').fill('So 12 Rua bien');
  await hub.locator('.cls-join').click();

  const intro = page.locator('.cls-hw-intro');
  await expect(intro).toBeVisible({ timeout: 30_000 });
  await expect(intro).toContainText('Bài về nhà miền Trung');
  await expect(intro).toContainText('10 phút');
  await intro.locator('.cls-hw-start').click();
  await expect(page.locator('.hud')).toBeVisible({ timeout: 60_000 });
  const timer = page.locator('.cls-hw-timer');
  await expect(timer).toBeVisible();
  await expect(timer).toContainText(/(10:00|9:5\d|09:5\d)/);
  await waitDiveReady(page);
  expect(await diveParams(page)).toMatchObject({ region: 'mien_trung', tier: 1 });

  await surfaceNow(page);
  const mid = page.locator('.cls-hw-mid');
  await expect(mid).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('button', { name: /Bản đồ|Nâng cấp|Cửa hàng/ })).toHaveCount(0);
  await mid.locator('.cls-hw-quiz-now').click();
  const fin = page.locator('.cls-hw-final');
  await expect(fin).toBeVisible();
  await expect(fin.locator('.cls-hw-newn')).toHaveText('0');
  await fin.locator('.cls-hw-quiz').click();
  // playQuiz (luồng H): 2 câu → nộp → kết quả lưu "máy chủ" với kind 'homework' + số loài mới → Xong → về "Lớp của em"
  await expect(page.locator('[data-screen="quiz-play"]')).toBeVisible();
  await expect(page.locator('.tq-dot')).toHaveCount(2);
  await page.locator('[data-opt="0"]').click();
  await page.locator('[data-act="next"]').click();
  await page.locator('[data-opt="1"]').click();
  await page.locator('[data-act="submit"]').click();
  await page.locator('.tq-modal [data-act="confirm"]').click();
  await expect(page.locator('[data-role="score"]')).toBeVisible({ timeout: 30_000 });
  const results = Object.values((await readDb(page)).results[CLASS_A] ?? {}) as Array<Record<string, unknown>>;
  expect(results).toHaveLength(1);
  expect(results[0]).toMatchObject({ nickname: 'So 12 Rua bien', quizId: 'bai_ve_nha_1', kind: 'homework', newSpecies: 0, total: 2 });
  await page.locator('[data-act="done"]').click();
  await expect(page.locator('.cls-hub .cls-name')).toHaveText('Lớp 6A1', { timeout: 30_000 });
  expect(errors).toEqual([]);
});

test('thẻ nhanh Sổ tay: tải thẻ ảnh PNG (không biệt danh) + "Thách bạn" chép link chỉ có loài + số sao', async ({ page, context }) => {
  const errors = watchErrors(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await seed(page, { save: smallSave(), db: fakeDb() });
  await open(page, `./${Q}`);
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU', { timeout: 60_000 });
  await page.locator('.menu .btn', { hasText: 'Sổ tay' }).click();
  await page.locator('.scard[data-species="ca_ngua_den"]').click();
  const q = page.locator('.qcard[data-species="ca_ngua_den"]');
  await expect(q).toBeVisible();
  await expect(q.locator('.cls-card-btn')).toBeVisible();
  // hai nút nhỏ không làm thẻ nhanh phải cuộn
  const m = await q.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, bottom: el.getBoundingClientRect().bottom, ih: window.innerHeight }));
  expect(m.sh, 'thẻ nhanh không cần cuộn').toBeLessThanOrEqual(m.ch + 1);
  expect(m.bottom).toBeLessThanOrEqual(m.ih + 1);

  const [dl] = await Promise.all([page.waitForEvent('download'), q.locator('.cls-card-btn').click()]);
  expect(dl.suggestedFilename()).toBe('lan-sau-ca_ngua_den.png');
  const file = await dl.path();
  const buf = readFileSync(file);
  expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(buf.readUInt32BE(16)).toBe(1080);
  expect(buf.readUInt32BE(20)).toBe(1350);

  await q.locator('.cls-dare-btn').click();
  const box = page.locator('.cls-copy-modal .cls-copy-input');
  let link = '';
  if (await box.isVisible().catch(() => false)) link = await box.inputValue();
  else {
    await expect(page.locator('.toasts')).toContainText('Đã chép link thách đấu');
    link = await page.evaluate(() => navigator.clipboard.readText());
  }
  const u = new URL(link);
  expect(u.pathname).toBe('/lan-sau-bien-viet/');
  expect([...u.searchParams.keys()].sort()).toEqual(['challenge', 'stars']);
  expect(u.searchParams.get('challenge')).toBe('ca_ngua_den');
  expect(u.searchParams.get('stars')).toBe('2');
  expect(link).not.toContain('So');
  expect(errors).toEqual([]);
});

test('link thách đấu: loài chưa ghi nhận chỉ có manh mối (không tên/ảnh) → nhận thách đấu lặn đúng nơi; loài ở vùng khóa → không nhận được; link sai → màn chính', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, { save: smallSave(), db: null });
  await open(page, `./${Q}&challenge=ca_mao_tien&stars=3`);
  const ch = page.locator('.cls-challenge');
  await expect(ch).toBeVisible({ timeout: 60_000 });
  await expect.poll(() => new URL(page.url()).search).toBe(Q);
  await expect(ch.locator('.cls-ch-unknown')).toBeVisible();
  await expect(ch.locator('.cls-ch-known')).toHaveCount(0);
  await expect(ch.locator('img')).toHaveCount(0);
  await expect(ch).not.toContainText('Cá mao tiên');
  await expect(ch.locator('.clue-box')).toContainText('Manh mối');
  await expect(ch.locator('.cls-ch-place')).toContainText('Biển miền Trung');
  await expect(ch.locator('.cls-ch-title')).toContainText(/đạt [1-3]★/);
  await ch.locator('.cls-ch-accept').click();
  await expect(page.locator('.hud')).toBeVisible({ timeout: 60_000 });
  await waitDiveReady(page);
  expect(await diveParams(page)).toMatchObject({ region: 'mien_trung', tier: 1 });
  const stored = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lan-sau-challenge-v1') ?? 'null'));
  expect(stored).toMatchObject({ speciesId: 'ca_mao_tien' });

  // vùng chưa mở (miền Nam cần 14 loài) → báo khóa, nút nhận bị tắt
  await open(page, `./${Q}&challenge=ca_dia&stars=2`);
  await expect(ch).toBeVisible({ timeout: 60_000 });
  await expect(ch.locator('.cls-ch-locked')).toBeVisible();
  await expect(ch.locator('.cls-ch-accept')).toBeDisabled();

  // loài không có → thông báo nhẹ, về màn chính
  await open(page, `./${Q}&challenge=khong_co_loai_nay&stars=2`);
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU', { timeout: 60_000 });
  await expect(page.locator('.toasts')).toContainText('Link thách đấu không đúng');
  await expect.poll(() => new URL(page.url()).search).toBe(Q);
  expect(errors).toEqual([]);
});

test('chứng nhận: chưa đủ loài → hiện tiêu chí và tiến độ', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, { save: smallSave(), db: fakeDb() });
  await open(page, `./${Q}`);
  await openHubFromTitle(page);
  await page.locator('.cls-cert-open').click();
  await expect(page.locator('.cls-cert-progress')).toContainText('3/15');
  await expect(page.locator('.cls-cert-png')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('chứng nhận: đủ loài → biệt danh nhập tại chỗ (không gửi lên máy chủ) → tải PNG + trang in', async ({ page }) => {
  const errors = watchErrors(page);
  // không có bộ lưu → chế độ kiểm thử tạo bộ lưu "đã có tất cả"
  await seed(page, { db: fakeDb() });
  await open(page, `./${Q}`);
  await openHubFromTitle(page);
  await page.locator('.cls-cert-open').click();
  const form = page.locator('.cls-cert-form');
  await expect(form).toBeVisible();
  await expect(form.locator('.lb-warn')).toContainText('không gửi lên máy chủ');
  await form.locator('.cls-cert-nick').fill('x');
  await form.locator('.cls-cert-png').click();
  await expect(form.locator('.cls-error')).toContainText('ít nhất 2 ký tự');
  await form.locator('.cls-cert-nick').fill('Ca heo 7');
  await expect(page.locator('.cert-sheet .cert-nick')).toHaveText('Ca heo 7');
  await expect(page.locator('.cert-sheet')).toContainText('Họ tên: ……');
  const dbBefore = JSON.stringify(await readDb(page));
  const [dl] = await Promise.all([page.waitForEvent('download'), form.locator('.cls-cert-png').click()]);
  expect(dl.suggestedFilename()).toMatch(/^lan-sau-chung-nhan-\d{8}\.png$/);
  const buf = readFileSync(await dl.path());
  expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  // biệt danh của chứng nhận không đi đâu cả
  expect(JSON.stringify(await readDb(page))).toBe(dbBefore);
  expect(await page.evaluate((k) => localStorage.getItem(k) ?? '', SAVE_KEY)).not.toContain('Ca heo 7');

  // In: gọi window.print; khi in chỉ còn tờ chứng nhận
  await page.evaluate(() => {
    (window as unknown as { __printed: number }).__printed = 0;
    window.print = () => void ((window as unknown as { __printed: number }).__printed += 1);
  });
  await form.locator('.cls-cert-print').click();
  expect(await page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(1);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.cert-sheet')).toBeVisible();
  await expect(page.locator('.cls-cert-form')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  expect(errors).toEqual([]);
});

test('chưa có máy chủ lớp học (?test=1 không backend=fake) → báo chưa kết nối, chứng nhận vẫn mở được', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, { save: smallSave() });
  await open(page, './?test=1');
  await openHubFromTitle(page);
  await expect(page.locator('.cls-offline')).toBeVisible();
  await expect(page.locator('.cls-code')).toHaveCount(0);
  await page.locator('.cls-cert-open').click();
  await expect(page.locator('.cls-cert-progress')).toBeVisible();
  expect(errors).toEqual([]);
});
