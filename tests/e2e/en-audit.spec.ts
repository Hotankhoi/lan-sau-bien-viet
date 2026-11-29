import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';

/**
 * Rà bản tiếng Anh: đi qua (gần như) mọi màn hình ở chế độ English, gom mọi chữ còn dấu tiếng Việt
 * (chữ trong trang, title/placeholder/aria-label/alt, tiêu đề tab, chữ trên canvas) → en-audit-out/<project>-<bài>.json.
 * Chữ ngoài danh sách ALLOWED làm bài rà báo lỗi.
 * Chạy: EN_AUDIT=1 npx playwright test tests/e2e/en-audit.spec.ts
 */
test.skip(!process.env.EN_AUDIT, 'chỉ chạy khi EN_AUDIT=1');
test.describe.configure({ timeout: 1_800_000 });
test.use({ actionTimeout: 8000 });

// ngoài test-results (Playwright xóa thư mục đó mỗi lần chạy) → chạy từng nhóm test vẫn giữ kết quả của nhóm khác
const OUT = process.env.EN_AUDIT_OUT || 'en-audit-out';
const found = new Map<string, Set<string>>();

/** Chữ tiếng Việt giữ lại có chủ đích trong bản Anh (BAO_CAO_GIAI_DOAN_3.md mục 10.1). Ngoài danh sách này, gặp chữ nào là bài rà báo lỗi. */
const ALLOWED: RegExp[] = [
  /^Lặn Sâu · Educational game$/,
  /^@aria-label: Language \(Ngôn ngữ\)$/,
  /^🌐 Language \(Ngôn ngữ\)$/,
  /^(@title: )?Tiếng Việt$/,
  /^Vietnam Red Data Book \(Sách Đỏ Việt Nam\)$/,
  /“Hải Âu” \(Seagull\)$/,
];
/** Chữ ngoài danh sách cho phép, kèm mọi màn gặp nó. */
function unexpected(): string[] {
  return [...found].filter(([s]) => !ALLOWED.some((re) => re.test(s))).map(([s, at]) => `${s}  ←  ${[...at].join(', ')}`);
}

async function collect(page: Page, screen: string) {
  const list: string[] = await page.evaluate(() => {
    const VI = /[ăâđêôơưàáạảãầấậẩẫằắặẳẵèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i;
    const out = new Set<string>();
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const s = (n.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (s && VI.test(s)) out.add(s);
    }
    for (const el of document.querySelectorAll('[title],[placeholder],[aria-label],[alt]'))
      for (const a of ['title', 'placeholder', 'aria-label', 'alt']) {
        const v = el.getAttribute(a);
        if (v && VI.test(v)) out.add(`@${a}: ${v}`);
      }
    for (const el of document.querySelectorAll('input[value], textarea')) if (VI.test((el as HTMLInputElement).value)) out.add(`@value: ${(el as HTMLInputElement).value}`);
    if (VI.test(document.title)) out.add(`@document.title: ${document.title}`);
    // chữ vẽ trên canvas (Phaser Text/BitmapText trong mọi cảnh đang chạy, kể cả trong container)
    type GO = { type?: string; text?: string; list?: GO[]; visible?: boolean };
    const game = (window as unknown as { __game?: { scene: { getScenes(active: boolean): { children: { list: GO[] } }[] } } }).__game;
    const walk = (o: GO) => {
      if (typeof o.text === 'string' && VI.test(o.text)) out.add(`@canvas${o.visible === false ? '(hidden)' : ''}: ${o.text.replace(/\s+/g, ' ')}`);
      for (const c of o.list ?? []) walk(c);
    };
    for (const sc of game?.scene.getScenes(true) ?? []) for (const o of sc.children.list) walk(o);
    return [...out];
  });
  console.log(`[audit] ${screen} (+${list.length})`);
  if (process.env.EN_SHOTS) await shot(page, screen);
  for (const s of list) {
    if (!found.has(s)) found.set(s, new Set());
    found.get(s)!.add(screen);
  }
  flush(
    test.info().project.name,
    test
      .info()
      .title.replace(/[^a-z0-9]+/gi, '_')
      .slice(0, 40),
  );
}

/**
 * EN_SHOTS=<thư mục>: chụp ảnh màn hình để duyệt bằng mắt (chữ tiếng Anh dài hơn – tràn, che, xuống dòng xấu).
 * Mỗi nhóm màn (menu:<tên> tính riêng từng mục) chụp tối đa vài ảnh để bộ ảnh không quá lớn.
 */
const shotCount = new Map<string, number>();
let shotSeq = 0;
async function shot(page: Page, screen: string) {
  const key = screen.startsWith('menu:') ? screen.split('/')[0] : screen.split(/[:/(]/)[0];
  const cap = key === 'species' || key === 'student' ? 4 : key === 'dive' || key === 'summary' ? 4 : 3;
  const n = shotCount.get(key) ?? 0;
  if (n >= cap) return;
  shotCount.set(key, n + 1);
  const dir = process.env.EN_SHOTS!;
  fs.mkdirSync(dir, { recursive: true });
  const name = screen
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9-]/g, '')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  shotSeq++;
  await page.screenshot({ path: `${dir}/${test.info().project.name}-${String(shotSeq).padStart(3, '0')}-${name}.jpg`, type: 'jpeg', quality: 70 }).catch(() => {});
}

