import { describe, expect, it } from 'vitest';
import { countIssues, unlockGap, validateTheme, type ThemeFiles, type ThemeIssue } from './theme';

/** PNG 1×1 RGBA thật */
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));
/** PNG 1×1 RGB (không kênh trong suốt): đổi byte color type (25) thành 2 */
const PNG_RGB = PNG.slice();
PNG_RGB[25] = 2;
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 256"><path d="M0 0h10v10z"/></svg>';

const sp = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  nameVi: `Loài ${id}`,
  nameSci: 'CAN_XAC_MINH',
  nameEn: `Species ${id}`,
  region: 'vung_a',
  tier: 1,
  rarity: 'thuong_gap',
  danger: 'an_toan',
  iucn: 'NE',
  sizeCm: 20,
  behavior: 'wander',
  ecosystem: 'he_a',
  redBookVN: false,
  visual: 'hình mẫu',
  appearance: 'CAN_XAC_MINH',
  description: 'CAN_XAC_MINH',
  funFact: 'CAN_XAC_MINH',
  ecoRole: 'CAN_XAC_MINH',
  ...extra,
});

const regionText = { name: 'Vùng A', short: 'A', label: 'Vùng A', mood: 'm', blurb: 'b' };
const tierText = { name: 'Tầng', range: '0–30 m' };

/** Chủ đề nhỏ nhất hợp lệ (1 vùng, 1 tầng, 2 loài: một SVG, một PNG) */
function base(): ThemeFiles {
  return {
    dirId: 'thu',
    json: {
      'theme.json': {
        id: 'thu',
        schema: 1,
        defaultRegion: 'vung_a',
        regions: [{ id: 'vung_a', tiers: [1], map: { lon: 106, lat: 10 } }],
        tiers: { '1': { depthTop: 0, depthBottom: 30 }, '2': { depthTop: 30, depthBottom: 200 }, '3': { depthTop: 200, depthBottom: 900 } },
        ecosystemIcons: { he_a: '🌿' },
      },
      'species.json': [sp('loai_a'), sp('loai_b', { art: { animation: 'eel' } })],
      'ecosystems.json': [{ id: 'he_a', name: 'Hệ A', summary: 'CAN_XAC_MINH', threats: 'CAN_XAC_MINH' }],
      'questions.json': { questions: [] },
      'image-credits.json': [],
      'prepost-questions.json': [],
      'lesson-tasks.json': [{ id: 'nv_a', region: 'vung_a', tier: 1, titleKey: 'theme.task.nv_a', descKey: 'theme.task.nv_a_desc', goal: { kind: 'photo_species', count: 2 }, minutes: 10 }],
      'reviewers.json': { global: null, species: {} },
      'missions.json': [{ id: 'm1', titleKey: 'progress.mission.photo_any_3', goal: { kind: 'photo_species', count: 2 }, reward: 10 }],
      'badges.json': [{ id: 'b1', icon: '🌿', nameKey: 'theme.badge.b1', descKey: 'theme.badge.b1', rule: { kind: 'species_group', group: 'ecosystem', value: 'he_a' } }],
      'achievements.json': [{ id: 'first_dive', name: 'Lặn', desc: 'Lặn lần đầu', icon: '🤿' }],
    },
    artFiles: ['loai_a.svg', 'loai_b.png'],
    svgText: { 'loai_a.svg': SVG },
    images: { 'loai_b.png': { head: PNG, bytes: PNG.length } },
    environmentDirs: [],
    i18n: {
      vi: { theme: { region: { vung_a: regionText }, tier: { '1': tierText, '2': tierText, '3': tierText }, task: { nv_a: 'Nhiệm vụ A', nv_a_desc: 'Mô tả' }, badge: { b1: 'Huy hiệu' } } },
      en: { theme: { region: { vung_a: regionText }, tier: { '1': tierText, '2': tierText, '3': tierText } } },
    },
    engineI18n: { progress: { mission: { photo_any_3: 'Chụp {n} loài' } }, teacher: { err: { stem_empty: 'Câu hỏi đang trống' } }, journal: {} },
    publicExists: (p) => p === 'species/loai_a.webp' || p === 'species/loai_a-thumb.webp',
    achievementRules: { first_dive: { species: [], regions: [] }, anemone_friend: { species: ['ca_khoang_co'], regions: [] }, explorer_bac_bo: { species: [], regions: ['bac_bo'] } },
    upgradeIds: ['tank', 'sub', 'lamp'],
    rulesRegionIds: ['vung_a'],
  };
}

