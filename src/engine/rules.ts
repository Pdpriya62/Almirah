// Each rule returns a value in [-1, 1] and a reason, or null when it doesn't apply (docs/architecture.md §5.4).
import { isWestern } from './slots.ts';
import type { Context, EngineItem, Picked, RuleKey, Rules } from './types.ts';

type Result = { value: number; text?: string } | null;
export type RuleInput = { template: string; picked: Picked[]; ctx: Context; rules: Rules };

const DAY = 86_400_000;
const BOLD = ['print', 'floral', 'geometric'];
const ADJECTIVE: Record<string, string> = {
  stripe: 'striped', check: 'checked', print: 'printed', embroidery: 'embroidered', floral: 'floral',
  geometric: 'geometric', other: 'patterned',
};
const clamp = (n: number) => Math.max(-1, Math.min(1, n));
const noun = (i: EngineItem) => (i.category === 'tshirt' ? 't-shirt' : i.category.replace(/_/g, ' '));
const coloured = (i: EngineItem) => `${i.colorName.toLowerCase()} ${noun(i)}`;

// Cached: one suggestion run asks for the same item's colour thousands of times.
const tones = new WeakMap<EngineItem, { chroma: number; hue: number; neutral: boolean }>();
function tone(i: EngineItem) {
  let known = tones.get(i);
  if (!known) {
    const chroma = Math.hypot(i.primaryA, i.primaryB);
    // Pale, grey and very dark colours go with anything, and so does denim.
    const neutral = i.category === 'jeans' || chroma < 22 || i.primaryL < 25;
    known = { chroma, hue: (Math.atan2(i.primaryB, i.primaryA) * 180) / Math.PI, neutral };
    tones.set(i, known);
  }
  return known;
}
const isNeutral = (i: EngineItem) => tone(i).neutral;
const hueGap = (x: EngineItem, y: EngineItem) => {
  const d = Math.abs(tone(x).hue - tone(y).hue) % 360;
  return d > 180 ? 360 - d : d;
};
const colourGap = (x: EngineItem, y: EngineItem) =>
  Math.hypot(x.primaryL - y.primaryL, x.primaryA - y.primaryA, x.primaryB - y.primaryB);

const pairs = <T>(list: T[]) => list.flatMap((x, n) => list.slice(n + 1).map((y): [T, T] => [x, y]));
const inSlot = (picked: Picked[], ...slots: string[]) => picked.find((p) => slots.includes(p.slot))?.item;
const daysSince = (i: EngineItem, now: Date) =>
  i.lastWornAt === null ? Infinity : (now.getTime() - Date.parse(i.lastWornAt)) / DAY;

// A saree blouse is allowed to contrast, so only indian_pairing judges it.
const accents = (picked: Picked[]) => picked.filter((p) => p.slot !== 'blouse' && !isNeutral(p.item)).map((p) => p.item);

