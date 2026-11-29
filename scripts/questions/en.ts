/**
 * Bản tiếng Anh của ngân hàng câu hỏi (bản tiếng Anh của game, giai đoạn 3+).
 *
 * KHÔNG chọn lại câu: lấy đúng ngân hàng tiếng Việt đã sinh (generate.ts – cùng loài, cùng đáp án nhiễu, cùng thứ tự lựa chọn,
 * cùng chỉ số đáp án đúng) rồi DỰNG LẠI chữ bằng tiếng Anh theo từng mẫu câu (nhận ra mẫu qua id câu: q_look_<loài>…):
 *  - đáp án / mệnh đề lấy từ dữ liệu loài → tìm ngược trường nguồn tiếng Việt (vd. lựa chọn = câu đầu của appearance của loài X)
 *    rồi lấy đúng trường đó trong bản dịch src/themes/<chủ đề>/i18n/en/species.json;
 *  - tên bậc IUCN, mức nguy hiểm, hệ sinh thái, câu an toàn → bảng chữ tiếng Anh có sẵn của game (src/data/i18n/en/*.json);
 *  - phần do script viết (khung câu hỏi, mệnh đề hành vi, tình huống) → bảng tiếng Anh ở file này.
 * Không tìm được nguồn cho một lựa chọn → NÉM LỖI (không bao giờ để lọt chữ tiếng Việt hay đoán bừa).
 *
 * Kết quả: { "<id câu>": { stem, options, answer? (chỉ câu trả lời ngắn), explanation } } – phủ lên câu tiếng Việt cùng id
 * khi chơi bằng tiếng Anh (src/ui/quiz/bank.ts). Câu tiếng Anh cũng reviewed: false như câu gốc.
 */
import type { BankQuestion } from '../../src/core/types';
import { QUESTION_EXPLANATION_MAX, QUESTION_OPTION_MAX, QUESTION_STEM_MAX } from '../../src/core/types';
import { BEHAVIORS, BUY_RIGHT, BUY_WRONG, HELP_PROBLEMS, REAL_LIFE, SAFETY_RIGHT, SAFETY_WRONG, fit, sentences } from './generate';

export type Iucn = 'LC' | 'NT' | 'VU' | 'EN' | 'CR' | 'NE';
export type Danger = 'an_toan' | 'can_than' | 'nguy_hiem' | 'cuc_ky_nguy_hiem';

/** Trường chữ của một loài (tiếng Việt gốc hoặc bản dịch tiếng Anh). */
export interface SpeciesText {
  id: string;
  name: string;
  nameSci: string;
  iucn: Iucn;
  danger: Danger;
  ecosystem: string;
  appearance: string;
  description: string;
  funFact: string;
  ecoRole: string;
  dangerNote?: string;
  conservation?: string;
}
export interface EcoText {
  id: string;
  name: string;
  summary: string;
  threats: string;
}
/** Chữ dùng chung của một ngôn ngữ. */
export interface Lexicon {
  iucn: Record<Iucn, { name: string; text: string }>;
  danger: Record<Danger, string>;
  conservationFallback: string;
  realLife: string;
  safety: { stem: string; explain: string; right: string; wrong: [string, string, string] };
}
export interface EnData {
  vi: { species: SpeciesText[]; ecos: EcoText[]; lex: Lexicon };
  en: { species: SpeciesText[]; ecos: EcoText[]; lex: Lexicon };
}
export interface EnQuestion {
  stem: string;
  options: string[];
  answer?: string[];
  explanation: string;
}

// ---------------------------------------------------------------------------
// Bảng tiếng Anh cho phần do script viết (generate.ts)
// ---------------------------------------------------------------------------

/** BUY_RIGHT / BUY_WRONG (cùng thứ tự). */
export const BUY_RIGHT_EN = 'Say no to products made from this species and protect the places where it lives';
export const BUY_WRONG_EN = ['Buy it as a gift because it is rare', 'Buying just a little won’t make any difference', 'Buy some to help the seller earn more money'];

