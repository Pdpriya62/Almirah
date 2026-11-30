# App flow

How a person moves through Almari, screen by screen. Diagrams use Mermaid, which GitHub renders automatically.

Related: [prd](prd.md) · [frontend](frontend.md) · [architecture](architecture.md)

---

## 1. Navigation map

Bottom tabs (4): **Today · Wardrobe · Buy next · Me**.
A camera button on Today opens **Fix my outfit**. Onboarding runs once, before the tabs appear.

```mermaid
flowchart TD
    A[Launch] --> B{First run?}
    B -- yes --> C[Welcome]
    B -- no --> T[Today]
    C --> D[Permission primer]
    D -- Allow --> E[Scan: the lift]
    D -- Selected photos only --> E
    D -- Not now --> M[Manual add]
    E --> F[Confirm deck]
    M --> F
    F --> G{At least 8 items?}
    G -- yes --> T
    G -- no --> H[Add more: scan older photos or take photos]
    H --> F
    T --> W[Wardrobe]
    T --> BN[Buy next]
    T --> ME[Me]
    T --> FX[Fix my outfit]
```

---

## 2. Screens

### S1. Welcome
- **Purpose:** one idea, one action.
- **Content:** headline "Your wardrobe, built from photos you already have." One primary button: **Find my clothes**. Secondary text link: **Add clothes manually**.
- **Rules:** no sign-up wall. Account is optional and appears later in Me.

### S2. Permission primer
- **Purpose:** earn trust before the OS dialog appears.
- **Content:** three short facts: *Photos are read on this phone. Nothing is uploaded. You confirm every item.* Button **Allow photo access**.
- **After tapping:** system permission dialog.
- **Outcomes:**

| Result | Next |
|---|---|
| Full access | Scan whole library, newest first |
| Selected photos only (Android 14+ / iOS limited) | Scan the selection; offer "Choose more photos" |
| Denied | Manual add; show a one-line way to enable access later |

### S3. Scan ("the lift")
- **Purpose:** show progress as discovery, not as a spinner.
- **Behaviour:** photos flow past in the background. When a garment is found, its cutout lifts out of the photo and lands on a rail at the bottom. Counter reads "12 items found in 140 photos".
- **Controls:** Pause, Stop and review. The scan continues in the background while the user starts confirming.
- **Failure states:**

| Situation | Message |
|---|---|
| No people found in first 100 photos | "We couldn't find full-outfit photos yet. Try scanning older photos, or take a photo of an item." |
| Battery under 20% | "Scan paused to save battery. Plug in to continue." |
| Storage low | "Not enough space for this scan. Free up some space and try again." |

### S4. Confirm deck
- **Purpose:** the safety net that makes imperfect AI acceptable.
- **Card:** cutout on a neutral surface, predicted name ("Navy cotton kurta"), colour swatch with name, "seen in 14 photos".
- **Gestures and buttons:**

| Action | Result |
|---|---|
| Swipe right / **Add** | Item enters wardrobe |
| Swipe left / **Skip** | Discarded, hash remembered so it won't reappear |
| Tap card | Edit sheet: category, colour, pattern, formality |
| **Same as…** | Opens picker to merge with an existing item |
| Long-press | Set as set-part (e.g. blouse of a saree set) |

- **Progress:** "7 left". After the last card, a summary: "Added 31 items. Missing: shoes. Add them?"

### S5. Today
- **Purpose:** one-tap answer to "what do I wear?"
- **Top:** occasion chips (College, Office, Casual, Party, Puja, Wedding guest, Festive, Travel). Weather line pulled automatically and editable ("32°, warm afternoon").
- **Body:** a primary outfit large, two alternatives below as a smaller strip. Each outfit shows items, a **swatch strip** and a **reason line**.
- **Actions per outfit:** **Wear this** (logs it), **Swap an item**, **Not for me** (thumbs down with reason chips: too formal, not my colours, not comfortable).
- **Entry points:** "Build around…" opens the wardrobe picker for anchor mode. Camera button opens Fix my outfit.
- **Empty state:** "Nothing here yet. Scan your gallery to find your clothes." with a primary button.

