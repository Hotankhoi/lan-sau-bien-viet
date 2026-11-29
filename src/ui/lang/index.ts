/**
 * Nút đổi ngôn ngữ (mục 7, TR5 – luồng K): hàng "Tiếng Việt / English" trong Cài đặt và nút nhỏ "VI / EN" trên màn tiêu đề.
 * Bấm → saveLang() + tải lại trang (bỏ ?lang= cũ, giữ tham số khác – src/core/lang.ts). Nút đang chọn có class "on"
 * và aria-pressed="true". Tên ngôn ngữ luôn viết bằng chính ngôn ngữ đó (meta.lang.name.*) để ai cũng tìm được.
 */
import './lang.css';
import { LANGS, PAGE_BASE, getLang, saveLang, t, type Lang } from '../../core/i18n';
import { hasLangParam, langSwitchUrl } from '../../core/lang';
import { h } from '../dom';

/** Đổi sang ngôn ngữ `l` rồi tải lại trang. false = không cần làm gì (đang dùng đúng ngôn ngữ đó, URL không có ?lang=). */
export function switchLang(l: Lang, beforeReload?: () => void): boolean {
  if (l === getLang() && !hasLangParam(window.location.search)) return false;
  const url = langSwitchUrl(window.location.href, l, saveLang(l), PAGE_BASE);
  beforeReload?.();
  if (url === window.location.href) window.location.reload();
  else window.location.replace(url);
  return true;
}

/**
 * Nhóm nút chọn ngôn ngữ.
 * @param compact true: nhãn ngắn "VI" / "EN" (màn tiêu đề); false: tên đầy đủ "Tiếng Việt" / "English" (Cài đặt).
 */
export function langButtons(compact = false, beforeReload?: () => void): HTMLElement {
  const cur = getLang();
  return h(
    'div',
    { class: `lang-switch${compact ? ' compact' : ''}`, role: 'group', 'aria-label': t('meta.lang.group') },
    LANGS.map((l) =>
      h(
        'button',
        {
          type: 'button',
          class: `tab${l === cur ? ' on' : ''}`,
          lang: l,
          'data-lang': l,
          'aria-pressed': l === cur ? 'true' : 'false',
          title: t(`meta.lang.name.${l}`),
          onclick: () => switchLang(l, beforeReload),
        },
        compact ? t(`meta.lang.short.${l}`) : t(`meta.lang.name.${l}`),
      ),
    ),
  );
}

/** Nút nhỏ trên màn tiêu đề (đặt ngay dưới logo, không che menu). */
export function titleLangSwitch(beforeReload?: () => void): HTMLElement {
  return h('div', { class: 'lang-quick' }, h('span', { class: 'lang-globe', 'aria-hidden': 'true' }, '🌐'), langButtons(true, beforeReload));
}