/** BEHAVIORS (generate.ts) theo id. */
export const BEHAVIORS_EN: Record<string, string> = {
  slow: 'Swim slowly when you get close to sea creatures.',
  coral: "Don't bump into coral, because many reefs need decades to recover.",
  shoes: 'Wear shoes when walking on a reef.',
  shark: "If you meet a blacktip reef shark, keep your distance and don't feed it.",
  sos: 'If a sea creature stings or burns you, get out of the water right away, tell an adult and call emergency services (115 in Vietnam).',
  starfish: 'Lift a sea star out of the water to take a nicer photo.',
  cone: 'Pick up a live cone-shaped shell to take home as a souvenir.',
  touch: 'Touch a brightly coloured sea creature to find out whether it is poisonous.',
  hide: 'If you get stung, squeeze the wound yourself and hide it from everyone.',
  turtle: 'Buy handicrafts made from hawksbill turtle shell to take home as gifts.',
};
/** Câu trích dẫn của mỗi vấn đề HELP_PROBLEMS (cùng thứ tự `right`): lấy nguyên văn trong bản dịch tiếng Anh của loài. */
export const HELP_EN: Record<string, { stem: string; shortStem: string; quotes: string[] }> = {
  tao: {
    stem: 'Situation: On a coral reef, thick algae is smothering the coral. According to the Field Journal, which of these species helps keep coral from being covered by algae?',
    shortStem: 'Situation: On a coral reef, thick algae is smothering the coral. According to the Field Journal, write the name of one species that helps keep coral from being covered by algae.',
    quotes: ['keeping living coral from being smothered by algae', 'By eating seaweed and algae, rabbitfish help keep coral from being covered over by algae.'],
  },
  bot_bien: {
    stem: 'Situation: On a coral reef, sea sponges are spreading and taking the space where coral lives. According to the Field Journal, protecting which of these species helps coral have room to grow?',
    shortStem: 'Situation: On a coral reef, sea sponges are spreading and taking the space where coral lives. According to the Field Journal, which species eats sea sponges, giving coral room to grow?',
    quotes: ['It eats sea sponges, which compete with coral for space.'],
  },
  sao_bien_gai: {
    stem: 'Situation: Crown-of-thorns starfish have multiplied and are eating the coral of a reef bare. According to the Field Journal, which of these species is one of the few that eat crown-of-thorns starfish?',
    shortStem: 'Situation: Crown-of-thorns starfish have multiplied and are eating the coral of a reef bare. According to the Field Journal, which fish is one of the few species that eat crown-of-thorns starfish?',
    quotes: ['One of the few species that eat crown-of-thorns starfish and poisonous pufferfish, helping to protect coral from being eaten bare.'],
  },
  loc_cat: {
    stem: 'Situation: The sandy seabed of a shallow sea has built up a lot of organic matter. According to the Field Journal, which of these species is called a "sand filter" because it swallows sand and releases clean sand?',
    shortStem: 'Situation: The sandy seabed of a shallow sea has built up a lot of organic matter. According to the Field Journal, which species is called the "sand filter" of the ocean?',
    quotes: ["A 'sand filter': it swallows sand, digests the organic matter and releases clean sand"],
  },
  cat_co: {
    stem: 'Situation: A seagrass meadow needs to be kept growing healthily. According to the Field Journal, which of these species grazes on seagrass like a "lawn mower", helping the meadow grow healthily?',
    shortStem: 'Situation: A seagrass meadow needs to be kept growing healthily. According to the Field Journal, which sea turtle grazes on seagrass like a "lawn mower"?',
    quotes: ["It grazes on seagrass like a 'lawn mower', helping the meadow grow healthily and not rot."],
  },
  lam_vuon_co: {
    stem: 'Situation: In one sea area, young seagrass in the meadow is growing poorly. According to the Field Journal, which of these marine mammals both grazes and turns over the seabed, encouraging young seagrass to grow?',
    shortStem:
      'Situation: In one sea area, young seagrass in the meadow is growing poorly. According to the Field Journal, which plant-eating marine mammal both grazes and turns over the seabed, encouraging young seagrass to grow?',
    quotes: ["The 'gardener' of the seagrass meadow: as it grazes, it also turns over the seabed, encouraging young seagrass to grow."],
  },
  chi_thi_co: {
    stem: 'Situation: Your group wants to know whether a seagrass meadow is still healthy. According to the Field Journal, where which of these species is still found, the seagrass meadow is still healthy?',
    shortStem: 'Situation: Your group wants to know whether a seagrass meadow is still healthy. According to the Field Journal, which "indicator species" shows that a seagrass meadow is still healthy?',
    quotes: ["Seahorses are also an 'indicator species': where there are still seahorses, the seagrass meadow is still healthy."],
  },
  chi_thi_ran: {
    stem: 'Situation: Your group is surveying a coral reef. According to the Field Journal, seeing lots of which of these species means the coral there is still healthy?',
    shortStem: 'Situation: Your group is surveying a coral reef. According to the Field Journal, seeing lots of which fish means the coral there is still healthy?',
    quotes: ["An 'indicator species' of the reef: lots of butterflyfish means the coral is still healthy."],
  },
  giau_dinh_duong: {
    stem: 'Situation: Divers want to find nutrient-rich waters. According to the Field Journal, meeting which of these species is a sign of nutrient-rich waters?',
    shortStem: 'Situation: Divers want to find nutrient-rich waters. According to the Field Journal, which ray is a sign of nutrient-rich waters?',
    quotes: ['Mantas are a sign of nutrient-rich waters.'],
  },
  nuoc_sach: {
    stem: 'Situation: People living by a river mouth want to know whether the water there is still clean. According to the Field Journal, which of these species can only survive where the water is still clean and full of fish?',
    shortStem:
      'Situation: People living by a river mouth want to know whether the water there is still clean. According to the Field Journal, which dolphin can only survive where the water is still clean and full of fish?',
    quotes: ['They can only survive where the water is still clean and full of fish.'],
  },
};
/** Tóm tắt hệ sinh thái đã che tên (câu q_ecosum_*): viết tay vì bản tiếng Anh nhắc tên hệ sinh thái theo nhiều cách. */
export const ECO_MASKED_EN: Record<string, string> = {
  ran_san_ho: 'It covers only a very small part of the East Sea, yet it is where a great many marine species live, feed and breed. It also shields the coast from waves and storms.',
  co_bien:
    'Underwater meadows in shallow waters, serving as feeding grounds for dugongs and green turtles and as nurseries for young fish and seahorses. These plants also hold the sandy seabed in place and absorb a lot of CO₂.',
  bien_khoi: 'The vast waters far from the shore, home to large schools of fish and giant migratory species such as whale sharks, manta rays and hammerhead sharks.',
  bien_sau: 'The pitch-dark zone below 200 m. Creatures here survive on food sinking down from above, and make their own light. It is the least known part of the East Sea.',
};
/** Cách viết khác được chấp nhận cho tên hệ sinh thái (câu trả lời ngắn). */
export const ECO_ANSWERS_EN: Record<string, string[]> = {
  ran_san_ho: ['Coral reef', 'Coral reefs', 'Reef'],
  co_bien: ['Seagrass meadow', 'Seagrass', 'Seagrass meadows', 'Seagrass bed'],
  bien_khoi: ['Open ocean', 'Open sea', 'Pelagic zone'],
  bien_sau: ['Deep sea', 'Deep ocean', 'The deep sea'],
};
/** Tên loài tiếng Anh viết hoa từng từ (Spotted Seahorse) → giữ nguyên khi đứng giữa câu: "the Spotted Seahorse". */
const the = (name: string) => `the ${name}`;
/** Viết hoa chữ đầu câu. */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------------------
// tiện ích
// ---------------------------------------------------------------------------