const errors = (list: ThemeIssue[]) => list.filter((i) => i.level === 'error');
const warnings = (list: ThemeIssue[]) => list.filter((i) => i.level === 'warning');
/** sửa chủ đề mẫu rồi kiểm tra */
function run(edit: (f: ThemeFiles) => void): ThemeIssue[] {
  const f = base();
  edit(f);
  return validateTheme(f);
}
const has = (list: ThemeIssue[], re: RegExp, level: ThemeIssue['level'] = 'error') => list.some((i) => i.level === level && re.test(`${i.where}: ${i.message}`));
const json = <T = Record<string, unknown>>(f: ThemeFiles, file: keyof ThemeFiles['json']) => f.json[file] as T;

describe('validateTheme – chủ đề hợp lệ', () => {
  it('chủ đề nhỏ nhất không có lỗi', () => {
    const list = validateTheme(base());
    expect(errors(list)).toEqual([]);
    expect(countIssues(list).error).toBe(0);
    // thông báo dễ hiểu: loài có CAN_XAC_MINH, vùng dùng môi trường dự phòng
    expect(has(list, /CAN_XAC_MINH/, 'warning')).toBe(true);
    expect(has(list, /environment\/vung_a\/.*dự phòng/, 'info')).toBe(true);
  });
});

describe('validateTheme – bắt lỗi', () => {
  it('thiếu file / JSON hỏng', () => {
    const list = run((f) => {
      delete f.json['missions.json'];
      f.jsonErrors = { 'badges.json': 'Unexpected token' };
      delete f.json['badges.json'];
    });
    expect(has(list, /^missions\.json: thiếu file/)).toBe(true);
    expect(has(list, /^badges\.json: không đọc được JSON/)).toBe(true);
  });

  it('theme.json: id lệch thư mục, schema, vùng, tầng, màu, bản đồ, mở khóa', () => {
    const list = run((f) => {
      const m = json(f, 'theme.json');
      m.id = 'khac';
      m.schema = 2;
      m.defaultRegion = 'khong_co';
      m.regions = [
        {
          id: 'vung_a',
          tiers: [1],
          water: { shallow: 'xanh', deep: '#000', haze: '#fff' },
          seabed: { sandTop: '#fff', sandBot: '#fff', rock: '#fff', plant: '#fff', coral: [] },
          map: { lon: 500, lat: 0 },
          unlock: { species: 0, upgrades: { tank: 0, bay: 1 } },
        },
        { id: 'vung_a', tiers: [4] },
        { id: 'Vùng B', tiers: [1] },
      ];
      (m.tiers as Record<string, unknown>)['3'] = { depthTop: 300, depthBottom: 100 };
    });
    expect(has(list, /phải trùng tên thư mục "thu"/)).toBe(true);
    expect(has(list, /"schema" phải là 1/)).toBe(true);
    expect(has(list, /"defaultRegion"/)).toBe(true);
    expect(has(list, /\[vung_a\]: trùng id vùng/)).toBe(true);
    expect(has(list, /"tiers" phải là mảng các tầng/)).toBe(true);
    expect(has(list, /id vùng "Vùng B" không hợp lệ/)).toBe(true);
    expect(has(list, /"water\.shallow" phải là màu hex/)).toBe(true);
    expect(has(list, /"seabed\.coral"/)).toBe(true);
    expect(has(list, /"map" phải là/)).toBe(true);
    expect(has(list, /"unlock\.species"/)).toBe(true);
    expect(has(list, /"unlock\.upgrades\.tank"/)).toBe(true);
    expect(has(list, /nâng cấp "bay" không có trong engine/)).toBe(true);
    expect(has(list, /"tiers\.3"/)).toBe(true);
  });

  it('i18n: thiếu tên vùng/tầng (vi = lỗi, en = cảnh báo); tên mảng trùng engine', () => {
    const list = run((f) => {
      delete (f.i18n.vi!.theme as { region: Record<string, unknown> }).region.vung_a;
      (f.i18n.en!.theme as { tier: Record<string, unknown> }).tier['2'] = {};
      f.i18n.vi!.journal = {};
    });
    expect(has(list, /i18n\/vi\/theme\.json: thiếu "region\.vung_a\.name"/)).toBe(true);
    expect(has(list, /i18n\/en\/theme\.json: thiếu "tier\.2\.name"/, 'warning')).toBe(true);
    expect(has(list, /i18n\/vi\/journal\.json: tên mảng "journal" trùng/)).toBe(true);
  });

  it('species.json: id trùng/sai, vùng/tầng/hệ sinh thái không có, giá trị lạ, thiếu trường, thông số hình sai', () => {
    const list = run((f) => {
      f.json['species.json'] = [
        sp('loai_a'),
        sp('loai_a'),
        sp('Loài C'),
        sp('loai_d', { region: 'khong_co' }),
        sp('loai_e', { tier: 2 }),
        sp('loai_f', { rarity: 'sieu_hiem', danger: 'nguy_hiem', iucn: 'XX', behavior: 'bay', sizeCm: 0, ecosystem: 'khac', redBookVN: 'khong' }),
        sp('loai_g', { description: '', nameVi: 'CAN_XAC_MINH', art: { animation: 'bay' } }),
      ];
    });
    expect(has(list, /\[loai_a\]: trùng id/)).toBe(true);
    expect(has(list, /\[Loài C\]: id chỉ gồm/)).toBe(true);
    expect(has(list, /\[loai_d\]: "region" = "khong_co"/)).toBe(true);
    expect(has(list, /\[loai_e\]: vùng "vung_a" không có tầng 2/)).toBe(true);
    for (const k of ['rarity', 'danger', 'iucn', 'behavior', 'sizeCm', 'ecosystem', 'redBookVN', 'dangerNote']) expect(has(list, new RegExp(`\\[loai_f\\]: .*${k}`)), k).toBe(true);
    expect(has(list, /\[loai_g\]: thiếu "description"/)).toBe(true);
    expect(has(list, /\[loai_g\]: "nameVi" là tên hiển thị/)).toBe(true);
    expect(has(list, /\[loai_g\]: "art\.animation"/)).toBe(true);
  });

  it('art/: ảnh jpg bị từ chối, SVG có script, ảnh hỏng/quá nặng/không trong suốt, file thừa, loài chưa có hình', () => {
    const list = run((f) => {
      f.json['species.json'] = [sp('loai_a'), sp('loai_b'), sp('loai_c'), sp('loai_d'), sp('loai_e')];
      f.artFiles = ['loai_a.svg', 'loai_b.png', 'loai_c.jpg', 'loai_d.png', 'loai_x.svg', 'loai_e.png', 'loai_e.svg', 'ghi-chu.txt'];
      f.svgText = { 'loai_a.svg': '<svg viewBox="0 0 10 10"><script>x</script><path d="M0 0"/></svg>', 'loai_x.svg': SVG, 'loai_e.svg': SVG };
      f.images = { 'loai_b.png': { head: new Uint8Array(40), bytes: 100 }, 'loai_d.png': { head: PNG_RGB, bytes: 2 * 1024 * 1024 }, 'loai_e.png': { head: PNG, bytes: 10 } };
    });
    expect(has(list, /art\/loai_a\.svg: có <script>/)).toBe(true);
    expect(has(list, /art\/loai_b\.png: không đọc được ảnh/)).toBe(true);
    expect(has(list, /art\/loai_c\.jpg: không nhận ảnh \.jpg/)).toBe(true);
    expect(has(list, /art\/loai_d\.png: ảnh nặng/)).toBe(true);
    expect(has(list, /art\/loai_d\.png: ảnh không có kênh trong suốt/, 'warning')).toBe(true);
    expect(has(list, /art\/loai_x\.svg: không có loài "loai_x"/, 'warning')).toBe(true);
    expect(has(list, /art\/loai_e: có 2 file hình .* engine chỉ dùng loai_e\.svg/, 'warning')).toBe(true);
    expect(has(list, /art\/ghi-chu\.txt: file lạ/, 'warning')).toBe(true);
    expect(has(list, /1 loài chưa có hình.*loai_c/, 'warning')).toBe(true);
  });

  it('image-credits.json: loài không có, giấy phép NC/không khớp, link không https, thiếu tác giả, thiếu file ảnh', () => {
    const credit = {
      speciesId: 'loai_a',
      file: 'species/loai_a.webp',
      thumb: 'species/loai_a-thumb.webp',
      author: 'A',
      license: 'CC BY 4.0',
      licenseCode: 'cc-by',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:x.jpg',
      source: 'wikimedia',
      changes: '',
      retrievedAt: '2026-11-01T00:00:00Z',
      verifiedByHuman: true,
    };
    expect(errors(run((f) => (f.json['image-credits.json'] = [credit])))).toEqual([]);
    const list = run((f) => {
      f.json['image-credits.json'] = [
        { ...credit, speciesId: 'khong_co' },
        { ...credit, speciesId: 'loai_b', license: 'CC BY-NC 4.0', author: '', sourceUrl: 'http://x', licenseUrl: 'https://example.com', file: 'species/loai_b.webp', thumb: 'anh.webp', verifiedByHuman: false },
        credit,
        { ...credit, license: 'CC0 1.0' },
      ];
    });
    expect(has(list, /\[khong_co\]: "speciesId"/)).toBe(true);
    expect(has(list, /\[loai_b\]: "license" = "CC BY-NC 4\.0" không phải giấy phép được nhận/)).toBe(true);
    expect(has(list, /\[loai_b\]: "licenseUrl"/)).toBe(true);
    expect(has(list, /\[loai_b\]: "sourceUrl"/)).toBe(true);
    expect(has(list, /\[loai_b\]: "author"/)).toBe(true);
    expect(has(list, /\[loai_b\]: không thấy file public\/species\/loai_b\.webp/)).toBe(true);
    expect(has(list, /\[loai_b\]: "thumb"/)).toBe(true);
    expect(has(list, /\[loai_a\]: trùng loài/)).toBe(true);
    expect(has(list, /\[loai_a\]: "license" \(CC0 1\.0\) không khớp "licenseCode" \(cc-by\)/)).toBe(true);
    expect(has(list, /1 ảnh chưa được người duyệt/, 'warning')).toBe(true);
  });

  it('câu hỏi, kiểm tra trước/sau, nhiệm vụ, tiết học, huy hiệu trỏ tới loài/vùng/khóa chữ có thật', () => {
    const list = run((f) => {
      f.json['questions.json'] = { questions: [{ id: 'q1', speciesId: 'khong_co', level: 'nhan_biet', type: 'mcq4', stem: '', options: ['a', 'b', 'c', 'd'], answer: 0, explanation: 'x', reviewed: false }] };
      f.json['prepost-questions.json'] = [{ id: 'p1', speciesId: 'khong_co', stem: 'x', options: ['a', 'b', 'c'], answer: 5, explanation: 'x', reviewed: false }];
      f.json['missions.json'] = [{ id: 'm1', titleKey: 'progress.mission.khong_co', goal: { kind: 'photo_species', count: 0, region: 'khong_co' }, reward: 0 }];
      f.json['lesson-tasks.json'] = [{ id: 'nv_a', region: 'vung_a', tier: 3, titleKey: 'theme.task.nv_a', goal: { kind: 'photo_stars', count: 1, minStars: 1 }, minutes: 90 }];
      f.json['badges.json'] = [
        { id: 'b1', icon: '', nameKey: 'theme.badge.b1', descKey: 'theme.badge.b1', rule: { kind: 'species_group', group: 'region', value: 'khong_co' } },
        { id: 'b2', icon: 'x', nameKey: 'theme.badge.b1', descKey: 'theme.badge.b1', rule: { kind: 'species_group', group: 'tier', value: '1', count: 9 } },
        { id: 'b3', icon: 'x', nameKey: 'theme.badge.b1', descKey: 'theme.badge.b1', rule: { kind: 'species_group', group: 'protected' } },
      ];
    });
    expect(has(list, /questions\.json \[q1\]: subject:/)).toBe(true);
    expect(has(list, /questions\.json \[q1\]: stem: Câu hỏi đang trống/)).toBe(true); // mã lỗi dịch bằng chữ của engine
    expect(has(list, /prepost-questions\.json: \[p1\] đáp án ngoài khoảng/)).toBe(true);
    expect(has(list, /prepost-questions\.json: cần ít nhất 10 câu/, 'warning')).toBe(true);
    expect(has(list, /prepost-questions\.json \[p1\]: "speciesId"/)).toBe(true);
    expect(has(list, /missions\.json \[m1\]: khóa chữ "progress\.mission\.khong_co"/)).toBe(true);
    expect(has(list, /missions\.json \[m1\]: "goal\.count"/)).toBe(true);
    expect(has(list, /missions\.json \[m1\]: "goal\.region"/)).toBe(true);
    expect(has(list, /missions\.json \[m1\]: "reward"/)).toBe(true);
    expect(has(list, /lesson-tasks\.json \[nv_a\]: vùng "vung_a" không có tầng 3/)).toBe(true);
    expect(has(list, /lesson-tasks\.json \[nv_a\]: "goal\.minStars"/)).toBe(true);
    expect(has(list, /lesson-tasks\.json \[nv_a\]: "minutes"/)).toBe(true);
    expect(has(list, /lesson-tasks\.json \[nv_a\]: chưa có mô tả/, 'warning')).toBe(true);
    expect(has(list, /badges\.json \[b1\]: thiếu "icon"/)).toBe(true);
    expect(has(list, /badges\.json \[b1\]: "rule\.value" = "khong_co"/)).toBe(true);
    expect(has(list, /badges\.json \[b2\]: cần 9 loài nhưng nhóm chỉ có 2/)).toBe(true);
    expect(has(list, /badges\.json \[b3\]: nhóm không có loài nào/, 'warning')).toBe(true);
  });

  it('lesson-tasks rỗng là lỗi (màn Tạo tiết học cần ít nhất 1 nhiệm vụ)', () => {
    expect(
      has(
        run((f) => (f.json['lesson-tasks.json'] = [])),
        /lesson-tasks\.json: cần ít nhất 1/,
      ),
    ).toBe(true);
  });

  it('thành tựu: không có luật trong engine, cần loài/vùng không có trong chủ đề', () => {
    const list = run((f) => {
      f.json['achievements.json'] = [
        { id: 'first_dive', name: 'a', desc: 'b', icon: 'c' },
        { id: 'tu_che', name: 'a', desc: 'b', icon: 'c' },
        { id: 'anemone_friend', name: 'a', desc: 'b', icon: 'c' },
        { id: 'explorer_bac_bo', name: 'a', desc: 'b', icon: '' },
      ];
    });
    expect(has(list, /\[tu_che\]: engine không có luật/, 'warning')).toBe(true);
    expect(has(list, /\[anemone_friend\]: .*ca_khoang_co/, 'warning')).toBe(true);
    expect(has(list, /\[explorer_bac_bo\]: .*bac_bo.*đạt ngay/, 'warning')).toBe(true);
    expect(has(list, /\[explorer_bac_bo\]: thiếu "icon"/)).toBe(true);
  });

  it('cảnh báo vùng chưa có trong firestore.rules, thư mục environment thừa, tầng không có loài', () => {
    const list = run((f) => {
      f.rulesRegionIds = ['bac_bo'];
      f.environmentDirs = ['vung_khac'];
      json<{ regions: { tiers: number[] }[] }>(f, 'theme.json').regions[0].tiers = [1, 2];
    });
    expect(has(list, /firestore\.rules: vùng vung_a/, 'warning')).toBe(true);
    expect(has(list, /environment\/vung_khac\/: không thuộc vùng nào/, 'warning')).toBe(true);
    expect(has(list, /vùng "vung_a" tầng 2 chưa có loài nào/, 'warning')).toBe(true);
    expect(warnings(list).length).toBeGreaterThanOrEqual(3);
  });
});

