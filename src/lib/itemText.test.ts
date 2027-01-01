import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GARMENT_COLORS, hexToLab } from './color.ts';
import { defaultName, label, seasonText, spokenLabel } from './itemText.ts';

const near = (hex: string, want: number[]) => {
  const { l, a, b } = hexToLab(hex);
  [l, a, b].forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 0.05, `${hex}: ${l}, ${a}, ${b}`));
};

test('hexToLab matches reference values', () => {
  near('#FFFFFF', [100, 0, 0]);
  near('#000000', [0, 0, 0]);
  near('#FF0000', [53.24, 80.09, 67.2]);
  near('#0000ff', [32.3, 79.19, -107.86]);
  assert.throws(() => hexToLab('navy'));
});

test('palette colours are valid and uniquely named', () => {
  GARMENT_COLORS.forEach((c) => hexToLab(c.hex));
  assert.equal(new Set(GARMENT_COLORS.map((c) => c.name)).size, GARMENT_COLORS.length);
});

test('screen-reader label always names the colour in words', () => {
  assert.equal(spokenLabel({ name: 'Navy kurta', colorName: 'Navy', category: 'kurta' }), 'Navy kurta');
  assert.equal(spokenLabel({ name: 'Diwali 2026', colorName: 'Rust', category: 'saree' }), 'Diwali 2026, Rust saree');
});

test('labels', () => {
  assert.equal(label('nehru_jacket'), 'Nehru jacket');
  assert.equal(defaultName('White', 'tshirt'), 'White t-shirt');
  assert.equal(seasonText(15), 'All seasons');
  assert.equal(seasonText(5), 'Summer, Winter');
});
