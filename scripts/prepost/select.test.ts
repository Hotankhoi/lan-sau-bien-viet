import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { SPECIES, SPECIES_BY_ID } from '../../src/data/types';
import { validateBank } from '../../src/core/prepost';
import { factLeak, nameHeads, PLAN, REGION_MAX, REGION_MIN, selectBank } from './select';
import type { QuizQuestion } from '../../src/systems/Quiz';

const hasArt = (id: string) => existsSync(join(process.cwd(), 'src/themes', process.env.VITE_THEME || 'bien-viet', 'art', `${id}.ts`));

describe('scripts/prepost/select', () => {
  const { bank } = selectBank(SPECIES, hasArt);
  it('chạy lại cùng seed → cùng bộ câu', () => {
    expect(selectBank(SPECIES, hasArt).bank).toEqual(bank);
  });
  it('bộ câu hợp lệ, 10 câu, đúng số câu mỗi dạng', () => {
    expect(validateBank(bank)).toEqual([]);
    expect(bank).toHaveLength(10);
    const count: Record<string, number> = {};
    for (const q of bank) count[q.id.split('-')[1]] = (count[q.id.split('-')[1]] ?? 0) + 1;
    expect(count).toEqual(PLAN);
  });
  it('mỗi loài một câu; mỗi vùng 2–3 câu; không dùng loài cần kiểm chứng', () => {
    const ids = bank.filter((q) => q.speciesId).map((q) => q.speciesId!);
    expect(new Set(ids).size).toBe(ids.length);
    const per: Record<string, number> = {};
    for (const id of ids) {
      const sp = SPECIES_BY_ID.get(id)!;
      expect(sp.needsVerification ?? false).toBe(false);
      per[sp.region] = (per[sp.region] ?? 0) + 1;
    }
    expect(Object.keys(per).sort()).toEqual(['bac_bo', 'khoi_xa', 'mien_nam', 'mien_trung']);
    for (const n of Object.values(per)) expect(n >= REGION_MIN && n <= REGION_MAX).toBe(true);
  });
  it('câu nguy hiểm về loài không "An toàn"; câu IUCN về loài bị đe dọa', () => {
    for (const q of bank) {
      const sp = q.speciesId ? SPECIES_BY_ID.get(q.speciesId)! : null;
      if (q.id.startsWith('pp-danger-')) expect(sp!.danger).not.toBe('an_toan');
      if (q.id.startsWith('pp-iucn-')) expect(['VU', 'EN', 'CR']).toContain(sp!.iucn);
    }
  });
  it('nameHeads + factLeak bắt câu lộ tên loài', () => {
    const ngua = SPECIES_BY_ID.get('ca_ngua_den')!;
    expect(nameHeads(ngua)).toContain('cá ngựa');
    expect(nameHeads(SPECIES_BY_ID.get('ca_khoang_co')!)).toContain('cá hề');
    expect(nameHeads(SPECIES_BY_ID.get('duoi_manta')!)).toContain('manta');
    const q: QuizQuestion = { kind: 'fact', speciesId: 'ca_ngua_den', showArt: true, text: '?', options: ['Ở cá ngựa, con đực mang thai', 'Sứa không có não', 'x', 'y'], correct: 0, explain: '' };
    expect(factLeak(q, SPECIES)).toEqual({ selfLeak: true, leaks: 2 });
  });
});