const RULES: Record<RuleKey, (input: RuleInput) => Result> = {
  colour_harmony({ picked }) {
    const strong = accents(picked);
    if (strong.length === 0) return { value: 0.6, text: 'The colours are all quiet, so nothing clashes.' };
    if (strong.length === 1) return { value: 1, text: `The ${coloured(strong[0])} is the only strong colour, so it stands out.` };
    const gaps = pairs(strong).map(([x, y]) => {
      const gap = hueGap(x, y);
      if (gap <= 30) return 0.8;
      if (gap >= 150) return 0.6;
      return tone(x).chroma > 45 && tone(y).chroma > 45 ? -0.8 : -0.1;
    });
    const value = Math.min(...gaps);
    if (value === 0.8) return { value, text: 'The strong colours are from one family, so it looks put together.' };
    if (value === 0.6) return { value, text: 'The main colours are opposites, so each makes the other look brighter.' };
    return { value };
  },

  colour_count({ picked, rules }) {
    const families: EngineItem[] = [];
    for (const i of accents(picked)) if (!families.some((f) => hueGap(f, i) <= 30)) families.push(i);
    if (families.length > rules.thresholds.max_accent_colours) return { value: -1 };
    return { value: families.length <= 2 ? 0.5 : 0 };
  },

  pattern_mixing({ picked, rules }) {
    const patterned = picked.map((p) => p.item).filter((i) => i.pattern !== 'solid');
    if (patterned.filter((i) => BOLD.includes(i.pattern)).length > rules.thresholds.max_bold_prints) return { value: -1 };
    if (patterned.length === 0) return { value: 0.2 };
    if (patterned.length === 1) {
      const [i] = patterned;
      return { value: 0.8, text: `Everything else is plain, so the ${ADJECTIVE[i.pattern]} ${noun(i)} gets the attention.` };
    }
    return { value: pairs(patterned).some(([x, y]) => x.pattern === y.pattern) ? -0.5 : 0 };
  },

  statement_piece({ picked }) {
    const statements = picked.map((p) => p.item).filter((i) => i.isStatement);
    if (statements.length === 0) return null;
    if (statements.length > 1) return { value: -1 };
    return { value: 1, text: `One statement piece, the ${noun(statements[0])}, keeps the look calm.` };
  },

  formality_match({ picked, rules }) {
    const levels = picked.map((p) => p.item.formality);
    const spread = Math.max(...levels) - Math.min(...levels);
    if (spread > rules.thresholds.max_formality_spread) return { value: clamp(-0.5 * spread) };
    return { value: spread === 0 ? 1 : 0.6, text: 'Every piece is about as dressy as the others, so nothing looks out of place.' };
  },

  shoe_bag({ picked }) {
    const shoes = inSlot(picked, 'shoes', 'footwear');
    const bag = inSlot(picked, 'bag');
    if (!shoes || !bag) return null;
    if (colourGap(shoes, bag) < 20) return { value: 1, text: `The ${noun(shoes)} and bag match, which ties it together.` };
    return { value: isNeutral(shoes) || isNeutral(bag) ? 0.3 : -0.3 };
  },

  metal({ picked }) {
    const metals = picked.map((p) => p.item.metal).filter((m) => m !== null && m !== 'none');
    if (metals.length < 2) return null;
    return new Set(metals).size === 1 ? { value: 1, text: `All the metal is ${metals[0]}, so it looks planned.` } : { value: -1 };
  },

  weather_fit({ picked, ctx }) {
    if (!ctx.weather) return null;
    const { tempC, rain } = ctx.weather;
    const clothes = picked.filter((p) => !['shoes', 'footwear', 'bag', 'accessory', 'jewellery'].includes(p.slot));
    if (clothes.length === 0) return null;
    const ideal = tempC >= 30 ? 1.5 : tempC >= 24 ? 2 : tempC >= 18 ? 3 : tempC >= 10 ? 4 : 5;
    const warmest = Math.max(...clothes.map((p) => p.item.warmth));
    const shoes = inSlot(picked, 'shoes', 'footwear');
    const wet = rain && shoes && ['jutti', 'kolhapuri', 'heels'].includes(shoes.category) ? 0.6 : 0;
    const value = clamp(1 - 0.6 * Math.abs(warmest - ideal) - wet);
    if (value < 0.6) return { value };
    return { value, text: `It's the right weight for ${Math.round(tempC)}°.` };
  },

  indian_pairing({ template, picked, ctx }) {
    if (isWestern(template)) return ctx.occasion.prefersIndian ? { value: -0.5 } : null;
    const base = ctx.occasion.prefersIndian ? 0.4 : 0;
    const main = inSlot(picked, 'kurta', 'saree', 'choli', 'kurta_or_sherwani');
    const partner = inSlot(picked, 'blouse', 'dupatta');
    const bottom = inSlot(picked, 'bottom');
    const jeans = bottom?.category === 'jeans' && ctx.occasion.formalityMin >= 3 ? 0.6 : 0;
    if (!main || !partner) return base || jeans ? { value: clamp(base - jeans) } : null;
    const gap = colourGap(main, partner);
    if (gap > 40) return { value: clamp(base + 0.6 - jeans), text: `The ${coloured(partner)} contrasts with the ${noun(main)}, so both stand out.` };
    if (gap < 20) return { value: clamp(base + 0.5 - jeans), text: `The ${noun(partner)} and ${noun(main)} are close in colour, which looks elegant.` };
    return { value: clamp(base - 0.2 - jeans) };
  },

  freshness({ picked, ctx, rules }) {
    const clothes = picked.filter((p) => !['shoes', 'footwear', 'bag', 'accessory', 'jewellery'].includes(p.slot));
    if (clothes.some((p) => daysSince(p.item, ctx.now) < rules.thresholds.repeat_days)) return { value: -1 };
    const old = clothes.find((p) => p.item.lastWornAt && daysSince(p.item, ctx.now) >= rules.thresholds.unworn_days);
    return old ? { value: 0.6, text: `You haven't worn the ${coloured(old.item)} in a while.` } : { value: 0 };
  },
};

export const RULE_KEYS = Object.keys(RULES) as RuleKey[];

export function score(input: RuleInput) {
  let total = 0;
  const reasons: { rule: RuleKey; text: string; weighted: number }[] = [];
  for (const rule of RULE_KEYS) {
    const result = RULES[rule](input);
    if (!result) continue;
    const weighted = input.rules.weights[rule] * result.value;
    total += weighted;
    if (result.text && weighted > 0) reasons.push({ rule, text: result.text, weighted });
  }
  reasons.sort((x, y) => y.weighted - x.weighted);
  return { score: total, reasons: reasons.map(({ rule, text }) => ({ rule, text })) };
}
