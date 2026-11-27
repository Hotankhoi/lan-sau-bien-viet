/** Trạng thái điều khiển chung cho bàn phím/chuột và cảm ứng. */
export const Input = {
  moveX: 0,
  moveY: 0,
  /** joystick ảo */
  stickX: 0,
  stickY: 0,
  sprint: false,
  aim: false,
  /** yêu cầu chụp (một lần) */
  shoot: false,
  scan: false,
  lampToggle: false,
  surfaceHold: false,
  usingTouch: false,
  /** vị trí con trỏ chuột (CSS px) và thời điểm di chuyển gần nhất */
  pointerX: 0,
  pointerY: 0,
  pointerMovedAt: 0,
  paused: false,
  /** đang ngắm bằng phím Space (nhả Space = chụp) */
  aimFromSpace: false,
  /** đã dùng bàn phím (sau lần chạm gần nhất) */
  keyboardUsed: false,
};

/** Thiết bị có màn hình cảm ứng (điện thoại, máy tính bảng, laptop cảm ứng). */
export function isTouchDevice(): boolean {
  try {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  } catch {
    return false;
  }
}

/** Nên hiện hướng dẫn theo kiểu cảm ứng không (đang chạm, hoặc máy cảm ứng chưa dùng bàn phím). */
export function preferTouchHints(): boolean {
  return Input.usingTouch || (isTouchDevice() && !Input.keyboardUsed);
}
