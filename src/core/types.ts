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

/** Phiên bản dữ liệu lưu hiện tại. v1 = trước giai đoạn 1 (khóa "lan-sau-save-v1"), v2 = giai đoạn 1, v3 = giai đoạn 2. */
export const SAVE_VERSION = 4 as const;

/** Khung giờ đêm theo giờ máy: 18:00 → 05:59 */
export const NIGHT_START_HOUR = 18;
export const NIGHT_END_HOUR = 6;

/** Khóa ngày dạng "YYYYMMDD" theo giờ máy, ví dụ "20261126" */
export type DayKey = string;

/** id vùng của chủ đề (theme.json) – chuỗi tự do từ giai đoạn 3 (khung dùng lại) */
export type RegionId = string;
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

/** Loại mục tiêu của nhiệm vụ. Định nghĩa cụ thể nằm trong src/themes/bien-viet/missions.json */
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
// Huy hiệu (mục 5.3) – luồng A; định nghĩa trong src/themes/bien-viet/badges.json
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
  /** v3: các tầng đã lặn ít nhất một lần, dạng "<vùng>:<tầng>" (ví dụ "mien_trung:2") – cho nút Lặn nhanh (mục 6.1) */
  visitedTiers: string[];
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
  /** v3: lớp học sinh đã vào trên máy này (null = chưa vào lớp) – mục 6.3 */
  classLink: ClassLink | null;
  /** v3: loài bí ẩn đã mở khóa qua tiết học – mục 6.4 */
  mystery: MysteryState[];
  /** v4: tiến độ cốt truyện theo chương – mục 7 (HS1) */
  story: StoryState;
  /** v4: sự kiện theo lịch đã xem/làm/nhận thưởng – mục 7 (HS1) */
  events: EventState;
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
  /** khóa i18n mô tả (tùy chọn – chủ đề khác tự đặt; mặc định lesson.taskDesc.<id>) */
  descKey?: string;
  goal: MissionGoal;
  /** số phút gợi ý */
  minutes: number;
}

export type AppMode =
  | { mode: 'normal' }
  | LessonParams
  | { mode: 'projector' }
  | { mode: 'pretest' }
  | { mode: 'posttest' }
  // giai đoạn 2 (src/core/appMode.ts)
  /** ?join=<MÃ LỚP> – link/QR vào lớp */
  | { mode: 'join'; joinCode: string }
  /** ?mode=homework&join=<MÃ LỚP>&quiz=<quizId> – bài về nhà 10 phút (mục 6.4) */
  | { mode: 'homework'; joinCode: string; quizId: string }
  /** ?challenge=<speciesId>&stars=<n> – thách đấu bằng link (mục 6.3) */
  | { mode: 'challenge'; speciesId: string; stars: number }
  /** ?mode=teacher – trang giáo viên */
  | { mode: 'teacher' }
  /** ?mode=privacy – trang Quyền riêng tư */
  | { mode: 'privacy' }
  /** ?mode=parents – Thư gửi phụ huynh (trang in được) */
  | { mode: 'parents' };

// ===========================================================================
// GIAI ĐOẠN 2 (mục 6) – hợp đồng chung cho các luồng F, G, H, I. Chỉ agent chính được sửa.
// ===========================================================================

// ---------------------------------------------------------------------------
// Lớp học trên máy chủ (mục 6.2, 6.3) – các giới hạn dùng chung cho client VÀ firestore.rules
// (luồng G chép đúng các số này vào rules; đổi số ở đây thì phải đổi cả rules + test rules)
// ---------------------------------------------------------------------------

