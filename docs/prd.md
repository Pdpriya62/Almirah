# PRD: Almari (working title)

> A stylist for people with zero fashion sense. It explains every outfit in plain words, understands Indian clothes, tells you the one thing worth buying next, and builds your wardrobe from photos already on your phone without uploading them.

| | |
|---|---|
| **Status** | Draft v0.1 (planning) |
| **Platforms** | Android first (Play Store), iOS second |
| **Owner** | Project author |
| **Last updated** | 30 Nov 2026 |
| **Related docs** | [app-flow](app-flow.md) · [architecture](architecture.md) · [database](database.md) · [security](security.md) · [frontend](frontend.md) · [progress](progress.md) · [competitors](competitors.md) · [todo](todo.md) |

---

## 1. Problem

People who say "I have nothing to wear" usually have plenty of clothes. What they lack is a way to combine them and the confidence that the combination works. Existing wardrobe apps assume the user has taste and only needs organisation. Most also share one failure: **setup friction**. Photographing and tagging 50+ items takes hours, so most users quit within days. Google Photos Wardrobe (2026) now builds a closet from the gallery, but only lets the user combine items by hand, with no reasons, no Indian wear and no buying advice (see [competitors.md](competitors.md)).

Three further gaps:

1. **Suggestions without reasons.** The user gets an outfit but learns nothing, so they stay dependent and don't trust it.
2. **Indian wear is an afterthought.** Kurtas with dupattas, saree sets, lehengas and festive looks are poorly segmented, mis-tagged, or missing from Western apps.
3. **Closet viewers don't help you decide what to buy.** Users keep buying items that match nothing they own.

## 2. Vision and positioning

**One-line pitch:** *Outfits from your own clothes, with the reason each one works, including your sarees and kurtas.*

The gallery scan (D1) is how the wardrobe gets filled, not the headline: Google Photos already scans galleries. What no competitor does is explain outfits (D2), handle Indian wear (D3) and say what to buy (D4).

**Four differentiators** (the product is these four, nothing else is required for v1):

| # | Pillar | What it means |
|---|---|---|
| D1 | **Zero-setup gallery scan** | On-device pipeline finds outfits in the user's gallery and builds wardrobe items automatically, with a one-swipe confirm. |
| D2 | **Teach, don't just suggest** | Every outfit has a plain-language reason; a "fix my outfit" mode edits what the user is already wearing. |
| D3 | **Indian wear done properly** | Native taxonomy and rules for sarees, kurta sets, lehengas, dupattas, jewellery, plus occasions and festivals. |
| D4 | **Gap finder** | "Buy this one thing, and it unlocks 11 new outfits." Computed from the user's own wardrobe. |

## 3. Target users

**Primary:** Students and early-career adults (18-30) in India who own a reasonable wardrobe, don't enjoy styling, and mostly decide outfits in a rush.

**Secondary:** Anyone who wants to wear more of what they own and buy less.

### Personas

| Persona | Situation | Need |
|---|---|---|
| **Ananya**, 19, college student | Wears the same 6 outfits, borrows friends' advice for fests | Fast morning decision, "will this look okay?" reassurance |
| **Rohit**, 24, first job | Office plus weekend plus the occasional wedding, no styling sense | Occasion-appropriate outfits with simple rules he can remember |
| **Meera**, 27, wears saree and western | Existing apps don't understand her sarees and dupattas | Her whole wardrobe in one place, saree sets handled as units |

## 4. Goals and non-goals

### Goals (v1)

- G1. A new user sees **their first confirmed wardrobe items within 30 seconds** of granting gallery access.
- G2. A user gets **2-3 complete, explained outfits** for an occasion in **one tap**.
- G3. Indian wear is handled as a first-class citizen, not a category called "other".
- G4. The app tells the user **what single item to buy next** and shows how many outfits it unlocks.
- G5. **Raw photos never leave the device.**

### Non-goals (v1)

- Social feed, followers, or public profiles.
- Virtual try-on or body-shape avatars.
- A shopping marketplace or in-app checkout. (Affiliate links in the gap finder are v1.5.)
- Body-type, skin-tone or "colour season" analysis. Too sensitive and easy to get wrong.
- Web app. Mobile first; a PWA companion may come later.

## 5. Scope

### MVP (v1.0)

