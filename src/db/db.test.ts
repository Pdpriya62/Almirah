/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { drizzle } from 'drizzle-orm/expo-sqlite/driver';
import type { SQLiteDatabase } from 'expo-sqlite';
import { migrationState } from './migrationState.ts';
import * as repo from './repository.ts';
import * as schema from './schema.ts';

const dir = new URL('./migrations/', import.meta.url);
const journal = JSON.parse(readFileSync(new URL('meta/_journal.json', dir), 'utf8')) as {
  entries: { tag: string; when: number }[];
};

// The app's Drizzle driver on Node's SQLite, migrated with the real .sql files.
function setup() {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON');
  for (const { tag } of journal.entries) raw.exec(readFileSync(new URL(`${tag}.sql`, dir), 'utf8'));
  const client = {
    prepareSync(query: string) {
      const stmt = raw.prepare(query);
      return {
        executeSync: (params: string[]) => stmt.run(...params),
        executeForRawResultSync(params: string[]) {
          stmt.setReturnArrays(true);
          const rows = stmt.all(...params);
          return { getAllSync: () => rows };
        },
      };
    },
  };
  return drizzle(client as unknown as SQLiteDatabase, { schema });
}

const item = (id: string, over: Partial<repo.NewItem> = {}): repo.NewItem => ({
  id,
  name: 'Navy kurta',
  category: 'kurta',
  cutoutPath: 'c.webp',
  thumbPath: 't.webp',
  primaryHex: '#1E2761',
  primaryL: 18,
  primaryA: 15,
  primaryB: -35,
  colorName: 'Navy',
  formality: 3,
  source: 'manual',
  confirmedAt: '2027-01-01T00:00:00.000Z',
  ...over,
});
const ids = (rows: { id: string }[]) => rows.map((r) => r.id).sort();

test('seed data is complete and readable', () => {
  const db = setup();
  assert.equal(db.select().from(schema.occasions).all().length, 8);
  const festivals = db.select().from(schema.festivalEvents).all();
  for (const year of ['2027', '2028']) {
    assert.equal(festivals.filter((f) => f.date.startsWith(year) && f.id.endsWith(year)).length, 21);
  }
  const rules = db.select().from(schema.rulesConfig).all();
  assert.deepEqual(rules.map((r) => r.key).sort(), ['templates', 'thresholds', 'weights']);
  for (const r of rules) JSON.parse(r.valueJson);
});

test('migration state: new, current, pending, newer app', () => {
  const j = { entries: [{ when: 10 }, { when: 20 }] };
  assert.equal(migrationState(null, j), 'new');
  assert.equal(migrationState(20, j), 'current');
  assert.equal(migrationState(10, j), 'pending');
  assert.throws(() => migrationState(30, j), /newer version/);
});

test('items: create, filter, update, soft delete', () => {
  const db = setup();
  repo.createItem(db, item('a'));
  repo.createItem(db, item('b', { category: 'jeans', lastWornAt: new Date().toISOString() }));
  repo.createItem(db, item('c', { status: 'archived', lastWornAt: '2020-01-01T00:00:00.000Z' }));
  assert.deepEqual(ids(repo.listItems(db)), ['a', 'b']);
  assert.deepEqual(ids(repo.listItems(db, { categories: ['jeans'] })), ['b']);
  assert.deepEqual(ids(repo.listItems(db, { categories: [] })), []);
  assert.deepEqual(ids(repo.listItems(db, { unwornDays: 60 })), ['a']);
  assert.deepEqual(ids(repo.listItems(db, { status: 'archived', unwornDays: 60 })), ['c']);

  assert.equal(repo.updateItem(db, 'a', { name: 'Blue kurta' }).name, 'Blue kurta');
  repo.deleteItem(db, 'a');
  assert.equal(repo.getItem(db, 'a'), undefined);
  assert.deepEqual(ids(repo.listItems(db)), ['b']);
  assert.ok(db.select().from(schema.items).all().find((i) => i.id === 'a')?.deletedAt);
  assert.throws(() => repo.updateItem(db, 'a', { name: 'x' }), /not found/);
  assert.throws(() => repo.deleteItem(db, 'a'), /not found/);
});

test('items: bad values are rejected and text is never run as SQL', () => {
  const db = setup();
  assert.throws(() => repo.createItem(db, item('a', { category: 'toga' as never })), /Unknown category/);
  assert.throws(() => repo.createItem(db, item('a', { primaryHex: 'navy' })));
  assert.throws(() => repo.createItem(db, item('a', { formality: 6 })));
  const name = "x'); DROP TABLE items;--";
  assert.equal(repo.createItem(db, item('a', { name })).name, name);
  assert.equal(repo.listItems(db).length, 1);
});

test('units: group items, split on delete, roll back on failure', () => {
  const db = setup();
  repo.createItem(db, item('saree', { category: 'saree' }));
  repo.createItem(db, item('blouse', { category: 'blouse' }));
  const parts: repo.UnitPart[] = [
    { itemId: 'saree', role: 'saree' },
    { itemId: 'blouse', role: 'blouse' },
  ];
  assert.throws(
    () => repo.createUnit(db, { id: 'bad', kind: 'saree_set', name: 'Bad' }, [...parts, { itemId: 'none', role: 'petticoat' }]),
    /not found/,
  );
  assert.equal(repo.getUnit(db, 'bad'), undefined);
  assert.equal(repo.getItem(db, 'saree')?.unitId, null);

  repo.createUnit(db, { id: 'u', kind: 'saree_set', name: 'Red set' }, parts);
  assert.deepEqual(ids(repo.getUnit(db, 'u')?.items ?? []), ['blouse', 'saree']);
  assert.equal(repo.renameUnit(db, 'u', 'Wedding set').name, 'Wedding set');
  assert.throws(() => repo.createUnit(db, { id: 'v', kind: 'saree_set', name: 'Two' }, parts), /without a set/);

  repo.deleteUnit(db, 'u');
  assert.equal(repo.getUnit(db, 'u'), undefined);
  assert.equal(repo.getItem(db, 'saree')?.unitRole, null);
  assert.equal(repo.listItems(db).length, 2);
});
