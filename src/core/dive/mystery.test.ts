import { describe, expect, it } from 'vitest';
import { SPECIES_BY_ID } from '../../data/types';
import type { MysteryState } from '../types';
import { diveModeOf, isMysteryCatch, mysteryForDive } from './mystery';

const byId = (id: string) => SPECIES_BY_ID.get(id);
const pending: MysteryState[] = [{ speciesId: 'rua_doi_moi', taskId: 'mien_trung_3_loai', unlockedAt: 1, foundAt: null }];

describe('loài bí ẩn trong lượt lặn', () => {
  it('chế độ: tiết học > bài về nhà > thường', () => {
    expect(diveModeOf({ lesson: false, homework: false })).toBe('normal');
    expect(diveModeOf({ lesson: true, homework: false })).toBe('lesson');
    expect(diveModeOf({ lesson: false, homework: true })).toBe('homework');
    expect(diveModeOf({ lesson: true, homework: true })).toBe('lesson');
  });
  it('chế độ thường, đúng vùng + tầng → có loài bí ẩn', () => {
    expect(mysteryForDive(pending, 'mien_trung', 1, byId, 'normal')).toBe('rua_doi_moi');
  });
  it('khác vùng / khác tầng / đã tìm thấy / không có dữ liệu → không có', () => {
    expect(mysteryForDive(pending, 'mien_trung', 2, byId, 'normal')).toBeNull();
    expect(mysteryForDive(pending, 'bac_bo', 1, byId, 'normal')).toBeNull();
    expect(mysteryForDive([{ ...pending[0], foundAt: 5 }], 'mien_trung', 1, byId, 'normal')).toBeNull();
    expect(mysteryForDive(undefined, 'mien_trung', 1, byId, 'normal')).toBeNull();
  });
  it('tiết học và bài về nhà không có loài bí ẩn', () => {
    expect(mysteryForDive(pending, 'mien_trung', 1, byId, 'lesson')).toBeNull();
    expect(mysteryForDive(pending, 'mien_trung', 1, byId, 'homework')).toBeNull();
  });
  it('chúc mừng đúng một lần khi chụp được (≥ 1★) loài bí ẩn', () => {
    expect(isMysteryCatch('rua_doi_moi', 'rua_doi_moi', 2, false)).toBe(true);
    expect(isMysteryCatch('rua_doi_moi', 'rua_doi_moi', 2, true)).toBe(false);
    expect(isMysteryCatch('rua_doi_moi', 'ca_khoang_co', 3, false)).toBe(false);
    expect(isMysteryCatch('rua_doi_moi', 'rua_doi_moi', 0, false)).toBe(false);
    expect(isMysteryCatch(null, 'rua_doi_moi', 3, false)).toBe(false);
  });
});
