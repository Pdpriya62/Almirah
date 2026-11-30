# Progress

Milestone tracker, open decisions and change log for Almari. Update this file whenever a task is finished or a decision is made.

Related: [prd](prd.md) · [architecture](architecture.md) · [security](security.md)

---

## Current status

| | |
|---|---|
| **Phase** | M0: planning |
| **Last updated** | 30 Nov 2026 |
| **Next step** | Finish M0 benchmarks, then start M1 |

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
