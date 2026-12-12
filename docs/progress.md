# Progress

Milestone tracker, open decisions and change log for Almari. Update this file whenever a task is finished or a decision is made.

Related: [prd](prd.md) · [architecture](architecture.md) · [security](security.md)

---

## Current status

| | |
|---|---|
| **Phase** | M0 docs done; M1 in progress (app shell, fonts, age gate). M0 model benchmarks deferred: no Android test phone yet |
| **Last updated** | 10 Dec 2026 |
| **Next step** | M1: encrypted SQLite (SQLCipher) + Drizzle schema, migration, seed data |

## Notes for whoever picks this up

- Expo SDK 58, React Native 0.88, Expo Router. Screens live in `src/app/`; `@/*` maps to `src/*`.
- Read `AGENTS.md` before touching Expo APIs: use `npx expo install`, check versioned docs, never hand-edit `android/`/`ios/`.
- `.npmrc` sets `legacy-peer-deps=true` because ESLint install hit a `react-dom` peer conflict. Revisit when upgrading Expo.
- `npm audit` shows 3 moderate issues; CI fails only on high.
- Checks before any commit: `npm run lint`, `npm run typecheck`. Android bundle check: `npx expo export --platform android --output-dir dist` (then delete `dist`).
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
| M1 | Manual add, wardrobe grid, local DB | ⬜ |
| M2 | Rule engine plus Today screen (no ML scan yet) | ⬜ |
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
