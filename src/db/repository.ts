// Wardrobe reads and writes. Takes `db` as an argument and has no React Native imports, so Node can test it.
import { and, desc, eq, inArray, isNull, lt, or, sql } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import * as schema from './schema.ts';
import { garmentUnits, items } from './schema.ts';
import { isCategory, type Category } from './taxonomy.ts';

export type Db = BaseSQLiteDatabase<'sync', unknown, typeof schema>;
export type Item = typeof items.$inferSelect;
export type GarmentUnit = typeof garmentUnits.$inferSelect;
export type UnitRole = NonNullable<Item['unitRole']>;

type Managed = 'createdAt' | 'updatedAt' | 'deletedAt';
export type NewItem = Omit<typeof items.$inferInsert, Managed | 'unitId' | 'unitRole' | 'category'> & {
  category: Category;
};
export type ItemChanges = Partial<Omit<NewItem, 'id' | 'source' | 'confirmedAt'>>;
export type NewUnit = Omit<typeof garmentUnits.$inferInsert, Managed>;
export type UnitPart = { itemId: string; role: UnitRole };

export const nowIso = () => new Date().toISOString();

const softDelete = () => {
  const now = nowIso();
  return { deletedAt: now, updatedAt: now };
};

function checkCategory(category: string | undefined) {
  if (category !== undefined && !isCategory(category)) throw new Error(`Unknown category: ${category}`);
}

function found<T>(row: T | undefined, what: string): T {
  if (!row) throw new Error(`${what} not found`);
  return row;
}

const liveItem = (id: string) => and(eq(items.id, id), isNull(items.deletedAt));
const liveUnit = (id: string) => and(eq(garmentUnits.id, id), isNull(garmentUnits.deletedAt));

export function createItem(db: Db, item: NewItem): Item {
  checkCategory(item.category);
  const now = nowIso();
  return db.insert(items).values({ ...item, createdAt: now, updatedAt: now }).returning().get();
}

export function getItem(db: Db, id: string): Item | undefined {
  return db.select().from(items).where(liveItem(id)).get();
}

export type ItemFilter = { status?: Item['status']; categories?: Category[]; unwornDays?: number };

// Newest first. Archived and donated items only show when asked for.
export function listItems(db: Db, { status = 'active', categories, unwornDays }: ItemFilter = {}): Item[] {
  return db
    .select()
    .from(items)
    .where(
      and(
        isNull(items.deletedAt),
        eq(items.status, status),
        categories && inArray(items.category, categories),
        unwornDays === undefined
          ? undefined
          : or(isNull(items.lastWornAt), lt(items.lastWornAt, sql`date('now', ${`-${unwornDays} day`})`)),
      ),
    )
    .orderBy(desc(items.createdAt), desc(items.id))
    .all();
}

export function updateItem(db: Db, id: string, changes: ItemChanges): Item {
  checkCategory(changes.category);
  return found(
    db.update(items).set({ ...changes, updatedAt: nowIso() }).where(liveItem(id)).returning().get(),
    'Item',
  );
}

export function deleteItem(db: Db, id: string): void {
  found(db.update(items).set(softDelete()).where(liveItem(id)).returning().get(), 'Item');
}

export function createUnit(db: Db, unit: NewUnit, parts: UnitPart[]): GarmentUnit {
  return db.transaction((tx) => {
    const now = nowIso();
    const row = tx.insert(garmentUnits).values({ ...unit, createdAt: now, updatedAt: now }).returning().get();
    for (const { itemId, role } of parts) {
      found(
        tx
          .update(items)
          .set({ unitId: row.id, unitRole: role, updatedAt: now })
          .where(and(liveItem(itemId), isNull(items.unitId)))
          .returning()
          .get(),
        'Item without a set',
      );
    }
    return row;
  });
}

export function getUnit(db: Db, id: string): (GarmentUnit & { items: Item[] }) | undefined {
  const unit = db.select().from(garmentUnits).where(liveUnit(id)).get();
  if (!unit) return undefined;
  const parts = db.select().from(items).where(and(eq(items.unitId, id), isNull(items.deletedAt))).all();
  return { ...unit, items: parts };
}

export function renameUnit(db: Db, id: string, name: string): GarmentUnit {
  return found(
    db.update(garmentUnits).set({ name, updatedAt: nowIso() }).where(liveUnit(id)).returning().get(),
    'Set',
  );
}

// Splits the set: its items stay in the wardrobe as single pieces.
export function deleteUnit(db: Db, id: string): void {
  db.transaction((tx) => {
    found(tx.update(garmentUnits).set(softDelete()).where(liveUnit(id)).returning().get(), 'Set');
    tx.update(items).set({ unitId: null, unitRole: null, updatedAt: nowIso() }).where(eq(items.unitId, id)).run();
  });
}
