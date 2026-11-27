/**
 * Hình vẽ "Rạn san hô của tôi" bằng mã (SVG). Chỉ là đồ trang trí trong game – không mô tả loài thật nào.
 * Rạn lớn dần theo giai đoạn (reefStage) + các món trang trí đã mua trong Cửa hàng Xanh.
 */

const W = 480;
const H = 270;
const FLOOR = 232;

const f = (n: number) => Math.round(n * 10) / 10;

// ---------- từng mảnh (gốc toạ độ = điểm chạm đáy, s = tỉ lệ) ----------

function branch(x: number, y: number, s: number, c: string): string {
  const seg = (dx: number, dy: number, w: number) => `<path d="M${f(x)} ${f(y)} q${f(dx * 0.3 * s)} ${f(dy * 0.55 * s)} ${f(dx * s)} ${f(dy * s)}" stroke-width="${f(w * s)}"/>`;
  const tip = (ox: number, oy: number, dx: number, dy: number) => `<path d="M${f(x + ox * s)} ${f(y + oy * s)} l${f(dx * s)} ${f(dy * s)}" stroke-width="${f(4.5 * s)}"/>`;
  return `<g stroke="${c}" stroke-linecap="round" fill="none">${seg(0, -46, 9)}${seg(-18, -38, 7)}${seg(18, -36, 7)}${tip(-18, -38, -8, -12)}${tip(-18, -38, 6, -14)}${tip(18, -36, 9, -12)}${tip(18, -36, -5, -14)}${tip(0, -46, -6, -10)}${tip(0, -46, 6, -11)}</g>`;
}

function seagrass(x: number, y: number, s: number): string {
  const blades = [-12, -6, 0, 6, 12]
    .map((dx, i) => {
      const hgt = (40 + ((i * 17) % 22)) * s;
      const bend = (i % 2 ? 9 : -8) * s;
      return `<path d="M${f(x + dx * s)} ${f(y)} q${f(bend)} ${f(-hgt * 0.55)} ${f(bend * 0.4)} ${f(-hgt)}" stroke="${i % 2 ? '#5fc46a' : '#3fa356'}" stroke-width="${f(4 * s)}"/>`;
    })
    .join('');
  return `<g fill="none" stroke-linecap="round">${blades}</g>`;
}

function anemone(x: number, y: number, s: number): string {
  const tent = Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI * (0.08 + (0.84 * i) / 10);
    const len = (20 + (i % 3) * 4) * s;
    const bx = x + Math.cos(a) * -14 * s;
    return `<path d="M${f(bx)} ${f(y - 12 * s)} q${f(Math.cos(a) * -len * 0.4)} ${f(-len * 0.7)} ${f(Math.cos(a) * -len * 0.9)} ${f(-Math.sin(a) * len)}" stroke-width="${f(4 * s)}"/>`;
  }).join('');
  return `<g><g stroke="#ff8fb8" fill="none" stroke-linecap="round">${tent}</g><ellipse cx="${f(x)}" cy="${f(y - 7 * s)}" rx="${f(17 * s)}" ry="${f(9 * s)}" fill="#d8578f"/></g>`;
}

function brain(x: number, y: number, s: number): string {
  const r = 26 * s;
  const groove = [-0.55, -0.15, 0.25]
    .map((k) => `<path d="M${f(x - r * 0.8)} ${f(y + k * r - r * 0.3)} q${f(r * 0.3)} ${f(-r * 0.25)} ${f(r * 0.55)} 0 t${f(r * 0.55)} 0 t${f(r * 0.5)} 0" />`)
    .join('');
  return `<g><path d="M${f(x - r)} ${f(y)} a${f(r)} ${f(r * 0.85)} 0 0 1 ${f(2 * r)} 0 z" fill="#c9a15b"/><g stroke="#8e6a34" stroke-width="${f(2.4 * s)}" fill="none" stroke-linecap="round">${groove}</g></g>`;
}

function fan(x: number, y: number, s: number): string {
  const rays = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * (0.15 + (0.7 * i) / 8);
    const len = 58 * s;
    return `<path d="M${f(x)} ${f(y)} L${f(x - Math.cos(a) * len)} ${f(y - Math.sin(a) * len)}"/>`;
  }).join('');
  const arc = (k: number) => {
    const len = 58 * s * k;
    const a0 = Math.PI * 0.15;
    const a1 = Math.PI * 0.85;
    return `<path d="M${f(x - Math.cos(a0) * len)} ${f(y - Math.sin(a0) * len)} A${f(len)} ${f(len)} 0 0 0 ${f(x - Math.cos(a1) * len)} ${f(y - Math.sin(a1) * len)}"/>`;
  };
  return `<g><path d="M${f(x)} ${f(y)} L${f(x - Math.cos(Math.PI * 0.15) * 58 * s)} ${f(y - Math.sin(Math.PI * 0.15) * 58 * s)} A${f(58 * s)} ${f(58 * s)} 0 0 0 ${f(x - Math.cos(Math.PI * 0.85) * 58 * s)} ${f(y - Math.sin(Math.PI * 0.85) * 58 * s)} Z" fill="#a03c8c" fill-opacity="0.35"/><g stroke="#c450a8" stroke-width="${f(2.6 * s)}" fill="none" stroke-linecap="round">${rays}${arc(0.55)}${arc(0.8)}${arc(1)}</g></g>`;
}

