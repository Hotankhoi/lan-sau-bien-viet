/**
 * "Rời lớp và xóa bản ghi của em" (mục 6.3, 6.7) – dùng ở "Lớp của em" và trang Quyền riêng tư.
 * Hộp xác nhận → backend.leaveClass (xóa students/{uid} của chính em) → xóa liên kết lớp trên máy.
 * Tiến trình chơi trên máy không mất. Kết quả bài đã nộp do giáo viên quản lý (xóa khi giáo viên xóa lớp).
 */
import { t } from '../../core/i18n';
import { backendErrorCode, backendErrorKey } from '../../services/errors';
import { Save } from '../../systems/Save';
import { clearQuizDrafts } from '../../systems/sideData';
import { toast } from '../Hud';
import { confirmDialog, uiRoot } from './common';
import { currentLinkStatus, usableBackend } from './state';

/** true = đã rời lớp (liên kết trên máy đã xóa). */
export async function leaveClassFlow(): Promise<boolean> {
  const link = Save.data.classLink;
  if (!link) return false;
  const ok = await confirmDialog({
    title: t('class.leave.title'),
    body: [t('class.leave.body', { name: link.className }), t('class.leave.keep'), t('class.leave.results')],
    ok: t('class.leave.ok'),
    cancel: t('class.leave.cancel'),
    danger: true,
    cls: 'cls-leave-dialog',
  });
  if (!ok) return false;
  const b = await usableBackend();
  if (b) {
    try {
      // uid khác (đổi máy) → bản ghi cũ thuộc danh tính khác, máy này không xóa được: chỉ xóa liên kết trên máy
      if ((await currentLinkStatus(b)) === 'ok') await b.leaveClass(link.classId);
    } catch (e) {
      const code = backendErrorCode(e);
      // lớp đã bị xóa / em không còn trong lớp → coi như đã rời; lỗi mạng → báo, giữ liên kết để thử lại
      if (code !== 'not_found' && code !== 'permission') {
        toast(uiRoot(), t(backendErrorKey(e)), 'bad');
        return false;
      }
    }
  }
  Save.update((d) => {
    d.classLink = null;
  });
  clearQuizDrafts(link.uid);
  toast(uiRoot(), t('class.leave.done'), 'good');
  return true;
}