function flush(project: string, name: string) {
  fs.mkdirSync(OUT, { recursive: true });
  const obj = Object.fromEntries([...found].map(([k, v]) => [k, [...v].slice(0, 4)]));
  fs.writeFileSync(`${OUT}/${project}-${name}.json`, JSON.stringify(obj, null, 1));
}

const errors: string[] = [];
function watch(page: Page) {
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e)}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)|ERR_FAILED|net::/.test(m.text())) errors.push(`console: ${m.text()}`);
  });
}

async function loaded(page: Page) {
  await expect(page.locator('.loading')).toHaveCount(0, { timeout: 120_000 });
}
async function openTitle(page: Page, query: string) {
  await page.goto(`./${query}`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 120_000 });
  await loaded(page);
  const rotate = page.locator('.rotate-hint:not([hidden]) .rh-close');
  if (await rotate.isVisible().catch(() => false)) await rotate.click({ timeout: 3000 }).catch(() => {});
}
const back = (page: Page) => page.locator('.topbar .btn.icon').first().click();
const menu = (page: Page, i: number) => page.locator('.menu > .btn').nth(i);

/** Bấm lần lượt các tab (.tab / [data-tab]) trong màn hiện tại và gom chữ ở mỗi tab. */
async function eachTab(page: Page, screen: string, sel = '.tab:not([data-lang]), [data-tab]') {
  const n = await page.locator(sel).count();
  for (let i = 0; i < n; i++) {
    // đổi chất lượng đồ họa (Cài đặt → Thấp/Cao) tải lại trang → màn hiện tại biến mất: dừng, không đợi tab không còn
    if (i >= (await page.locator(sel).count())) break;
    const tab = page.locator(sel).nth(i);
    if (!(await tab.isVisible().catch(() => false))) continue;
    if (/^(low|high)$/i.test(((await tab.textContent({ timeout: 2000 }).catch(() => '')) ?? '').trim())) continue;
    const label = ((await tab.getAttribute('data-tab')) ?? (await tab.textContent()) ?? `${i}`).trim();
    await tab.click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(300);
    await collect(page, `${screen}/tab:${label}`);
  }
}

type W = { __game: { scene: { getScene(k: string): { ready?: boolean; diver?: unknown; ended?: boolean; oxygen: number } | null } } };
async function waitDive(page: Page) {
  await page.waitForFunction(
    () => {
      const sc = (window as unknown as W).__game?.scene.getScene('Dive');
      return !!sc && sc.ready && !!sc.diver && !sc.ended && !document.querySelector('.loading');
    },
    undefined,
    { timeout: 150_000 },
  );
}

