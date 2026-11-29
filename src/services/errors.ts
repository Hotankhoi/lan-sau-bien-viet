/** Lỗi backend → khóa i18n thông báo thân thiện (src/data/i18n/vi/backend.json). Dùng: t(backendErrorKey(e)). */
import { isBackendError, type BackendErrorCode } from './types';

export const BACKEND_ERROR_CODES: readonly BackendErrorCode[] = [
  'not_configured',
  'offline',
  'permission',
  'not_found',
  'invalid',
  'join_code_not_found',
  'nickname_rejected',
  'not_signed_in',
  'popup_closed',
  'unknown',
];

export function backendErrorCode(e: unknown): BackendErrorCode {
  return isBackendError(e) && BACKEND_ERROR_CODES.includes(e.code) ? e.code : 'unknown';
}

export function backendErrorKey(e: unknown): string {
  return `backend.error.${backendErrorCode(e)}`;
}
