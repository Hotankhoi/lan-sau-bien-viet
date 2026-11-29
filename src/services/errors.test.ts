import { describe, expect, it } from 'vitest';
import { hasKey } from '../core/i18n';
import { BACKEND_ERROR_CODES, backendErrorKey } from './errors';
import { BackendError } from './types';

describe('thông báo lỗi backend', () => {
  it('mọi mã lỗi có chữ tiếng Việt', () => {
    for (const c of BACKEND_ERROR_CODES) expect(hasKey(`backend.error.${c}`), c).toBe(true);
  });
  it('lỗi lạ → unknown', () => {
    expect(backendErrorKey(new BackendError('permission'))).toBe('backend.error.permission');
    expect(backendErrorKey(new Error('x'))).toBe('backend.error.unknown');
    expect(backendErrorKey(null)).toBe('backend.error.unknown');
  });
});
