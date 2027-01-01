// Builds and ranks outfits from the user's own items (docs/architecture.md §5). Same input, same output.
import { score } from './rules.ts';
import { fits } from './slots.ts';
import type { Context, EngineItem, Outfit, Picked, Rules } from './types.ts';

// shortcut: keeps the best 20 partial outfits per slot, not every combination; raise it if good outfits get missed.
const BEAM = 20;

function usable(item: EngineItem, ctx: Context): boolean {
  if (item.status !== 'active' || item.deletedAt !== null) return false;
  if (item.id === ctx.anchorId) return true; // the user chose it, so the other filters don't apply
  const { formalityMin, formalityMax } = ctx.occasion;
  if (item.formality < formalityMin || item.formality > formalityMax) return false;
  if (ctx.season && !(item.seasonMask & ctx.season)) return false;
  return !(ctx.weather && ctx.weather.tempC >= 30 && item.warmth > 3);
}

function build(template: string, items: EngineItem[], ctx: Context, rules: Rules): Outfit[] {
  const { required, optional } = rules.templates[template];
  const slots = [...required, ...optional];
  const options = new Map(slots.map((s) => [s, items.filter((i) => fits(template, s, i.category))]));
  const anchorSlot = ctx.anchorId && slots.find((s) => options.get(s)?.some((i) => i.id === ctx.anchorId));
  if (ctx.anchorId && !anchorSlot) return [];
  if (anchorSlot) options.set(anchorSlot, items.filter((i) => i.id === ctx.anchorId));

  // Parts of a set are worn together: a picked part fixes every other slot its set can fill.
  const keepsSets = (picked: Picked[]) =>
    picked.every(
      ({ item }) =>
        !item.unitId ||
        picked.every((p) => p.item.unitId === item.unitId || !options.get(p.slot)?.some((o) => o.unitId === item.unitId)),
    );
  const setPartLeftOut = (picked: Picked[]) =>
    slots.some(
      (s) =>
        !picked.some((p) => p.slot === s) &&
        options.get(s)?.some((o) => o.unitId && !picked.some((p) => p.item.id === o.id) && picked.some((p) => p.item.unitId === o.unitId)),
    );
  const rate = (picked: Picked[]) => ({ picked, ...score({ template, picked, ctx, rules }) });

  const missing: string[] = [];
  let beam: { picked: Picked[] }[] = [{ picked: [] }];
  for (const slot of slots) {
    const choices = options.get(slot) ?? [];
    const must = required.includes(slot) || slot === anchorSlot;
    const next = beam.flatMap(({ picked }) =>
      choices
        .filter((item) => !picked.some((p) => p.item.id === item.id))
        .map((item) => [...picked, { slot, item }])
        .filter(keepsSets),
    );
    if (must && next.length === 0) {
      missing.push(slot);
      continue;
    }
    const keep = must ? [] : beam.map((b) => b.picked).filter((p) => p.length > 0);
    beam = [...next, ...keep].map(rate).sort((x, y) => y.score - x.score).slice(0, BEAM);
  }

  return beam
    .filter((b) => b.picked.length > 0 && !setPartLeftOut(b.picked))
    .map(({ picked }) => ({ template, missing, ...rate(picked) }));
}

const ids = (o: Outfit) => o.picked.map((p) => p.item.id);

export function suggestOutfits(wardrobe: EngineItem[], ctx: Context, rules: Rules, limit = 3): Outfit[] {
  const items = wardrobe.filter((i) => usable(i, ctx)).sort((x, y) => (x.id < y.id ? -1 : 1));
  let pool = Object.keys(rules.templates).flatMap((t) => build(t, items, ctx, rules));
  // An outfit with a gap is only worth showing when nothing complete exists, and one lone item never is.
  pool = pool.some((o) => o.missing.length === 0)
    ? pool.filter((o) => o.missing.length === 0)
    : pool.filter((o) => o.picked.length > 1);

  const chosen: Outfit[] = [];
  while (chosen.length < limit && pool.length > 0) {
    // Sharing items with an outfit already shown costs up to 2 points, so the options look different.
    const rank = (o: Outfit) =>
      o.score - 2 * Math.max(0, ...chosen.map((c) => ids(o).filter((id) => ids(c).includes(id)).length / ids(o).length));
    const best = pool.reduce((a, b) => (rank(b) > rank(a) ? b : a));
    chosen.push(best);
    const key = ids(best).sort().join();
    pool = pool.filter((o) => ids(o).sort().join() !== key);
  }
  return chosen;
}
