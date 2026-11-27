/**
 * HỢP ĐỒNG DỮ LIỆU DÙNG CHUNG (giai đoạn 1).
 * Mọi luồng làm song song dựa vào file này. Chỉ agent chính được sửa.
 * Không import Phaser hay DOM ở đây: src/core/** là logic thuần, có test bằng Vitest.
 */

// ---------------------------------------------------------------------------
// Hằng số chung
// ---------------------------------------------------------------------------

/** Giá trị đặt cho trường nội dung chưa được xác minh. Giao diện hiện "Đang cập nhật". */
export const CAN_XAC_MINH = 'CAN_XAC_MINH' as const;
export type Unverified = typeof CAN_XAC_MINH;

/** Phiên bản dữ liệu lưu hiện tại. v1 = định dạng của game trước giai đoạn 1 (khóa "lan-sau-save-v1"). */
export const SAVE_VERSION = 2 as const;

/** Khung giờ đêm theo giờ máy: 18:00 → 05:59 */
export const NIGHT_START_HOUR = 18;
export const NIGHT_END_HOUR = 6;

/** Khóa ngày dạng "YYYYMMDD" theo giờ máy, ví dụ "20261126" */
export type DayKey = string;

export type RegionId = 'bac_bo' | 'mien_trung' | 'mien_nam' | 'khoi_xa';
export type Tier = 1 | 2 | 3;
export type GameRarity = 'thuong_gap' | 'it_gap' | 'hiem' | 'huyen_thoai';
export type Rarity3 = 'common' | 'uncommon' | 'rare';
export type ActiveTime = 'day' | 'night' | 'both';
export type BehaviorId = 'static' | 'buried' | 'drift' | 'shy' | 'school' | 'wander' | 'fast_pass' | 'camouflage' | 'curious' | 'deep_glow';

// ---------------------------------------------------------------------------
// Loài (mục 4.5) – bản "nhìn" dựng từ species.json, không phá dữ liệu cũ
// ---------------------------------------------------------------------------

export interface SourceRef {
  title: string;
  url?: string;
}

/**
 * Các trường MỚI có thể có trong species.json (đều tùy chọn để dữ liệu cũ vẫn hợp lệ).
 * Thiếu trường nào thì dùng giá trị mặc định an toàn (xem core/species.ts).
 */
export interface SpeciesJsonExtra {
  /** mặc định "both" khi chưa xác minh */
  activeTime?: ActiveTime;
  /** nguồn tham khảo của riêng loài; thiếu thì dùng danh sách nguồn chung của dự án */
  sources?: SourceRef[];
  /** ngày xác minh gần nhất (ISO) – null = chưa xác minh */
  lastVerified?: string | null;
}

/** Lược đồ mục 4.5 (dạng chuẩn hóa để giao diện và kiểm thử dùng). */
export interface SpeciesView {
  id: string;
  nameVi: string;
  /** giữ nguyên nếu đã có; không có thì CAN_XAC_MINH */
  nameSci: string;
  region: RegionId;
  depth: Tier;
  activeTime: ActiveTime;
  rarity: Rarity3;
  /** loài nhút nhát (behavior "shy") */
  shy: boolean;
  /** "Bạn có biết?" – lấy từ funFact */
  quickFact: string;
  /** "Đọc thêm" – lấy từ description + ecoRole sẵn có */
  details: string;
  /** manh mối tìm loài – ghép từ hệ sinh thái + gợi ý hành vi sẵn có */
  clue: string;
  /** điều kiện ảnh 3 sao (mã luật chơi, xem SpecialKind) */
  specialBehavior?: SpecialKind;
  conservation: {
    /** "Có" / "Không" / CAN_XAC_MINH */
    vnRedBook: string;
    /** mã IUCN ("LC", "VU"…) hoặc CAN_XAC_MINH */
    iucn: string;
    lastVerified: string | null;
  };
  sources: SourceRef[];
}

