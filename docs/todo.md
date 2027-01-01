# To-do

Everything left to build Almari v1, in milestone order. Tick items here; record milestone status and decisions in [progress.md](progress.md).

Related: [prd](prd.md) · [architecture](architecture.md) · [database](database.md) · [security](security.md) · [frontend](frontend.md) · [app-flow](app-flow.md)

---

## M0: Planning and benchmarks

### Docs
- [x] PRD, app flow, architecture, database, frontend, security, progress
- [ ] Decide Q1 app name: trademark search, Play Store name check, domain
- [x] Decide Q6 minimum age: 18+ only, age gate at onboarding
- [x] Rewrite PRD pitch: lead with "explains every outfit and handles Indian wear"; gallery scan (D1) stays a feature, not the headline (Google Photos Wardrobe already scans galleries)
- [x] Write `competitors.md`: Stylebook, Whering, Google Photos Wardrobe (what each does, what we borrow, what only we do)
- [x] Update PRD scope with the borrowed features below (bulk import, starter basics, surprise me in v1; link import, calendar planning, cost per wear, packing in v1.5)

### Models
- [ ] Collect 100-photo benchmark set: Indian wear, mirror selfies, group photos, cropped lower body, low light
- [ ] Label benchmark ground truth (garment regions, categories, colours)
- [ ] Shortlist person detector (MediaPipe pose vs ML Kit)
- [ ] Shortlist segmentation (SegFormer-B0 vs B2 clothes-parsing, INT8)
- [ ] Shortlist embedding model (MobileCLIP vs small CLIP)
- [ ] Check licence of every model and dataset for commercial use
- [ ] Benchmark each stage on target phone (6 GB RAM, Snapdragon 6-series) against budget: decode ≤ 60 ms, person ≤ 80 ms, segmentation ≤ 800 ms, tagging ≤ 200 ms
- [ ] Decide Q2 (segmentation model) and Q5 (ONNX Runtime vs TFLite)
- [ ] Decide Q3 (Indian garment dataset source)
- [ ] Evaluate on-device face matching for a "this is me" filter (model, size, speed, licence, accuracy on group photos)

