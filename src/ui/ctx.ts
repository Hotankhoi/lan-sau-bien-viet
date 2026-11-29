/**
 * Ngữ cảnh giao diện mà App (src/ui/App.ts) cung cấp cho các mảng mới (progress, compare, lesson, pages, onboarding).
 * Các mảng chỉ dùng interface này, không import App trực tiếp → các luồng không phải sửa App.ts.
 */
import type { RegionId, Tier } from '../data/types';

export interface UiCtx {
  /** phần tử gốc của giao diện DOM (#ui) */
  root: HTMLElement;
  /** thay màn hình hiện tại bằng `el` (màn cũ bị gỡ) */
  show(name: string, el: HTMLElement): void;
  /** thanh tiêu đề chuẩn có nút quay lại */
  topbar(title: string, back: () => void, ...extra: (HTMLElement | null)[]): HTMLElement;
  /** về màn hình tiêu đề */
  title(): void;
  map(): void;
  /** bắt đầu một lượt lặn (không kiểm tra khóa vùng – người gọi tự kiểm tra) */
  dive(region: RegionId, tier: Tier): void;
  openJournal(id?: string): void;
  toast(text: string, kind?: 'info' | 'good' | 'bad' | 'ach'): void;
  /** mở cài đặt */
  settings(): void;
  /** giai đoạn 2: "Chế độ lớp học" cũ (lặn 1 lượt + 5 câu, không cần máy chủ) – trang giáo viên dẫn tới */
  classroom(): void;
}
