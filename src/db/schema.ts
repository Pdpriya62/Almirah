// On-device schema: mirrors docs/database.md §3. Change it here, then run `npm run db:generate`.
import { sql } from 'drizzle-orm';
import {
  check,
  customType,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core';

// expo-sqlite reads and writes BLOBs as Uint8Array (no Node Buffer in React Native).
const bytes = customType<{ data: Uint8Array }>({ dataType: () => 'blob' });

export const PATTERNS = ['solid', 'stripe', 'check', 'print', 'embroidery', 'floral', 'geometric', 'other'] as const;

const timestamps = {
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  deletedAt: text('deleted_at'),
};

// Composite sets: a saree with its blouse and petticoat, a kurta set, a lehenga set
export const garmentUnits = sqliteTable(
  'garment_units',
  {
    id: text('id').primaryKey(),
    kind: text('kind', {
      enum: ['saree_set', 'kurta_set', 'lehenga_set', 'sherwani_set', 'other'],
    }).notNull(),
    name: text('name').notNull(),
    ...timestamps,
  },
  (t) => [
    check('garment_units_kind', sql`${t.kind} IN ('saree_set','kurta_set','lehenga_set','sherwani_set','other')`),
    check('garment_units_name_len', sql`length(${t.name}) <= 80`),
  ],
);

export const items = sqliteTable(
  'items',
  {
    id: text('id').primaryKey(),
    unitId: text('unit_id').references(() => garmentUnits.id, { onDelete: 'set null' }),
    unitRole: text('unit_role', {
      enum: ['saree', 'blouse', 'petticoat', 'kurta', 'bottom', 'dupatta', 'lehenga', 'choli', 'sherwani', 'jacket'],
    }),
    name: text('name').notNull(),
    category: text('category').notNull(), // taxonomy validated in code
    subcategory: text('subcategory'),
    isIndianWear: integer('is_indian_wear', { mode: 'boolean' }).notNull().default(false),

    cutoutPath: text('cutout_path').notNull(), // app-private storage (WebP with alpha)
    thumbPath: text('thumb_path').notNull(),

    primaryHex: text('primary_hex').notNull(),
    primaryL: real('primary_l').notNull(), // CIELAB for fast colour maths
    primaryA: real('primary_a').notNull(),
    primaryB: real('primary_b').notNull(),
    secondaryHex: text('secondary_hex'),
    colorName: text('color_name').notNull(),
    pattern: text('pattern', { enum: PATTERNS })
      .notNull()
      .default('solid'),
    formality: integer('formality').notNull(),
    warmth: integer('warmth').notNull().default(2),
    seasonMask: integer('season_mask').notNull().default(15), // 1 summer, 2 monsoon, 4 winter, 8 mild
    fabricFeel: text('fabric_feel'),
    isStatement: integer('is_statement', { mode: 'boolean' }).notNull().default(false),
    metal: text('metal', { enum: ['gold', 'silver', 'rose', 'none'] }),

    embedding: bytes('embedding'), // 512 x float16 = 1 KB
    photoCount: integer('photo_count').notNull().default(1),
    source: text('source', { enum: ['scan', 'manual'] }).notNull(),
    confirmedAt: text('confirmed_at').notNull(),
    status: text('status', { enum: ['active', 'archived', 'donated'] })
      .notNull()
      .default('active'),

    wearCount: integer('wear_count').notNull().default(0),
    lastWornAt: text('last_worn_at'),
    priceInr: integer('price_inr'),
    ...timestamps,
  },
  (t) => [
    check(
      'items_unit_role',
      sql`${t.unitRole} IS NULL OR ${t.unitRole} IN ('saree','blouse','petticoat','kurta','bottom','dupatta','lehenga','choli','sherwani','jacket')`,
    ),
    check('items_name_len', sql`length(${t.name}) <= 80`),
    check('items_is_indian_wear', sql`${t.isIndianWear} IN (0,1)`),
    check(
      'items_primary_hex',
      sql`${t.primaryHex} GLOB '#[0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f]'`,
    ),
    check(
      'items_pattern',
      sql`${t.pattern} IN ('solid','stripe','check','print','embroidery','floral','geometric','other')`,
    ),
    check('items_formality', sql`${t.formality} BETWEEN 1 AND 5`),
    check('items_warmth', sql`${t.warmth} BETWEEN 1 AND 5`),
    check('items_metal', sql`${t.metal} IS NULL OR ${t.metal} IN ('gold','silver','rose','none')`),
    check('items_source', sql`${t.source} IN ('scan','manual')`),
    check('items_status', sql`${t.status} IN ('active','archived','donated')`),
    check('items_price_inr', sql`${t.priceInr} IS NULL OR ${t.priceInr} >= 0`),
    index('idx_items_category').on(t.category).where(sql`${t.deletedAt} IS NULL`),
    index('idx_items_status').on(t.status).where(sql`${t.deletedAt} IS NULL`),
    index('idx_items_last_worn').on(t.lastWornAt),
    index('idx_items_unit').on(t.unitId),
  ],
);

export const occasions = sqliteTable(
  'occasions',
  {
    id: text('id').primaryKey(),
    key: text('key').notNull().unique(), // 'college','office','casual','party','puja','wedding_guest','festive','travel'
    label: text('label').notNull(),
    formalityMin: integer('formality_min').notNull(),
    formalityMax: integer('formality_max').notNull(),
    prefersIndian: integer('prefers_indian', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [
    check('occasions_formality_min', sql`${t.formalityMin} BETWEEN 1 AND 5`),
    check('occasions_formality_max', sql`${t.formalityMax} BETWEEN 1 AND 5`),
  ],
);

export const outfits = sqliteTable(
  'outfits',
  {
    id: text('id').primaryKey(),
    name: text('name'),
    occasionId: text('occasion_id').references(() => occasions.id),
    source: text('source', { enum: ['engine', 'user', 'fix_my_outfit'] }).notNull(),
    anchorItemId: text('anchor_item_id').references(() => items.id, { onDelete: 'set null' }),
    score: real('score'),
    reasonText: text('reason_text'),
    reasonTags: text('reason_tags'), // JSON array of rule keys that contributed
    rulesVersion: integer('rules_version').notNull(),
    isSaved: integer('is_saved', { mode: 'boolean' }).notNull().default(false),
    ...timestamps,
  },
  (t) => [check('outfits_source', sql`${t.source} IN ('engine','user','fix_my_outfit')`)],
);

export const outfitItems = sqliteTable(
  'outfit_items',
  {
    outfitId: text('outfit_id')
      .notNull()
      .references(() => outfits.id, { onDelete: 'cascade' }),
    itemId: text('item_id')
      .notNull()
      .references(() => items.id, { onDelete: 'cascade' }),
    slot: text('slot').notNull(), // 'top','bottom','dress','shoes','bag','dupatta',...
  },
  (t) => [primaryKey({ columns: [t.outfitId, t.itemId] })],
);

export const wearLog = sqliteTable(
  'wear_log',
  {
    id: text('id').primaryKey(),
    outfitId: text('outfit_id').references(() => outfits.id, { onDelete: 'set null' }),
    wornOn: text('worn_on').notNull(), // 'YYYY-MM-DD'
    occasionId: text('occasion_id').references(() => occasions.id),
    weatherJson: text('weather_json'), // {"temp_c":32,"rain":false}
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('idx_wear_log_date').on(t.wornOn)],
);

// Items worn that day (survives outfit deletion)
export const wearLogItems = sqliteTable(
  'wear_log_items',
  {
    wearLogId: text('wear_log_id')
      .notNull()
      .references(() => wearLog.id, { onDelete: 'cascade' }),
    itemId: text('item_id')
      .notNull()
      .references(() => items.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.wearLogId, t.itemId] })],
);

export const outfitFeedback = sqliteTable(
  'outfit_feedback',
  {
    id: text('id').primaryKey(),
    outfitId: text('outfit_id')
      .notNull()
      .references(() => outfits.id, { onDelete: 'cascade' }),
    signal: text('signal', { enum: ['up', 'down', 'skip'] }).notNull(),
    reasonCode: text('reason_code', {
      enum: ['too_formal', 'too_casual', 'colours', 'uncomfortable', 'repeat', 'other'],
    }),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    check('outfit_feedback_signal', sql`${t.signal} IN ('up','down','skip')`),
    check(
      'outfit_feedback_reason_code',
      sql`${t.reasonCode} IS NULL OR ${t.reasonCode} IN ('too_formal','too_casual','colours','uncomfortable','repeat','other')`,
    ),
  ],
);

// Taste weights nudged by feedback (key-value, small)
export const tasteProfile = sqliteTable('taste_profile', {
  key: text('key').primaryKey(), // e.g. 'w.colour_harmony', 'pref.muted_colours'
  value: real('value').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// Scan bookkeeping: hashes only, never images
export const scanRuns = sqliteTable(
  'scan_runs',
  {
    id: text('id').primaryKey(),
    startedAt: text('started_at').notNull(),
    finishedAt: text('finished_at'),
    cursor: text('cursor'), // media-library page cursor
    assetsSeen: integer('assets_seen').notNull().default(0),
    assetsWithPerson: integer('assets_with_person').notNull().default(0),
    itemsFound: integer('items_found').notNull().default(0),
    status: text('status', { enum: ['running', 'paused', 'done', 'cancelled', 'failed'] }).notNull(),
  },
  (t) => [check('scan_runs_status', sql`${t.status} IN ('running','paused','done','cancelled','failed')`)],
);

export const scanAssets = sqliteTable(
  'scan_assets',
  {
    assetHash: text('asset_hash').primaryKey(), // perceptual hash of the downscaled asset
    scanRunId: text('scan_run_id')
      .notNull()
      .references(() => scanRuns.id, { onDelete: 'cascade' }),
    hadPerson: integer('had_person', { mode: 'boolean' }).notNull(),
    result: text('result', { enum: ['skipped', 'candidates', 'failed'] }).notNull(),
    processedAt: text('processed_at').notNull(),
  },
  (t) => [check('scan_assets_result', sql`${t.result} IN ('skipped','candidates','failed')`)],
);

export const scanCandidates = sqliteTable(
  'scan_candidates',
  {
    id: text('id').primaryKey(),
    scanRunId: text('scan_run_id')
      .notNull()
      .references(() => scanRuns.id, { onDelete: 'cascade' }),
    cropPath: text('crop_path').notNull(), // temp file, deleted when resolved
    predictedCategory: text('predicted_category').notNull(),
    confidence: real('confidence').notNull(),
    primaryHex: text('primary_hex').notNull(),
    embedding: bytes('embedding'),
    photoCount: integer('photo_count').notNull().default(1),
    status: text('status', { enum: ['pending', 'accepted', 'rejected', 'merged'] })
      .notNull()
      .default('pending'),
    itemId: text('item_id').references(() => items.id, { onDelete: 'set null' }),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    check('scan_candidates_confidence', sql`${t.confidence} BETWEEN 0 AND 1`),
    check('scan_candidates_status', sql`${t.status} IN ('pending','accepted','rejected','merged')`),
    index('idx_candidates_status').on(t.status),
  ],
);

// Rejected embeddings so the same garment is not shown again
export const rejectedSignatures = sqliteTable('rejected_signatures', {
  id: text('id').primaryKey(),
  embedding: bytes('embedding').notNull(),
  createdAt: text('created_at').notNull(),
});

export const gapSuggestions = sqliteTable('gap_suggestions', {
  id: text('id').primaryKey(),
  archetype: text('archetype').notNull(), // JSON: {category,color_family,formality_band,pattern}
  label: text('label').notNull(), // 'Plain beige straight trousers'
  unlockCount: integer('unlock_count').notNull(),
  sampleOutfits: text('sample_outfits'), // JSON array of outfit item-id lists
  wardrobeVersion: integer('wardrobe_version').notNull(), // invalidates cache when wardrobe changes
  dismissedAt: text('dismissed_at'),
  computedAt: text('computed_at').notNull(),
});

// Bundled seed data for offline use
export const festivalEvents = sqliteTable('festival_events', {
  id: text('id').primaryKey(),
  key: text('key').notNull(), // 'diwali','onam','eid','pongal','ugadi'...
  label: text('label').notNull(),
  date: text('date').notNull(), // 'YYYY-MM-DD'
  region: text('region'),
});

export const rulesConfig = sqliteTable('rules_config', {
  key: text('key').primaryKey(), // 'weights','thresholds','templates'
  version: integer('version').notNull(),
  valueJson: text('value_json').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export const syncQueue = sqliteTable(
  'sync_queue',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    tableName: text('table_name').notNull(),
    rowId: text('row_id').notNull(),
    op: text('op', { enum: ['upsert', 'delete'] }).notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [check('sync_queue_op', sql`${t.op} IN ('upsert','delete')`)],
);