test('EN – người chơi mới: giới thiệu, hướng dẫn lặn đầu, tổng kết', async ({ page }, info) => {
  watch(page);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await openTitle(page, '?lang=en');
  await collect(page, 'title(new)');
  await page.locator('.menu .btn.primary').click();
  // giới thiệu nhiều trang
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(500);
    await collect(page, `onboarding/${i}`);
    const next = page.locator('.onb-next');
    if (!(await next.isVisible().catch(() => false))) break;
    await next.click().catch(() => {});
  }
  await page.waitForTimeout(800);
  await collect(page, 'map(new)');
  for (let i = 0; i < 4; i++) {
    await page
      .locator('.map-box .spot')
      .nth(i)
      .dispatchEvent('click')
      .catch(() => {});
    await page.waitForTimeout(200);
    await collect(page, `map(new)/spot${i}`);
  }
  // lặn lần đầu (hướng dẫn trong lượt lặn)
  await page.locator('.map-box .spot').nth(1).dispatchEvent('click');
  const go = page.locator('.tier-btn:not([disabled])').first();
  if (await go.isVisible().catch(() => false)) {
    await go.click();
    await waitDive(page);
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(2500);
      await collect(page, `dive(first)/t${i}`);
      await page.keyboard.press('ArrowRight');
    }
    await page.evaluate(() => {
      (window as unknown as W).__game.scene.getScene('Dive')!.oxygen = 0.0005;
    });
    await expect(page.locator('.summary')).toBeVisible({ timeout: 60_000 });
    await collect(page, 'summary(first)');
  }
  flush(info.project.name, 'new');
  expect(errors).toEqual([]);
  expect(unexpected(), 'chữ tiếng Việt ngoài danh sách cho phép').toEqual([]);
});

test('EN – mọi màn của người chơi (bộ lưu kiểm thử đủ loài)', async ({ page }, info) => {
  watch(page);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await openTitle(page, '?test=1&lang=en&today=20270608');
  await collect(page, 'title');
  const banner = page.getByTestId('event-banner');
  if (await banner.isVisible().catch(() => false)) {
    for (const ev of await banner.locator('[data-event]').all()) {
      const id = await ev.getAttribute('data-event');
      await ev.click();
      await page.waitForTimeout(500);
      await collect(page, `event:${id}`);
      await back(page);
      await expect(page.locator('.title-wrap h1')).toBeVisible();
    }
  }

  // bảng 🧰
  await page.locator('.test-banner .tb-tools').click();
  await page.waitForTimeout(300);
  await collect(page, 'test-tools');
  await page.keyboard.press('Escape');
  await page
    .locator('.test-panel .btn', { hasText: /Close|✕/ })
    .first()
    .click({ timeout: 2000 })
    .catch(() => {});

  const names = await page.locator('.menu > .btn').allTextContents();
  for (let i = 1; i < names.length; i++) {
    const label = names[i].trim();
    await menu(page, i).click();
    await page.waitForTimeout(1200);
    await collect(page, `menu:${label}`);
    await eachTab(page, `menu:${label}`);
    // Sổ tay: mở từng loài
    if (
      await page
        .locator('.journal-screen')
        .isVisible()
        .catch(() => false)
    ) {
      await page
        .locator('.tab[data-tab="all"]')
        .click()
        .catch(() => {});
      const cards = page.locator('.grid .scard');
      const n = await cards.count();
      for (let k = 0; k < n; k++) {
        const id = await cards.nth(k).getAttribute('data-species');
        if (
          !(await cards
            .nth(k)
            .isVisible()
            .catch(() => false))
        )
          await page.keyboard.press('Escape');
        await cards
          .nth(k)
          .click()
          .catch(() => {});
        await page.waitForTimeout(400);
        await collect(page, `species:${id}`);
        const cmp = page.locator('.qc-compare');
        if (k < 6 && (await cmp.isVisible().catch(() => false))) {
          await cmp.click().catch(() => {});
          await page.waitForTimeout(500);
          await collect(page, `species:${id}/compare`);
          await page.keyboard.press('Escape');
          await page.waitForTimeout(300);
          if (
            !(await page
              .locator('.qc-more')
              .isVisible()
              .catch(() => false))
          ) {
            await page.keyboard.press('Escape');
            await page.waitForTimeout(200);
            await cards
              .nth(k)
              .click()
              .catch(() => {});
            await page.waitForTimeout(300);
          }
        }
        const more = page.locator('.qc-more');
        if (await more.isVisible().catch(() => false)) {
          await more.click().catch(() => {});
          await page.waitForTimeout(300);
          await collect(page, `species:${id}/more`);
          await page.keyboard.press('Escape');
          await page.waitForTimeout(200);
        }
        await page.keyboard.press('Escape');
        await page.waitForTimeout(300);
        if (
          !(await page
            .locator('.journal-screen')
            .isVisible()
            .catch(() => false))
        ) {
          await page.locator('.menu > .btn').nth(1).click();
          await page.waitForTimeout(800);
          await page
            .locator('.tab[data-tab="all"]')
            .click()
            .catch(() => {});
        }
      }
      const sea = page.locator('.sea-btn');
      if (await sea.isVisible().catch(() => false)) {
        await sea.click();
        await page.waitForTimeout(600);
        await collect(page, 'seaneeds');
        await page.keyboard.press('Escape');
      }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      if (
        await page
          .locator('.journal-screen')
          .isVisible()
          .catch(() => false)
      )
        await page.locator('.journal-screen .btn.icon').first().click();
    }
    // Nhật ký thám hiểm: mở từng chương
    for (const ch of await page.locator('[data-open]').all()) {
      const id = await ch.getAttribute('data-open');
      await ch.click();
      await page.waitForTimeout(500);
      await collect(page, `chapter:${id}`);
      await back(page);
      await page.waitForTimeout(300);
    }
    // quay về màn tiêu đề
    for (
      let k = 0;
      k < 4 &&
      !(await page
        .locator('.title-wrap h1')
        .isVisible()
        .catch(() => false));
      k++
    ) {
      const b = page.locator('.topbar .btn.icon').first();
      if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
      else await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    }
    if (
      !(await page
        .locator('.title-wrap h1')
        .isVisible()
        .catch(() => false))
    )
      await openTitle(page, '?test=1&lang=en&today=20270608');
  }

  // bản đồ (Cài đặt → "Xem lại hướng dẫn" đã được bấm ở trên → lần lặn này hiện lại hướng dẫn nhanh trước bản đồ: bấm qua)
  await page.locator('.menu .btn.primary').click();
  await page.waitForTimeout(800);
  for (
    let k = 0;
    k < 8 &&
    (await page
      .locator('.onb-wrap')
      .isVisible()
      .catch(() => false));
    k++
  ) {
    await collect(page, `onboarding(again)/${k}`);
    await page
      .locator('.onb-next')
      .click({ timeout: 3000 })
      .catch(() => {});
    await page.waitForTimeout(400);
  }
  await page.locator('.map-box').waitFor({ timeout: 10_000 });
  const spots = await page.locator('.map-box .spot').count();
  for (let i = 0; i < spots; i++) {
    await page.locator('.map-box .spot').nth(i).dispatchEvent('click');
    await page.waitForTimeout(250);
    await collect(page, `map/spot${i}`);
  }
  await back(page);

  flush(info.project.name, 'player');
  expect(errors).toEqual([]);
  expect(unexpected(), 'chữ tiếng Việt ngoài danh sách cho phép').toEqual([]);
});

