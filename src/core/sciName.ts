/**
 * Khớp tên khoa học (mục 5.9) – LUỒNG C sở hữu file này.
 * Chỉ nhận khớp CHÍNH XÁC ở bậc loài: không nhận tên chi, tên họ, "sp.", loài gần giống ("cf.", "aff."),
 * lai ("×") hay phân loài. Quyết định: ảnh của PHÂN LOÀI cũng bị từ chối (rank phải đúng "species"),
 * vì tên trong species.json là tên loài – người duyệt có thể thêm tay nếu cần (docs/luong/QUYET_DINH_C.md).
 */
import { CAN_XAC_MINH } from './types';

/** Các từ cho thấy tên KHÔNG phải một loài xác định. */
const NOT_EPITHET = new Set(['sp', 'sp.', 'spp', 'spp.', 'cf', 'cf.', 'aff', 'aff.', 'x', '×', 'indet', 'indet.', 'nov', 'nov.', 'gen', 'gen.', 'var', 'var.', 'ssp', 'ssp.', 'subsp', 'subsp.']);

/**
 * Bỏ khoảng trắng thừa, thay "_" bằng khoảng trắng, chuẩn hóa hoa/thường: chi viết hoa chữ đầu, phần còn lại viết thường
 * ("  hippocampus   KUDA " → "Hippocampus kuda"). Không thêm/bớt từ nào.
 */
export function normalizeSciName(s: string): string {
  const parts = String(s ?? '')
    .replace(/_/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '';
  const [genus, ...rest] = parts;
  return [genus.charAt(0).toUpperCase() + genus.slice(1).toLowerCase(), ...rest.map((p) => p.toLowerCase())].join(' ');
}

/** Tên có phải tên loài hai phần (Genus species) không – "Hapalochlaena sp.", "Myctophidae" → false. */
export function isSpeciesLevelName(s: string): boolean {
  if (typeof s !== 'string' || !s.trim() || s.trim() === CAN_XAC_MINH) return false;
  const parts = normalizeSciName(s).split(' ');
  if (parts.length !== 2) return false;
  const [genus, epithet] = parts;
  if (!/^[A-Z][a-z]+$/.test(genus)) return false;
  if (NOT_EPITHET.has(epithet)) return false;
  // tính ngữ loài: chữ thường, có thể có một gạch nối (ví dụ "novae-guineae")
  return /^[a-z]{2,}(-[a-z]+)?$/.test(epithet);
}

/** Ứng viên từ API có khớp chính xác tên loài cần tìm không (rank phải là "species"). */
export function isExactSpeciesMatch(target: string, candidate: { name: string; rank: string }): boolean {
  if (!candidate || typeof candidate.name !== 'string' || candidate.rank !== 'species') return false;
  if (!isSpeciesLevelName(target) || !isSpeciesLevelName(candidate.name)) return false;
  return normalizeSciName(target) === normalizeSciName(candidate.name);
}

/**
 * Tiêu đề file (Wikimedia Commons) có chứa đúng tên loài không, ví dụ "File:Hippocampus kuda (Yellow estuary seahorse).jpg".
 * Thận trọng: từ chối khi ngay sau tên loài là một từ viết thường – có thể là phân loài
 * ("Haliotis diversicolor squamata 001.jpg"), chấp nhận bỏ sót vài ảnh hợp lệ.
 */
export function titleHasSpeciesName(title: string, target: string): boolean {
  if (!isSpeciesLevelName(target)) return false;
  const orig = String(title ?? '')
    .replace(/^file:/i, '')
    .replace(/_/g, ' ')
    .replace(/\.[A-Za-z0-9]{2,5}$/, '');
  const lower = orig.toLowerCase();
  const name = normalizeSciName(target).toLowerCase();
  for (let from = 0; ;) {
    const i = lower.indexOf(name, from);
    if (i < 0) return false;
    const before = i === 0 ? '' : orig[i - 1];
    const after = orig.slice(i + name.length);
    const okBefore = !/[A-Za-z]/.test(before);
    const okAfter = !/^[A-Za-z]/.test(after) && !/^\s+[a-z]{3,}/.test(after);
    if (okBefore && okAfter) return true;
    from = i + 1;
  }
}
