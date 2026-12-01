/** Kênh sự kiện giữa Phaser (cảnh lặn) và giao diện DOM. */
import Phaser from 'phaser';
export const bus = new Phaser.Events.EventEmitter();

export interface PhotoResult {
  speciesId: string | null;
  stars: number;
  points: number;
  isNew: boolean;
  /** ảnh nhỏ (data URL); bản nét ở PhotoStore */
  photo: string;
  quality: number;
  reason?: string;
}

export interface DiveSummary {
  region: string;
  tier: number;
  photos: PhotoResult[];
  newSpecies: string[];
  research: number;
  green: number;
  trash: number;
  coralHits: number;
  dangerHits: string[];
  reason: 'surface' | 'oxygen' | 'timeout';
  seconds: number;
  /** thời điểm bắt đầu lượt (ms) */
  startedAt: number;
  /** lượt lặn ban đêm theo giờ máy (18:00–05:59) */
  night: boolean;
}

/** Bản rút gọn không phụ thuộc Phaser cho src/core (nhiệm vụ, huy hiệu, đo lường). */
export function toLite(s: DiveSummary): import('../core/types').DiveSummaryLite {
  return {
    region: s.region as import('../core/types').RegionId,
    tier: s.tier as import('../core/types').Tier,
    photos: s.photos.map((p) => ({ speciesId: p.speciesId, stars: p.stars, isNew: p.isNew })),
    newSpecies: [...s.newSpecies],
    trash: s.trash,
    coralHits: s.coralHits,
    seconds: s.seconds,
    startedAt: s.startedAt,
    night: s.night,
    reason: s.reason,
  };
}

export interface HudState {
  oxygen: number;
  depth: number;
  pressure: number;
  green: number;
  research: number;
  newCount: number;
  lamp: boolean;
  scanReady: number; // 0..1
  hasScanner: boolean;
  aiming: boolean;
  surfacing: number; // 0..1
  sprint: boolean;
  frame?: { x: number; y: number; w: number; h: number; focus: number; label: string };
  /** thợ lặn trên màn hình (px CSS) */
  diver: { x: number; y: number };
  markers: { x: number; y: number; kind: 'warn' | 'scan' | 'new'; label?: string }[];
  minimap: { diverX: number; diverY: number; W: number; H: number; ground: number[]; dots: { x: number; y: number; c: string }[] };
}
