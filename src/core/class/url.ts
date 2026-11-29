/**
 * Xóa tham số khỏi địa chỉ (mục 6.3/6.4/6.7) – LUỒNG I. Hàm thuần, có test.
 * Sau khi xử lý ?join= / ?mode=homework / ?challenge= / ?mode=privacy|parents, giao diện xóa tham số của mình
 * (history.replaceState) để tải lại trang không chạy lại; GIỮ các tham số khác (test=1, backend=fake, research=1…).
 */
import { V2_URL_KEYS } from '../appMode';

/** `href` = đường dẫn + query + #hash (ví dụ "/lan-sau-bien-viet/?test=1&join=K7M2QX#x"). */
export function stripParams(href: string, keys: readonly string[] = V2_URL_KEYS): string {
  const hi = href.indexOf('#');
  const hash = hi >= 0 ? href.slice(hi) : '';
  const rest = hi >= 0 ? href.slice(0, hi) : href;
  const qi = rest.indexOf('?');
  if (qi < 0) return href;
  const path = rest.slice(0, qi);
  const q = new URLSearchParams(rest.slice(qi + 1));
  for (const k of keys) q.delete(k);
  const s = q.toString();
  return `${path}${s ? `?${s}` : ''}${hash}`;
}

/** Địa chỉ gốc của trò chơi để tạo link chia sẻ: bỏ query + hash. */
export function baseOf(href: string): string {
  const cut = href.search(/[?#]/);
  return cut >= 0 ? href.slice(0, cut) : href;
}