| ID | Feature | Pillar |
|---|---|---|
| F1 | Gallery permission primer and scan | D1 |
| F2 | Person filter, clothing segmentation, tagging, dedupe | D1 |
| F3 | Confirm deck (swipe accept / reject / merge) | D1 |
| F4 | Manual add (camera or file picker) fallback, including bulk import of up to 20 photos | D1 |
| F5 | Wardrobe grid with filters | Core |
| F6 | Today: occasion plus weather, 2-3 outfits | D2 |
| F7 | Reason line plus swatch strip on every outfit | D2 |
| F8 | Anchor-piece mode ("build around this") | D2 |
| F9 | Fix my outfit (photo of what you're wearing, one-swap advice) | D2 |
| F10 | Indian wear taxonomy, composite sets, occasion and festival layer | D3 |
| F11 | Gap finder with unlock counts | D4 |
| F12 | Wear log, "unworn for 60 days" nudges | Core |
| F13 | Thumbs up/down feedback tunes taste weights | Core |
| F14 | Privacy centre (what's stored, delete everything) | Trust |
| F15 | "This is me" face reference so scans skip other people's clothes (on-device, optional) | D1 |
| F16 | Starter catalogue of basics the user can tap to add | Core |
| F17 | Surprise me: shuffled outfit, still with reason and swatches | D2 |

### v1.5

Affiliate links in gap finder, add from shop link or product search (Myntra, Ajio), calendar planning for future dates linked to festivals, cost per wear and "% of wardrobe worn" stats, packing lists built from outfits, shareable outfit cards, cloud backup of cutouts, regional-language UI.

### v2

iOS release, wardrobe sharing for friends and siblings, PWA companion.

## 6. User stories and acceptance criteria

### D1: Gallery scan

**US-1.** *As a new user, I want the app to find my clothes from my gallery so that I don't photograph everything.*
- AC1: Permission primer explains in one screen what is read and that photos stay on the device.
- AC2: Scan processes newest photos first, in batches of 50-100, and shows candidate items as they are found.
- AC3: First candidate appears within 30 s on a mid-range Android phone (target device: 6 GB RAM, Snapdragon 6-series class).
- AC4: Scan can be paused, resumed, and cancelled. It resumes from a saved cursor.
- AC5: If permission is denied or "selected photos only", the app still works and offers the manual path.

**US-2.** *As a user, I want to confirm detected items quickly so that mistakes don't pollute my wardrobe.*
- AC1: Confirm deck shows one cutout at a time with predicted category and colour.
- AC2: Swipe right = add, left = discard, tap = edit category or colour, "same as another" = merge.
- AC3: Nothing is added to the wardrobe without confirmation.
- AC4: Duplicate detection clusters the same garment across photos into one candidate with a photo count ("seen in 14 photos").

### D2: Teach, don't just suggest

**US-3.** *As a user, I want today's outfit in one tap.*
- AC1: Inputs are occasion (chips) and weather (auto, overridable). Mood is optional.
- AC2: Output is 2-3 complete outfits, each with a swatch strip and a one-sentence reason.
- AC3: Works offline. The reason text comes from the rule engine and an LLM only rewrites it more naturally when online.
- AC4: No outfit repeats one worn in the last 7 days unless nothing else fits.

**US-4.** *As a user, I want to build around one piece.* Anchor item is always present in every suggested outfit.

**US-5.** *As a user, I want my current outfit checked.*
- AC1: Photo in, then at most **one to two** concrete swap suggestions using the user's own wardrobe ("swap the grey belt for your brown one").
- AC2: If the outfit already works, the app says so and says why.
- AC3: The photo is processed on-device and is not stored unless the user saves it.

### D3: Indian wear

**US-6.** *As a user who wears Indian clothes, I want sarees and kurta sets treated as sets.*
- AC1: Taxonomy includes saree, blouse, petticoat, kurta, kurti, salwar, churidar, palazzo, dupatta, lehenga, choli, sherwani, nehru jacket, jutti, kolhapuri, jhumka and bangles.
- AC2: A composite unit (e.g. saree + blouse) is one outfit slot but can be edited per part.
- AC3: Occasions include puja, wedding guest, festive, college fest, office, casual, travel. Festival dates are bundled for offline use.

### D4: Gap finder

**US-7.** *As a user, I want to know the single most useful thing to buy.*
- AC1: Shows up to 3 suggestions, each as an archetype ("plain beige straight trousers"), not a brand.
- AC2: Each shows the number of **new valid outfits** it would create with the existing wardrobe.
- AC3: Needs at least 12 confirmed items before it appears.
- AC4: Computation runs on-device and finishes in under 3 s for 150 items.

## 7. Functional requirements (summary)

| Area | Requirement |
|---|---|
| Gallery | Read-only access; scan state persisted; hashes of processed assets stored (not images) |
| Detection | Person filter, then clothing segmentation, then tagging (category, colour, pattern, formality, warmth, season) |
| Dedupe | Embedding similarity clustering, merge suggestions, never auto-merge without confirmation |
| Engine | Rule-based candidate generation, scoring, deterministic reason text |
| LLM | Optional, server-proxied; ranks the shortlist and polishes explanations; never invents items |
| Storage | On-device SQLite is the source of truth; cloud sync is optional and stores cutouts only |
| Feedback | Thumbs up/down, "worn today" log; taste weights updated locally |
| Privacy | Privacy centre, full local wipe, account deletion |

## 8. Non-functional requirements

| Category | Target |
|---|---|
| Performance | Segmentation ≤ 800 ms per photo on target device; UI at 60 fps; cold start ≤ 2.5 s |
| Battery | Background scan limited to charging or user-initiated; throttled when battery < 20% |
| Offline | Everything except LLM polish and sync works offline |
| Size | APK/AAB download ≤ 80 MB; models downloaded on first run if larger |
| Accessibility | WCAG 2.1 AA contrast, 48 dp touch targets, screen reader labels that name colours in words |
| Privacy | Raw gallery photos never uploaded; EXIF stripped from any exported image |
| Compliance | India's DPDP Act 2023 (consent, purpose limitation, deletion); Google Play data-safety form |
| Localisation | English at launch; strings externalised for Hindi and Kannada |

## 9. Success metrics

Initial hypotheses to be revised after the first test group.

| Metric | Target |
|---|---|
| Time to first confirmed item | ≤ 30 s (median) |
| Confirm-deck accept rate | ≥ 70% of candidates |
| Person-detection recall on selfie/mirror photos | ≥ 90% |
| Users reaching ≥ 15 wardrobe items in session 1 | ≥ 60% |
| "Today" outfit saved or worn | ≥ 40% of generated sets |
| Week-1 retention | ≥ 30% |
| Gap-finder suggestions marked "useful" | ≥ 50% |

## 10. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Segmentation misses Indian garments (dupatta, saree drape) | High | Fine-tune a classifier head on a custom labelled set; confirm deck as safety net; manual add always available |
| Lower body and shoes often cropped from photos | Medium | Accept gaps; prompt "add your shoes" with camera shortcut |
| Mirror selfies and heavy layering confuse parsing | Medium | Confidence thresholds; low-confidence candidates grouped as "check these" |
| On-device ML too slow on low-end phones | High | Quantised models, NNAPI/GPU delegate, adaptive batch size, 512 px input |
| Users distrust gallery access | High | Clear primer, selected-photos option, visible privacy centre, on-device only |
| Rules feel generic or culturally wrong | Medium | Rules are a versioned, editable config reviewed with real users; thumbs feedback tunes weights |
| Play Store rejection over photo permissions | Medium | Use the photo-picker or scoped-access paths and justify permission use in the declaration form |

## 11. Assumptions and dependencies

- Users have a gallery with at least some full or half-body photos. If not, the manual path is the default.
- Free weather API (Open-Meteo) remains available.
- Model licences allow commercial use. **Verify each model's licence before shipping.**
- An LLM API is available through a server-side proxy for explanation polish. The app must still function without it.

## 12. Milestones

| Milestone | Outcome |
|---|---|
| M0 | Docs, design tokens, model benchmarks on 100 sample photos |
| M1 | Manual add, wardrobe grid, local DB |
| M2 | Rule engine plus Today screen (no ML scan yet) |
| M3 | Gallery scan, segmentation, confirm deck |
| M4 | Indian wear taxonomy and rules, composite units |
| M5 | Gap finder, fix-my-outfit |
| M6 | Security hardening, closed test on Play, 5-person user test |
| M7 | Public launch (Android) |

## 13. Open questions

1. App name and domain. (Almari is a working title; check trademark and Play Store availability.)
2. Which segmentation model gives the best accuracy-to-size ratio after fine-tuning on Indian wear?
3. Is a dataset for Indian garment segmentation available, or must it be self-labelled?
4. Monetisation: affiliate links, premium gap analysis, or both?
