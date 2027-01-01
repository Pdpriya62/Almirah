# Database

Two stores: an **on-device SQLite database** (source of truth) and an **optional Supabase Postgres database** (backup and sync of wardrobe rows and cutouts only).

Related: [architecture](architecture.md) · [security](security.md) · [prd](prd.md)

---

## 1. Principles

- The phone's database is authoritative. The cloud copy exists for backup and a second device.
- **No raw photos are stored anywhere.** Only transparent cutouts of confirmed items, thumbnails, and perceptual hashes of processed gallery assets.
- IDs are UUIDv7 (time-sortable) generated on the device so records can be created offline.
- Every table has `created_at` and `updated_at` (UTC, ISO-8601 text). Deletes are soft (`deleted_at`) until a sync has completed, then purged.
- All queries are parameterised. No string-built SQL.
- Schema changes go through numbered migrations (Drizzle) on the device and SQL migrations on the server.

## 2. Entity overview

```mermaid
erDiagram
    ITEMS ||--o{ OUTFIT_ITEMS : "appears in"
    OUTFITS ||--o{ OUTFIT_ITEMS : contains
    OUTFITS ||--o{ WEAR_LOG : "worn as"
    OUTFITS ||--o{ OUTFIT_FEEDBACK : receives
    OCCASIONS ||--o{ OUTFITS : "targets"
    GARMENT_UNITS ||--o{ ITEMS : groups
    SCAN_RUNS ||--o{ SCAN_ASSETS : processed
    SCAN_RUNS ||--o{ SCAN_CANDIDATES : produces
    SCAN_CANDIDATES }o--o| ITEMS : "accepted as"
    ITEMS {
        text id PK
        text category
        text primary_hex
        int formality
        int wear_count
    }
    OUTFITS {
        text id PK
        text source
        real score
        text reason_text
    }
```

## 3. On-device schema (SQLite)

