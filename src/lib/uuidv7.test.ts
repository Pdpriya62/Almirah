/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { uuidv7 } from './uuidv7.ts';

test('encodes timestamp, version and variant', () => {
  const id = uuidv7(0x0189abcdef01, new Uint8Array(10).fill(0xff));
  assert.equal(id, '0189abcd-ef01-7fff-bfff-ffffffffffff');
});

test('ids sort by time', () => {
  const zeros = new Uint8Array(10);
  assert.ok(uuidv7(1_000, zeros) < uuidv7(2_000, zeros));
});

test('rejects short random input', () => {
  assert.throws(() => uuidv7(0, new Uint8Array(9)));
});
