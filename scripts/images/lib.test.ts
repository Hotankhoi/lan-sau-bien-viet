import { describe, expect, it } from 'vitest';
import {
  dropEmails,
  CHANGES_NOTE,
  RateLimiter,
  buildCredit,
  commonsCandidates,
  creditProblems,
  esc,
  inatAttributionConsistent,
  inatCandidates,
  inatPickTaxon,
  mergeCandidates,
  renderReviewHtml,
  retryDelayMs,
  safeUrl,
  stripHtml,
  type Candidate,
  type CommonsPage,
} from './lib';

const T = 'Hippocampus kuda';

function photo(id: number, license_code: string | null, attribution: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    license_code,
    attribution,
    url: `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/square.jpg`,
    large_url: `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/large.jpg`,
    original_dimensions: { width: 2048, height: 1536 },
    flags: [],
    ...extra,
  };
}

describe('stripHtml / esc / safeUrl', () => {
  it('bỏ thẻ HTML và giải mã thực thể', () => {
    expect(stripHtml('<a href="https://x">Emőke&nbsp;Dénes</a>')).toBe('Emőke Dénes');
    expect(stripHtml('<bdi><a>Jordan</a> &amp; Evermann</bdi>')).toBe('Jordan & Evermann');
    expect(stripHtml('A&#39;s &#x41;')).toBe("A's A");
    expect(stripHtml(undefined)).toBe('');
  });
  it('bỏ email khỏi dòng tác giả, giữ tên', () => {
    expect(dropEmails('Tran Van B, tacgia.anh@example.com')).toBe('Tran Van B');
    expect(dropEmails('Jane Doe (jane.doe@example.org)')).toBe('Jane Doe');
    expect(dropEmails('(c) An Nguyen, some rights reserved (CC BY)')).toBe('(c) An Nguyen, some rights reserved (CC BY)');
    expect(dropEmails('mailto:x@y.com')).toBe('');
  });
  it('thoát HTML', () => expect(esc('<img onerror="x">&\'')).toBe('&lt;img onerror=&quot;x&quot;&gt;&amp;&#39;'));
  it('chỉ nhận URL http(s)', () => {
    expect(safeUrl('https://commons.wikimedia.org/wiki/File:A.jpg')).toBe('https://commons.wikimedia.org/wiki/File:A.jpg');
    expect(safeUrl('//upload.wikimedia.org/a.jpg')).toBe('https://upload.wikimedia.org/a.jpg');
    expect(safeUrl('javascript:alert(1)')).toBe('');
    expect(safeUrl('https://x/"onmouseover=1')).toBe('');
    expect(safeUrl(null)).toBe('');
  });
});

