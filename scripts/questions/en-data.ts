/**
 * Nạp dữ liệu hai thứ tiếng cho scripts/questions/en.ts thẳng từ file JSON (không qua t()/getLang của game, để một lần chạy
 * có cả tiếng Việt lẫn tiếng Anh). Cùng chủ đề với VITE_THEME (mặc định bien-viet).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Danger, EcoText, EnData, Iucn, Lexicon, SpeciesText } from './en';

const ROOT = process.cwd();
export const THEME_DIR = join(ROOT, 'src/themes', process.env.VITE_THEME || 'bien-viet');
const read = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T;

interface RawSpecies extends Omit<SpeciesText, 'name'> {
  nameVi: string;
  nameEn: string;
  region: string;
  tier: number;
  behavior: string;
  needsVerification?: boolean;
}

export function rawSpecies(): RawSpecies[] {
  return read<RawSpecies[]>(join(THEME_DIR, 'species.json'));
}

function lexicon(lang: 'vi' | 'en'): Lexicon {
  const info = read<{ iucn: Record<Iucn, { name: string; text: string }>; danger: Record<Danger, string>; conservationFallback: string }>(join(ROOT, `src/data/i18n/${lang}/info.json`));
  const controls = read<{ danger: { realLife: string } }>(join(ROOT, `src/data/i18n/${lang}/controls.json`));
  const q = read<{ q: Record<string, string> }>(join(ROOT, `src/data/i18n/${lang}/classroom.json`)).q;
  return {
    iucn: info.iucn,
    danger: info.danger,
    conservationFallback: info.conservationFallback,
    realLife: controls.danger.realLife,
    safety: { stem: q.safety, explain: q.safetyExplain, right: q.safetyAnswer, wrong: [q.safetyWrong1, q.safetyWrong2, q.safetyWrong3] },
  };
}

export function loadEnData(): EnData {
  const raw = rawSpecies();
  const enSp = read<Record<string, Record<string, string>>>(join(THEME_DIR, 'i18n/en/species.json'));
  const ecoVi = read<EcoText[]>(join(THEME_DIR, 'ecosystems.json'));
  const ecoEn = read<Record<string, Partial<EcoText>>>(join(THEME_DIR, 'i18n/en/ecosystems.json'));
  const base = (s: RawSpecies): Omit<SpeciesText, 'name'> => ({
    id: s.id,
    nameSci: s.nameSci,
    iucn: s.iucn,
    danger: s.danger,
    ecosystem: s.ecosystem,
    appearance: s.appearance,
    description: s.description,
    funFact: s.funFact,
    ecoRole: s.ecoRole,
    dangerNote: s.dangerNote,
    conservation: s.conservation,
  });
  const viSpecies: SpeciesText[] = raw.map((s) => ({ ...base(s), name: s.nameVi }));
  const enSpecies: SpeciesText[] = raw.map((s) => {
    const e = enSp[s.id] ?? {};
    const pick = (k: keyof SpeciesText) => (typeof e[k] === 'string' && e[k].trim() ? e[k] : undefined);
    return {
      ...base(s),
      name: pick('name') ?? s.nameEn,
      appearance: pick('appearance') ?? '',
      description: pick('description') ?? '',
      funFact: pick('funFact') ?? '',
      ecoRole: pick('ecoRole') ?? '',
      dangerNote: s.dangerNote ? (pick('dangerNote') ?? '') : undefined,
      conservation: s.conservation ? (pick('conservation') ?? '') : undefined,
    };
  });
  const enEcos: EcoText[] = ecoVi.map((e) => ({ id: e.id, name: ecoEn[e.id]?.name ?? '', summary: ecoEn[e.id]?.summary ?? '', threats: ecoEn[e.id]?.threats ?? '' }));
  return { vi: { species: viSpecies, ecos: ecoVi, lex: lexicon('vi') }, en: { species: enSpecies, ecos: enEcos, lex: lexicon('en') } };
}

/** Chữ thêm cho bài kiểm tra trước/sau (mẫu câu Chế độ lớp học). */
export interface PrepostLex {
  q: Record<string, string>;
  behavior: Record<string, string>;
  regionLabel: Record<string, string>;
  tier: Record<string, { name: string; range: string }>;
}
export function prepostLex(lang: 'vi' | 'en'): PrepostLex {
  const q = read<{ q: Record<string, string> }>(join(ROOT, `src/data/i18n/${lang}/classroom.json`)).q;
  const info = read<{ behavior: Record<string, string> }>(join(ROOT, `src/data/i18n/${lang}/info.json`));
  const theme = read<{ region: Record<string, { label: string }>; tier: Record<string, { name: string; range: string }> }>(join(THEME_DIR, `i18n/${lang}/theme.json`));
  return { q, behavior: info.behavior, regionLabel: Object.fromEntries(Object.entries(theme.region).map(([k, v]) => [k, v.label])), tier: theme.tier };
}