```sql
PRAGMA foreign_keys = ON;

-- Composite sets: a saree with its blouse and petticoat, a kurta set, a lehenga set
CREATE TABLE garment_units (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN
              ('saree_set','kurta_set','lehenga_set','sherwani_set','other')),
  name        TEXT NOT NULL CHECK (length(name) <= 80),
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  deleted_at  TEXT
);

CREATE TABLE items (
  id               TEXT PRIMARY KEY,
  unit_id          TEXT REFERENCES garment_units(id) ON DELETE SET NULL,
  unit_role        TEXT CHECK (unit_role IN
                   ('saree','blouse','petticoat','kurta','bottom','dupatta',
                    'lehenga','choli','sherwani','jacket') OR unit_role IS NULL),
  name             TEXT NOT NULL CHECK (length(name) <= 80),
  category         TEXT NOT NULL,         -- see taxonomy below
  subcategory      TEXT,
  is_indian_wear   INTEGER NOT NULL DEFAULT 0 CHECK (is_indian_wear IN (0,1)),

  cutout_path      TEXT NOT NULL,         -- app-private storage path (WebP with alpha)
  thumb_path       TEXT NOT NULL,

  primary_hex      TEXT NOT NULL          -- e.g. '#1E2761'
                   CHECK (primary_hex GLOB '#[0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f]'),
  primary_l        REAL NOT NULL,         -- CIELAB for fast colour maths
  primary_a        REAL NOT NULL,
  primary_b        REAL NOT NULL,
  secondary_hex    TEXT,
  color_name       TEXT NOT NULL,         -- 'Navy', 'Rust'
  pattern          TEXT NOT NULL DEFAULT 'solid'
                   CHECK (pattern IN ('solid','stripe','check','print',
                                      'embroidery','floral','geometric','other')),
  formality        INTEGER NOT NULL CHECK (formality BETWEEN 1 AND 5),
  warmth           INTEGER NOT NULL DEFAULT 2 CHECK (warmth BETWEEN 1 AND 5),
  season_mask      INTEGER NOT NULL DEFAULT 15,  -- bit flags: 1 summer, 2 monsoon, 4 winter, 8 mild
  fabric_feel      TEXT,
  is_statement     INTEGER NOT NULL DEFAULT 0,
  metal            TEXT CHECK (metal IN ('gold','silver','rose','none') OR metal IS NULL),

  embedding        BLOB,                  -- 512 x float16 = 1 KB
  photo_count      INTEGER NOT NULL DEFAULT 1,
  source           TEXT NOT NULL CHECK (source IN ('scan','manual')),
  confirmed_at     TEXT NOT NULL,
  status           TEXT NOT NULL DEFAULT 'active'
                   CHECK (status IN ('active','archived','donated')),

  wear_count       INTEGER NOT NULL DEFAULT 0,
  last_worn_at     TEXT,
  price_inr        INTEGER CHECK (price_inr IS NULL OR price_inr >= 0),

  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  deleted_at       TEXT
);

CREATE INDEX idx_items_category   ON items(category)    WHERE deleted_at IS NULL;
CREATE INDEX idx_items_status     ON items(status)      WHERE deleted_at IS NULL;
CREATE INDEX idx_items_last_worn  ON items(last_worn_at);
CREATE INDEX idx_items_unit       ON items(unit_id);

CREATE TABLE occasions (
  id            TEXT PRIMARY KEY,
  key           TEXT NOT NULL UNIQUE,    -- 'college','office','casual','party','puja','wedding_guest','festive','travel'
  label         TEXT NOT NULL,
  formality_min INTEGER NOT NULL CHECK (formality_min BETWEEN 1 AND 5),
  formality_max INTEGER NOT NULL CHECK (formality_max BETWEEN 1 AND 5),
  prefers_indian INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE outfits (
  id           TEXT PRIMARY KEY,
  name         TEXT,
  occasion_id  TEXT REFERENCES occasions(id),
  source       TEXT NOT NULL CHECK (source IN ('engine','user','fix_my_outfit')),
  anchor_item_id TEXT REFERENCES items(id) ON DELETE SET NULL,
  score        REAL,
  reason_text  TEXT,
  reason_tags  TEXT,                     -- JSON array of rule keys that contributed
  rules_version INTEGER NOT NULL,
  is_saved     INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  deleted_at   TEXT
);

CREATE TABLE outfit_items (
  outfit_id TEXT NOT NULL REFERENCES outfits(id) ON DELETE CASCADE,
  item_id   TEXT NOT NULL REFERENCES items(id)   ON DELETE CASCADE,
  slot      TEXT NOT NULL,               -- 'top','bottom','dress','shoes','bag','dupatta',...
  PRIMARY KEY (outfit_id, item_id)
);

CREATE TABLE wear_log (
  id           TEXT PRIMARY KEY,
  outfit_id    TEXT REFERENCES outfits(id) ON DELETE SET NULL,
  worn_on      TEXT NOT NULL,            -- 'YYYY-MM-DD'
  occasion_id  TEXT REFERENCES occasions(id),
  weather_json TEXT,                     -- {"temp_c":32,"rain":false}
  created_at   TEXT NOT NULL
);
CREATE INDEX idx_wear_log_date ON wear_log(worn_on);

CREATE TABLE wear_log_items (            -- items worn that day (survives outfit deletion)
  wear_log_id TEXT NOT NULL REFERENCES wear_log(id) ON DELETE CASCADE,
  item_id     TEXT NOT NULL REFERENCES items(id)    ON DELETE CASCADE,
  PRIMARY KEY (wear_log_id, item_id)
);

CREATE TABLE outfit_feedback (
  id          TEXT PRIMARY KEY,
  outfit_id   TEXT NOT NULL REFERENCES outfits(id) ON DELETE CASCADE,
  signal      TEXT NOT NULL CHECK (signal IN ('up','down','skip')),
  reason_code TEXT CHECK (reason_code IN
              ('too_formal','too_casual','colours','uncomfortable','repeat','other')
              OR reason_code IS NULL),
  created_at  TEXT NOT NULL
);

-- Taste weights nudged by feedback (key-value, small)
CREATE TABLE taste_profile (
  key        TEXT PRIMARY KEY,           -- e.g. 'w.colour_harmony', 'pref.muted_colours'
  value      REAL NOT NULL,
  updated_at TEXT NOT NULL
);

-- Scan bookkeeping: hashes only, never images
CREATE TABLE scan_runs (
  id             TEXT PRIMARY KEY,
  started_at     TEXT NOT NULL,
  finished_at    TEXT,
  cursor         TEXT,                   -- media-library page cursor
  assets_seen    INTEGER NOT NULL DEFAULT 0,
  assets_with_person INTEGER NOT NULL DEFAULT 0,
  items_found    INTEGER NOT NULL DEFAULT 0,
  status         TEXT NOT NULL CHECK (status IN ('running','paused','done','cancelled','failed'))
);

CREATE TABLE scan_assets (
  asset_hash   TEXT PRIMARY KEY,         -- perceptual hash of the downscaled asset
  scan_run_id  TEXT NOT NULL REFERENCES scan_runs(id) ON DELETE CASCADE,
  had_person   INTEGER NOT NULL,
  result       TEXT NOT NULL CHECK (result IN ('skipped','candidates','failed')),
  processed_at TEXT NOT NULL
);

CREATE TABLE scan_candidates (
  id               TEXT PRIMARY KEY,
  scan_run_id      TEXT NOT NULL REFERENCES scan_runs(id) ON DELETE CASCADE,
  crop_path        TEXT NOT NULL,        -- temp file, deleted when resolved
  predicted_category TEXT NOT NULL,
  confidence       REAL NOT NULL CHECK (confidence BETWEEN 0 AND 1),
  primary_hex      TEXT NOT NULL,
  embedding        BLOB,
  photo_count      INTEGER NOT NULL DEFAULT 1,
  status           TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','accepted','rejected','merged')),
  item_id          TEXT REFERENCES items(id) ON DELETE SET NULL,
  created_at       TEXT NOT NULL
);
CREATE INDEX idx_candidates_status ON scan_candidates(status);

-- Rejected embeddings so the same garment is not shown again
CREATE TABLE rejected_signatures (
  id         TEXT PRIMARY KEY,
  embedding  BLOB NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE gap_suggestions (
  id            TEXT PRIMARY KEY,
  archetype     TEXT NOT NULL,           -- JSON: {category,color_family,formality_band,pattern}
  label         TEXT NOT NULL,           -- 'Plain beige straight trousers'
  unlock_count  INTEGER NOT NULL,
  sample_outfits TEXT,                   -- JSON array of outfit item-id lists
  wardrobe_version INTEGER NOT NULL,     -- invalidates cache when wardrobe changes
  dismissed_at  TEXT,
  computed_at   TEXT NOT NULL
);

CREATE TABLE festival_events (           -- bundled seed data for offline use
  id        TEXT PRIMARY KEY,
  key       TEXT NOT NULL,               -- 'diwali','onam','eid','pongal','ugadi'...
  label     TEXT NOT NULL,
  date      TEXT NOT NULL,               -- 'YYYY-MM-DD'
  region    TEXT                         -- optional region tag
);

CREATE TABLE rules_config (
  key        TEXT PRIMARY KEY,           -- 'weights','thresholds','templates'
  version    INTEGER NOT NULL,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE sync_queue (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  table_name TEXT NOT NULL,
  row_id     TEXT NOT NULL,
  op         TEXT NOT NULL CHECK (op IN ('upsert','delete')),
  created_at TEXT NOT NULL
);
```