describe('validateTheme – cốt truyện + sự kiện (tùy chọn)', () => {
  const who = [{ id: 'ts_a', avatar: '👩‍🔬', name: { vi: 'TS. A' }, role: { vi: 'Nhà khoa học' }, fictional: true }];
  const chap = (id: string, requires: string | null, order: number, goal: Record<string, unknown> = { kind: 'photo_list', species: ['loai_a'] }) => ({
    id,
    order,
    character: 'ts_a',
    requires,
    title: { vi: `Chương ${id}` },
    summary: { vi: 'Tóm tắt' },
    steps: [{ id: 'b1', title: { vi: 'Bước 1' }, task: { vi: 'Làm' }, dialog: [{ speaker: 'ts_a', text: { vi: 'Chào' } }], goal }],
    reward: { green: 10, title: { vi: 'Danh hiệu' } },
    reviewed: false,
    scienceStatus: 'CAN_XAC_MINH',
    sources: [],
  });
  const event = (id: string, start = '06-01', end = '06-08') => ({ id, icon: '🌊', start, end, title: { vi: id }, summary: { vi: 'Giới thiệu' }, reviewed: false, scienceStatus: 'CAN_XAC_MINH', sources: [] });

  it('không có thư mục story/ → bỏ qua, không lỗi', () => {
    const list = validateTheme(base());
    expect(list.some((i) => /^story|^events/.test(i.where))).toBe(false);
  });

  it('chương + nhân vật + sự kiện hợp lệ → không lỗi, cảnh báo nội dung chưa duyệt', () => {
    const list = run((f) => {
      f.story = { chapters: { 'ch1.json': chap('c1', null, 1), 'ch2.json': chap('c2', 'c1', 2) }, characters: who, events: [event('ev_a')] };
    });
    expect(errors(list)).toEqual([]);
    expect(has(list, /story.chapters.: 2 chương chưa duyệt/, 'warning')).toBe(true);
    expect(has(list, /events.json: 1 sự kiện chưa duyệt/, 'warning')).toBe(true);
    expect(has(list, /story: 2 chương, 1 nhân vật, 1 sự kiện/, 'info')).toBe(true);
  });

  it('bắt lỗi: nhân vật không hư cấu, chương trỏ loài/vùng/chương không có, ngày sự kiện sai', () => {
    const list = run((f) => {
      f.story = {
        chapters: {
          'ch1.json': chap('c1', null, 1, { kind: 'photo_list', species: ['loai_khong_co'] }),
          'ch2.json': chap('c2', 'c9', 2, { kind: 'dives', count: 1, region: 'vung_z' }),
        },
        characters: [{ ...who[0], fictional: false }],
        events: [event('ev_a', '02-30', '06-08')],
      };
    });
    expect(has(list, /story.characters.json: .*hư cấu/)).toBe(true);
    expect(has(list, /story.chapters.: .*loai_khong_co/)).toBe(true);
    expect(has(list, /story.chapters.: .*vung_z/)).toBe(true);
    expect(has(list, /story.chapters.: chương "c2".requires: không có chương "c9"/)).toBe(true);
    expect(has(list, /events.json: sự kiện "ev_a".start/)).toBe(true);
  });

  it('có chương nhưng thiếu characters.json → lỗi', () => {
    const list = run((f) => {
      f.story = { chapters: { 'ch1.json': chap('c1', null, 1) } };
    });
    expect(has(list, /story.characters.json: characters: cần ít nhất một nhân vật/)).toBe(true);
  });
});

describe('unlockGap – điều kiện mở vùng/tầng', () => {
  const level = (lv: Record<string, number>) => (id: string) => lv[id] ?? 0;
  it('không có luật hoặc đã đủ → null (mở)', () => {
    expect(unlockGap(null, 0, level({}))).toBeNull();
    expect(unlockGap(undefined, 0, level({}))).toBeNull();
    expect(unlockGap({ species: 6 }, 6, level({}))).toBeNull();
    expect(unlockGap({ species: 24, upgrades: { tank: 2 } }, 30, level({ tank: 3 }))).toBeNull();
  });
  it('còn thiếu → liệt kê số loài và từng nâng cấp', () => {
    expect(unlockGap({ species: 14 }, 3, level({}))).toEqual({ species: { have: 3, need: 14 }, upgrades: [] });
    expect(unlockGap({ species: 24, upgrades: { tank: 2 } }, 30, level({ tank: 1 }))).toEqual({ species: null, upgrades: [{ id: 'tank', have: 1, need: 2 }] });
    expect(unlockGap({ upgrades: { sub: 1, lamp: 1 } }, 0, level({ lamp: 1 }))).toEqual({ species: null, upgrades: [{ id: 'sub', have: 0, need: 1 }] });
  });
});
