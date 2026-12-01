/**
 * Thẻ ảnh PNG + "Thách bạn" (mục 6.3) – hai nút NHỎ trên thẻ nhanh Sổ tay.
 *  - Thẻ ảnh: ảnh em tự chụp + khung "Lặn Sâu", tên loài, số sao → tải file PNG về máy (canvas, <a download>).
 *    KHÔNG có biệt danh, mã lớp; không đăng lên mạng xã hội thay em.
 *  - Thách bạn: sao chép link ?challenge=<loài>&stars=<sao cao nhất> (chỉ loài + số sao).
 */
import { getLang, t } from '../../core/i18n';
import { challengeLink } from '../../core/appMode';
import { maxStarsFor } from '../../core/photoScore';
import { SPECIES_BY_ID, type Species, sciName } from '../../data/types';
import { Save } from '../../systems/Save';
import { PhotoStore } from '../../systems/PhotoStore';
import { Sound } from '../../systems/Audio';
import { toast } from '../Hud';
import { artUrl, h } from '../dom';
import { appBase, CARD_FONT, copyText, downloadCanvas, loadImage, roundRect, uiRoot, wrapText } from './common';

export function shareCardButton(speciesId: string): HTMLElement | null {
  const sp = SPECIES_BY_ID.get(speciesId);
  const rec = Save.data.species[speciesId];
  if (!sp || !rec?.photo) return null;
  return h(
    'span',
    { class: 'cls-share' },
    h(
      'button',
      {
        class: 'btn cls-card-btn',
        title: t('class.card.download'),
        onclick: async () => {
          Sound.ui();
          await downloadShareCard(sp);
        },
      },
      t('class.card.downloadShort'),
    ),
    h(
      'button',
      {
        class: 'btn cls-dare-btn',
        title: t('class.card.dare'),
        onclick: () => {
          Sound.ui();
          const stars = Math.max(1, Math.min(maxStarsFor(sp.behavior), Save.data.species[sp.id]?.bestStars ?? 1));
          void copyText(challengeLink(appBase(), sp.id, stars), t('class.card.dareCopied', { n: stars }));
        },
      },
      t('class.card.dareShort'),
    ),
  );
}

export async function downloadShareCard(sp: Species): Promise<void> {
  const rec = Save.data.species[sp.id];
  try {
    const canvas = await drawShareCard(sp, rec?.photo ? ((await PhotoStore.get(sp.id, rec.photo)) ?? rec.photo) : '', Math.min(maxStarsFor(sp.behavior), rec?.bestStars ?? 0), maxStarsFor(sp.behavior));
    await downloadCanvas(canvas, `${getLang() === 'en' ? 'deep-dive' : 'lan-sau'}-${sp.id}.png`);
    toast(uiRoot(), t('class.card.saved'), 'good');
  } catch {
    toast(uiRoot(), t('class.common.fileFail'), 'bad');
  }
}

/** Vẽ thẻ ảnh 1080×1350. Ảnh tự chụp lỗi → dùng hình vẽ của loài. */
export async function drawShareCard(sp: Species, photo: string, stars: number, max: number): Promise<HTMLCanvasElement> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#04182b');
  bg.addColorStop(1, '#0b4a6b');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#4fe3d3';
  g.lineWidth = 10;
  roundRect(g, 30, 30, W - 60, H - 60, 36);
  g.stroke();

  g.textAlign = 'center';
  g.fillStyle = '#ffc75f';
  g.font = `800 76px ${CARD_FONT}`;
  g.fillText(t('class.card.brand'), W / 2, 140);
  g.fillStyle = '#a9c9d6';
  g.font = `600 32px ${CARD_FONT}`;
  g.fillText(t('class.card.brandSub'), W / 2, 190);

  // khung ảnh
  const px = 90;
  const py = 230;
  const pw = W - 180;
  const ph = 700;
  g.save();
  roundRect(g, px, py, pw, ph, 28);
  g.clip();
  g.fillStyle = '#021220';
  g.fillRect(px, py, pw, ph);
  let img: HTMLImageElement | null = null;
  try {
    img = photo ? await loadImage(photo) : null;
  } catch {
    img = null;
  }
  if (img && img.naturalWidth > 0) {
    const k = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
    const w = img.naturalWidth * k;
    const hh = img.naturalHeight * k;
    g.drawImage(img, px + (pw - w) / 2, py + (ph - hh) / 2, w, hh);
  } else {
    try {
      const art = await loadImage(artUrl(sp.id));
      const k = Math.min((pw * 0.8) / art.naturalWidth, (ph * 0.8) / art.naturalHeight);
      g.drawImage(art, px + (pw - art.naturalWidth * k) / 2, py + (ph - art.naturalHeight * k) / 2, art.naturalWidth * k, art.naturalHeight * k);
    } catch {
      /* để khung trống */
    }
  }
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.55)';
  g.lineWidth = 4;
  roundRect(g, px, py, pw, ph, 28);
  g.stroke();

  g.fillStyle = '#eafcff';
  g.font = `800 66px ${CARD_FONT}`;
  const y = wrapText(g, sp.nameVi, W / 2, 1035, W - 160, 72, 2);
  g.fillStyle = '#a9c9d6';
  g.font = `italic 500 36px ${CARD_FONT}`;
  g.fillText(sciName(sp), W / 2, y + 56);
  // sao: ★ đã đạt màu vàng, ★ chưa đạt mờ
  g.font = `800 76px ${CARD_FONT}`;
  const starW = 86;
  const x0 = W / 2 - ((max - 1) * starW) / 2;
  for (let i = 0; i < max; i++) {
    g.fillStyle = i < stars ? '#ffc75f' : 'rgba(255,255,255,0.22)';
    g.fillText('★', x0 + i * starW, y + 160);
  }
  g.fillStyle = '#a9c9d6';
  g.font = `500 28px ${CARD_FONT}`;
  g.fillText(t('class.card.footer'), W / 2, H - 70);
  return c;
}
