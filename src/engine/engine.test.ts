/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { GARMENT_COLORS, hexToLab } from '../lib/color.ts';
import { RULE_KEYS } from './rules.ts';
import { suggestOutfits } from './suggest.ts';
import type { Context, EngineItem, Rules } from './types.ts';

// The rules that ship in the seed migration, not a copy of them.
const sqlite = new DatabaseSync(':memory:');
for (const f of ['0000_init', '0001_seed']) {
  sqlite.exec(readFileSync(new URL(`../db/migrations/${f}.sql`, import.meta.url), 'utf8'));
}
const rules = Object.fromEntries(
  sqlite.prepare('SELECT key, value_json FROM rules_config').all().map((r) => [r.key, JSON.parse(String(r.value_json))]),
) as Rules;

type ColorName = (typeof GARMENT_COLORS)[number]['name'];
function item(id: string, category: string, colorName: ColorName, over: Partial<EngineItem> = {}): EngineItem {
  const lab = hexToLab(GARMENT_COLORS.find((c) => c.name === colorName)!.hex);
  return {
    id, name: id, category, colorName, primaryL: lab.l, primaryA: lab.a, primaryB: lab.b, pattern: 'solid',
    formality: 2, warmth: 2, seasonMask: 15, isStatement: false, metal: null, unitId: null, lastWornAt: null,
    status: 'active', deletedAt: null, ...over,
  };
}
const casual = { formalityMin: 1, formalityMax: 2, prefersIndian: false };
const festive = { formalityMin: 3, formalityMax: 5, prefersIndian: true };
const ctx = (over: Partial<Context> = {}): Context => ({ occasion: casual, now: new Date('2027-01-02T06:00:00Z'), ...over });
const ids = (o: { picked: { item: EngineItem }[] }) => o.picked.map((p) => p.item.id);

const basics = [
  item('white-tee', 'tshirt', 'White'),
  item('red-tee', 'tshirt', 'Red'),
  item('floral-skirt', 'skirt', 'Green', { pattern: 'floral' }),
  item('blue-jeans', 'jeans', 'Blue'),
  item('white-sneakers', 'sneakers', 'White'),
];

test('shipped weights cover every rule', () => {
  for (const key of RULE_KEYS) assert.equal(typeof rules.weights[key], 'number', key);
});

const GOLDEN = [
  'white-tee + floral-skirt + white-sneakers: The green skirt is the only strong colour, so it stands out.',
  'red-tee + blue-jeans + white-sneakers: The red t-shirt is the only strong colour, so it stands out.',
  'white-tee + blue-jeans + white-sneakers: Every piece is about as dressy as the others, so nothing looks out of place.',
];

test('golden: casual outfits, order and reasons', () => {
  const got = suggestOutfits(basics, ctx(), rules).map((o) => `${ids(o).join(' + ')}: ${o.reasons[0].text}`);
  assert.deepEqual(got, GOLDEN);
});

test('every outfit is complete, explained, distinct and repeatable', () => {
  const got = suggestOutfits(basics, ctx(), rules);
  assert.equal(got.length, 3);
  assert.equal(new Set(got.map((o) => ids(o).sort().join())).size, 3);
  for (const o of got) {
    assert.deepEqual(o.missing, []);
    assert.ok(o.reasons.length > 0);
  }
  assert.deepEqual(suggestOutfits([...basics].reverse(), ctx(), rules), got);
});

test('hard filters: formality, heat, season, archived, deleted', () => {
  const blocked = [
    item('gown', 'dress', 'Red', { formality: 5 }),
    item('woolly', 'dress', 'Red', { warmth: 5 }),
    item('winter', 'dress', 'Red', { seasonMask: 4 }),
    item('archived', 'dress', 'Red', { status: 'archived' }),
    item('deleted', 'dress', 'Red', { deletedAt: '2027-01-01' }),
  ];
  const hot = ctx({ weather: { tempC: 34, rain: false }, season: 1 });
  const used = suggestOutfits([...basics, ...blocked], hot, rules, 20).flatMap(ids);
  for (const b of blocked) assert.ok(!used.includes(b.id), b.id);
});

