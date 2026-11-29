import { describe, expect, it } from 'vitest';
import { backupFileName, base64urlToBytes, base64urlToUtf8, bytesToBase64url, crc32, crc32Hex, decodeBackup, encodeBackup, summarize, utf8ToBase64url, withoutPhotos } from './backup';
import { defaultSave, migrate } from './save';
import { BACKUP_PREFIX, SAVE_VERSION, type SaveData } from './types';

const enc = (s: string) => new TextEncoder().encode(s);

/** Bộ lưu v2 "đầy đủ": có ảnh, nhiệm vụ, chuỗi ngày, huy hiệu, cửa hàng, đo lường, pretest; có tiếng Việt + emoji. */
function richSave(): SaveData {
  const d = defaultSave();
  d.research = 4321;
  d.researchTotal = 9876;
  d.green = 37;
  d.greenTotal = 412;
  d.species = {
    ca_khoang_co: { count: 5, bestStars: 3, photo: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ' + 'A'.repeat(3000) + '//Z', firstSeen: 1762700000000 },
    sao_bien_gai: { count: 1, bestStars: 1, firstSeen: 1762700001000 },
    rua_xanh: { count: 2, bestStars: 2, photo: 'data:image/jpeg;base64,BBBB', firstSeen: 1762700002000 },
  };
  d.upgrades = { tank: 2, scanner: 1, lamp: 1 };
  d.achievements = { first_dive: 1762700000000, 'thử_nghiệm_🐢🪸': 1762700000500 };
  d.stats = {
    dives: 12,
    divesByRegion: { mien_trung: 9, bac_bo: 3 },
    trashTotal: 64,
    noCoralStreak: 3,
    touchedDanger: ['ca_mao_tien'],
    scanned: ['ca_mat_quy'],
    deepestTier: 2,
    photos: 40,
    nightDives: 2,
    threeStarPhotos: 6,
    visitedTiers: ['mien_trung:1', 'mien_trung:2', 'bac_bo:1'],
  };
  d.settings = { volume: 0.4, music: 0.2, quality: 'low', tutorial: false, compareAutoShow: false };
  d.tutorialDone = true;
  d.onboardingDone = true;
  d.daily = {
    day: '20261126',
    missions: [
      { id: 'trash_8', progress: 8, done: true, claimed: true },
      { id: 'photo_t2', progress: 1, done: false, claimed: false },
      { id: 'night_1', progress: 0, done: false, claimed: false },
    ],
  };
  d.streak = { current: 4, best: 9, lastDay: '20261126' };
  d.badges = { trash_25: 1762700003000, streak_3: 1762700004000 };
  d.shop = { o2_reserve: 2, reef_branch: 1 };
  d.metrics = {
    firstDay: '20261120',
    days: ['20261120', '20261125', '20261126'],
    dives: 12,
    diveLog: [{ day: '20261126', seconds: 180, region: 'mien_trung', tier: 1, newSpecies: 2, photos: 5 }],
    readMore: { ca_khoang_co: 3, 'cá_mập_🦈': 1 },
  };
  d.prepost = { pre: { score: 7, total: 10, at: '2026-11-20T08:00:00.000Z', order: ['q1', 'q2', 'câu_3_🐠'], answers: [1, -1, 2], durationSec: 300 } };
  return d;
}

describe('crc32', () => {
  it('khớp giá trị chuẩn IEEE', () => {
    expect(crc32(enc('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
    expect(crc32Hex(enc('The quick brown fox jumps over the lazy dog'))).toBe('414fa339');
  });
});

describe('base64url', () => {
  it('khớp base64 chuẩn (đổi +/ thành -_, bỏ =)', () => {
    for (const s of ['', 'f', 'fo', 'foo', 'foob', 'fooba', 'foobar']) {
      const std = Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      expect(utf8ToBase64url(s)).toBe(std);
      expect(base64urlToUtf8(std)).toBe(s);
    }
  });
  it('mọi giá trị byte 0…255 đi qua được', () => {
    const all = Uint8Array.from({ length: 256 * 3 + 1 }, (_, i) => (i * 7) & 255);
    const s = bytesToBase64url(all);
    expect(s).toMatch(/^[A-Za-z0-9_-]*$/);
    expect(Array.from(base64urlToBytes(s))).toEqual(Array.from(all));
  });
  it('tiếng Việt có dấu và emoji (cả ký tự ngoài BMP) đi qua được', () => {
    const samples = ['Lặn Sâu: Sổ tay Biển Việt', 'Rùa xanh 🐢, cá mập 🦈, san hô 🪸', 'ẮẰẲẴẶ ắằẳẵặ đĐ ỹỸ', '👩‍🔬🧑🏽‍🤝‍🧑🏻', '\u0000\u007f\u0080￿'];
    for (const s of samples) {
      const b = utf8ToBase64url(s);
      expect(b).toMatch(/^[A-Za-z0-9_-]*$/);
      expect(base64urlToUtf8(b)).toBe(s);
    }
  });
  it('ký tự lạ hoặc độ dài sai → ném lỗi', () => {
    expect(() => base64urlToUtf8('ab+c')).toThrow();
    expect(() => base64urlToUtf8('abcde')).toThrow();
    expect(() => base64urlToUtf8('Zm9v!')).toThrow();
  });
  it('byte không phải UTF-8 hợp lệ → ném lỗi', () => {
    expect(() => base64urlToUtf8(bytesToBase64url(new Uint8Array([0xff, 0xfe, 0xfd])))).toThrow();
  });
});

describe('encodeBackup / decodeBackup', () => {
  it('đúng định dạng LSBV<v>.<payload>.<crc 8 hex>, checksum tính trên payload', () => {
    const code = encodeBackup(richSave());
    const m = /^LSBV(\d+)\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/.exec(code);
    expect(m).not.toBeNull();
    expect(code.startsWith(BACKUP_PREFIX + SAVE_VERSION + '.')).toBe(true);
    expect(crc32Hex(enc(m![2]))).toBe(m![3]);
  });
  it('xuất rồi nhập lại → giống hệt (giữ ảnh)', () => {
    const d = richSave();
    const r = decodeBackup(encodeBackup(d));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data).toEqual(d);
  });
  it('xuất rồi nhập lại → giống hệt (bỏ ảnh: mọi thứ khác giữ nguyên)', () => {
    const d = richSave();
    const code = encodeBackup(d, { stripPhotos: true });
    const r = decodeBackup(code);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data).toEqual(withoutPhotos(d));
    expect(Object.values(r.data.species).every((s) => s.photo === undefined)).toBe(true);
    expect(code.length).toBeLessThan(encodeBackup(d).length);
    // bỏ ảnh không làm hỏng dữ liệu gốc
    expect(d.species.ca_khoang_co.photo).toBeTruthy();
  });
  it('bộ lưu mặc định và bộ lưu sau migrate đi qua được', () => {
    for (const d of [defaultSave(), migrate({ version: 1, green: 5 })]) {
      const r = decodeBackup(encodeBackup(d));
      expect(r).toEqual({ ok: true, data: d });
    }
  });
  it('tiếng Việt + emoji trong dữ liệu đi qua được', () => {
    const r = decodeBackup(encodeBackup(richSave(), { stripPhotos: true }));
    expect(r.ok && r.data.achievements['thử_nghiệm_🐢🪸']).toBe(1762700000500);
    expect(r.ok && r.data.metrics.readMore['cá_mập_🦈']).toBe(1);
    expect(r.ok && r.data.prepost.pre?.order[2]).toBe('câu_3_🐠');
  });
  it('bỏ qua khoảng trắng, xuống dòng thừa khi dán', () => {
    const d = richSave();
    const code = encodeBackup(d, { stripPhotos: true });
    const messy = `\n  ${code.slice(0, 20)}\r\n${code.slice(20, 50)} \t${code.slice(50)}\n\n`;
    expect(decodeBackup(messy)).toEqual({ ok: true, data: withoutPhotos(d) });
  });
  it('sửa 1 ký tự bất kỳ ở payload hoặc checksum → bị từ chối', () => {
    const code = encodeBackup(richSave(), { stripPhotos: true });
    const start = code.indexOf('.') + 1;
    const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const HEX = '0123456789abcdef';
    let tried = 0;
    for (let i = start; i < code.length; i++) {
      const ch = code[i];
      if (ch === '.') continue;
      const inCrc = i > code.lastIndexOf('.');
      const pool = inCrc ? HEX : ALPHA;
      // thay bằng ký tự kế tiếp trong bảng mã (luôn khác ký tự cũ) và bằng một ký tự lạ
      const repl = pool[(pool.indexOf(ch) + 1) % pool.length];
      for (const r of [repl, '*']) {
        const bad = code.slice(0, i) + r + code.slice(i + 1);
        const res = decodeBackup(bad);
        expect(res.ok, `vị trí ${i}: ${ch} → ${r}`).toBe(false);
        if (!res.ok) expect(['checksum', 'format']).toContain(res.error);
        tried++;
      }
    }
    expect(tried).toBeGreaterThan(100);
  });
  it('mất đuôi hoặc thiếu phần → lỗi định dạng; chuỗi rỗng → lỗi rỗng', () => {
    const code = encodeBackup(defaultSave());
    expect(decodeBackup('')).toEqual({ ok: false, error: 'empty' });
    expect(decodeBackup('   \n\t ')).toEqual({ ok: false, error: 'empty' });
    expect(decodeBackup(code.slice(0, -1))).toEqual({ ok: false, error: 'format' });
    expect(decodeBackup(code.replace(/^LSBV/, 'XXXX'))).toEqual({ ok: false, error: 'format' });
    expect(decodeBackup(code.toUpperCase())).toEqual({ ok: false, error: 'format' });
    expect(decodeBackup('xin chào')).toEqual({ ok: false, error: 'format' });
    expect(decodeBackup('LSBV2..00000000')).toEqual({ ok: false, error: 'format' });
    expect(decodeBackup('LSBV0.' + code.split('.')[1] + '.' + code.split('.')[2])).toEqual({ ok: false, error: 'format' });
  });
  it('checksum đúng nhưng nội dung không phải JSON → lỗi giải mã', () => {
    const p = utf8ToBase64url('không phải JSON {');
    expect(decodeBackup(`LSBV2.${p}.${crc32Hex(enc(p))}`)).toEqual({ ok: false, error: 'decode' });
    const arr = utf8ToBase64url('[1,2,3]');
    expect(decodeBackup(`LSBV2.${arr}.${crc32Hex(enc(arr))}`)).toEqual({ ok: false, error: 'decode' });
    const odd = 'AAAAA'; // độ dài base64url không hợp lệ
    expect(decodeBackup(`LSBV2.${odd}.${crc32Hex(enc(odd))}`)).toEqual({ ok: false, error: 'decode' });
  });
  it('phiên bản mới hơn game → lỗi version_newer (tiền tố hoặc bên trong)', () => {
    const p = utf8ToBase64url(JSON.stringify({ ...defaultSave(), version: SAVE_VERSION + 1 }));
    expect(decodeBackup(`LSBV${SAVE_VERSION + 1}.${p}.${crc32Hex(enc(p))}`)).toEqual({ ok: false, error: 'version_newer' });
    expect(decodeBackup(`LSBV${SAVE_VERSION}.${p}.${crc32Hex(enc(p))}`)).toEqual({ ok: false, error: 'version_newer' });
    expect(decodeBackup(`LSBV99.${p}.00000000`)).toEqual({ ok: false, error: 'version_newer' });
  });
  it('tiền tố phiên bản không khớp dữ liệu bên trong → bị từ chối', () => {
    const code = encodeBackup(richSave(), { stripPhotos: true });
    expect(decodeBackup(code.replace(new RegExp('^LSBV' + SAVE_VERSION), 'LSBV' + (SAVE_VERSION - 1)))).toEqual({ ok: false, error: 'format' });
  });
  it('mã sao lưu v2 (bản giai đoạn 1 đang chạy) vẫn nhập được ở v3: giữ tiến trình, trường mới rỗng', () => {
    const v2 = { ...richSave(), version: 2 } as Record<string, unknown>;
    delete v2.classLink;
    delete v2.mystery;
    const st = { ...(v2.stats as Record<string, unknown>) };
    delete st.visitedTiers;
    v2.stats = st;
    const p = utf8ToBase64url(JSON.stringify(v2));
    const r = decodeBackup(`LSBV2.${p}.${crc32Hex(enc(p))}`);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.version).toBe(SAVE_VERSION);
    expect(r.data.species).toEqual(richSave().species);
    expect(r.data.green).toBe(richSave().green);
    expect(r.data.classLink).toBeNull();
    expect(r.data.mystery).toEqual([]);
    expect(r.data.stats.visitedTiers).toEqual([]);
  });
  it('mã sao lưu v3 (bản giai đoạn 2) vẫn nhập được ở v4: giữ tiến trình + lớp đã vào, story/events rỗng', () => {
    const v3 = { ...richSave(), version: 3 } as Record<string, unknown>;
    delete v3.story;
    delete v3.events;
    const p = utf8ToBase64url(JSON.stringify(v3));
    const r = decodeBackup(`LSBV3.${p}.${crc32Hex(enc(p))}`);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.version).toBe(SAVE_VERSION);
    expect(r.data.species).toEqual(richSave().species);
    expect(r.data.green).toBe(richSave().green);
    expect(r.data.classLink).toEqual(richSave().classLink);
    expect(r.data.story).toEqual({ chapters: {}, active: null });
    expect(r.data.events).toEqual({ seen: {}, progress: {}, counted: {}, claimed: {} });
  });
  it('không bao giờ ném lỗi', () => {
    for (const x of [null, undefined, 42, {}, [], 'LSBV', 'LSBV2.', 'LSBV2.a.b', '.'.repeat(50)]) {
      expect(() => decodeBackup(x as unknown as string)).not.toThrow();
      expect(decodeBackup(x as unknown as string).ok).toBe(false);
    }
  });
});

