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
  assert.equal(repo.countItems(db), 3);
  assert.deepEqual(ids(repo.listItems(db, { categories: ['jeans'] })), ['b']);
  assert.deepEqual(ids(repo.listItems(db, { categories: [] })), []);
  assert.deepEqual(ids(repo.listItems(db, { unwornDays: 60 })), ['a']);
  assert.deepEqual(ids(repo.listItems(db, { status: 'archived', unwornDays: 60 })), ['c']);

  assert.equal(repo.updateItem(db, 'a', { name: 'Blue kurta' }).name, 'Blue kurta');
  repo.deleteItem(db, 'a');
  assert.equal(repo.countItems(db), 2);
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

test('wearing an outfit logs it once a day and counts each item', () => {
  const db = setup();
  const picked = ['a', 'b'].map((id) => ({ slot: id === 'a' ? 'kurta' : 'bottom', item: repo.createItem(db, item(id)) }));
  repo.createItem(db, item('c'));
  const { version } = repo.getRules(db);
  const outfit = { template: 'kurta_set', picked, missing: [], score: 2, reasons: [{ rule: 'metal' as const, text: 'Why.' }] };
  const wear = (n: number, now: Date) =>
    repo.logWear(db, { id: `w${n}`, outfitId: `o${n}`, outfit, occasionId: 'puja', rulesVersion: version, now });
  const morning = new Date(2027, 0, 2, 0, 30); // local time: still 1 January in UTC for India

  wear(1, morning);
  wear(2, new Date(2027, 0, 2, 20));
  assert.equal(repo.getItem(db, 'a')?.wearCount, 1);
  assert.equal(repo.getItem(db, 'a')?.lastWornAt, morning.toISOString());
  assert.equal(repo.getItem(db, 'c')?.wearCount, 0);
  assert.deepEqual(repo.wornOn(db, '2027-01-02'), [repo.outfitKey(['b', 'a'])]);
  assert.equal(db.select().from(schema.outfits).all().length, 1);

  wear(3, new Date(2027, 0, 3, 9));
  assert.equal(repo.getItem(db, 'b')?.wearCount, 2);
  // A failed log must leave nothing behind.
  assert.throws(() => wear(3, new Date(2027, 0, 4, 9)));
  assert.equal(repo.getItem(db, 'b')?.wearCount, 2);
  assert.deepEqual(repo.wornOn(db, '2027-01-04'), []);
});

test('occasions keep their order; settings overwrite', () => {
  const db = setup();
  assert.deepEqual(repo.listOccasions(db).map((o) => o.key).slice(0, 3), ['college', 'office', 'casual']);
  assert.equal(repo.getSetting(db, 'occasion'), undefined);
  repo.setSetting(db, 'occasion', 'puja');
  repo.setSetting(db, 'occasion', 'office');
  assert.equal(repo.getSetting(db, 'occasion'), 'office');
});