describe('iNaturalist', () => {
  it('chọn đúng taxon bậc loài, tên khớp chính xác, còn hiệu lực', () => {
    const results = [
      { id: 1, name: 'Hippocampus', rank: 'genus', is_active: true },
      { id: 2, name: 'Hippocampus kuda', rank: 'species', is_active: true },
      { id: 3, name: 'Hippocampus kelloggi', rank: 'species', is_active: true },
    ];
    expect(inatPickTaxon(results, T)?.id).toBe(2);
    expect(inatPickTaxon([{ id: 2, name: 'Hippocampus kuda', rank: 'species', is_active: false }], T)).toBeNull();
    expect(inatPickTaxon([{ id: 9, name: 'Acanthaster solaris', rank: 'species', is_active: true }], 'Acanthaster planci')).toBeNull();
    expect(inatPickTaxon(results, 'Hapalochlaena sp.')).toBeNull();
    // trùng 2 taxon cùng tên → không đoán
    expect(inatPickTaxon([results[1], { ...results[1], id: 5 }], T)).toBeNull();
    expect(inatPickTaxon('lạ', T)).toBeNull();
  });

  it('attribution phải khớp giấy phép', () => {
    expect(inatAttributionConsistent('cc-by', '(c) A, some rights reserved (CC BY), uploaded by A')).toBe(true);
    expect(inatAttributionConsistent('cc-by', '(c) A, some rights reserved (CC BY-NC), uploaded by A')).toBe(false);
    expect(inatAttributionConsistent('cc-by-sa', '(c) A, some rights reserved (CC BY-SA)')).toBe(true);
    expect(inatAttributionConsistent('cc0', 'A, no rights reserved (CC0)')).toBe(true);
    expect(inatAttributionConsistent('cc-by', '(c) A, all rights reserved')).toBe(false);
    expect(inatAttributionConsistent('pd', 'A, no known copyright restrictions (public domain)')).toBe(false);
  });

  it('từ chối "pd" của iNat (no known copyright restrictions – có thể là tranh vẽ cổ)', () => {
    const r = inatCandidates({ id: 2, name: T, rank: 'species', taxon_photos: [{ taxon_id: 2, photo: photo(30, 'pd', 'Kawahara Keiga, no known copyright restrictions (public domain)') }] }, T);
    expect(r.ok).toEqual([]);
    expect(r.rejected[0].reason).toContain('no known copyright restrictions');
  });

  it('lọc taxon_photos: chỉ CC0/CC BY/CC BY-SA của đúng taxon; giữ thứ tự; thêm default_photo; bỏ trùng', () => {
    const taxon = {
      id: 2,
      name: 'Hippocampus kuda',
      rank: 'species',
      taxon_photos: [
        { taxon_id: 2, photo: photo(10, 'cc-by-nc', '(c) A, some rights reserved (CC BY-NC)') },
        { taxon_id: 2, photo: photo(11, null, '(c) B, all rights reserved') },
        { taxon_id: 2, photo: photo(12, 'cc-by', '(c) C, some rights reserved (CC BY), uploaded by C') },
        { taxon_id: 99, taxon: { name: 'Hippocampus kuda kuda', rank: 'subspecies' }, photo: photo(13, 'cc-by', '(c) D, some rights reserved (CC BY)') },
        { taxon_id: 2, photo: photo(14, 'cc-by-sa', '(c) E, some rights reserved (CC BY-SA)') },
        { taxon_id: 2, photo: photo(15, 'cc-by', '(c) F, some rights reserved (CC BY)', { flags: [{ id: 1 }] }) },
        { taxon_id: 2, photo: photo(16, 'cc-by-nd', '(c) G, some rights reserved (CC BY-ND)') },
        { taxon_id: 2, photo: photo(17, 'cc-by', '(c) H, some rights reserved (CC BY-NC)') },
        { taxon_id: 2, photo: photo(18, 'cc0', 'I, no rights reserved (CC0)', { original_dimensions: { width: 200, height: 150 } }) },
      ],
      default_photo: photo(12, 'cc-by', '(c) C, some rights reserved (CC BY), uploaded by C'),
    };
    const r = inatCandidates(taxon, T);
    expect(r.ok.map((c) => c.sourceUrl)).toEqual(['https://www.inaturalist.org/photos/12', 'https://www.inaturalist.org/photos/14']);
    expect(r.ok[0]).toMatchObject({
      source: 'inaturalist',
      imageUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/12/large.jpg',
      author: '(c) C, some rights reserved (CC BY), uploaded by C',
      license: 'CC BY 4.0',
      licenseCode: 'cc-by',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    });
    expect(r.ok[1].licenseCode).toBe('cc-by-sa');
    const reasons = r.rejected.map((x) => x.reason).join(' | ');
    expect(reasons).toContain('cc-by-nc');
    expect(reasons).toContain('all rights reserved');
    expect(reasons).toContain('taxon khác');
    expect(reasons).toContain('gắn cờ');
    expect(reasons).toContain('cc-by-nd');
    expect(reasons).toContain('không khớp giấy phép');
    expect(reasons).toContain('quá nhỏ');
    expect(r.rejected).toHaveLength(7);
  });

  it('taxon sai tên → không có ứng viên', () => {
    const r = inatCandidates({ id: 3, name: 'Hippocampus comes', rank: 'species', taxon_photos: [{ taxon_id: 3, photo: photo(1, 'cc0', 'A, no rights reserved (CC0)') }] }, T);
    expect(r.ok).toEqual([]);
  });

  it('dựng URL cỡ large từ url square khi thiếu large_url', () => {
    const p = { ...photo(20, 'cc0', 'A, no rights reserved (CC0)'), large_url: undefined };
    const r = inatCandidates({ id: 2, name: T, rank: 'species', taxon_photos: [{ taxon_id: 2, photo: p }] }, T);
    expect(r.ok[0].imageUrl).toBe('https://inaturalist-open-data.s3.amazonaws.com/photos/20/large.jpg');
    expect(r.ok[0].licenseUrl).toBe('https://creativecommons.org/publicdomain/zero/1.0/');
  });
});