function sponge(x: number, y: number, s: number): string {
  const tube = (dx: number, hgt: number, w: number, c: string) =>
    `<rect x="${f(x + (dx - w / 2) * s)}" y="${f(y - hgt * s)}" width="${f(w * s)}" height="${f(hgt * s)}" rx="${f((w / 2) * s)}" fill="${c}"/><ellipse cx="${f(x + dx * s)}" cy="${f(y - hgt * s + 5 * s)}" rx="${f(w * 0.3 * s)}" ry="${f(3 * s)}" fill="#7a4a12"/>`;
  return `<g>${tube(-12, 34, 13, '#f2b43a')}${tube(3, 48, 15, '#f7c64f')}${tube(17, 28, 12, '#e99b2b')}</g>`;
}

function table(x: number, y: number, s: number): string {
  return `<g><path d="M${f(x - 4 * s)} ${f(y)} l${f(2 * s)} ${f(-26 * s)} h${f(4 * s)} l${f(2 * s)} ${f(26 * s)} z" fill="#7d9a6a"/><ellipse cx="${f(x)}" cy="${f(y - 28 * s)}" rx="${f(40 * s)}" ry="${f(8 * s)}" fill="#9bbf84"/><ellipse cx="${f(x)}" cy="${f(y - 30 * s)}" rx="${f(34 * s)}" ry="${f(5 * s)}" fill="#b6d69c"/></g>`;
}

/** SVG một mảnh trang trí (theo khóa `piece` trong shop.json). */
export function pieceShape(piece: string, x: number, y: number, s: number): string {
  switch (piece) {
    case 'branch':
      return branch(x, y, s, '#ff8a5c');
    case 'seagrass':
      return seagrass(x, y, s);
    case 'anemone':
      return anemone(x, y, s);
    case 'brain':
      return brain(x, y, s);
    case 'fan':
      return fan(x, y, s);
    case 'sponge':
      return sponge(x, y, s);
    case 'table':
      return table(x, y, s);
    default:
      return '';
  }
}

