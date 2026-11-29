/**
 * Hằng số cân bằng game. Giai đoạn 2: LUỒNG F sở hữu file này (thử thách khi lặn, mục 6.1).
 * Đây là số cân bằng TRÒ CHƠI (giây, px, px/s), không phải dữ kiện khoa học. Cách chỉnh: docs/luong/HDKT_F.md.
 */
import { t } from './core/i18n';

export const CONFIG = {
  /** chiều rộng thế giới mỗi lượt lặn (px) */
  worldWidth: 6400,
  /** chiều cao thế giới theo tầng (px) */
  worldHeight: { 1: 1800, 2: 2400, 3: 2400 } as Record<number, number>,
  /** độ dày lớp đáy dưới đường đáy */
  seabedThickness: 420,

  diver: {
    accel: 620,
    maxSpeed: 205,
    sprintSpeed: 340,
    drag: 2.1,
    /** tốc độ coi là "bơi chậm" khi tiếp cận sinh vật nhút nhát */
    calmSpeed: 70,
    radius: 30,
  },
  oxygen: {
    /** giây oxy cơ bản */
    baseSeconds: 200,
    /** giây cộng thêm cho mỗi cấp "Bình oxy lớn" */
    perTankLevel: 50,
    /** tăng tốc (Shift / nút 💨) tốn oxy gấp bấy nhiêu lần */
    sprintMul: 2.2,
    /** mỗi cấp chân vịt carbon giảm phần tốn thêm khi tăng tốc 12 % */
    finsSprintSave: 0.12,
    /** bơi nhanh (không tăng tốc) ở tốc độ tối đa tốn thêm 35 % (bơi chậm dưới diver.calmSpeed không tốn thêm) */
    fastSwimExtra: 0.35,
    /** hệ số tốn oxy theo tầng (Tầng 3 lặn bằng tàu lặn) */
    tierMul: { 1: 1, 2: 1.25, 3: 1 } as Record<number, number>,
    lowThreshold: 0.25,
  },
  /** Loài nhút nhát (behavior "shy"): bỏ chạy khi thợ lặn LẠI GẦN nhanh hơn fleeSpeed trong bán kính radius. */
  shy: {
    /** bán kính R (px thế giới) */
    radius: 320,
    /**
     * ngưỡng tốc độ lại gần (px/s, thành phần vận tốc hướng về phía sinh vật).
     * Bơi thường tối đa 205 px/s (> ngưỡng → bỏ chạy); vừa ngắm vừa bơi chỉ còn ≤ ~155 px/s (< ngưỡng → không chạy).
     */
    fleeSpeed: 160,
  },
  /** Va chạm san hô: trừ Điểm Xanh (green.coralHit), không xuống dưới 0, chờ cooldownSec giây giữa hai lần trừ. */
  coral: {
    cooldownSec: 3,
  },
  /** Vùng dòng chảy (mọi tầng): đẩy thợ lặn trôi theo hướng dòng; vị trí theo seed lượt lặn. */
  current: {
    /** số vùng mỗi tầng */
    perTier: { 1: 2, 2: 3, 3: 2 } as Record<number, number>,
    /** tốc độ đẩy ở tâm vùng (px/s) – nhỏ hơn tốc độ bơi 205 px/s nên luôn bơi ngược dòng được */
    strength: [55, 95] as [number, number],
    /** bán trục ngang / dọc của vùng (px) */
    rx: [380, 620] as [number, number],
    ry: [130, 200] as [number, number],
    /** không đặt vùng nào trong bán kính này quanh điểm xuất phát của thợ lặn (x = 700) */
    safeR: 650,
    /** khoảng cách tối thiểu từ mép dưới vùng tới đáy (px) – dòng chảy ở giữa nước, ít đẩy vào san hô */
    groundGap: 180,
  },
  photo: {
    frameW: 300,
    frameH: 210,
    starMul: { 1: 1, 2: 1.5, 3: 2 } as Record<number, number>,
    repeatFactor: 0.25,
    cooldown: 0.55,
  },
  spawn: {
    creaturesPerDive: { 1: 22, 2: 18, 3: 16 } as Record<number, number>,
    trashPerDive: 9,
    legendaryChance: 0.12,
  },
  green: {
    trash: 5,
    coralHit: -3,
    scareRare: -5,
  },
  lamp: {
    range: 560,
    cone: 0.5,
    rangeHi: 800,
    coneHi: 0.62,
    /** bán kính vòng sáng quanh thợ lặn / tàu lặn ở cấp đèn 0 (px) – Tầng 3 tối, chỉ thấy trong vòng sáng + chùm đèn */
    halo: 170,
    haloSub: 250,
    /** mỗi cấp "Đèn lặn công suất cao" mở rộng vòng sáng thêm 30 % */
    haloPerLevel: 0.3,
  },
  /** Loài sống sát đáy/rạn: chiều cao tối đa trên đáy khi sinh ra và khi lượn (px). Loài không ghi = bơi tự do. */
  habitat: {
    bach_tuoc_dom_xanh: 60,
    ca_mao_tien: 220,
    muc_nang: 260,
    ca_vet_dau_gu: 420,
    ca_ngua_den: 90,
    ca_song_cham_nau: 200,
    ran_bien_khoanh: 260,
    ca_buom_chi: 260,
    ca_dia: 320,
    ca_napoleon: 380,
    muc_la: 320,
    muc_ong: 380,
  } as Record<string, number>,
  danger: {
    contactCooldown: 3,
    knockback: 420,
  },
};

export interface UpgradeDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  costs: number[];
  science?: string;
}

/** Chữ của thiết bị: mảng i18n gear.<id>.{name,desc,science} (đọc lúc nạp module). */
const gear = (id: string, icon: string, costs: number[], science = false): UpgradeDef => ({
  id,
  name: t(`gear.${id}.name`),
  desc: t(`gear.${id}.desc`),
  icon,
  costs,
  ...(science ? { science: t(`gear.${id}.science`) } : {}),
});

export const UPGRADES: UpgradeDef[] = [
  gear('tank', '🫧', [80, 200, 420]),
  gear('fins', '🦶', [120, 320]),
  gear('macro', '🔬', [150]),
  gear('scanner', '📡', [60]),
  gear('lamp', '🔦', [220]),
  gear('sub', '🚤', [600], true),
];