describe('mã sao lưu của phiên bản cũ (v1)', () => {
  /** Đúng định dạng lưu của game trước giai đoạn 1 (khóa "lan-sau-save-v1"). */
  const V1 = {
    version: 1,
    research: 1234,
    researchTotal: 2000,
    green: 85,
    species: {
      ca_khoang_co: { count: 4, bestStars: 3, photo: 'data:image/jpeg;base64,AAAA', firstSeen: 1762700000000 },
      sao_bien_gai: { count: 1, bestStars: 2, firstSeen: 1762700001000 },
    },
    upgrades: { tank: 2, scanner: 1 },
    achievements: { first_dive: 1762700000000 },
    stats: { dives: 7, divesByRegion: { mien_trung: 7 }, trashTotal: 31, noCoralStreak: 2, touchedDanger: ['ca_mao_tien'], scanned: [], deepestTier: 2, photos: 15 },
    settings: { volume: 0.5, music: 0.3, quality: 'low', tutorial: false },
    tutorialDone: true,
  };
  const v1Code = (raw: unknown) => {
    const p = utf8ToBase64url(JSON.stringify(raw));
    return `LSBV1.${p}.${crc32Hex(enc(p))}`;
  };
  it('LSBV1 + JSON v1 → migrate đúng sang v2', () => {
    const r = decodeBackup(v1Code(V1));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data).toEqual(migrate(structuredClone(V1)));
    expect(r.data.version).toBe(SAVE_VERSION);
    expect(r.data.research).toBe(1234);
    expect(r.data.green).toBe(85);
    expect(r.data.greenTotal).toBe(85);
    expect(r.data.species).toEqual(V1.species);
    expect(r.data.upgrades).toEqual(V1.upgrades);
    expect(r.data.stats.threeStarPhotos).toBe(1);
    expect(r.data.onboardingDone).toBe(true);
    expect(r.data.daily).toBeNull();
    expect(r.data.shop).toEqual({});
  });
  it('JSON v1 rất cũ thiếu trường "version" vẫn đọc được với tiền tố LSBV1', () => {
    const { version, ...old } = structuredClone(V1);
    void version;
    const r = decodeBackup(v1Code(old));
    expect(r.ok && r.data.species).toEqual(V1.species);
  });
  it('mã v1 → v2 → xuất lại → nhập lại vẫn giữ nguyên', () => {
    const r1 = decodeBackup(v1Code(V1));
    if (!r1.ok) throw new Error('v1 phải đọc được');
    const r2 = decodeBackup(encodeBackup(r1.data));
    expect(r2).toEqual({ ok: true, data: r1.data });
  });
});

describe('tiện ích', () => {
  it('tên file theo ngày', () => {
    expect(backupFileName(new Date(2026, 0, 5, 23, 59))).toBe('lan-sau-sao-luu-20260105.txt');
    expect(backupFileName(new Date(2026, 0, 5, 23, 59), 'en')).toBe('deep-dive-backup-20260105.txt');
  });
  it('tóm tắt bộ lưu', () => {
    expect(summarize(richSave())).toEqual({ species: 3, photos: 2, green: 37, greenTotal: 412, research: 4321, dives: 12, badges: 2, streakBest: 9 });
  });
});
