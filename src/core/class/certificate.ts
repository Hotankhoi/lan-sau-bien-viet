/**
 * Chứng nhận "Nhà nghiên cứu biển nhí" (mục 6.3) – LUỒNG I. Hàm thuần, có test.
 * Tiêu chí: ghi nhận ít nhất CERT_MIN_SPECIES loài (trong 46 loài của game).
 * 15 loài ≈ một phần ba Sổ tay, cần mở được vùng thứ ba (Biển miền Nam mở ở 14 loài) → phải chơi nhiều buổi,
 * nhưng vẫn trong tầm của học sinh chơi đều đặn (xem docs/luong/QUYET_DINH_I.md).
 * Chứng nhận chỉ ghi biệt danh (nhập tại chỗ, không lưu lên máy chủ) + ô trống "Họ tên" để tự điền sau khi in.
 */
export const CERT_MIN_SPECIES = 15;

export interface CertificateProgress {
  eligible: boolean;
  found: number;
  need: number;
  /** còn thiếu bao nhiêu loài */
  left: number;
}

export function certificateProgress(found: number, need: number = CERT_MIN_SPECIES): CertificateProgress {
  const n = typeof found === 'number' && Number.isFinite(found) ? Math.max(0, Math.floor(found)) : 0;
  const k = Math.max(1, Math.floor(need));
  return { eligible: n >= k, found: n, need: k, left: Math.max(0, k - n) };
}

/** Ngày theo kiểu Việt Nam "dd/mm/yyyy" (giờ máy). */
export function viDate(ms: number): string {
  const d = new Date(Number.isFinite(ms) ? ms : 0);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Tên file tải về, không chứa biệt danh (file có thể bị gửi đi chỗ khác). */
export function certificateFileName(ms: number, lang: 'vi' | 'en' = 'vi'): string {
  const d = new Date(Number.isFinite(ms) ? ms : 0);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${lang === 'en' ? 'deep-dive-certificate' : 'lan-sau-chung-nhan'}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.png`;
}
