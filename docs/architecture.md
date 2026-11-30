# Architecture

System design, tech stack and key decisions for Almari.

Related: [prd](prd.md) · [database](database.md) · [security](security.md) · [app-flow](app-flow.md)

---

## 1. Design principles

1. **On-device first.** Photos, detection, segmentation, tagging, outfit generation and gap analysis run on the phone. The server is optional.
2. **Rules generate, LLM polishes.** Outfits come from a deterministic rule engine. An LLM may rank the shortlist and rewrite the reason text, but it can never invent items.
3. **Works offline.** Every core feature works without a connection.
4. **Confirm, don't assume.** Any ML output that changes the wardrobe passes through the user's confirmation.
5. **Explainable by construction.** Each score is a sum of named rule contributions, so a reason can always be produced from the rules alone.

## 2. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| **Mobile app** | React Native with **Expo** (development builds), **TypeScript** | Native ML modules need a dev build, not Expo Go |
| Navigation | Expo Router | File-based routes, deep-link validation |
| State | Zustand plus TanStack Query | Zustand for UI/session; Query for server calls |
| Local database | **SQLite** via `expo-sqlite` (with encryption, see security.md) and **Drizzle ORM** | Source of truth for the wardrobe |
| Gallery access | `expo-media-library` (plus Android photo picker for limited access) | Newest-first paged reads |
| Image processing | `expo-image-manipulator`, `react-native-skia` (cutout compositing, the lift animation) | Re-encode, resize, strip EXIF |
| On-device ML runtime | **ONNX Runtime Mobile** (`onnxruntime-react-native`) or **TFLite** (`react-native-fast-tflite`) | Choose after benchmarking on target phone; use NNAPI/GPU delegate where stable |
| Person detection | **MediaPipe** pose or **ML Kit** object detection | Fast filter before heavy segmentation |
| Clothing segmentation | **SegFormer-B0/B2 clothes-parsing model**, quantised to INT8 | Verify model licence before shipping |
| Indian wear classifier | Small classification head (MobileNetV3 or EfficientNet-Lite) fine-tuned on a custom labelled set | Refines "upper clothes" into kurta, saree, dupatta, etc. |
| Embeddings (dedupe) | **MobileCLIP** or a small CLIP image encoder, 512-d | Cosine similarity clustering |
| Colour analysis | k-means in CIELAB on the cutout mask, ΔE2000 for comparisons | Pure TypeScript or a small native module |
| Weather | **Open-Meteo** API | No API key required |
| Backend (optional) | **FastAPI** (Python 3.12), Pydantic v2 | Stateless; LLM proxy and sync endpoints |
| Auth, cloud DB, storage | **Supabase** (Auth, Postgres, Storage) | Row-level security on every table |
| LLM | Claude API, called only through the backend | Explanation polish and shortlist ranking |
| Attestation | **Google Play Integrity API** | Verified server-side before sensitive calls |
| Observability | Sentry (scrubbed of PII), structured logs | No image data or item names in logs |
| CI/CD | GitHub Actions, EAS Build and Submit | Lint, type check, tests, dependency scan, build |
| Testing | Jest and React Native Testing Library, Maestro (E2E), pytest | Golden-file tests for the rule engine |

## 3. System overview

```mermaid
flowchart TB
    subgraph Phone["Phone (everything private happens here)"]
        UI[React Native UI]
        GAL[Gallery reader]
        PIPE[Scan pipeline]
        ENG[Outfit engine + gap finder]
        DB[(Encrypted SQLite)]
        UI --> GAL --> PIPE --> DB
        UI --> ENG --> DB
    end
    subgraph Cloud["Cloud (optional)"]
        API[FastAPI]
        SB[(Supabase: Auth, Postgres, Storage)]
        LLM[LLM provider]
        API --> SB
        API --> LLM
    end
    WX[Open-Meteo]
    UI -- "weather lookup (coords rounded)" --> WX
    UI -- "polish request: item descriptors only" --> API
    UI -- "backup / sync: cutouts only" --> API
```

What crosses the network:

| Data | Leaves the phone? |
|---|---|
| Raw gallery photos | **Never** |
| Fix-my-outfit photo | **Never** (parsed on-device) |
| Wardrobe cutouts (transparent WebP) | Only if the user enables backup |
| Item descriptors (category, colour name, pattern, formality) | Only to request LLM polish |
| Coarse location for weather | Rounded to ~1 km, sent to Open-Meteo |

## 4. On-device scan pipeline

```mermaid
flowchart LR
    A[Read asset page] --> B{Hash seen?}
    B -- yes --> A
    B -- no --> C[Downscale 512 px]
    C --> D[Person detector]
    D -- none --> E[Record hash: skipped]
    D -- person --> F[Clothing segmentation]
    F --> G[Per-region cutout + mask]
    G --> H[Indian wear classifier head]
    H --> I[Colour LAB + pattern + formality]
    I --> J[Embedding]
    J --> K[Cluster with existing candidates]
    K --> L[(Candidates table)]
    L --> M[Confirm deck]
```