### Category taxonomy (stored as text, validated in code)

| Group | Categories |
|---|---|
| Western tops | `tshirt`, `shirt`, `top`, `sweater`, `hoodie`, `jacket`, `blazer` |
| Western bottoms | `jeans`, `trousers`, `shorts`, `skirt`, `joggers` |
| One-piece | `dress`, `jumpsuit` |
| Indian wear | `saree`, `blouse`, `petticoat`, `kurta`, `kurti`, `salwar`, `churidar`, `palazzo`, `dupatta`, `lehenga`, `choli`, `sherwani`, `nehru_jacket` |
| Footwear | `sneakers`, `flats`, `heels`, `sandals`, `jutti`, `kolhapuri`, `formal_shoes`, `boots` |
| Bags and accessories | `bag`, `belt`, `watch`, `scarf`, `cap`, `sunglasses` |
| Jewellery | `jhumka`, `earrings`, `necklace`, `bangles`, `ring`, `anklet` |

## 4. Important queries

**Items not worn for 60 days**
```sql
SELECT id, name FROM items
WHERE status = 'active' AND deleted_at IS NULL
  AND (last_worn_at IS NULL OR last_worn_at < date('now','-60 day'));
```

**Recently worn items (to avoid repeats)**
```sql
SELECT DISTINCT wli.item_id
FROM wear_log wl JOIN wear_log_items wli ON wli.wear_log_id = wl.id
WHERE wl.worn_on >= date('now','-7 day');
```

**Wardrobe version for gap-finder cache invalidation**
```sql
SELECT COALESCE(MAX(updated_at), '') FROM items;
```

## 5. Storage details

