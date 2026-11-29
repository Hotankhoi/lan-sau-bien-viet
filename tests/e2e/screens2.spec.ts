import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';

/**
 * Ảnh màn hình cho báo cáo giai đoạn 2 → docs/anh-giai-doan-2/<project>-<tên>.jpg
 * Không chạy trong bộ e2e thường: SCREENS=1 PW_PORT=4191 npx playwright test tests/e2e/screens2.spec.ts
 * Máy chủ lớp học GIẢ (?test=1&backend=fake): thẻ giáo viên + thẻ học sinh trong cùng trình duyệt, không mạng.
 */
test.skip(!process.env.SCREENS, 'chỉ chạy khi SCREENS=1');
test.describe.configure({ timeout: 300_000 });

const OUT = 'docs/anh-giai-doan-2';
const Q = '?test=1&backend=fake';

async function prepare(page: Page) {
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
      settings: { compareAutoShow: false },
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
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${test.info().project.name}-${name}.jpg`, type: 'jpeg', quality: 72 });
}

async function loaded(page: Page) {
  await page
    .locator('.loading')
    .waitFor({ state: 'detached', timeout: 90_000 })
    .catch(() => {});
}

test('ảnh màn hình giai đoạn 2', async ({ page, context }) => {
  // ---------- màn tiêu đề (bản thường, không ?test) ----------
  await prepare(page);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU', { timeout: 90_000 });
  await loaded(page);
  await shot(page, '01-tieu-de');

  // ---------- giáo viên: tạo lớp ----------
  await page.goto(`./${Q}&mode=teacher`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-act="sign-in"]').click({ timeout: 90_000 });
  await page.locator('[data-field="class-name"]').fill('7A2 Sinh học');
  await page.locator('[data-field="goal-target"]').fill('200');
  await page.locator('[data-act="save-class"]').click();
  const codeEl = page.locator('[data-role="join-code"]');
  await expect(codeEl).toBeVisible();
  const code = (await codeEl.textContent())!.replace(/\s+/g, '');
  await shot(page, '02-giao-vien-lop');

  // ---------- giáo viên: tạo đề ----------
  await page.locator('[data-tab="quiz"]').click();
  await page.locator('[data-field="quiz-title"]').fill('Ôn tập rạn san hô');
  await page.locator('[data-level="nhan_biet"]').click();
  await page.locator('[data-level="thong_hieu"]').click();
  await page.locator('[data-field="count"]').fill('5');
  await page.locator('[data-field="count"]').blur();
  await page.locator('[data-act="pick"]').click();
  await expect(page.locator('.th-q')).toHaveCount(5);
  await shot(page, '03-tao-de');
  await page.locator('[data-act="save-quiz"]').click();
  const quizRow = page.locator('[data-quiz]');
  await expect(quizRow).toHaveCount(1);
  const quizId = (await quizRow.getAttribute('data-quiz'))!;

  // ---------- học sinh (thẻ thứ hai): vào lớp ----------
  const st = await context.newPage();
  await prepare(st);
  await st.goto(`./${Q}&join=${code}`, { waitUntil: 'domcontentloaded' });
  const hub = st.locator('.cls-hub');
  await expect(hub.locator('.cls-code')).toHaveValue(code, { timeout: 90_000 });
  await loaded(st);
  await hub.locator('.cls-nick').fill('So 07 Ca heo');
  await shot(st, '04-vao-lop');
  await hub.locator('.cls-join').click();
  await expect(hub.locator('.cls-name')).toHaveText('7A2 Sinh học', { timeout: 30_000 });
  await shot(st, '05-lop-cua-em');

  // ---------- học sinh: làm bài ----------
  await hub.locator(`.cls-quiz[data-quiz="${quizId}"] .cls-quiz-go`).click();
  await expect(st.locator('[data-screen="quiz-play"]')).toBeVisible();
  for (let i = 0; i < 5; i++) {
    if (await st.locator('[data-opt="1"]').count()) await st.locator('[data-opt="1"]').click();
    else if (await st.locator('[data-tf]').count()) for (let k = 0; k < 4; k++) await st.locator(`[data-tf="${k}"] [data-tf-v="${k % 2 === 0}"]`).click();
    else await st.locator('input[data-short]').fill('san hô');
    if (i === 0) await shot(st, '06-lam-bai');
    if (i < 4) await st.locator('[data-act="next"]').click();
  }
  await st.locator('[data-act="submit"]').click();
  await st.locator('.tq-modal [data-act="confirm"]').click();
  await expect(st.locator('[data-role="score"]')).toBeVisible({ timeout: 30_000 });
  await shot(st, '07-ket-qua-hoc-sinh');

  // ---------- giáo viên: kết quả ----------
  await page.locator('[data-tab="results"]').click();
  await page.locator('[data-role="quiz-picker"]').selectOption(quizId);
  await expect(page.locator('[data-role="results"] tbody tr')).toHaveCount(1);
  await shot(page, '08-ket-qua-giao-vien');

  // ---------- trang tin cậy ----------
  await st.goto(`./${Q}&mode=privacy`, { waitUntil: 'domcontentloaded' });
  await loaded(st);
  await expect(st.locator('.tr-teacher')).toBeVisible({ timeout: 60_000 });
  await shot(st, '09-quyen-rieng-tu');
  await st.goto(`./${Q}&mode=parents`, { waitUntil: 'domcontentloaded' });
  await loaded(st);
  await st.waitForTimeout(1500);
  await shot(st, '10-thu-phu-huynh');
  await st.close();
});

test('ảnh màn hình giai đoạn 2 – lặn tầng 3', async ({ page }) => {
  // bộ lưu kiểm thử "đã có tất cả" của ?test=1 (không đặt bộ lưu mẫu) – mở sẵn tầng 3 + đèn cấp tối đa
  await page.route(/fonts.(googleapis|gstatic).com/, (r) => r.abort());
  await page.goto('./?test=1', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU', { timeout: 90_000 });
  await loaded(page);
  const jump = page.locator('[data-jump="khoi_xa:3"]');
  for (let i = 0; i < 5 && !(await jump.isVisible()); i++) {
    await page.locator('.test-banner .tb-tools').click({ timeout: 30_000 });
    await jump.waitFor({ timeout: 5000 }).catch(() => {});
  }
  await jump.click();
  await page.waitForFunction(
    () => {
      const sc = (window as unknown as { __game?: { scene: { getScene(k: string): { ready?: boolean; ended?: boolean } | null } } }).__game?.scene.getScene('Dive');
      return !!sc && sc.ready && !sc.ended && !document.querySelector('.loading');
    },
    undefined,
    { timeout: 150_000 },
  );
  await page.waitForTimeout(4000);
  await shot(page, '11-lan-tang-3');
});