// ---------------------------------------------------------------------------
// Ảnh 3 sao (mục 5.3)
// ---------------------------------------------------------------------------

/**
 * Điều kiện "hành vi đặc biệt" cho ảnh 3 sao. Đây là LUẬT CHƠI (trạng thái trong game),
 * không phải nhận định khoa học về loài:
 *  - calm: sinh vật chưa hoảng (độ hoảng thấp) – dạy tiếp cận nhẹ nhàng
 *  - group: có ≥ 3 cá thể cùng loài trong khung
 *  - side: đang bơi ngang, thấy rõ toàn thân
 *  - approach: đang tự bơi lại gần thợ lặn
 *  - steady: thợ lặn giữ yên (gần như đứng im) lúc chụp
 *  - closeup: chụp cận cảnh (sinh vật chiếm nhiều khung)
 *  - emerged: đang nhô khỏi cát
 *  - lit: đang được đèn chiếu sáng rõ
 */
export type SpecialKind = 'calm' | 'group' | 'side' | 'approach' | 'steady' | 'closeup' | 'emerged' | 'lit';

export interface PhotoScoreInput {
  /** sinh vật có nằm trong khung (đủ để nhận diện) không */
  captured: boolean;
  /** khoảng cách tâm sinh vật → tâm khung, chuẩn hóa 0 (đúng tâm) … 1 (góc khung) */
  centerOffset: number;
  /** diện tích sinh vật / diện tích khung (0…∞) */
  fill: number;
  /** phần thân sinh vật nằm trong khung (0…1) */
  visibleFrac: number;
  /** loài có điều kiện đặc biệt không (không có → tối đa 2 sao) */
  hasSpecial: boolean;
  /** điều kiện đặc biệt có đang đúng lúc chụp không */
  specialActive: boolean;
}
export type Stars = 0 | 1 | 2 | 3;

// ---------------------------------------------------------------------------
// Tóm tắt lượt lặn (để chấm nhiệm vụ, huy hiệu, đo lường – không phụ thuộc Phaser)
// ---------------------------------------------------------------------------

export interface DivePhotoLite {
  speciesId: string | null;
  stars: number;
  isNew: boolean;
}

export interface DiveSummaryLite {
  region: RegionId;
  tier: Tier;
  photos: DivePhotoLite[];
  newSpecies: string[];
  trash: number;
  coralHits: number;
  seconds: number;
  /** thời điểm bắt đầu lượt (ms) – dùng để biết lặn đêm hay ngày */
  startedAt: number;
  /** lượt lặn ban đêm theo giờ máy */
  night: boolean;
  reason: 'surface' | 'oxygen' | 'timeout';
}

// ---------------------------------------------------------------------------
// Nhiệm vụ hằng ngày + chuỗi ngày chơi (mục 5.3) – luồng A
// ---------------------------------------------------------------------------

/** Loại mục tiêu của nhiệm vụ. Định nghĩa cụ thể nằm trong src/data/missions.json */
export type MissionGoal =
  | { kind: 'photo_species'; count: number; tier?: Tier; region?: RegionId; newOnly?: boolean }
  | { kind: 'photo_stars'; count: number; minStars: 2 | 3 }
  | { kind: 'trash'; count: number }
  | { kind: 'dives'; count: number; tier?: Tier; region?: RegionId }
  | { kind: 'no_coral_dive'; count: number }
  | { kind: 'night_dive'; count: number };

export interface MissionDef {
  id: string;
  /** khóa i18n của tiêu đề, ví dụ "progress.mission.photo_t2" (tham số {n}) */
  titleKey: string;
  goal: MissionGoal;
  /** Điểm Xanh thưởng khi hoàn thành */
  reward: number;
  /** trọng số khi bốc ngẫu nhiên (mặc định 1) */
  weight?: number;
}

export interface MissionProgress {
  id: string;
  progress: number;
  done: boolean;
  /** đã nhận thưởng chưa */
  claimed: boolean;
}