const len = (s: string) => [...s].length;
/** Lấy cùng số câu như bản tiếng Việt đã lấy (nếu số câu hai bản khớp), không thì fit theo độ dài; quá dài → cắt ở dấu phẩy/khoảng trắng + "…". */
export function alignFit(viFull: string, viCut: string, enFull: string, max: number): string {
  const vs = sentences(viFull.replace(/\s+/g, ' ').trim());
  const es = sentences(enFull.replace(/\s+/g, ' ').trim());
  const k = sentences(viCut).length;
  if (vs.length === es.length && k <= es.length) {
    const t = es.slice(0, k).join(' ');
    if (len(t) <= max) return t;
  }
  const f = fit(enFull, max);
  if (f) return f;
  return clip(es[0] ?? enFull, max);
}
export function clip(s: string, max: number): string {
  if (len(s) <= max) return s;
  const cut = [...s].slice(0, max - 1).join('');
  const at = Math.max(cut.lastIndexOf(', '), cut.lastIndexOf(' '));
  return (at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[,;:\s]+$/, '') + '…';
}
const expl = (...parts: (string | null | undefined)[]) => fit(parts.filter(Boolean).join(' '), QUESTION_EXPLANATION_MAX) ?? clip(parts.filter(Boolean).join(' '), QUESTION_EXPLANATION_MAX);

