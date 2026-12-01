/** Thẻ <img> của ảnh người chơi đã chụp: hiện ngay ảnh nhỏ trong bộ lưu, có bản nét (PhotoStore) thì thay vào. */
import { PhotoStore } from '../systems/PhotoStore';
import { h } from './dom';

export function photoImg(id: string, thumb: string, attrs: { alt: string; class?: string }): HTMLImageElement {
  const img = h('img', { src: thumb, decoding: 'async', ...attrs });
  void PhotoStore.get(id, thumb).then((url) => {
    if (!url) return;
    img.addEventListener('error', () => (img.src = thumb), { once: true });
    img.src = url;
    img.dataset.hd = '1';
  });
  return img;
}
