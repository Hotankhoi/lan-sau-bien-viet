import { describe, expect, it } from 'vitest';
import { editionPath, hasLangParam, isEnEditionPath, langSwitchUrl, localeOf } from './lang';

describe('đổi ngôn ngữ (lang.ts)', () => {
  it('mã vùng Intl theo ngôn ngữ', () => {
    expect(localeOf('vi')).toBe('vi-VN');
    expect(localeOf('en')).toBe('en-GB');
  });
  it('đã lưu được: bỏ ?lang=, giữ nguyên tham số khác và phần #', () => {
    expect(langSwitchUrl('http://h/lan-sau-bien-viet/?lang=vi', 'en', true)).toBe('http://h/lan-sau-bien-viet/');
    expect(langSwitchUrl('http://h/p/?test=1&lang=en&research=1#x', 'vi', true)).toBe('http://h/p/?test=1&research=1#x');
  });
  it('đã lưu được, URL không có ?lang= → giữ nguyên từng ký tự', () => {
    const href = 'http://h/p/?q=a%20b&test=1';
    expect(langSwitchUrl(href, 'en', true)).toBe(href);
  });
  it('trình duyệt chặn localStorage → đặt ?lang=<mới> (thay giá trị cũ nếu có)', () => {
    expect(langSwitchUrl('http://h/p/?test=1', 'en', false)).toBe('http://h/p/?test=1&lang=en');
    expect(langSwitchUrl('http://h/p/?lang=en&test=1', 'vi', false)).toBe('http://h/p/?lang=vi&test=1');
  });
  it('bản tiếng Anh <base>en/: nhận biết đường dẫn, đường dẫn gốc theo ngôn ngữ', () => {
    const B = '/lan-sau-bien-viet/';
    for (const p of ['/lan-sau-bien-viet/en', '/lan-sau-bien-viet/en/', '/lan-sau-bien-viet/en/index.html']) expect(isEnEditionPath(p, B)).toBe(true);
    for (const p of ['/lan-sau-bien-viet/', '/lan-sau-bien-viet/index.html', '/lan-sau-bien-viet/eng/', '/en/', '/lan-sau-bien-viet/en/x']) expect(isEnEditionPath(p, B)).toBe(false);
    expect(isEnEditionPath('/en/', '/')).toBe(true);
    expect(editionPath(B, 'en')).toBe('/lan-sau-bien-viet/en/');
    expect(editionPath(B, 'vi')).toBe('/lan-sau-bien-viet/');
    expect(editionPath('/lan-sau-bien-viet', 'en')).toBe('/lan-sau-bien-viet/en/');
  });
  it('có base: đổi ngôn ngữ ở <base> hoặc <base>en/ → sang địa chỉ của bản kia, giữ tham số khác và #', () => {
    const B = '/lan-sau-bien-viet/';
    expect(langSwitchUrl('http://h/lan-sau-bien-viet/?test=1', 'en', true, B)).toBe('http://h/lan-sau-bien-viet/en/?test=1');
    expect(langSwitchUrl('http://h/lan-sau-bien-viet/en/?test=1&lang=en#x', 'vi', true, B)).toBe('http://h/lan-sau-bien-viet/?test=1#x');
    expect(langSwitchUrl('http://h/lan-sau-bien-viet/index.html?join=ABC123', 'en', true, B)).toBe('http://h/lan-sau-bien-viet/en/?join=ABC123');
    // localStorage bị chặn → vẫn ghi ?lang=
    expect(langSwitchUrl('http://h/lan-sau-bien-viet/en/', 'vi', false, B)).toBe('http://h/lan-sau-bien-viet/?lang=vi');
    // đã đúng bản → như cũ (bỏ ?lang= cũ)
    expect(langSwitchUrl('http://h/lan-sau-bien-viet/en/?lang=vi', 'en', true, B)).toBe('http://h/lan-sau-bien-viet/en/');
    // đường dẫn khác (không phải trang game) → không đổi đường dẫn
    expect(langSwitchUrl('http://h/khac/?lang=vi', 'en', true, B)).toBe('http://h/khac/');
  });
  it('nhận biết ?lang= trên URL', () => {
    expect(hasLangParam('?lang=en')).toBe(true);
    expect(hasLangParam('?test=1')).toBe(false);
    expect(hasLangParam('')).toBe(false);
  });
});