export class Translator {
  private vi: Map<string, SpeciesText>;
  private en: Map<string, SpeciesText>;
  private viEco: Map<string, EcoText>;
  private enEco: Map<string, EcoText>;
  constructor(private d: EnData) {
    this.vi = new Map(d.vi.species.map((s) => [s.id, s]));
    this.en = new Map(d.en.species.map((s) => [s.id, s]));
    this.viEco = new Map(d.vi.ecos.map((e) => [e.id, e]));
    this.enEco = new Map(d.en.ecos.map((e) => [e.id, e]));
  }
  sp(id: string): { vi: SpeciesText; en: SpeciesText } {
    const vi = this.vi.get(id);
    const en = this.en.get(id);
    if (!vi || !en) throw new Error(`không có loài ${id}`);
    return { vi, en };
  }
  eco(id: string): { vi: EcoText; en: EcoText } {
    const vi = this.viEco.get(id);
    const en = this.enEco.get(id);
    if (!vi || !en) throw new Error(`không có hệ sinh thái ${id}`);
    return { vi, en };
  }
  /** Lựa chọn = câu đầu (đã fit) của trường `field` của một loài nào đó → bản tiếng Anh của đúng trường đó. */
  fieldOption(option: string, field: 'appearance' | 'funFact' | 'ecoRole' | 'description', qid: string): string {
    for (const s of this.d.vi.species) {
      const full = s[field];
      if (!full) continue;
      if (fit(full, QUESTION_OPTION_MAX) === option || full.replace(/\s+/g, ' ').trim() === option) {
        const en = this.en.get(s.id)?.[field];
        if (!en) throw new Error(`${qid}: thiếu bản dịch ${field} của ${s.id}`);
        return alignFit(full, option, en, QUESTION_OPTION_MAX);
      }
    }
    throw new Error(`${qid}: không tìm được nguồn (${field}) của lựa chọn "${option}"`);
  }
  iucnCode(name: string, qid: string): Iucn {
    const code = (Object.keys(this.d.vi.lex.iucn) as Iucn[]).find((c) => this.d.vi.lex.iucn[c].name === name);
    if (!code) throw new Error(`${qid}: không nhận ra bậc IUCN "${name}"`);
    return code;
  }
  dangerCode(name: string, qid: string): Danger {
    const code = (Object.keys(this.d.vi.lex.danger) as Danger[]).find((c) => this.d.vi.lex.danger[c] === name);
    if (!code) throw new Error(`${qid}: không nhận ra mức nguy hiểm "${name}"`);
    return code;
  }
  ecoByName(name: string, qid: string): EcoText {
    const e = this.d.vi.ecos.find((x) => x.name === name);
    if (!e) throw new Error(`${qid}: không nhận ra hệ sinh thái "${name}"`);
    return this.eco(e.id).en;
  }
  speciesByName(name: string, qid: string): SpeciesText {
    const s = this.d.vi.species.find((x) => x.name === name);
    if (!s) throw new Error(`${qid}: không nhận ra tên loài "${name}"`);
    return this.sp(s.id).en;
  }
  /** Tên tiếng Việt rút gọn ("Cá khoang cổ (cá hề)" → "Cá khoang cổ") → loài. */
  speciesByShort(short: string, qid: string): SpeciesText {
    const s = this.d.vi.species.find((x) => x.name.split(' (')[0] === short);
    if (!s) throw new Error(`${qid}: không nhận ra tên loài "${short}"`);
    return this.sp(s.id).en;
  }
  /** Câu trả lời ngắn chấp nhận được cho tên tiếng Anh: đủ, không ngoặc, trong ngoặc, không "the". */
  nameAnswers(en: SpeciesText): string[] {
    const full = en.name.trim();
    const out = [full];
    const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(full);
    if (m) out.push(m[1].trim(), m[2].trim());
    return [...new Set(out)];
  }