Stage notes:

1. **Paging:** `getAssetsAsync` pages of 50-100, newest first. A cursor is persisted so the scan resumes after interruption.
2. **Dedupe by hash:** a perceptual hash of each asset is stored so a rescan skips processed photos. Only the hash is stored, never the image.
3. **Person filter:** keeps photos with a visible person, preferring half or full body. Small faces-only crops are dropped.
4. **Segmentation:** standard clothing-parsing classes (upper clothes, pants, skirt, dress, shoes, bag, hat, scarf, belt). Saree, dupatta, lehenga and kurta are not native classes in common clothing-parsing datasets, so the classifier head re-labels region crops. This is the highest-risk component (see Risks).
5. **Tagging:** dominant colours via k-means in LAB on masked pixels; pattern (solid, stripe, check, print, embroidery) from a small classifier; formality from category plus fabric cues.
6. **Clustering:** embeddings compared by cosine similarity plus LAB colour distance. Near neighbours become one candidate with a photo count.
7. **Throttling:** batches pause below 20% battery, when thermal state is high, or when the app goes to the background without a foreground service.

**Performance budget (mid-range Android, 6 GB RAM):**

| Stage | Budget |
|---|---|
| Decode and downscale | ≤ 60 ms |
| Person detection | ≤ 80 ms |
| Segmentation | ≤ 800 ms |
| Tagging and embedding | ≤ 200 ms |
| Total per photo with a person | ≤ ~1.2 s |

At roughly 1.2 s per person photo, 25 usable photos give a first candidate in under 30 s. Models run in a worker so the UI thread stays free.

## 5. Outfit engine

### 5.1 Pipeline

```mermaid
flowchart LR
    I[Inputs: occasion, weather, anchor, history] --> F[Hard filters]
    F --> G[Candidate generation by slot templates]
    G --> S[Scoring: weighted rules]
    S --> D[Diversity + recency penalty]
    D --> T[Top-N shortlist]
    T --> R[Deterministic reason text]
    R --> L{Online?}
    L -- yes --> P[LLM: rank + polish]
    L -- no --> O[Show rule-based result]
    P --> O
```

### 5.2 Hard filters

Formality range for the occasion; temperature and rain suitability (warmth, fabric); season; archived items; the anchor item must be included if set.

### 5.3 Slot templates

| Template | Slots |
|---|---|
| Western | top, bottom or dress, shoes, optional layer, bag, accessory |
| Kurta set | kurta, bottom, optional dupatta, footwear, jewellery |
| Saree | saree, blouse, footwear, jewellery, bag |
| Lehenga | lehenga skirt, choli, dupatta, jewellery, footwear |
| Menswear ethnic | kurta or sherwani, bottom, optional jacket, footwear |

Composite units (see database.md) fill one logical slot but are edited per part.

### 5.4 Scoring

`score = Σ (weight_i × rule_i)`, each rule returning a value in [-1, 1] plus a reason fragment.

| Rule | What it checks |
|---|---|
| Colour harmony | Hue relations in LAB/LCH: analogous, complementary, neutral plus one accent; penalises clashing saturated pairs |
| Colour count | Prefer ≤ 3 distinct non-neutral colours |
| Pattern mixing | At most one bold print; allow solid plus one print; same-scale patterns penalised |
| Statement piece | Exactly one visually dominant item |
| Formality match | Spread of formality across items ≤ 1 level; matches occasion |
| Shoe and bag coordination | Same family or deliberate contrast |
| Metal consistency | Gold or silver jewellery and hardware kept consistent |
| Weather fit | Warmth and fabric versus temperature and rain |
| Indian wear pairing | Dupatta contrast or tonal choice, blouse contrast allowance for sarees, bottom and kurta length balance |
| Freshness | Boost items not worn recently; penalise repeats within 7 days |
| Taste | Per-user weights nudged by thumbs up/down |

Weights and thresholds are **versioned config** (`rules_config`), not hard-coded, so they can be tuned from feedback and reviewed with users. Indian-wear rules in particular should be validated with people who dress that way rather than assumed.

### 5.5 Reason text (deterministic)

The top contributing rules fill templates, for example:
- Neutral top plus bold bottom: *"The white top keeps your printed pants as the focus."*
- Tonal: *"Everything is in one colour family, so it looks put together without effort."*

The LLM only rewrites this text more naturally and can reorder the shortlist. It receives item descriptors and rule outputs, never photos.

### 5.6 LLM contract