test('EN – lặn mọi vùng × tầng: HUD, tạm dừng, Sổ tay khi lặn, tổng kết', async ({ page }, info) => {
  watch(page);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await openTitle(page, '?test=1&lang=en');
  const jumps = await (async () => {
    await page.locator('.test-banner .tb-tools').click();
    const j = await page.locator('[data-jump]').evaluateAll((els) => els.map((e) => e.getAttribute('data-jump')!));
    await page.keyboard.press('Escape');
    return j;
  })();
  for (const [i, j] of jumps.entries()) {
    if (
      !(await page
        .locator('[data-jump]')
        .first()
        .isVisible()
        .catch(() => false))
    )
      await page.locator('.test-banner .tb-tools').click();
    await page.locator(`[data-jump="${j}"]`).click();
    await waitDive(page);
    await page.waitForTimeout(2500);
    await collect(page, `dive:${j}`);
    if (i === 0) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      await collect(page, 'pause');
      await page.locator('.pause-menu .btn.primary').click();
      await page.keyboard.press('j');
      await page.waitForTimeout(600);
      await collect(page, 'dive-journal');
      await page.keyboard.press('j');
    }
    await page.evaluate(() => {
      (window as unknown as W).__game.scene.getScene('Dive')!.oxygen = 0.0005;
    });
    await expect(page.locator('.summary')).toBeVisible({ timeout: 60_000 });
    await collect(page, `summary:${j}`);
    await openTitle(page, '?test=1&lang=en');
  }
  flush(info.project.name, 'dives');
  expect(errors).toEqual([]);
  expect(unexpected(), 'chữ tiếng Việt ngoài danh sách cho phép').toEqual([]);
});

