/**
 * Đổi ngôn ngữ (mục 7, TR5) – phần logic thuần (không DOM), dùng cho nút "Tiếng Việt / English" (src/ui/lang).
 * Ngôn ngữ đọc một lần lúc mở trang (src/core/i18n.ts): ?lang= trên URL thắng localStorage, nên khi đổi phải bỏ ?lang= cũ
 * khỏi địa chỉ (nếu không, lần tải lại vẫn ra ngôn ngữ cũ). Trình duyệt chặn localStorage → ghi ?lang=<mới> vào URL thay thế.
 *
 * Bản tiếng Anh (cho cuộc thi/người chơi nước ngoài) có địa chỉ riêng <base>en/ (dist/en/index.html sinh lúc build – vite.config.ts):
 * mở thẳng là tiếng Anh (?lang= vẫn thắng). Đổi ngôn ngữ ở <base> hoặc <base>en/ → chuyển sang địa chỉ của bản kia.
 * Hai bản chung một bộ lưu (cùng trang web) – không mất tiến trình khi đổi.
 */
import type { Lang } from './i18n';

/** Mã vùng cho Intl (ngày, số). Tiếng Anh dùng en-GB: ngày/tháng/năm như Việt Nam, đỡ nhầm cho học sinh. */
export function localeOf(l: Lang): string {
  return l === 'en' ? 'en-GB' : 'vi-VN';
}

const withSlash = (base: string) => (base.endsWith('/') ? base : `${base}/`);

/** Đường dẫn đang mở có phải bản tiếng Anh (<base>en, <base>en/, <base>en/index.html) không. */
export function isEnEditionPath(pathname: string, base: string): boolean {
  const b = withSlash(base);
  return pathname === `${b}en` || pathname === `${b}en/` || pathname === `${b}en/index.html`;
}

/** Đường dẫn gốc của bản theo ngôn ngữ: tiếng Anh → <base>en/, tiếng Việt → <base>. */
export function editionPath(base: string, l: Lang): string {
  return l === 'en' ? `${withSlash(base)}en/` : withSlash(base);
}

/**
 * Địa chỉ để tải lại sau khi chọn ngôn ngữ `l`. Giữ nguyên mọi tham số khác (?test=1, ?research=1…) và phần #.
 * @param saved đã ghi được ngôn ngữ vào localStorage chưa (saveLang). Chưa → đặt ?lang=<l> để vẫn đổi được.
 * @param base base của trang (import.meta.env.BASE_URL). Có và đang ở <base> hoặc bản tiếng Anh → chuyển sang địa chỉ của bản `l`.
 */
export function langSwitchUrl(href: string, l: Lang, saved: boolean, base?: string): string {
  const u = new URL(href);
  if (base !== undefined) {
    const b = withSlash(base);
    const onEdition = u.pathname === b || u.pathname === `${b}index.html` || isEnEditionPath(u.pathname, b);
    const want = editionPath(b, l);
    if (onEdition && u.pathname !== want) {
      u.pathname = want;
      if (saved) u.searchParams.delete('lang');
      else u.searchParams.set('lang', l);
      return u.toString();
    }
  }
  if (saved) {
    if (!u.searchParams.has('lang')) return href; // không đụng tới (URLSearchParams ghi lại có thể đổi cách mã hóa)
    u.searchParams.delete('lang');
  } else u.searchParams.set('lang', l);
  return u.toString();
}

/** URL có ?lang= không (khi đó bấm lại đúng ngôn ngữ đang dùng vẫn cần tải lại để bỏ tham số, ghi vào localStorage). */
export function hasLangParam(search: string): boolean {
  return new URLSearchParams(search).has('lang');
}