function page(title: string, license: string, opts: { cats?: string; artist?: string; mime?: string; w?: number; h?: number; licenseUrl?: string; assess?: string } = {}): CommonsPage {
  const ext: Record<string, { value: string }> = {
    LicenseShortName: { value: license },
    Artist: { value: opts.artist ?? '<a href="https://x">Tác giả A</a>' },
    Categories: { value: opts.cats ?? `${T}|Photographs by A` },
    Assessments: { value: opts.assess ?? '' },
  };
  if (opts.licenseUrl !== undefined) ext.LicenseUrl = { value: opts.licenseUrl };
  return {
    title,
    imageinfo: [
      {
        mime: opts.mime ?? 'image/jpeg',
        width: opts.w ?? 2000,
        height: opts.h ?? 1500,
        url: `https://upload.wikimedia.org/x/${encodeURIComponent(title)}`,
        thumburl: `https://upload.wikimedia.org/thumb/${encodeURIComponent(title)}/1280px.jpg`,
        descriptionurl: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(title.replace(/^File:/, '').replace(/ /g, '_'))}`,
        extmetadata: ext,
      },
    ],
  };
}

describe('Wikimedia Commons', () => {
  it('nhận CC BY/CC BY-SA/CC0/PD đúng loài; từ chối NC, ND, GFDL, không rõ tác giả, sai loài, hình vẽ, ảnh AI…', () => {
    const pages = {
      a: page('File:Hippocampus kuda 1.jpg', 'CC BY-SA 4.0', { licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0' }),
      b: page('File:Aquarium photo.jpg', 'CC BY 2.0', { licenseUrl: 'https://creativecommons.org/licenses/by/2.0' }),
      c: page('File:Sea horse.jpg', 'Public domain', { cats: `${T}|PD-self` }),
      d: page('File:Hippocampus kuda 2.jpg', 'CC0', {}),
      e: page('File:Hippocampus kuda 3.jpg', 'CC BY-NC 2.0'),
      f: page('File:Hippocampus kuda 4.jpg', 'CC BY-ND 4.0'),
      g: page('File:Hippocampus kuda 5.jpg', 'GFDL'),
      h: page('File:Hippocampus kuda 6.jpg', 'CC BY 4.0', { artist: '' }),
      i: page('File:Hippocampus comes.jpg', 'CC BY 4.0', { cats: 'Hippocampus comes' }),
      j: page('File:FMIB 42401 Hippocampus kuda.jpeg', 'Public domain', { cats: `${T}|Images from the Freshwater and Marine Image Bank` }),
      k: page('File:Hippocampus kuda drawing.jpg', 'CC BY 4.0'),
      l: page('File:Hippocampus kuda 7.jpg', 'CC BY 4.0', { cats: `${T}|AI-generated images` }),
      m: page('File:Hippocampus kuda 8.png', 'CC BY 4.0', { mime: 'image/png' }),
      n: page('File:Hippocampus kuda 9.jpg', 'CC BY 4.0', { w: 300, h: 200 }),
      o: page('File:Hippocampus kuda 10.jpg', 'CC BY 4.0', { licenseUrl: 'https://creativecommons.org/licenses/by-nc/4.0' }),
      p: page('File:Hippocampus kuda kuda 11.jpg', 'CC BY 4.0', { cats: 'Hippocampus kuda kuda' }),
      q: page('File:Zoo sign.jpg', 'CC BY 4.0', { cats: `${T}|Zoo signs` }),
      r: page('File:Hippocampus kuda dried market.jpg', 'CC BY 4.0'),
      s: page('File:Hippocampus kuda 12.jpg', 'All rights reserved'),
      t: page('File:Hippocampus kuda 13.jpg', 'CC BY 4.0', { artist: 'Unknown author' }),
      u: page('File:Parasite fig2 FIG 2 Cestoda in Hippocampus kuda.JPG', 'CC BY 4.0'),
    };
    const r = commonsCandidates(pages, T);
    expect(r.ok.map((c) => c.title).sort()).toEqual(['Aquarium photo.jpg', 'Hippocampus kuda 1.jpg', 'Hippocampus kuda 2.jpg', 'Sea horse.jpg']);
    expect(r.rejected).toHaveLength(17);
    const byTitle = new Map(r.ok.map((c) => [c.title, c]));
    expect(byTitle.get('Hippocampus kuda 1.jpg')).toMatchObject({
      source: 'wikimedia',
      license: 'CC BY-SA 4.0',
      licenseCode: 'cc-by-sa',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      author: 'Tác giả A',
    });
    expect(byTitle.get('Aquarium photo.jpg')).toMatchObject({ license: 'CC BY 2.0', licenseUrl: 'https://creativecommons.org/licenses/by/2.0/' });
    expect(byTitle.get('Sea horse.jpg')).toMatchObject({ license: 'Public Domain', licenseCode: 'pd', licenseUrl: 'https://creativecommons.org/publicdomain/mark/1.0/' });
    expect(byTitle.get('Hippocampus kuda 2.jpg')?.licenseCode).toBe('cc0');
    for (const c of r.ok) expect(c.sourceUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  });

  it('xếp ảnh được đánh giá chất lượng lên trước', () => {
    const r = commonsCandidates([page('File:Hippocampus kuda a.jpg', 'CC BY 4.0'), page('File:Hippocampus kuda b.jpg', 'CC BY 4.0', { assess: 'quality' })], T);
    expect(r.ok[0].title).toBe('Hippocampus kuda b.jpg');
  });

  it('đích không ở bậc loài → không nhận gì', () => {
    expect(commonsCandidates([page('File:Hapalochlaena sp. 1.jpg', 'CC0', { cats: 'Hapalochlaena sp.' })], 'Hapalochlaena sp.').ok).toEqual([]);
  });
});

describe('ghép ứng viên, ghi nguồn, trang duyệt', () => {
  const cand = (src: Candidate['source'], n: number): Candidate => ({
    source: src,
    imageUrl: `https://img/${src}/${n}.jpg`,
    sourceUrl: src === 'inaturalist' ? `https://www.inaturalist.org/photos/${n}` : `https://commons.wikimedia.org/wiki/File:${n}.jpg`,
    author: `Tác giả ${n}`,
    license: 'CC BY 4.0',
    licenseCode: 'cc-by',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    title: `${n}`,
    score: 0,
  });

  it('iNat trước, Commons bổ sung, tối đa 3, bỏ trùng', () => {
    const m = mergeCandidates([cand('inaturalist', 1)], [cand('wikimedia', 2), cand('wikimedia', 3), cand('wikimedia', 4)]);
    expect(m.map((c) => c.title)).toEqual(['1', '2', '3']);
    expect(mergeCandidates([cand('inaturalist', 1), cand('inaturalist', 1)], []).length).toBe(1);
  });

  it('buildCredit đủ trường, chưa duyệt, ghi chú thay đổi', () => {
    const c = buildCredit('ca_ngua_den', cand('inaturalist', 5), '2026-11-26T00:00:00.000Z');
    expect(c).toEqual({
      speciesId: 'ca_ngua_den',
      file: 'species/ca_ngua_den.webp',
      thumb: 'species/ca_ngua_den-thumb.webp',
      author: 'Tác giả 5',
      license: 'CC BY 4.0',
      licenseCode: 'cc-by',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      sourceUrl: 'https://www.inaturalist.org/photos/5',
      source: 'inaturalist',
      changes: CHANGES_NOTE,
      retrievedAt: '2026-11-26T00:00:00.000Z',
      verifiedByHuman: false,
    });
    expect(creditProblems(c)).toEqual([]);
    expect(creditProblems({ ...c, licenseCode: 'cc-by-nc' as never })).not.toEqual([]);
    expect(creditProblems({ ...c, author: '' })).toContain('thiếu author');
    expect(creditProblems({ ...c, sourceUrl: 'https://example.com/a.jpg' })).not.toEqual([]);
  });

  it('trang duyệt thoát dữ liệu từ API, dùng đường dẫn tương đối ../public/, link mở tab mới an toàn', () => {
    const credit = buildCredit('ca_ngua_den', { ...cand('wikimedia', 7), author: '<script>alert(1)</script>' }, '2026-11-26T00:00:00.000Z');
    const html = renderReviewHtml(
      {
        generatedAt: '2026-11-26',
        entries: [
          {
            id: 'ca_ngua_den',
            nameVi: 'Cá ngựa đen',
            nameSci: T,
            status: 'ok',
            candidates: [
              { ...cand('wikimedia', 7), author: 'x' },
              { ...cand('inaturalist', 8), preview: 'scripts/images/.cache/ca_ngua_den/cand-2.webp' },
            ],
            rejectedCount: { inaturalist: 0, wikimedia: 0 },
            rejectedSample: [],
          },
          {
            id: 'bach_tuoc_dom_xanh',
            nameVi: 'Bạch tuộc đốm xanh',
            nameSci: 'Hapalochlaena sp.',
            status: 'skipped_not_species',
            reason: 'không ở bậc loài',
            candidates: [],
            rejectedCount: { inaturalist: 0, wikimedia: 0 },
            rejectedSample: [],
          },
        ],
      },
      [credit],
    );
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('src="../public/species/ca_ngua_den.webp"');
    expect(html).toContain('src="../scripts/images/.cache/ca_ngua_den/cand-2.webp"');
    expect(html).toContain('href="https://www.inaturalist.org/photos/8"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('Chưa có ảnh thật – đang cập nhật');
    expect(html).toContain('(1/2 loài có ảnh)');
  });
});

describe('giới hạn tần suất + thử lại', () => {
  it('≤ 1 request/giây cho mỗi máy chủ, máy chủ khác không phải chờ', async () => {
    let now = 0;
    const waits: number[] = [];
    const rl = new RateLimiter(
      1000,
      () => now,
      async (ms) => {
        waits.push(ms);
        now += ms;
      },
    );
    await rl.wait('a');
    await rl.wait('a');
    await rl.wait('b');
    await rl.wait('a');
    expect(waits).toEqual([1000, 1000]);
  });
  it('thời gian chờ thử lại', () => {
    expect(retryDelayMs(1)).toBe(3000);
    expect(retryDelayMs(2)).toBe(10000);
    expect(retryDelayMs(3)).toBe(30000);
    expect(retryDelayMs(1, '5')).toBe(5000);
    expect(retryDelayMs(1, '999')).toBe(60000);
  });
});