### S6. Outfit detail
- Items in a vertical arrangement, each tappable to item detail.
- Reason section: the rule-based reason, plus "Why it works" tips (e.g. *One statement piece keeps the look calm*).
- Buttons: **Wear this**, **Save**, **Swap an item**.

### S7. Fix my outfit
```mermaid
flowchart LR
    A[Camera or photo] --> B[On-device parse]
    B --> C{Outfit recognised?}
    C -- no --> D[Retake tips]
    C -- yes --> E[Score outfit]
    E --> F{Score good?}
    F -- yes --> G["Looks good + why"]
    F -- no --> H["One or two swaps from your wardrobe"]
    H --> I[Show before / after]
    I --> J[Wear this]
```
- **Rule:** never more than two changes. If nothing in the wardrobe improves it, say so.
- **Privacy note on screen:** "This photo stays on your phone."

### S8. Wardrobe
- Grid of cutouts on a neutral surface; no card frames around items.
- Filters: category, colour, occasion, season, "unworn for 60+ days".
- Tapping an item opens S9. A floating **Add** button opens camera or gallery picker.
- Sets (saree + blouse, kurta + dupatta) show as one stacked tile with a small parts indicator.

### S9. Item detail
- Large cutout, name, colour name and swatch, pattern, formality, season.
- "Worn 4 times, last 12 days ago."
- Actions: **Build outfit around this**, **Edit**, **Archive**, **Delete**.

### S10. Buy next (gap finder)
- Up to three cards: archetype name ("Plain beige straight trousers"), **"Unlocks 11 new outfits"**, and a preview strip of 3 of those outfits.
- Actions: **Show all 11**, **Not interested** (hides that archetype), **I already own this** (prompts to add it).
- Locked state below 12 items: "Add 12 items to see what to buy next. You have 7."

### S11. Me
- Taste summary in words (e.g. "You lean towards muted colours and simple prints"), derived from feedback.
- Privacy centre: what's stored, storage used, **Delete all data**.
- Settings: language, weather source, scan schedule, app lock.
- Account (optional): sign in to back up cutouts.

---

## 3. Core journeys

### Journey A: first session (target: under 3 minutes)
1. Welcome, Allow photo access.
2. Scan starts; first cutout lifts out within about 30 s.
3. User confirms cards while the scan continues.
4. After 8+ items, Today unlocks with the first outfit and its reason.
5. **Success moment:** the user sees an outfit made from their own clothes without having photographed anything.

### Journey B: morning decision
1. Open app, Today shows the last-used occasion and live weather.
2. Tap an occasion chip if needed.
3. Read the reason line, tap **Wear this**.
Target: under 10 seconds.

### Journey C: "Will this work?"
1. Camera button, take a photo of the outfit.
2. Receive confirmation or one swap with before/after.

### Journey D: "What should I buy?"
1. Buy next tab, see top suggestion and the outfits it unlocks.
2. Mark "Not interested" or "I own this".

---

## 4. Edge cases and states

| Case | Behaviour |
|---|---|
| User rejects the same cutout repeatedly | Remember asset hash plus embedding; don't show again |
| Same garment in different lighting | Embedding clustering plus colour distance in LAB; confirm card shows both photos |
| Item is a set part (blouse, dupatta) | Offered as part of a unit; outfits treat the unit as one slot |
| Low-confidence detection | Appears in a "Check these" group at the end of the deck |
| No weather connection | Use last known weather; if none, ask "Warm or cool today?" |
| Offline | All outfit generation works; LLM polish skipped silently |
| Wardrobe has no shoes or bottoms | Outfit engine builds partial looks and prompts to add the missing slot |
| Photo permission revoked later | App keeps existing wardrobe; scan entry shows how to re-enable |
| App killed during scan | Resume from saved cursor on next open |
| Account deleted | Local and cloud data wiped; confirmation screen lists what was removed |

## 5. Copy rules for flows

- Use the same verb for an action everywhere: **Add**, **Skip**, **Wear this**, **Save**.
- Toasts repeat the action: "Added", "Logged for today", "Saved".
- Errors say what happened and what to do next. No apologies, no vague wording.
- Details in [frontend.md](frontend.md#8-voice-and-copy).