  translate(q: BankQuestion): EnQuestion {
    const id = q.id;
    const T = this;
    const L = this.d.en.lex;
    const lv = this.d.vi.lex;
    const m = /^q_(look|iucncode|iucn|sci|eco|danger|fact|role|tf|sting|buy)_(.+)$/.exec(id);
    const opts = q.options;
    // ---- câu chung (không gắn một loài) ----
    let r: RegExpExecArray | null;
    if ((r = /^q_tf_iucn_(.+)$/.exec(id))) {
      const items = opts.map((o) => {
        const mm = /^(.+) đang bị đe dọa \(bậc VU, EN hoặc CR\)\.$/.exec(o);
        if (!mm) throw new Error(`${id}: mệnh đề lạ "${o}"`);
        return T.speciesByShort(mm[1], id);
      });
      return {
        stem: 'According to the IUCN Red List (data in the Field Journal), is each statement true or false?',
        options: items.map((s) => `${cap(the(s.name))} is threatened (category VU, EN or CR).`),
        explanation: expl(items.map((s) => `${s.name}: ${L.iucn[s.iucn].name}.`).join(' ')),
      };
    }
    if ((r = /^q_tf_danger_(.+)$/.exec(id))) {
      const items = opts.map((o) => {
        const mm = /^(.+) được xếp mức "Nguy hiểm" hoặc "Cực kỳ nguy hiểm"\.$/.exec(o);
        if (!mm) throw new Error(`${id}: mệnh đề lạ "${o}"`);
        return T.speciesByShort(mm[1], id);
      });
      return {
        stem: `In the Field Journal, is each species below rated "${L.danger.nguy_hiem}" or "${L.danger.cuc_ky_nguy_hiem}" for humans? Choose True or False for each statement.`,
        options: items.map((s) => `${cap(the(s.name))} is rated "${L.danger.nguy_hiem}" or "${L.danger.cuc_ky_nguy_hiem}".`),
        explanation: expl(items.map((s) => `${s.name}: ${L.danger[s.danger]}.`).join(' '), L.safety.explain),
      };
    }
    if ((r = /^q_ecosum_(.+)$/.exec(id))) {
      const e = this.eco(r[1]).en;
      const masked = ECO_MASKED_EN[r[1]];
      if (!masked) throw new Error(`${id}: thiếu ECO_MASKED_EN`);
      return {
        stem: `Which ecosystem does the Field Journal describe like this: "${fit(masked, QUESTION_STEM_MAX - 80) ?? clip(masked, QUESTION_STEM_MAX - 80)}"`,
        options: [],
        answer: ECO_ANSWERS_EN[r[1]] ?? [e.name],
        explanation: expl(`${e.name}: ${e.summary}`),
      };
    }
    if ((r = /^q_threat_(.+)$/.exec(id))) {
      const e = this.eco(r[1]);
      const options = opts.map((o) => {
        const src = this.d.vi.ecos.find((x) => fit(x.threats, QUESTION_OPTION_MAX) === o);
        if (!src) throw new Error(`${id}: không tìm được nguồn mối đe dọa "${o}"`);
        return alignFit(src.threats, o, this.eco(src.id).en.threats, QUESTION_OPTION_MAX);
      });
      return {
        stem: `According to the Field Journal, which group of threats belongs to the "${e.en.name}" ecosystem?`,
        options,
        explanation: expl(`${e.en.name} – threats: ${e.en.threats}`),
      };
    }
    if ((r = /^q_help(short)?_(.+)$/.exec(id))) {
      const short = !!r[1];
      const rest = r[2];
      const p = HELP_PROBLEMS.find((x) => x.id === rest) ?? HELP_PROBLEMS.find((x) => rest.startsWith(`${x.id}_`) && /^[1-9]$/.test(rest.slice(x.id.length + 1)));
      if (!p) throw new Error(`${id}: không nhận ra vấn đề`);
      const idx = p.id === rest ? 0 : Number(rest.slice(p.id.length + 1)) - 1;
      const h = HELP_EN[p.id];
      if (!h) throw new Error(`${id}: thiếu HELP_EN`);
      const rights = p.right.map((x) => this.sp(x.speciesId).en);
      if (short) {
        return {
          stem: h.shortStem,
          options: [],
          answer: [...new Set(rights.flatMap((s) => this.nameAnswers(s)))].slice(0, 4),
          explanation: expl(rights.map((s, i) => `${s.name}: "${h.quotes[i]}"`).join(' ')),
        };
      }
      const i = idx;
      return {
        stem: h.stem,
        options: opts.map((o) => this.speciesByName(o, id).name),
        explanation: expl(`${rights[i].name}: "${h.quotes[i]}"`),
      };
    }
    if ((r = /^q_tf_an_toan_(\d)$/.exec(id))) {
      return {
        stem: 'Situation: Your class visits the sea and goes snorkelling over the coral. According to the Field Journal, is each of these actions right (True) or wrong (False)?',
        options: opts.map((o) => {
          const b = BEHAVIORS.find((x) => x.text === o);
          if (!b || !BEHAVIORS_EN[b.id]) throw new Error(`${id}: mệnh đề hành vi lạ "${o}"`);
          return BEHAVIORS_EN[b.id];
        }),
        explanation: expl(L.safety.explain, "Don't bump into coral – many reefs need decades to recover."),
      };
    }
    if (id === 'q_sos_115') {
      return {
        stem: 'Situation: A friend is stung by a sea creature and is in severe pain. After getting out of the water and telling an adult, which emergency number should you call in Vietnam?',
        options: [],
        answer: ['115'],
        explanation: expl(L.safety.explain),
      };
    }
    if (id === 'q_safety_sting') {
      return { stem: L.safety.stem, options: opts.map((o) => this.safetyOption(o, id)), explanation: expl(L.safety.explain) };
    }
    if (!m) throw new Error(`${id}: mẫu câu lạ`);

    // ---- câu gắn một loài ----
    const kind = m[1];
    const { vi: sv, en: se } = this.sp(m[2]);
    const N = the(se.name);
    switch (kind) {
      case 'look':
        return {
          stem: `Which identifying features belong to ${N}?`,
          options: opts.map((o) => this.fieldOption(o, 'appearance', id)),
          explanation: expl(`${se.name} (${se.nameSci}): ${se.appearance}`),
        };
      case 'iucn':
        return {
          stem: `According to the IUCN Red List (data in the Field Journal), which category is ${N} listed in?`,
          options: opts.map((o) => L.iucn[this.iucnCode(o, id)].name),
          explanation: expl(`${se.name}: ${L.iucn[se.iucn].name}. ${L.iucn[se.iucn].text}`, se.conservation),
        };
      case 'iucncode': {
        const plain = L.iucn[se.iucn].name.replace(/\s*\([A-Z]{2}\)\s*$/, '');
        return {
          stem: `According to the IUCN Red List (data in the Field Journal), which category is ${N} listed in? Write the 2-letter code (for example: LC) or the category name.`,
          options: [],
          answer: [se.iucn, plain, L.iucn[se.iucn].name],
          explanation: expl(`${L.iucn[se.iucn].name}: ${L.iucn[se.iucn].text}`),
        };
      }
      case 'sci':
        return {
          stem: `What is the common English name of the species with the scientific name ${se.nameSci}?`,
          options: [],
          answer: this.nameAnswers(se).slice(0, 4),
          explanation: expl(`${se.nameSci} is ${N}.`, se.description),
        };
      case 'eco': {
        const eco = this.eco(sv.ecosystem).en;
        return {
          stem: `In the Field Journal, which ecosystem is ${N} placed in?`,
          options: opts.map((o) => this.ecoByName(o, id).name),
          explanation: expl(`${cap(N)} is placed in the "${eco.name}" group. ${sentences(eco.summary)[0] ?? ''}`),
        };
      }
      case 'danger':
        return {
          stem: `According to the Field Journal, how dangerous is ${N} to humans?`,
          options: opts.map((o) => L.danger[this.dangerCode(o, id)]),
          explanation: expl(`${se.name}: ${L.danger[se.danger]}.`, se.dangerNote, L.realLife),
        };
      case 'fact':
        return {
          stem: `Which "Did you know?" fact is about ${N}?`,
          options: opts.map((o) => this.fieldOption(o, 'funFact', id)),
          explanation: expl(`Did you know? ${se.funFact}`),
        };
      case 'role':
        return {
          stem: `According to the Field Journal, which of the following is the role of ${N} in its ecosystem?`,
          options: opts.map((o) => this.fieldOption(o, 'ecoRole', id)),
          explanation: expl(`${se.name}: ${se.ecoRole}`),
        };
      case 'tf': {
        const shortVi = sv.name.split(' (')[0];
        const options = opts.map((o) => {
          let mm: RegExpExecArray | null;
          if ((mm = /^Theo Danh sách Đỏ IUCN, (.+) được xếp bậc "(.+)"\.$/.exec(o)) && mm[1] === shortVi) return `According to the IUCN Red List, ${N} is listed as "${L.iucn[this.iucnCode(mm[2], id)].name}".`;
          if ((mm = /^Trong Sổ tay, (.+) được xếp vào hệ sinh thái "(.+)"\.$/.exec(o)) && mm[1] === shortVi) return `In the Field Journal, ${N} is placed in the "${this.ecoByName(mm[2], id).name}" ecosystem.`;
          if ((mm = /^Trong Sổ tay, (.+) được xếp mức nguy hiểm "(.+)" với con người\.$/.exec(o)) && mm[1] === shortVi) return `In the Field Journal, ${N} is rated "${L.danger[this.dangerCode(mm[2], id)]}" for humans.`;
          if (fit(sv.funFact, QUESTION_OPTION_MAX) === o) return alignFit(sv.funFact, o, se.funFact, QUESTION_OPTION_MAX);
          if (fit(sv.description, QUESTION_OPTION_MAX) === o) return alignFit(sv.description, o, se.description, QUESTION_OPTION_MAX);
          throw new Error(`${id}: mệnh đề lạ "${o}"`);
        });
        return {
          stem: `About ${N}: is each statement true or false (according to the Field Journal)?`,
          options,
          explanation: expl(`${se.name}: ${L.iucn[se.iucn].name}; danger level: ${L.danger[se.danger]}.`, se.description, `Did you know? ${se.funFact}`),
        };
      }
      case 'sting': {
        const dn = se.dangerNote ? (fit(se.dangerNote, QUESTION_STEM_MAX - 150) ?? clip(se.dangerNote, QUESTION_STEM_MAX - 150)) : '';
        return {
          stem: `Situation: At the beach, a friend touches ${N} and gets hurt. The Field Journal says: "${dn}" What should they do right away?`,
          options: opts.map((o) => this.safetyOption(o, id)),
          explanation: expl(L.realLife, se.dangerNote),
        };
      }
      case 'buy': {
        const cons = se.conservation ? (fit(se.conservation, QUESTION_STEM_MAX - 160) ?? clip(se.conservation, QUESTION_STEM_MAX - 160)) : '';
        return {
          stem: `Situation: At a seaside market, someone offers to sell you a product made from ${N}. The Field Journal says: "${cons}" What should you do?`,
          options: opts.map((o) => {
            if (o === BUY_RIGHT) return BUY_RIGHT_EN;
            const i = BUY_WRONG.indexOf(o);
            if (i < 0) throw new Error(`${id}: lựa chọn lạ "${o}"`);
            return BUY_WRONG_EN[i];
          }),
          explanation: expl(`${se.name}: ${L.iucn[se.iucn].name}.`, se.conservation, L.conservationFallback),
        };
      }
    }
    void lv;
    throw new Error(`${id}: mẫu câu lạ`);
  }

