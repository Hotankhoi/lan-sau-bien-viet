/**
 * Mã QR cho đường link tiết học (thư viện `qrcode`). Cùng một bộ tùy chọn cho giao diện (ảnh PNG) và cho unit test
 * (vẽ ra mảng RGBA rồi giải lại bằng `jsqr`) → test kiểm tra đúng mã QR mà giáo viên chiếu lên bảng.
 */
import * as QRCode from 'qrcode';

/** Mức sửa lỗi M (~15%): chịu được bảng chiếu hơi mờ/lóa mà mã vẫn gọn. Viền 4 ô theo chuẩn QR. */
export const QR_OPTIONS = { errorCorrectionLevel: 'M', margin: 4 } as const;
const DARK = '#000000';
const LIGHT = '#ffffff';

/** Ảnh PNG (data URL) của mã QR, đen trên trắng để máy ảnh điện thoại đọc nhanh nhất. */
export function qrDataUrl(text: string, width = 720): Promise<string> {
  return QRCode.toDataURL(text, { ...QR_OPTIONS, width, color: { dark: DARK, light: LIGHT } });
}

export interface QrImage {
  width: number;
  height: number;
  /** RGBA, 4 byte mỗi điểm ảnh */
  data: Uint8ClampedArray;
}

/** Vẽ mã QR thành ảnh RGBA (mỗi ô `scale` điểm ảnh, viền `QR_OPTIONS.margin` ô) – không cần canvas. */
export function qrRgba(text: string, scale = 6): QrImage {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: QR_OPTIONS.errorCorrectionLevel });
  const m = QR_OPTIONS.margin;
  const cells = modules.size + m * 2;
  const width = cells * scale;
  const data = new Uint8ClampedArray(width * width * 4).fill(255);
  for (let r = 0; r < modules.size; r++)
    for (let c = 0; c < modules.size; c++) {
      if (!modules.get(r, c)) continue;
      for (let y = 0; y < scale; y++)
        for (let x = 0; x < scale; x++) {
          const i = (((r + m) * scale + y) * width + (c + m) * scale + x) * 4;
          data[i] = data[i + 1] = data[i + 2] = 0;
        }
    }
  return { width, height: width, data };
}
