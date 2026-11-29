/**
 * Ánh sáng khi lặn (mục 6.1) – LUỒNG F. Hàm thuần: không import Phaser/DOM.
 * Tầng 3 (vực thẳm) tối: chỉ thấy rõ trong vòng sáng quanh thợ lặn/tàu lặn và trong chùm đèn.
 * Bán kính vòng sáng và tầm chùm đèn theo cấp "Đèn lặn công suất cao" (+ thiết bị Điểm Xanh "pin đèn").
 */

export interface LightConfig {
  range: number;
  rangeHi: number;
  cone: number;
  coneHi: number;
  halo: number;
  haloSub: number;
  haloPerLevel: number;
}

export interface LampLight {
  /** tầm chùm đèn (px thế giới) */
  range: number;
  /** nửa góc chùm đèn (rad) */
  cone: number;
  /** bán kính vòng sáng quanh thân (px thế giới) */
  halo: number;
}

/**
 * @param lampLevel cấp đèn lặn (0 = đèn thường)
 * @param gearMul hệ số tầm đèn từ thiết bị Điểm Xanh (≥ 0,5)
 * @param sub đang lái tàu lặn (Tầng 3)
 */
export function lampLight(cfg: LightConfig, lampLevel: number, gearMul: number, sub: boolean): LampLight {
  const lv = Math.max(0, Math.floor(lampLevel || 0));
  const g = Math.max(0.5, Number.isFinite(gearMul) ? gearMul : 1);
  return {
    range: (lv > 0 ? cfg.rangeHi : cfg.range) * g,
    cone: lv > 0 ? cfg.coneHi : cfg.cone,
    halo: (sub ? cfg.haloSub : cfg.halo) * (1 + cfg.haloPerLevel * lv) * g,
  };
}