/** Ảnh nhỏ của một món trang trí (thẻ trong cửa hàng). */
export function pieceSvg(piece: string, label: string): string {
  return `<svg viewBox="0 0 80 70" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(label)}"><rect width="80" height="70" rx="12" fill="#0b4d6e"/><path d="M0 60 q20 -6 40 0 t40 0 v10 h-80z" fill="#e8d29a"/>${pieceShape(piece, 40, 62, 0.85)}</svg>`;
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

// ---------- rạn hoàn chỉnh ----------

/** Vị trí cố định cho món trang trí đã mua (đặt ở hàng trước). */
const PIECE_SLOT: Record<string, [number, number, number]> = {
  seagrass: [46, 250, 1.05],
  branch: [124, 246, 1.05],
  table: [196, 236, 0.9],
  anemone: [262, 252, 1],
  brain: [318, 254, 0.9],
  fan: [384, 240, 1],
  sponge: [440, 252, 1],
};

/** San hô "nền" mọc dần theo giai đoạn (vị trí, màu, kiểu). */
const BASE_SLOTS: [number, number, string, 'branch' | 'brain' | 'grass'][] = [
  [232, 214, '#ff9d7a', 'branch'],
  [262, 218, '#f6c35a', 'brain'],
  [200, 220, '#7fd0c6', 'grass'],
  [296, 214, '#e46f9e', 'branch'],
  [168, 224, '#ffa95c', 'branch'],
  [330, 222, '#9fd27a', 'grass'],
  [140, 230, '#d9a24f', 'brain'],
  [360, 226, '#ff7f6a', 'branch'],
  [110, 236, '#6fcf8f', 'grass'],
  [392, 232, '#f5b0d0', 'branch'],
  [80, 240, '#c9a15b', 'brain'],
  [420, 238, '#ff9d7a', 'branch'],
];
const BASE_COUNT = [0, 2, 4, 6, 9, 12];

function fish(x: number, y: number, s: number, c: string, flip = false): string {
  const d = flip ? -1 : 1;
  return `<g fill="${c}"><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(9 * s)}" ry="${f(4.5 * s)}"/><path d="M${f(x - d * 8 * s)} ${f(y)} l${f(-d * 7 * s)} ${f(-5 * s)} v${f(10 * s)} z"/><circle cx="${f(x + d * 5 * s)}" cy="${f(y - 1 * s)}" r="${f(1.2 * s)}" fill="#03263a"/></g>`;
}

/**
 * SVG toàn cảnh rạn.
 * @param stage chỉ số giai đoạn (0 = bãi cát trống)
 * @param stageCount tổng số giai đoạn
 * @param pieces các món trang trí đã mua
 */
export function reefSvg(stage: number, stageCount: number, pieces: readonly string[], title: string): string {
  const k = stageCount > 1 ? Math.max(0, Math.min(1, stage / (stageCount - 1))) : 0;
  const parts: string[] = [];
  parts.push(`<title>${escapeAttr(title)}</title>`);
  parts.push(
    `<defs><linearGradient id="pgw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k > 0.5 ? '#1684a8' : '#11688c'}"/><stop offset="1" stop-color="#053049"/></linearGradient>` +
      `<linearGradient id="pgs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ead7a0"/><stop offset="1" stop-color="#c2a66a"/></linearGradient>` +
      `<linearGradient id="pgr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${f(0.1 + 0.18 * k)}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`,
  );
  parts.push(`<rect width="${W}" height="${H}" fill="url(#pgw)"/>`);
  // tia nắng
  for (const [x, w] of [
    [60, 40],
    [190, 56],
    [330, 44],
  ])
    parts.push(`<path d="M${x} 0 h${w} l${w * 0.9} ${H} h-${w * 1.6} z" fill="url(#pgr)"/>`);
  // khối đá nền của rạn lớn dần
  if (stage >= 1) {
    const rw = 70 + 150 * k;
    const rh = 14 + 30 * k;
    parts.push(`<path d="M${f(W / 2 - rw)} ${FLOOR + 6} q${f(rw * 0.25)} ${f(-rh * 1.3)} ${f(rw)} ${f(-rh)} q${f(rw * 0.75)} ${f(rh * 0.2)} ${f(rw)} ${f(rh)} z" fill="#5d6f78"/>`);
    parts.push(`<path d="M${f(W / 2 - rw * 0.7)} ${FLOOR + 6} q${f(rw * 0.3)} ${f(-rh * 0.9)} ${f(rw * 0.7)} ${f(-rh * 0.75)} q${f(rw * 0.5)} ${f(rh * 0.1)} ${f(rw * 0.7)} ${f(rh * 0.75)} z" fill="#76878f"/>`);
  }
  // đáy cát
  parts.push(`<path d="M0 ${FLOOR} q60 -10 120 -2 t120 0 t120 -4 t120 2 V${H} H0 z" fill="url(#pgs)"/>`);
  // đá nhỏ
  parts.push(`<ellipse cx="70" cy="${FLOOR + 6}" rx="16" ry="7" fill="#8b8f86"/><ellipse cx="410" cy="${FLOOR + 4}" rx="12" ry="6" fill="#9a9c90"/>`);
  // san hô nền
  const n = BASE_COUNT[Math.max(0, Math.min(BASE_COUNT.length - 1, Math.round(k * (BASE_COUNT.length - 1))))];
  const grow = 0.55 + 0.5 * k;
  for (let i = 0; i < n; i++) {
    const [x, y, c, kind] = BASE_SLOTS[i];
    const s = grow * (0.8 + ((i * 7) % 5) * 0.06);
    if (kind === 'branch') parts.push(branch(x, y, s, c));
    else if (kind === 'brain') parts.push(`<g opacity="0.95">${brain(x, y, s * 0.8)}</g>`);
    else parts.push(seagrass(x, y, s * 0.9));
  }
  // cá nhỏ quay lại khi rạn lớn
  if (stage >= 3) parts.push(fish(150, 120, 1.2, '#ffd166'), fish(172, 132, 1, '#ffd166'));
  if (stage >= 4) parts.push(fish(330, 90, 1.3, '#7fe0ff', true), fish(352, 102, 1.1, '#7fe0ff', true), fish(318, 108, 1, '#7fe0ff', true));
  if (stage >= 5) parts.push(fish(80, 70, 1.4, '#ff8fb8'), fish(250, 60, 1.2, '#b8f28a', true), fish(420, 150, 1.2, '#ffd166', true));
  // món trang trí đã mua (hàng trước)
  for (const p of pieces) {
    const slot = PIECE_SLOT[p];
    if (slot) parts.push(pieceShape(p, slot[0], slot[1], slot[2]));
  }
  // bong bóng
  for (const [x, y, r] of [
    [96, 60, 4],
    [104, 40, 2.5],
    [402, 80, 3.5],
    [396, 58, 2],
  ])
    parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#bff6ff" stroke-opacity="0.6" stroke-width="1.5"/>`);
  return `<svg class="pg-reef-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" preserveAspectRatio="xMidYMid meet">${parts.join('')}</svg>`;
}
