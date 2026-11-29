/**
 * Bản tiếng Anh của bài kiểm tra trước/sau (src/themes/<chủ đề>/prepost-questions.json – 10 câu sinh từ mẫu câu Chế độ lớp học,
 * makeQuiz trong src/systems/Quiz.ts). Dựng lại bằng chính mẫu câu tiếng Anh của Chế độ lớp học (classroom.json → q.*)
 * và dữ liệu loài tiếng Anh; lựa chọn tìm ngược nguồn như scripts/questions/en.ts. Không nhận ra → ném lỗi.
 */
import type { EnData, EnQuestion } from './en';
import type { PrepostLex } from './en-data';

export interface PrepostItem {
  id: string;
  speciesId: string | null;
  stem: string;
  options: string[];
  answer: number;
  explanation: string;
}
interface SpeciesMeta {
  id: string;
  region: string;
  tier: number;
  behavior: string;
}

const fill = (tpl: string, p: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (_, k: string) => p[k] ?? `{${k}}`);

export function translatePrepost(items: readonly PrepostItem[], d: EnData, vi: PrepostLex, en: PrepostLex, meta: readonly SpeciesMeta[]): Record<string, EnQuestion> {
  const viById = new Map(d.vi.species.map((s) => [s.id, s]));
  const enById = new Map(d.en.species.map((s) => [s.id, s]));
  const metaById = new Map(meta.map((m) => [m.id, m]));
  const out: Record<string, EnQuestion> = {};
  for (const it of items) {
    const kind = /^pp-([a-z]+)/.exec(it.id)?.[1];
    const fail = (why: string): never => {
      throw new Error(`${it.id}: ${why}`);
    };
    if (kind === 'safety') {
      out[it.id] = {
        stem: en.q.safety,
        options: it.options.map((o) => {
          if (o === vi.q.safetyAnswer) return en.q.safetyAnswer;
          const k = ['safetyWrong1', 'safetyWrong2', 'safetyWrong3'].find((x) => vi.q[x] === o);
          return k ? en.q[k] : fail(`lựa chọn lạ "${o}"`);
        }),
        explanation: en.q.safetyExplain,
      };
      continue;
    }
    const sv = (it.speciesId && viById.get(it.speciesId)) || fail('thiếu loài');
    const se = enById.get(sv.id) ?? fail('thiếu bản dịch loài');
    const m = metaById.get(sv.id) ?? fail('thiếu dữ liệu loài');
    const name = se.name;
    switch (kind) {
      case 'name':
        out[it.id] = {
          stem: en.q.name,
          options: it.options.map((o) => enById.get(d.vi.species.find((s) => s.name === o)?.id ?? '')?.name ?? fail(`tên loài lạ "${o}"`)),
          explanation: fill(en.q.nameExplain, { name, sci: se.nameSci, desc: se.description }),
        };
        break;
      case 'danger':
        out[it.id] = {
          stem: fill(en.q.danger, { name }),
          options: it.options.map((o) => {
            const k = (Object.keys(d.vi.lex.danger) as (keyof typeof d.vi.lex.danger)[]).find((x) => d.vi.lex.danger[x] === o);
            return k ? d.en.lex.danger[k] : fail(`mức nguy hiểm lạ "${o}"`);
          }),
          explanation: fill(en.q.dangerExplain, { name, level: d.en.lex.danger[se.danger], note: se.dangerNote || en.q.dangerNone }),
        };
        break;
      case 'iucn':
        out[it.id] = {
          stem: fill(en.q.iucn, { name }),
          options: it.options.map((o) => {
            const k = (Object.keys(d.vi.lex.iucn) as (keyof typeof d.vi.lex.iucn)[]).find((x) => d.vi.lex.iucn[x].name === o);
            return k ? d.en.lex.iucn[k].name : fail(`bậc IUCN lạ "${o}"`);
          }),
          explanation: `${d.en.lex.iucn[se.iucn].name}: ${d.en.lex.iucn[se.iucn].text}${se.conservation ? ' ' + se.conservation : ''}`,
        };
        break;
      case 'fact':
        out[it.id] = {
          stem: fill(en.q.fact, { name }),
          options: it.options.map((o) => enById.get(d.vi.species.find((s) => s.funFact === o)?.id ?? '')?.funFact || fail(`"Bạn có biết?" lạ "${o}"`)),
          explanation: fill(en.q.factExplain, { fact: se.funFact }),
        };
        break;
      case 'behavior':
        out[it.id] = {
          stem: fill(en.q.behavior, { name }),
          options: it.options.map((o) => {
            const k = Object.keys(vi.behavior).find((x) => vi.behavior[x] === o);
            return k ? en.behavior[k] : fail(`gợi ý hành vi lạ "${o}"`);
          }),
          explanation: `${name}: ${en.behavior[m.behavior]}`,
        };
        break;
      case 'habitat':
        out[it.id] = {
          stem: fill(en.q.habitat, { name }),
          options: it.options.map((o) => {
            const k = Object.keys(vi.regionLabel).find((x) => vi.regionLabel[x] === o);
            return k ? en.regionLabel[k] : fail(`vùng lạ "${o}"`);
          }),
          explanation: fill(en.q.habitatExplain, { name, region: en.regionLabel[m.region], tier: en.tier[String(m.tier)].name, range: en.tier[String(m.tier)].range }),
        };
        break;
      default:
        fail('mẫu câu lạ');
    }
  }
  return out;
}