### Setup
- [x] Create repo per [architecture.md §9](architecture.md#9-repository-layout-planned); move docs into `docs/`
- [ ] Expo dev build with the chosen ML runtime running one model (week-1 prototype)
- [x] `theme.ts`: colour (light/dark), type scale, spacing, radius tokens
- [ ] Subset fonts: Bricolage Grotesque, Mukta (Latin + Devanagari). Not done yet: the shipped Google Fonts files only cover Latin (Bricolage) and Latin + Devanagari (Mukta), about 0.9 MB for the 3 faces; revisit in the M6 size pass
- [x] CI: ESLint, `tsc --noEmit`, `npm test` (Node's built-in test runner), `npm audit`, gitleaks
- [ ] Pre-commit hook: gitleaks, lint
- [ ] Dependabot or Renovate

## M1: Manual add, wardrobe grid, local DB

### Data layer
- [x] `expo-sqlite` with SQLCipher; key generated and stored in `expo-secure-store` (`src/db/client.ts`; refuses to run without SQLCipher)
- [x] Drizzle schema matching [database.md §3](database.md#3-on-device-schema-sqlite) (`src/db/schema.ts`)
- [x] Init migration (`src/db/migrations/0000_init.sql`; drizzle-kit numbers from 0000), run by `useMigrations` in the root layout
- [x] Schema-version guard and pre-migration backup copy (`src/db/migrationState.ts`, `src/db/client.ts`)
- [x] Seed data: `occasions`, `rules_config` v1, `festival_events` for 2027 and 2028 (`0001_seed.sql`); category taxonomy (`src/db/taxonomy.ts`)
- [x] UUIDv7 ids, `created_at`/`updated_at` helpers (`newId` in `src/db/client.ts`, `nowIso` in `src/db/repository.ts`)
- [x] Soft delete helpers (`deleteItem`, `deleteUnit`)
- [x] Repository functions for items and garment units (`src/db/repository.ts`, parameterised queries only)
- [x] Verify DB file can't be opened with plain `sqlite3` (Android 16 emulator, 1 Jan 2027; upgrade and encrypted backup checked too)

### App shell
- [x] Expo Router with 4 tabs: Today, Wardrobe, Buy next, Me
- [x] Theme hook (`useTheme`), light and dark themes
- [x] Fonts via `expo-font` config plugin: Bricolage Grotesque 700, Mukta 400/700 (needs a dev build; Expo Go shows the system font)
- [x] 18+ age gate in onboarding (`src/app/age-gate.tsx`; answer in `expo-secure-store`; an under-18 answer is final)
- [ ] Shared components: bottom sheet, toast, PrivacyBadge (Button, Chip and EmptyState done)
- [ ] Deep-link parameter validation

### Manual add
- [x] Camera and photo-picker entry (Add button on Wardrobe, `src/app/item/new.tsx`)
- [ ] Bulk import: pick up to 20 photos at once, cut out all of them, review in the confirm deck
- [ ] Background removal / crop to cutout (decide Q7)
- [ ] Colour extraction: k-means in CIELAB on mask, colour naming
- [x] Edit form: name, category, colour, pattern, formality, warmth, season (`src/components/ItemForm.tsx`; colour is picked by hand until extraction lands)
- [x] Save photo (WebP, 768 px) and thumbnail (256 px) to app-private storage (`src/lib/itemImages.ts`; background stays until Q7)

### Starter basics
- [ ] Catalogue of ready-made basics (white shirt, blue jeans, plain kurta, etc.) the user can tap to add
- [ ] Basics count toward the 8-item (Today) and 12-item (Buy next) thresholds
- [ ] Reuse basics images as gap-finder archetype previews (M5)

### Wardrobe
- [x] Grid with FlashList, unframed images
- [ ] Filters: colour, occasion, season (category group, unworn 60+ days and archived done)
- [x] Item detail (S9): wear count, Edit, Archive, Delete (`src/app/item/[id].tsx`)
- [ ] SetTile for composite units

### Me
- [x] Privacy centre: storage used, Delete all data (wipe rows, cutouts, hashes, `almari.backup.db`; rotate key)

### Tests
- [x] Repository and migration tests (`src/db/db.test.ts`)
- [ ] Colour extraction and naming tests
- [x] Screen-reader labels name colours in words (`src/lib/itemText.test.ts`)

## M2: Rule engine and Today

### Engine (`src/engine/`)
- [x] Hard filters: formality range, weather, season, archived, anchor (`src/engine/suggest.ts`)
- [x] Slot templates: Western, kurta set, saree, lehenga, menswear ethnic (`src/engine/slots.ts`)
- [x] Rules returning value in [-1, 1] plus reason fragment (`src/engine/rules.ts`): colour harmony, colour count, pattern mixing, statement piece, formality match, shoe/bag, metal, weather fit, Indian pairing, freshness
- [ ] Taste rule (needs feedback from the Today screen)
- [x] Weighted scoring from `rules_config`
- [x] Diversity and 7-day recency penalty
- [x] Top-N shortlist
- [x] Deterministic reason text templates
- [x] Prompt to add a missing slot
- [x] Golden tests for the engine (`src/engine/engine.test.ts`, run against the shipped seed rules)

### Weather
- [ ] Open-Meteo client, coords rounded to 2 decimals
- [ ] Last-known fallback; "Warm or cool today?" when none
- [ ] Coarse location permission optional; manual city entry

### Today screen (S5, S6)
- [x] Occasion chips (last used one is remembered)
- [ ] Weather line (editable); also pass weather and season to the engine
- [x] Large outfit plus two smaller alternatives; tap one to make it the large one
- [x] SwatchStrip and reason line
- [x] Wear this (wear log + wear_log_items + item wear counts)
- [ ] Undo a logged outfit
- [ ] Swap an item, Not for me with reason chips
- [ ] Check the Today screen on a device
- [ ] Outfit detail with "Why it works" tips, Save
- [ ] Anchor mode: "Build around…" picker
- [ ] Surprise me: shuffle a valid outfit, still with swatch strip and reason line
- [ ] Empty state
- [ ] Feedback updates `taste_profile` weights

### Wear log
- [ ] "Unworn for 60 days" nudge

## M3: Gallery scan and confirm deck

### Onboarding
- [ ] Welcome (S1), Permission primer (S2)
- [ ] "This is me" step: user picks their face once so group photos only yield their clothes (skippable)
- [ ] Handle full, selected-only (Android 14+) and denied access
- [ ] "Choose more photos" for limited access

### Scan pipeline (`src/ml/`, `src/features/scan/`)
- [ ] Paged `getAssetsAsync` (50-100, newest first) with persisted cursor
- [ ] Perceptual hash; skip seen assets
- [ ] Downscale to 512 px
- [ ] Person filter (drop faces-only crops)
- [ ] Face match against "this is me" reference; skip other people's clothes
- [ ] Face reference stored on-device only, encrypted, wiped by Delete all data (rules in security.md §1, §3.2, §7)
- [ ] Clothing segmentation; per-region cutout and mask
- [ ] Tagging: colour, pattern classifier, formality
- [ ] Embedding and clustering (cosine + LAB ΔE2000) into candidates with photo count
- [ ] Rejected-signature check
- [ ] Run models in a worker; UI thread stays free
- [ ] Throttle: battery < 20%, thermal state, backgrounding
- [ ] Foreground service with notification for long scans
- [ ] Pause, resume, cancel; resume after app kill
- [ ] Temp crops deleted on resolve or cancel
- [ ] NNAPI/GPU delegate with CPU fallback
- [ ] Model download on Wi-Fi with SHA-256 check against bundled manifest

### Scan UI (S3)
- [ ] The lift animation (Skia + Reanimated), reduce-motion crossfade fallback
- [ ] Rail of found items, counter
- [ ] Failure states: no people found, low battery, low storage

### Confirm deck (S4)
- [ ] Swipe add/skip with button equivalents
- [ ] Edit sheet on tap
- [ ] Same as… merge picker
- [ ] Long-press to mark set part
- [ ] "Check these" group for low-confidence candidates
- [ ] Summary: items added, missing slots
- [ ] Unlock Today at 8+ items

### Verify
- [ ] First candidate ≤ 30 s on target phone
- [ ] Person recall ≥ 90% on benchmark
- [ ] No files written to shared storage during a full scan

## M4: Indian wear

- [ ] Label 1,500-3,000 crops (saree, blouse, kurta, kurti, dupatta, lehenga, choli, sherwani, etc.)
- [ ] Fine-tune classifier head (MobileNetV3 or EfficientNet-Lite), quantise, add to manifest
- [ ] Re-label segmentation regions with classifier output
- [ ] Composite units: create, edit per part, one slot in outfits
- [ ] Indian-wear pairing rules: dupatta contrast/tonal, blouse contrast, kurta/bottom length balance
- [ ] Occasions: puja, wedding guest, festive, college fest; festival dates used in Today
- [ ] Review rules with people who wear Indian clothes; update `rules_config`

## M5: Gap finder and Fix my outfit

### Gap finder (S10)
- [ ] Archetype list (category × colour family × formality band)
- [ ] Virtual-item outfit generation and unlock count
- [ ] Per-slot compatibility matrices, early exit, background task
- [ ] Cache in `gap_suggestions` keyed by wardrobe version
- [ ] Diversity penalty across top 3
- [ ] GapCard UI, Show all, Not interested, I already own this
- [ ] Locked state below 12 items
- [ ] Verify < 3 s for 150 items

### Fix my outfit (S7)
- [ ] Camera flow, on-device parse, retake tips
- [ ] Map parts to slots, score
- [ ] "Looks good + why" or one/two swaps with before/after
- [ ] Never more than two swaps; say so if nothing improves it
- [ ] Photo not stored unless saved; `FLAG_SECURE` on screen

## Backend (needed before M6 if backup/polish ship in v1)

- [ ] FastAPI project, Pydantic v2 strict models, body size cap
- [ ] Supabase project: tables per [database.md §6](database.md#6-cloud-schema-supabase-postgres), RLS on every table, private `cutouts` bucket with policies
- [ ] JWT verification on all endpoints except health
- [ ] Play Integrity verification with nonce for `/polish` and `/sync`
- [ ] `POST /v1/polish`: prompt with data-only JSON, schema-validated output, id filter, 4 s timeout, quota in `llm_usage`
- [ ] `POST /v1/sync/push`, `GET /v1/sync/pull`: batch ≤ 100, last-write-wins, tombstones 30 days
- [ ] Signed cutout upload URLs (5 min)
- [ ] `DELETE /v1/account`
- [ ] pytest suite, `pip-audit` in CI
- [ ] Deploy container (Cloud Run / Fly.io), secrets in secret manager
- [ ] Sentry with scrubbing; alerts on 401/403, integrity failures, LLM errors

### App side
- [ ] Sign-in in Me (optional account)
- [ ] `sync_queue` writes on every change; push/pull worker
- [ ] LLM polish call with silent fallback offline
- [ ] Delete account flow

## M6: Hardening and closed test

- [ ] Run every item in [security.md §10](security.md#10-pre-launch-checklist-m6)
- [ ] App lock (biometric)
- [ ] Release build flags: `allowBackup`, no cleartext, not debuggable
- [ ] Accessibility pass: contrast, 48 dp targets, 200% text, screen reader, button equivalents for gestures
- [ ] Performance pass: cold start ≤ 2.5 s, 60 fps, AAB ≤ 80 MB
- [ ] Test on 3+ Android devices including a low-end one
- [ ] Maestro E2E: first session, morning decision, fix my outfit, buy next
- [ ] Privacy policy hosted; Data safety form; photo permission declaration
- [ ] Play Console closed test track
- [ ] 5-person user test; record time to first item, accept rate, findings
- [ ] Fix issues from user test

## M7: Launch

- [ ] Store listing: name, screenshots, description, feature graphic
- [ ] Production release via EAS Submit
- [ ] Success metrics dashboard ([prd.md §9](prd.md#9-success-metrics))
- [ ] Crash and alert monitoring on launch week
- [ ] Hindi and Kannada strings written and reviewed by native speakers (strings externalised from M1)

## v1.5 (after launch)

- [ ] Add from shop link or product search (Myntra, Ajio); also used by gap finder "I already own this"
- [ ] Calendar planning: plan outfits for future dates, linked to festival dates ("Diwali in 6 days")
- [ ] Cost per wear and "% of wardrobe worn" stats (uses `price_inr`, `wear_count`)
- [ ] Packing lists built from outfits; adding an outfit adds its items