  private safetyOption(o: string, id: string): string {
    const L = this.d.en.lex;
    if (o === SAFETY_RIGHT || o === this.d.vi.lex.safety.right) return L.safety.right;
    const i = SAFETY_WRONG.indexOf(o);
    const j = this.d.vi.lex.safety.wrong.indexOf(o);
    if (i >= 0) return L.safety.wrong[i];
    if (j >= 0) return L.safety.wrong[j];
    throw new Error(`${id}: lựa chọn an toàn lạ "${o}"`);
  }
}

/** Dịch cả ngân hàng: { id → câu tiếng Anh }. Ném lỗi nếu một câu không dịch được. */
export function translateBank(bank: readonly BankQuestion[], d: EnData): Record<string, EnQuestion> {
  const tr = new Translator(d);
  const out: Record<string, EnQuestion> = {};
  for (const q of bank) {
    if (q.origin !== 'auto') continue;
    const e = tr.translate(q);
    if (e.options.length !== q.options.length) throw new Error(`${q.id}: số lựa chọn khác bản gốc`);
    out[q.id] = e;
  }
  return out;
}

/** REAL_LIFE (generate.ts) có trong dữ liệu tiếng Việt – dùng để test kiểm tra bảng tiếng Anh khớp đúng nguồn. */
export const VI_SOURCES = { REAL_LIFE };