export interface DailyState {
  day: DayKey;
  missions: MissionProgress[];
}

export interface StreakState {
  current: number;
  best: number;
  /** ngày gần nhất có chơi (hoàn thành ≥ 1 lượt lặn) */
  lastDay: DayKey | null;
}

// ---------------------------------------------------------------------------
// Huy hiệu (mục 5.3) – luồng A; định nghĩa trong src/data/badges.json
// ---------------------------------------------------------------------------

export type BadgeRule =
  | { kind: 'species_group'; group: 'region' | 'ecosystem' | 'tier' | 'protected'; value?: string; count?: number }
  | { kind: 'trash_total'; count: number }
  | { kind: 'night_dives'; count: number }
  | { kind: 'three_star_photos'; count: number }
  | { kind: 'streak'; count: number };

/** Thông tin tối thiểu của loài cho việc chấm huy hiệu (không kéo cả species.json vào test). */
export interface SpeciesLite {
  id: string;
  region: RegionId;
  tier: Tier;
  ecosystem: string;
  /** IUCN VU/EN/CR hoặc Sách Đỏ Việt Nam */
  protected: boolean;
}

export interface BadgeDef {
  id: string;
  icon: string;
  /** khóa i18n tên + mô tả */
  nameKey: string;
  descKey: string;
  rule: BadgeRule;
}

// ---------------------------------------------------------------------------
// Cửa hàng Điểm Xanh + "Rạn san hô của tôi" (mục 5.3) – luồng A; src/data/shop.json
// ---------------------------------------------------------------------------

export type ShopEffect = { kind: 'oxygen_bonus'; seconds: number } | { kind: 'lamp_bonus'; rangeMul: number } | { kind: 'speed_bonus'; mul: number } | { kind: 'reef_piece'; piece: string };

export interface ShopItem {
  id: string;
  icon: string;
  nameKey: string;
  descKey: string;
  /** giá theo từng cấp (Điểm Xanh); món một cấp thì mảng 1 phần tử */
  costs: number[];
  effect: ShopEffect;
  category: 'gear' | 'reef';
}

export interface ReefStage {
  /** mốc tổng Điểm Xanh từng kiếm được */
  minGreenTotal: number;
  /** khóa i18n tên giai đoạn */
  nameKey: string;
}

// ---------------------------------------------------------------------------
// Đo lường thử nghiệm (mục 5.8) – luồng E. Chỉ lưu cục bộ, ẩn danh.
// ---------------------------------------------------------------------------

export interface DiveLogEntry {
  day: DayKey;
  seconds: number;
  region: RegionId;
  tier: Tier;
  newSpecies: number;
  photos: number;
}

export interface Metrics {
  firstDay: DayKey | null;
  /** các ngày có mở game chơi (không trùng, tăng dần) */
  days: DayKey[];
  dives: number;
  /** nhật ký từng lượt (giữ tối đa METRICS_MAX_DIVES lượt gần nhất) */
  diveLog: DiveLogEntry[];
  /** số lần mở "Đọc thêm" theo loài */
  readMore: Record<string, number>;
}
export const METRICS_MAX_DIVES = 500;

export interface TestScore {
  score: number;
  total: number;
  /** ISO thời điểm nộp */
  at: string;
  /** id câu theo thứ tự đã hiện */
  order: string[];
  /** lựa chọn của học sinh theo thứ tự đã hiện (-1 = bỏ trống) */
  answers: number[];
  durationSec: number;
}

// ---------------------------------------------------------------------------
// Dữ liệu lưu (mục 4.2)
// ---------------------------------------------------------------------------

export interface SpeciesRecord {
  count: number;
  bestStars: number;
  /** dataURL JPEG nhỏ của ảnh đẹp nhất */
  photo?: string;
  firstSeen: number;
}