/** Mã vào lớp: 6 ký tự, bỏ ký tự dễ nhầm 0/O, 1/I/L. */
export const JOIN_CODE_LEN = 6;
export const JOIN_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** classId: chuỗi ngẫu nhiên ≥ 20 ký tự (id tự sinh của Firestore dài đúng 20). */
export const CLASS_ID_MIN_LEN = 20;
export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 20;
export const CLASS_NAME_MIN = 2;
export const CLASS_NAME_MAX = 40;
/** Mỗi lần đồng bộ, Điểm Xanh / số rác của lớp tăng tối đa chừng này (rules từ chối nếu hơn). */
export const MAX_GREEN_PER_SYNC = 300;
export const MAX_TRASH_PER_SYNC = 60;
/** Mục tiêu lớp tối đa (ví dụ "1.000 rác"). */
export const CLASS_GOAL_MAX = 1_000_000;
/** Giới hạn đề kiểm tra */
export const QUIZ_TITLE_MAX = 60;
export const QUIZ_MAX_QUESTIONS = 40;
export const QUIZ_MAX_CUSTOM = 40;
export const QUESTION_STEM_MAX = 300;
export const QUESTION_OPTION_MAX = 150;
export const QUESTION_EXPLANATION_MAX = 400;
/** Tổng số loài tối đa chấp nhận trên máy chủ (dư cho các loài thêm sau). */
export const SPECIES_MAX = 200;
/** Thời gian làm bài tối đa ghi nhận (giây) */
export const RESULT_DURATION_MAX = 4 * 3600;
/** id đề / id loài / id câu hỏi / id kết quả: 1–ID_MAX ký tự */
export const ID_MAX = 40;
/** số sao tối đa của một loài (tổng sao ≤ SPECIES_MAX * STARS_PER_SPECIES) */
export const STARS_PER_SPECIES = 3;
/** thời gian làm bài gợi ý tối đa của một đề (phút) */
export const QUIZ_MINUTES_MAX = RESULT_DURATION_MAX / 60;
/** số lớp tối đa mỗi lần đọc bảng xếp hạng */
export const LEADERBOARD_MAX = 50;
/** "Nghi bấm bừa" (mục 6.6): thời gian trung bình mỗi câu dưới ngưỡng này (giây). */
export const GUESS_SEC_PER_QUESTION = 3;
/** Nhiệm vụ về nhà (mục 6.4): số phút lặn mặc định. */
export const HOMEWORK_MINUTES = 10;

/** Mục tiêu chung của lớp do giáo viên đặt. */
export interface ClassGoal {
  kind: 'trash' | 'green';
  target: number;
}

/**
 * Biểu tượng cảm xúc / câu soạn sẵn khi lớp đạt mốc (mục 6.3). KHÔNG có chat tự do.
 * Chữ hiển thị: t(`class.cheer.${id}`). Rules chỉ chấp nhận các id này.
 */
export const CHEER_IDS = ['clap', 'wave', 'turtle', 'fish', 'coral', 'star', 'heart', 'strong'] as const;
export type CheerId = (typeof CHEER_IDS)[number];
/** Mốc tiến độ mục tiêu lớp (phần trăm) – đạt mốc thì hiện ô chọn biểu tượng cảm xúc */
export const CLASS_MILESTONES = [25, 50, 75, 100] as const;

/**
 * Liên kết lớp của học sinh trên máy này (lưu trong SaveData v3). Không có thông tin định danh:
 * chỉ id lớp, mã lớp, tên lớp do giáo viên đặt, biệt danh đã qua bộ lọc.
 */
export interface ClassLink {
  classId: string;
  joinCode: string;
  className: string;
  nickname: string;
  /** uid ẩn danh lúc vào lớp. Khác uid hiện tại (đổi máy, xóa dữ liệu trình duyệt) → nhập lại mã lớp + biệt danh, tạo bản ghi mới. */
  uid: string;
  joinedAt: number;
  /** greenTotal / stats.trashTotal đã đồng bộ lên lớp. Chỉ điểm kiếm được SAU khi vào lớp mới cộng cho lớp. */
  syncedGreen: number;
  syncedTrash: number;
}

/** Loài bí ẩn (mục 6.4): mở khóa khi hoàn thành nhiệm vụ tiết học, chỉ xuất hiện khi chơi ở chế độ thường. */
export interface MysteryState {
  speciesId: string;
  /** nhiệm vụ tiết học đã mở khóa */
  taskId: string;
  unlockedAt: number;
  /** null = chưa tìm thấy (chụp được) */
  foundAt: number | null;
}

// ---------------------------------------------------------------------------
// Ngân hàng câu hỏi (mục 6.5) – luồng H. src/themes/bien-viet/questions.json: { "questions": BankQuestion[] }
// ---------------------------------------------------------------------------

export type QuestionLevel = 'nhan_biet' | 'thong_hieu' | 'van_dung';
export type QuestionType = 'mcq4' | 'true_false_4' | 'short_answer';

/**
 * Một câu trong ngân hàng. Có đúng một trong hai: speciesId (câu về một loài) hoặc topic (câu chung).
 *  - mcq4: options = 4 đáp án, answer = chỉ số đáp án đúng (0–3)
 *  - true_false_4: options = 4 mệnh đề, answer = [đúng/sai của từng mệnh đề]
 *  - short_answer: options = [], answer = các đáp án được chấp nhận (so khớp không phân biệt hoa thường, bỏ khoảng trắng thừa)
 */