test('EN – giáo viên + học sinh (máy chủ giả), tiết học, chiếu chung, kiểm tra trước/sau, thư phụ huynh', async ({ page, context }, info) => {
  watch(page);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const Q = '?test=1&backend=fake&lang=en';

  // giáo viên
  await page.goto(`./${Q}&mode=teacher`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-act="sign-in"]').waitFor({ timeout: 120_000 });
  await loaded(page);
  await collect(page, 'teacher/sign-in');
  await page.locator('[data-act="sign-in"]').click();
  await page.waitForTimeout(800);
  await collect(page, 'teacher/new-class');
  await page.locator('[data-field="class-name"]').fill('7A2 Biology');
  await page.locator('[data-field="goal-target"]').fill('200');
  await page.locator('[data-act="save-class"]').click();
  const codeEl = page.locator('[data-role="join-code"]');
  await expect(codeEl).toBeVisible();
  const code = (await codeEl.textContent())!.replace(/\s+/g, '');
  await collect(page, 'teacher/class');
  await eachTab(page, 'teacher', '[data-tab]');
  await page.locator('[data-tab="quiz"]').click();
  await page.locator('[data-field="quiz-title"]').fill('Coral reef review');
  for (const lv of ['nhan_biet', 'thong_hieu', 'van_dung'])
    await page
      .locator(`[data-level="${lv}"]`)
      .click()
      .catch(() => {});
  await page.locator('[data-field="count"]').fill('30');
  await page.locator('[data-field="count"]').blur();
  await page.locator('[data-act="pick"]').click();
  await page.waitForTimeout(800);
  await collect(page, 'teacher/quiz-builder');
  // file mẫu câu hỏi (CSV) – tên file, dòng tiêu đề, chữ còn dấu tiếng Việt
  const sample = page.locator('[data-act="csv-sample"]');
  if (await sample.isVisible().catch(() => false)) {
    const [d] = await Promise.all([page.waitForEvent('download'), sample.click()]);
    const p = await d.path();
    console.log(`[audit] sample csv file: ${d.suggestedFilename()}`);
    if (p) {
      const csv = fs.readFileSync(p, 'utf8');
      console.log(`[audit] sample csv header: ${csv.split(/\r?\n/)[0]}`);
      for (const line of csv.split(/\r?\n/)) if (/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(line)) found.set(`@sample-csv: ${line.slice(0, 300)}`, new Set(['teacher/csv-sample']));
    }
  }
  // ngân hàng câu: xem hết
  const bankBtn = page.locator('[data-act="bank"], [data-act="open-bank"]').first();
  if (await bankBtn.isVisible().catch(() => false)) {
    await bankBtn.click();
    await page.waitForTimeout(800);
    await collect(page, 'teacher/bank');
    await page.keyboard.press('Escape');
  }
  await page.locator('[data-act="save-quiz"]').click();
  const quizRow = page.locator('[data-quiz]');
  await expect(quizRow.first()).toBeVisible();
  const quizId = (await quizRow.first().getAttribute('data-quiz'))!;
  await collect(page, 'teacher/quiz-saved');

  // học sinh
  const st = await context.newPage();
  watch(st);
  await st.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await st.goto(`./${Q}&join=${code}`, { waitUntil: 'domcontentloaded' });
  const hub = st.locator('.cls-hub');
  await expect(hub.locator('.cls-code')).toHaveValue(code, { timeout: 120_000 });
  await loaded(st);
  await collect(st, 'student/join');
  await hub.locator('.cls-nick').fill('No 07 Dolphin');
  await hub.locator('.cls-join').click();
  await expect(hub.locator('.cls-name')).toHaveText('7A2 Biology', { timeout: 30_000 });
  await collect(st, 'student/hub');
  await hub.locator(`.cls-quiz[data-quiz="${quizId}"] .cls-quiz-go`).click();
  await expect(st.locator('[data-screen="quiz-play"]')).toBeVisible();
  for (let i = 0; i < 40; i++) {
    await collect(st, 'student/quiz');
    if (await st.locator('[data-opt="1"]').count()) await st.locator('[data-opt="1"]').click();
    else if (await st.locator('[data-tf]').count()) for (let k = 0; k < 4; k++) await st.locator(`[data-tf="${k}"] [data-tf-v="${k % 2 === 0}"]`).click();
    else if (await st.locator('input[data-short]').count()) await st.locator('input[data-short]').fill('coral');
    const next = st.locator('[data-act="next"]');
    if (!(await next.isVisible().catch(() => false)) || (await next.isDisabled().catch(() => true))) break;
    await next.click();
  }
  await st.locator('[data-act="submit"]').click();
  await page.waitForTimeout(300);
  await collect(st, 'student/confirm');
  await st.locator('.tq-modal [data-act="confirm"]').click();
  await expect(st.locator('[data-role="score"]')).toBeVisible({ timeout: 30_000 });
  await collect(st, 'student/result');
  await st.waitForTimeout(500);
  for (const b of await st.locator('[data-act="review"], .tq-review').all()) await b.click().catch(() => {});
  await collect(st, 'student/review');

  // giáo viên: kết quả + CSV
  await page.locator('[data-tab="results"]').click();
  await page.locator('[data-role="quiz-picker"]').selectOption(quizId);
  await page.waitForTimeout(800);
  await collect(page, 'teacher/results');
  const dl = page.locator('[data-act="export"]').first();
  if (await dl.isVisible().catch(() => false)) {
    const [d] = await Promise.all([page.waitForEvent('download'), dl.click()]);
    const p = await d.path();
    console.log(`[audit] csv file: ${d.suggestedFilename()}`);
    if (p) {
      const csv = fs.readFileSync(p, 'utf8');
      console.log(`[audit] csv header: ${csv.split(/\r?\n/)[0]}`);
      for (const line of csv.split(/\r?\n/).slice(0, 3)) if (/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(line)) found.set(`@csv: ${line.slice(0, 300)}`, new Set(['teacher/csv']));
    }
  }
  await eachTab(page, 'teacher2', '[data-tab]');

  // bài về nhà, thử thách, trang tin cậy
  for (const [name, q] of [
    ['homework', `${Q}&mode=homework&join=${code}&quiz=${quizId}`],
    ['challenge', `${Q}&challenge=ca_mao_tien&stars=3`],
    ['challenge-bad', `${Q}&challenge=khong_co_loai_nay&stars=2`],
    ['privacy', `${Q}&mode=privacy`],
    ['parents', `${Q}&mode=parents`],
    ['pretest', '?lang=en&mode=pretest'],
    ['posttest', '?lang=en&mode=posttest'],
    ['research', '?lang=en&research=1'],
    ['projector', '?lang=en&mode=projector'],
    ['lesson', '?lang=en&mode=lesson&class=10A1&task=mien_trung_3_loai&minutes=15'],
    ['lesson-bad', '?lang=en&mode=lesson&class=10A1&task=khong_co_that&minutes=15'],
  ] as const) {
    await st.goto(`./${q}`, { waitUntil: 'domcontentloaded' });
    await st.waitForTimeout(2500);
    await loaded(st).catch(() => {});
    await st.waitForTimeout(1000);
    await collect(st, name);
    await eachTab(st, name, '[data-tab]');
    if (name === 'research') {
      // ?research=1 chỉ thêm một nút ở màn tiêu đề → phải bấm mới vào trang
      const rot = st.locator('.rotate-hint:not([hidden]) .rh-close');
      if (await rot.isVisible().catch(() => false)) await rot.click({ timeout: 3000 }).catch(() => {});
      await st.locator('.menu > .btn', { hasText: /trial data/i }).click();
      await expect(st.locator('.pg-research')).toBeVisible();
      await collect(st, 'research/page');
    }
    // vài nút "bắt đầu" an toàn
    for (const sel of ['.pp-start', '.lesson-start', '.cls-quiz-go']) {
      const b = st.locator(sel).first();
      if (await b.isVisible().catch(() => false)) {
        await b.click().catch(() => {});
        await st.waitForTimeout(2500);
        await collect(st, `${name}/started`);
      }
    }
  }

  // tạo tiết học
  await openTitle(page, '?lang=en');
  const lessonBtn = page.locator('.menu > .btn.gold').nth(1);
  await lessonBtn.click();
  await page.waitForTimeout(800);
  await collect(page, 'lesson-builder');
  const task = page.locator('[data-task]').first();
  if (await task.isVisible().catch(() => false)) {
    await task.click();
    await page.waitForTimeout(500);
    await collect(page, 'lesson-builder/task');
    const mk = page.locator('.lb-make, [data-act="make"], .btn.primary').first();
    await mk.click().catch(() => {});
    await page.waitForTimeout(800);
    await collect(page, 'lesson-builder/made');
  }
  flush(info.project.name, 'class');
  expect(errors).toEqual([]);
  expect(unexpected(), 'chữ tiếng Việt ngoài danh sách cho phép').toEqual([]);
});