test('anchor is in every outfit, even outside the occasion', () => {
  const gown = item('gown', 'dress', 'Red', { formality: 5 });
  const got = suggestOutfits([...basics, gown], ctx({ anchorId: 'gown' }), rules);
  assert.ok(got.length > 0);
  for (const o of got) assert.ok(ids(o).includes('gown'));
});

test('two bold prints lose to one', () => {
  const print = item('print-tee', 'tshirt', 'White', { pattern: 'print' });
  const [best] = suggestOutfits([print, ...basics], ctx({ anchorId: 'floral-skirt' }), rules);
  assert.ok(!ids(best).includes('print-tee'));
});

test('something worn this week is used only when nothing else fits', () => {
  const worn = { lastWornAt: '2027-01-01T06:00:00Z' };
  const tees = [item('a-worn', 'tshirt', 'White', worn), item('b-fresh', 'tshirt', 'White')];
  const rest = [item('jeans', 'jeans', 'Blue'), item('shoes', 'sneakers', 'White')];
  assert.ok(ids(suggestOutfits([...tees, ...rest], ctx(), rules)[0]).includes('b-fresh'));
  assert.ok(ids(suggestOutfits([tees[0], ...rest], ctx(), rules)[0]).includes('a-worn'));
});

test('a saree set is worn together', () => {
  const f = { formality: 4 };
  const wardrobe = [
    item('saree-1', 'saree', 'Maroon', { ...f, unitId: 'set' }),
    item('blouse-1', 'blouse', 'Gold', { ...f, unitId: 'set' }),
    item('saree-2', 'saree', 'Teal', f),
    item('blouse-2', 'blouse', 'Cream', f),
    item('jutti', 'jutti', 'Gold', f),
  ];
  const got = suggestOutfits(wardrobe, ctx({ occasion: festive }), rules, 20).map(ids);
  assert.ok(got.length >= 2);
  for (const o of got) assert.equal(o.includes('saree-1'), o.includes('blouse-1'), o.join());
});

test('festive occasions put Indian wear first', () => {
  const f = { formality: 3 };
  const wardrobe = [
    item('shirt', 'shirt', 'White', f), item('trousers', 'trousers', 'Beige', f), item('shoes', 'formal_shoes', 'Brown', f),
    item('kurta', 'kurta', 'Maroon', f), item('churidar', 'churidar', 'Cream', f), item('jutti', 'jutti', 'Gold', f),
  ];
  assert.ok(ids(suggestOutfits(wardrobe, ctx({ occasion: festive }), rules)[0]).includes('kurta'));
});

test('missing slots are named; an empty wardrobe gives nothing', () => {
  const [o] = suggestOutfits(basics.slice(0, 4), ctx(), rules);
  assert.deepEqual(o.missing, ['shoes']);
  assert.deepEqual(suggestOutfits([], ctx(), rules), []);
  assert.deepEqual(suggestOutfits([basics[0]], ctx(), rules), []);
});

test('150 items stay fast', () => {
  const cats = ['tshirt', 'shirt', 'jeans', 'trousers', 'sneakers', 'flats', 'kurta', 'palazzo', 'jutti', 'dupatta', 'bag', 'watch', 'jhumka', 'jacket', 'dress'];
  const many = Array.from({ length: 150 }, (_, n) => item(`i${n}`, cats[n % 15], GARMENT_COLORS[(n * 7) % 25].name));
  const start = performance.now();
  assert.equal(suggestOutfits(many, ctx(), rules).length, 3);
  const ms = performance.now() - start;
  console.log(`150 items: ${ms.toFixed(0)} ms`);
  assert.ok(ms < 2000, `${ms} ms`);
});