/** Chữ cái chỉ có trong tiếng Việt (dùng để bắt chữ tiếng Việt còn sót trong bản tiếng Anh). */
export const VI_CHARS = /[ăâđêôơưàáạảãầấậẩẫằắặẳẵèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i;

/** Kiểm tra bản tiếng Anh: độ dài, không rỗng, không trùng lựa chọn, không còn chữ tiếng Việt. Trả về danh sách lỗi. */
export function checkEnQuestions(qs: Record<string, EnQuestion>, o: { optionMax?: number } = {}): string[] {
  const err: string[] = [];
  const optionMax = o.optionMax ?? QUESTION_OPTION_MAX;
  for (const [id, q] of Object.entries(qs)) {
    const all = [q.stem, ...q.options, ...(q.answer ?? []), q.explanation];
    if (!q.stem.trim()) err.push(`${id}: câu dẫn rỗng`);
    if (len(q.stem) > QUESTION_STEM_MAX) err.push(`${id}: câu dẫn dài ${len(q.stem)} > ${QUESTION_STEM_MAX}`);
    if (len(q.explanation) > QUESTION_EXPLANATION_MAX) err.push(`${id}: giải thích dài ${len(q.explanation)} > ${QUESTION_EXPLANATION_MAX}`);
    for (const x of q.options) {
      if (!x.trim()) err.push(`${id}: lựa chọn rỗng`);
      if (len(x) > optionMax) err.push(`${id}: lựa chọn dài ${len(x)} > ${optionMax}: ${x}`);
    }
    if (new Set(q.options.map((x) => x.toLowerCase())).size !== q.options.length) err.push(`${id}: hai lựa chọn trùng nhau`);
    if (q.answer && !q.answer.length) err.push(`${id}: không có đáp án chấp nhận`);
    for (const x of all) if (VI_CHARS.test(x)) err.push(`${id}: còn chữ tiếng Việt: ${x}`);
    if (all.some((x) => /\{\w+\}|undefined|null/.test(x))) err.push(`${id}: còn tham số chưa thay / undefined`);
  }
  return err;
}