- **Files:** cutouts and thumbnails live in the app's private directory (not the shared media library), so other apps and the gallery cannot see them.
- **Embeddings:** stored as float16 BLOBs (1 KB each). For 500 items that's about 500 KB. Nearest-neighbour search is a linear scan, which is fast enough at this size.
- **Encryption:** the database file is encrypted (SQLCipher through the Expo SQLite config plugin; confirm availability for the Expo SDK in use). The key lives in the hardware-backed keystore via `expo-secure-store`.
- **Temp crops** in `scan_candidates.crop_path` are deleted as soon as the candidate is resolved or the scan is cancelled.

## 6. Cloud schema (Supabase Postgres)

Stores only what the user opts to back up. No scan tables, no embeddings, no gallery hashes.

```sql
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  created_at  timestamptz not null default now()
);

create table public.items (
  id            uuid primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  unit_id       uuid,
  unit_role     text,
  name          text not null check (char_length(name) <= 80),
  category      text not null,
  is_indian_wear boolean not null default false,
  cutout_key    text not null,            -- Supabase Storage object key
  primary_hex   text not null check (primary_hex ~ '^#[0-9A-Fa-f]{6}$'),
  color_name    text not null,
  pattern       text not null,
  formality     smallint not null check (formality between 1 and 5),
  warmth        smallint not null default 2 check (warmth between 1 and 5),
  season_mask   smallint not null default 15,
  wear_count    integer not null default 0,
  last_worn_at  timestamptz,
  status        text not null default 'active',
  created_at    timestamptz not null,
  updated_at    timestamptz not null,
  deleted_at    timestamptz
);
create index on public.items (user_id, updated_at);

-- Same pattern for garment_units, outfits, outfit_items, wear_log, outfit_feedback.

create table public.llm_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null,
  calls   integer not null default 0,
  primary key (user_id, day)
);
```

### Row-level security (every table)

```sql
alter table public.items enable row level security;

create policy "own rows: select" on public.items
  for select using (user_id = auth.uid());
create policy "own rows: insert" on public.items
  for insert with check (user_id = auth.uid());
create policy "own rows: update" on public.items
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows: delete" on public.items
  for delete using (user_id = auth.uid());
```

### Storage bucket

- Bucket `cutouts`, **private**. Object path: `{user_id}/{item_id}.webp`.
- Policy: a user can read, write and delete only objects whose first path segment equals `auth.uid()`.
- Max object size 1 MB; allowed MIME `image/webp` only.

## 7. Sync strategy

- **Direction:** device to cloud by default; cloud to device when a second device signs in or after reinstall.
- **Push:** rows in `sync_queue` are batched (≤ 100) to `POST /v1/sync/push`. The server validates every row, upserts under the user's id, and returns the accepted ids.
- **Pull:** `GET /v1/sync/pull?since=<timestamp>` returns rows with `updated_at` greater than the cursor.
- **Conflicts:** last-write-wins on `updated_at`; deletes are tombstones kept for 30 days.
- **Cutout upload:** signed upload URLs, one per item, expiring in 5 minutes.
- **Opt-in only.** If the user never signs in, no network sync happens.

## 8. Retention and deletion

| Data | Retention |
|---|---|
| Cutouts, items, outfits | Until the user deletes them |
| Scan candidates and temp crops | Deleted when resolved or cancelled |
| Scan asset hashes | Kept to avoid re-processing; wiped with "Delete all data" |
| Weather snapshots in wear log | Kept with the log entry |
| Server data | Deleted immediately on account deletion; backups purge within 30 days |
| LLM requests | Not stored by the backend beyond transient request handling |

**Delete all data** (Privacy centre): deletes the photo folder, image caches, the database file with its backup, and the database key. The app then reloads with a new key and an empty database. The 18+ answer is kept, so an under-18 answer can't be reset. **Delete account** additionally calls `DELETE /v1/account`.

## 9. Seed data

Bundled with the app and loaded by migration: `occasions`, `festival_events` (next 2 years, regional tags), `rules_config` v1, category taxonomy.

## 10. Migrations

- Migration files are numbered (`0000_init.sql`, `0001_seed.sql`, ...). The app runs pending migrations on start inside a transaction.
- On open, the last row of `__drizzle_migrations` is compared with the bundled journal. A database from a newer app version is refused.
- Before any migration of an existing database, the app copies it to `almari.backup.db` with the same encryption key. The next launch with nothing to migrate deletes the copy. Restoring from it is manual.