- Input: JSON of shortlist (item ids, category, colour name, pattern, formality), occasion, weather, rule reasons.
- Output: JSON `{ranking: [id...], reasons: {id: text}}`, validated against a schema.
- Every returned id must belong to the input shortlist; anything else is discarded.
- Timeout 4 s. On failure or timeout the rule-based result is shown.

## 6. Gap finder

For each **archetype** (category × colour family × formality band, about 300 candidates after filtering to wardrobe-relevant gaps):

1. Add a virtual item with that archetype to the wardrobe.
2. Generate valid outfits (score above threshold) that **include** it.
3. Count outfits not previously possible.
4. Rank by unlock count, with a diversity penalty so three suggestions aren't near-identical.

Optimisations: precompute per-slot compatibility matrices; early exit when an archetype can't beat the third best; run in a background task and cache until the wardrobe changes. Target: under 3 s for 150 items.

## 7. Fix my outfit

1. Photo goes through person detector, segmentation and tagging (same on-device pipeline).
2. Map detected parts to wardrobe slots and score the outfit.
3. If score ≥ threshold, reply "Looks good" with the top reason.
4. Otherwise try replacing one slot (then two) with wardrobe items and pick the largest score gain. Never more than two swaps.

## 8. Backend (optional)

Stateless FastAPI service. No image bytes are accepted except optional cutout uploads for backup.

| Endpoint | Purpose |
|---|---|
| `POST /v1/polish` | Validate shortlist JSON, call LLM, return ranked list and reasons |
| `POST /v1/sync/push`, `GET /v1/sync/pull` | Sync wardrobe rows and cutout references |
| `DELETE /v1/account` | Delete all server data |
| `GET /v1/health` | Liveness |

Every endpoint verifies the Supabase JWT and, for `/polish` and `/sync`, a Play Integrity token. Details in [security.md](security.md).

## 9. Repository layout (planned)

```
almari/
├─ src/
│  ├─ app/                 # Expo Router screens (SDK 58 convention)
│  ├─ components/          # shared UI (EmptyState, SwatchStrip, ...)
│  ├─ features/
│  │  ├─ scan/             # gallery reader, pipeline orchestration
│  │  ├─ confirm/          # confirm deck
│  │  ├─ wardrobe/
│  │  ├─ today/
│  │  ├─ fix-outfit/
│  │  └─ gaps/
│  ├─ engine/              # rules, scoring, templates, reasons, gap finder
│  ├─ ml/                  # model loading, runners, pre/post-processing
│  ├─ db/                  # Drizzle schema, migrations, repositories
│  ├─ theme/               # tokens (see frontend.md)
│  └─ lib/                 # api client, validators, logging
├─ assets/models/          # small bundled models; larger ones downloaded
├─ backend/
│  ├─ app/                 # FastAPI routers, schemas, services
│  └─ tests/
├─ docs/                   # these documents
└─ .github/workflows/
```

## 10. Model management

- Small models (person detector) bundled; larger models downloaded on first run over Wi-Fi with a checksum.
- Each model has a manifest: name, version, licence, input size, SHA-256.
- Runtime selection: try NNAPI/GPU delegate, fall back to CPU if inference fails or output differs beyond tolerance.
- Evaluate every model on a fixed 100-photo benchmark (including Indian wear, mirror selfies, group photos) before adoption.

## 11. Deployment

| Component | Where |
|---|---|
| App | Google Play via EAS Build and Submit; iOS later |
| Backend | Container on any managed platform (Cloud Run, Fly.io or similar) with autoscale to zero |
| Database, auth, storage | Supabase |
| Secrets | Platform secret manager; never in the repository or the app bundle |

## 12. Key decisions

| # | Decision | Alternatives | Why |
|---|---|---|---|
| ADR-1 | Native app (Expo) | PWA | Browsers can't scan a gallery |
| ADR-2 | On-device ML | Cloud vision API | Privacy promise, cost, offline |
| ADR-3 | Rule engine plus LLM polish | LLM generates outfits | Explainable, free to run, no invented items |
| ADR-4 | SQLite as source of truth, Supabase as optional backup | Cloud-first | Privacy and offline |
| ADR-5 | Confirm deck | Silent auto-add | Accuracy and trust |
| ADR-6 | LLM only via backend | Key in app | Key safety, rate limiting, validation |

## 13. Technical risks

| Risk | Mitigation |
|---|---|
| Indian garment segmentation accuracy | Build a labelled dataset early (target 1,500-3,000 crops), fine-tune the classifier head, keep confirm deck and manual add |
| Runtime fragmentation on Android | Benchmark on 3+ devices; CPU fallback; adaptive input size |
| Model size inflating the app | Quantise to INT8, download on first run |
| Expo module compatibility with ML runtimes | Prototype the runtime in week 1 before building features on it |
| Background execution limits | Foreground service with a notification for long scans; resumable cursor |