export interface BankQuestion {
  id: string;
  speciesId?: string;
  topic?: string;
  level: QuestionLevel;
  type: QuestionType;
  stem: string;
  options: string[];
  answer: number | boolean[] | string[];
  explanation: string;
  /** câu sinh tự động / nhập CSV chưa được giáo viên duyệt */
  reviewed: boolean;
  /** nguồn gốc câu (không bắt buộc) */
  origin?: 'auto' | 'teacher' | 'csv';
  /**
   * Chỉ có khi đã phủ bản dịch (src/core/quiz/overlay.ts), câu trả lời ngắn: các đáp án để HIỆN cho người dùng (bản dịch).
   * Chấm điểm vẫn theo `answer` (bản dịch + đáp án gốc). Không lưu lên máy chủ (đề chỉ lưu id câu ngân hàng).
   */
  answerShown?: string[];
}

/** Câu trả lời của học sinh cho một câu (theo thứ tự GỐC của đáp án, không phải thứ tự đã xáo). */
export type QuestionResponse = number | boolean[] | string | null;

/** Kết quả chấm một câu – lưu trong results.answers[] */
export interface AnswerRecord {
  qid: string;
  /** điểm đạt được (true_false_4 chấm từng mệnh đề) */
  points: number;
  /** điểm tối đa của câu */
  max: number;
  /** đúng hoàn toàn */
  correct: boolean;
}

/** Cài đặt của một đề (classes/{id}/quizzes/{quizId}.settings) */
export interface QuizSettings {
  /** thời gian làm bài gợi ý (phút); 0 = không giới hạn */
  minutes: number;
  /** đề giao về nhà (mục 6.4): học sinh lặn HOMEWORK_MINUTES phút rồi làm bài */
  homework: boolean;
  /** vùng/tầng cho phần lặn của bài về nhà (bỏ trống → vùng mặc định của chủ đề, tầng 1) */
  region?: RegionId;
  tier?: Tier;
  /** bộ lọc đã dùng khi tạo đề (chỉ để giáo viên xem lại) */
  filter?: { regions?: RegionId[]; levels?: QuestionLevel[]; types?: QuestionType[]; count?: number };
}

// ===========================================================================
// GIAI ĐOẠN 3 (mục 7) – hợp đồng chung cho các luồng J, K, L, M. Chỉ agent chính được sửa phần trạng thái lưu;
// luồng J được BỔ SUNG kiểu dữ liệu chương/sự kiện trong src/core/story.ts, src/core/events.ts.
// ===========================================================================

/** Chữ nội dung theo ngôn ngữ, viết thẳng trong JSON của chủ đề (chương truyện, sự kiện). Thiếu "en" → dùng "vi". */
export interface LocalText {
  vi: string;
  en?: string;
}

/** Tiến độ một chương truyện (mục 7, HS1). */
export interface ChapterProgress {
  /** bước đang làm (0 = bước đầu); bằng số bước của chương khi đã xong mọi bước */
  step: number;
  /** tiến độ của bước đang làm (ví dụ số loài đã chụp) */
  progress: number;
  /** id đã tính cho bước đang làm (để bước "chụp các loài trong danh sách" không đếm trùng); đổi bước → xóa */
  counted: string[];
  /** lúc bắt đầu chương (ms) */
  startedAt: number;
  /** lúc xong bước cuối (ms), null = chưa xong */
  doneAt: number | null;
  /** đã nhận thưởng cuối chương */
  claimed: boolean;
}

/** v4: cốt truyện. Chương chưa mở/chưa bắt đầu thì không có trong "chapters". */
export interface StoryState {
  chapters: Record<string, ChapterProgress>;
  /** chương đang theo dõi trên màn tiêu đề / sau lượt lặn (null = chưa chọn) */
  active: string | null;
}

/** v4: sự kiện theo lịch. Khóa dạng "<id sự kiện>:<năm>" (ví dụ "tuan_le_bien_dao:2027") – mỗi năm làm lại được. */
export interface EventState {
  /** đã xem lời giới thiệu: khóa → thời điểm (ms) */
  seen: Record<string, number>;
  /** tiến độ nhiệm vụ của sự kiện: khóa → số */
  progress: Record<string, number>;
  /** id đã tính cho nhiệm vụ sự kiện (không đếm trùng loài): khóa → danh sách */
  counted: Record<string, string[]>;
  /** đã nhận thưởng: khóa → thời điểm (ms) */
  claimed: Record<string, number>;
}
