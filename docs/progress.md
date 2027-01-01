# Progress

Milestone tracker, open decisions and change log for Almari. Update this file whenever a task is finished or a decision is made.

Related: [prd](prd.md) · [architecture](architecture.md) · [security](security.md)

---

## Current status

| | |
|---|---|
| **Phase** | M0 docs done; M1 in progress (manual add, wardrobe and Delete all data work); M2 started (outfit engine, Today screen). M0 model benchmarks deferred: no Android test phone yet |
| **Last updated** | 2 Jan 2027 |
| **Next step** | M2: check Today on a device, then weather, Swap and Not for me. M1: decide Q7 (background removal), then bulk import, colour extraction, starter basics |

## Notes for whoever picks this up

- Expo SDK 58, React Native 0.88, Expo Router. Screens live in `src/app/`; `@/*` maps to `src/*`.
- Read `AGENTS.md` before touching Expo APIs: use `npx expo install`, check versioned docs, never hand-edit `android/`/`ios/`.
- `.npmrc` sets `legacy-peer-deps=true` because ESLint install hit a `react-dom` peer conflict. Revisit when upgrading Expo.
- `npm audit` shows 7 moderate issues (esbuild, minimatch in dev tooling) after `npm audit fix` on 1 Jan 2027 cleared 3 high ones; CI fails only on high. Do not use `--force`: it downgrades Expo to 52.
- Database: change `src/db/schema.ts`, then `npm run db:generate` to write a new migration in `src/db/migrations/`. Never edit a migration that has shipped. Babel (`inline-import`) and Metro (`sql` extension) are configured so the `.sql` files bundle.
- The DB only opens in a development build: SQLCipher isn't in Expo Go, and `getDb()` in `src/db/client.ts` throws rather than store data unencrypted. It opens on first call, not on import, so the root layout can show the error screen.
- Tests: `npm test` runs `src/**/*.test.ts` with Node's built-in runner. Keep tested code free of React Native imports, or add Jest when that's needed.
- Checks before any commit: `npm run lint`, `npm run typecheck`. Android bundle check: `npx expo export --platform android --output-dir dist` (then delete `dist`).
- Windows: native builds fail when the repo path is long (260-character limit in CMake). Debug builds work from a short path such as `C:\almari`; release builds were still too long from `C:\alm`, so use EAS for those.
- No hex values in components: add colours to `src/theme/theme.ts`.
- Fonts are embedded by the `expo-font` config plugin, so they only show in a development build (`npx expo run:android`); Expo Go falls back to the system font. Use `t.type.*` for text styles, which carry the font family.
- Age gate: root `_layout.tsx` guards `(tabs)` with `Stack.Protected` on the answer stored by `src/lib/ageGate.ts`. To see the gate again on a device, clear app data.
- Commits go out under the owner's name only, with no AI co-author lines.
- Google Photos Wardrobe already scans galleries in India; lead with reasons and Indian wear (see [competitors.md](competitors.md)).

## Milestones

Status: ⬜ not started · 🟨 in progress · ✅ done

| Milestone | Outcome | Status |
|---|---|---|
| M0 | Docs, design tokens, model benchmarks on 100 sample photos | 🟨 |
| M1 | Manual add, wardrobe grid, local DB | 🟨 |
| M2 | Rule engine plus Today screen (no ML scan yet) | 🟨 |
| M3 | Gallery scan, segmentation, confirm deck | ⬜ |
| M4 | Indian wear taxonomy and rules, composite units | ⬜ |
| M5 | Gap finder, fix-my-outfit | ⬜ |
| M6 | Security hardening, closed test on Play, 5-person user test | ⬜ |
| M7 | Public launch (Android) | ⬜ |

## Tasks

Full checklist by milestone: [todo.md](todo.md).

## Open decisions

| # | Question | Options | Owner | Status |
|---|---|---|---|---|
| Q1 | App name and domain | Almari (check trademark / Play availability) or alternative | Author | Open |
| Q2 | Segmentation model | SegFormer-B0 vs B2 after fine-tuning | Author | Open (M0 benchmark) |
| Q3 | Indian garment dataset | Existing dataset vs self-labelled 1,500-3,000 crops | Author | Open |
| Q4 | Monetisation | Affiliate links, premium gap analysis, or both | Author | Open (v1.5) |
| Q5 | ML runtime | ONNX Runtime Mobile vs TFLite | Author | Open (M0 prototype) |
| Q6 | Minimum age | 18+ only, or DPDP parental-consent flow for under-18s | Author | **Decided: 18+ only** |
| Q7 | Manual-add background removal | Same segmentation model vs dedicated matting model | Author | Open (M1) |

## Decision log

| Date | Decision | Ref |
|---|---|---|
| 30 Nov 2026 | Native Expo app, not PWA | ADR-1 |
| 30 Nov 2026 | On-device ML; raw photos never leave the phone | ADR-2 |
| 30 Nov 2026 | Rule engine generates outfits; LLM only ranks and polishes | ADR-3 |
| 30 Nov 2026 | SQLite source of truth; Supabase optional backup | ADR-4 |
| 30 Nov 2026 | Confirm deck before anything enters the wardrobe | ADR-5 |
| 30 Nov 2026 | LLM called only via backend | ADR-6 |
| 30 Nov 2026 | v1 is 18+ only; package ID `com.almari.app` placeholder until Q1 | Q6 |

## Change log

| Date | Change |
|---|---|
| 30 Nov 2026 | Initial planning docs; added security.md and progress.md; added hex CHECK on local `items.primary_hex` |
| 30 Nov 2026 | Added todo.md; moved task lists out of progress.md |
| 30 Nov 2026 | Repo created; docs moved to `docs/`; Expo SDK 58 app shell with 4 tabs, theme tokens, ESLint, CI |
| 10 Dec 2026 | Fonts embedded via `expo-font` plugin (Bricolage Grotesque 700, Mukta 400/700); 18+ age gate; shared `Button` component |
| 12 Dec 2026 | Encrypted SQLite (SQLCipher, raw 256-bit key in `expo-secure-store`); Drizzle schema for all 18 tables; init migration; UUIDv7 ids; `npm test` in CI |
| 1 Jan 2027 | Seed migration (occasions, 2027-2028 festivals, rules v1); category taxonomy; item and set repository with soft delete; downgrade guard and encrypted pre-migration backup (both checked on an Android 16 emulator); DB open errors show a screen; Expo packages updated |
| 1 Jan 2027 | Manual add (camera or picker), edit form, wardrobe grid with filters, item detail with archive and delete; microphone permission blocked; whole flow checked on an Android 16 emulator, light and dark |
| 2 Jan 2027 | Delete all data on the Me tab, and no photo copies left in the image cache after deleting an item (both checked on an Android 16 emulator) |
| 2 Jan 2027 | Outfit engine in `src/engine/`; Today screen with occasions, three outfits, reasons and Wear this (tests only, not yet checked on a device) |