export interface SaveStats {
  dives: number;
  divesByRegion: Partial<Record<RegionId, number>>;
  trashTotal: number;
  noCoralStreak: number;
  touchedDanger: string[];
  scanned: string[];
  deepestTier: Tier;
  photos: number;
  /** v2: số lượt lặn ban đêm */
  nightDives: number;
  /** v2: số ảnh 3 sao đã chụp (mọi lượt) */
  threeStarPhotos: number;
}

export interface SaveSettings {
  volume: number;
  music: number;
  quality: 'high' | 'low';
  tutorial: boolean;
  /** v2: tự hiện màn "So sánh: Trong game – Ngoài đời" khi ghi nhận loài mới */
  compareAutoShow: boolean;
}

export interface SaveData {
  version: typeof SAVE_VERSION;
  research: number;
  researchTotal: number;
  green: number;
  /** v2: tổng Điểm Xanh từng kiếm được (không giảm khi tiêu) – cho "Rạn san hô của tôi" */
  greenTotal: number;
  species: Record<string, SpeciesRecord>;
  upgrades: Record<string, number>;
  achievements: Record<string, number>;
  stats: SaveStats;
  settings: SaveSettings;
  tutorialDone: boolean;
  /** v2: màn hướng dẫn lần đầu (~30 giây) đã xem/bỏ qua */
  onboardingDone: boolean;
  /** v2: nhiệm vụ hôm nay (null = chưa sinh) */
  daily: DailyState | null;
  streak: StreakState;
  /** v2: huy hiệu đã đạt: id → thời điểm (ms) */
  badges: Record<string, number>;
  /** v2: món đã mua trong cửa hàng Điểm Xanh: id → cấp */
  shop: Record<string, number>;
  metrics: Metrics;
  prepost: { pre?: TestScore; post?: TestScore };
}

/** Mã sao lưu (mục 5.1) */
export const BACKUP_PREFIX = 'LSBV';
export type BackupError = 'empty' | 'format' | 'checksum' | 'version_newer' | 'decode';
export type BackupResult = { ok: true; data: SaveData } | { ok: false; error: BackupError };

// ---------------------------------------------------------------------------
// Ảnh thật (mục 5.9) – luồng C
// ---------------------------------------------------------------------------

export type LicenseCode = 'cc0' | 'pd' | 'cc-by' | 'cc-by-sa';

export interface ImageCredit {
  speciesId: string;
  /** đường dẫn trong public/, ví dụ "species/ca_ngua_den.webp" */
  file: string;
  thumb: string;
  author: string;
  /** tên giấy phép hiển thị, ví dụ "CC BY 4.0" */
  license: string;
  licenseCode: LicenseCode;
  licenseUrl: string;
  sourceUrl: string;
  source: 'inaturalist' | 'wikimedia';
  changes: string;
  retrievedAt: string;
  verifiedByHuman: boolean;
}

// ---------------------------------------------------------------------------
// Câu hỏi (dùng lại cho pretest/posttest, chiếu chung) – mục 5.5, 5.8
// ---------------------------------------------------------------------------

export interface Question {
  id: string;
  speciesId: string | null;
  stem: string;
  options: string[];
  answer: number;
  explanation: string;
  /** câu sinh tự động chưa được giáo viên duyệt */
  reviewed: boolean;
}

// ---------------------------------------------------------------------------
// Chế độ tiết học (mục 5.5) – luồng D
// ---------------------------------------------------------------------------

export interface LessonParams {
  mode: 'lesson';
  classCode: string;
  taskId: string;
  minutes: number;
}

export interface LessonTask {
  id: string;
  region: RegionId;
  tier: Tier;
  /** khóa i18n tiêu đề + mô tả nhiệm vụ */
  titleKey: string;
  goal: MissionGoal;
  /** số phút gợi ý */
  minutes: number;
}

export type AppMode = { mode: 'normal' } | LessonParams | { mode: 'projector' } | { mode: 'pretest' } | { mode: 'posttest' };
