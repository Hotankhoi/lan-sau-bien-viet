/** Điều hướng giữa cảnh nền tiêu đề và lượt lặn. */
import type Phaser from 'phaser';
import type { RegionId, Tier } from '../data/types';
import { THEME_DEFAULT_REGION } from '../theme';
import type { DiveParams } from '../scenes/DiveScene';
import { Input } from './input';

let game: Phaser.Game | null = null;
let current: DiveParams | null = null;

export const Flow = {
  attach(g: Phaser.Game) {
    game = g;
  },
  get params(): DiveParams | null {
    return current;
  },
  /** cảnh lặn đang chạy (dùng cho công cụ kiểm thử) */
  scene<T = Phaser.Scene>(): T | null {
    return (game?.scene.getScene('Dive') as T) ?? null;
  },
  run(p: DiveParams) {
    if (!game) return;
    current = p;
    Input.paused = false;
    Input.aim = false;
    Input.shoot = false;
    const sc = game.scene.getScene('Dive');
    if (sc && sc.scene.isActive()) sc.scene.restart(p);
    else game.scene.start('Dive', p);
  },
  /** opts.classroom: lượt của "Chế độ lớp học" cũ (không có loài bí ẩn) – App truyền khi tích hợp */
  dive(region: RegionId, tier: Tier, opts: { classroom?: boolean } = {}) {
    Flow.run({ region, tier, mode: 'dive', classroom: !!opts.classroom });
  },
  title(region: RegionId = THEME_DEFAULT_REGION) {
    Flow.run({ region, tier: 1, mode: 'title' });
  },
};
