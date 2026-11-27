/**
 * Trang "Nguồn và thẩm định", "Các gói", "Xuất dữ liệu thử nghiệm" (?research=1), bài kiểm tra trước/sau
 * (mục 5.6, 5.7, 5.8) – LUỒNG E sở hữu thư mục src/ui/pages/.
 */
import './pages.css';

/** Trang "Nguồn và thẩm định". */
export { openSources } from './sources';
/** Trang "Các gói". */
export { openPackages } from './packages';
/** Màn "Xuất dữ liệu thử nghiệm" (chỉ khi ?research=1). */
export { openResearch } from './research';
/** Bài kiểm tra trước/sau (?mode=pretest | ?mode=posttest). */
export { startPrePost } from './prepost';
