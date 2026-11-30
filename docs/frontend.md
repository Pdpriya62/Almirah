# Frontend and UI design guidelines

The visual identity, tokens, components and writing rules for Almari. Built from the design plan below, then checked against the brief for generic choices.

Related: [prd](prd.md) · [app-flow](app-flow.md) · [architecture](architecture.md)

---

## 1. Subject, audience, job

- **Subject:** a wardrobe and styling tool for Indian users, built from their own photos.
- **Audience:** people with little styling confidence, aged 18-30, often on mid-range Android phones, often switching between English and Hindi or Kannada.
- **Primary job of the UI:** make a decision feel easy and explain it. It must never feel like fashion-magazine homework.

## 2. Design concept: "plain cloth"

> The interface is undyed cloth. The user's clothes provide the colour.

Garments are the most colourful thing on every screen, so the UI around them stays quiet: cool chalk surfaces, one deep indigo for text and brand, and a small set of dye-inspired accents used only for meaning. The aesthetic references textile craft (indigo dye, swatch cards, thread) without using patterns, paisley or any costume-like decoration.

**The one memorable thing:** the **swatch strip**. Every outfit carries a row of small square colour chips pulled from its garments, like a tailor's sample card. It shows why the outfit works (matching, contrasting, or neutral) and teaches colour sense without a lecture. The second spend of boldness is the **scan "lift"** (cutouts rising out of photos onto a rail). Everything else stays disciplined.

### Design principles

1. **Clothes are the colour.** UI chrome never competes with garments. No decorative gradients behind items.
2. **Show the reason.** Every suggestion is paired with why in one sentence and a swatch strip.
3. **No frames around clothes.** Cutouts sit directly on the surface; they are objects, not cards.
4. **Hierarchy through size and radius, not repetition.** Different roles get different shapes (see Shape).
5. **Quiet by default.** Motion only where it shows what changed.

## 3. Colour tokens

Base palette (named after dyes and materials, chosen to stay out of the way of garment colours):

| Token | Name | Hex (light) | Hex (dark) | Role |
|---|---|---|---|---|
| `--surface` | Chalk | `#F3F4F7` | `#10153A` | App background |
| `--surface-raised` | Muslin | `#FFFFFF` | `#1A2050` | Sheets, inputs |
| `--ink` | Neel | `#1E2761` | `#E8EAF6` | Text, icons, brand |
| `--ink-muted` | Slate | `#5B6178` | `#A3A9C7` | Secondary text |
| `--action` | Haldi | `#F2B705` | `#F2B705` | Primary action fill (with Neel text) |
| `--positive` | Neem | `#2E7D5B` | `#52B788` | Added, confirmed |
| `--negative` | Madder | `#B8324A` | `#E5718A` | Errors, discard |
| `--line` | Thread | `#D9DCE6` | `#2B3263` | Dividers, only where they separate content |

Rules:
- Text on Chalk uses Neel (contrast about 12:1). Haldi buttons use Neel text, never white.
- Never use colour alone to carry meaning: always pair with a label or icon. This matters more here than elsewhere, because the product is about colour and some users are colour-blind.
- Garment colours are shown as swatches with **names** ("Rust", "Bottle green"), also used in screen-reader labels.
- Dark theme uses deep indigo (not near-black) so cutouts with dark garments remain visible.

## 4. Typography

| Role | Family | Why |
|---|---|---|
| Display and headings | **Bricolage Grotesque** (variable, uses weight and width axes) | Slightly quirky grotesque with character; reads friendly, not formal |
| Body and UI | **Mukta** | Supports Latin and Devanagari in one family, so Hindi and English align |
| Kannada, Tamil, Telugu fallback | **Noto Sans** script variants | Coverage for regional-language UI later |

Type scale (ratio 1.25, base 16 sp):

| Step | Size / line height | Use |
|---|---|---|
| Display | 39 / 44 | Welcome headline only |
| H1 | 31 / 36 | Screen titles |
| H2 | 25 / 30 | Section heads, outfit title |
| H3 | 20 / 26 | Card titles |
| Body | 16 / 24 | Default text, reason lines |
| Small | 14 / 20 | Captions, metadata |
| Micro | 12 / 16 | Swatch names, counts (never below 12) |

- Reason lines are set in **Body at Neel**, not in a decorative style. They are the most important text on the screen.
- Line length stays under 60 characters on tablets.
- Sentence case everywhere. No all-caps labels, no tracked-out eyebrows.
- Headings use weight 700 at moderate width; avoid highlighting a single word in a headline.

## 5. Layout, spacing, shape

- **Grid:** 4 dp base unit. Screen margins 20 dp. Spacing scale: 4, 8, 12, 16, 24, 32, 48.
- **Alignment:** left-aligned text throughout (works across Latin and Devanagari). Centre alignment only for empty states and the scan counter.
- **Touch targets:** at least 48 × 48 dp.
- **Safe areas:** respect system bars and gesture insets on every screen.

Shape carries meaning; the radius is not a single value:

| Element | Radius | Reason |
|---|---|---|
| Swatch chip | 4 dp | Reads as a paper colour sample |
| Garment cutout | none (no container) | The garment is the object |
| Buttons | pill (fully rounded) | Obvious tappable shape |
| Inputs, chips | 12 dp | Compact, form-like |
| Bottom sheets | 28 dp top corners | Distinct layer |
| Outfit hero | 20 dp | Largest surface, softest corner |

Elevation: flat by default. Only sheets and the floating Add button have shadow, and each uses a different, small shadow tuned to its surface. No identical shadow repeated on every element.

## 6. Layout concepts (wireframes)

### Today

```
┌───────────────────────────────┐
│ Today                    ☁ 32°│
│ College · Office · Casual ·…  │  occasion chips (scroll)
│                               │
│   ┌─────────────────────┐     │
│   │  [top]   [bottom]   │     │  hero outfit: cutouts, no frames
│   │  [shoes] [bag]      │     │
│   └─────────────────────┘     │
│   ■ ■ ■ ■                     │  swatch strip
│   Neutral top lets the printed│
│   pants carry the look.       │  reason line
│   [ Wear this ]  Swap · Not me│
│                               │
│   Other options               │
│   [mini] [mini]               │  smaller, same system
│                          (📷) │
├───────────────────────────────┤
│ Today  Wardrobe  Buy next  Me │
└───────────────────────────────┘
```

### Scan (the lift)

```
┌───────────────────────────────┐
│  Finding your clothes         │
│                               │
│   photo drifts past (dimmed)  │
│        ↑ cutout lifts out     │
│                               │
│  ─────────────────────────    │
│  [■][■][■][■][■] →            │  rail of found items
│  12 items in 140 photos       │
│  [ Pause ]   [ Review items ] │
└───────────────────────────────┘
```

### Confirm deck

```
┌───────────────────────────────┐
│ 7 left                  Done  │
│                               │
│        [  cutout  ]           │
│        Navy cotton kurta      │
│        ■ Navy                 │
│        Seen in 14 photos      │
│                               │
│  Skip        Same as…     Add │
└───────────────────────────────┘
```

### Buy next

```
┌───────────────────────────────┐
│ Buy next                      │
│ Plain beige straight trousers │  H2
│ Unlocks 11 new outfits        │
│ [mini][mini][mini]  Show all  │
│ ────────────────────────      │
│ White cotton shirt            │  second suggestion, smaller
│ Unlocks 7 new outfits         │
└───────────────────────────────┘
```

## 7. Components

| Component | Notes |
|---|---|
| **SwatchStrip** | 4-6 chips, 20 dp square, 4 dp radius, names exposed to screen readers. Optional tap shows a label like "Neutral + accent". |
| **ReasonLine** | One sentence, Body size, max two lines. Always sits directly under the swatch strip. |
| **ItemCutout** | Transparent PNG/WebP, soft contact shadow only when overlapping another item. |
| **OutfitHero** | Larger first outfit; alternates use a smaller layout (not identical cards). |
| **ConfirmCard** | Single card at a time, gestures plus explicit buttons for accessibility. |
| **OccasionChip** | Single-select, 12 dp radius, filled with Neel when active. |
| **GapCard** | Archetype name, unlock count in H2, preview strip of unlocked outfits. |
| **SetTile** | Stacked cutouts with a parts indicator for saree and kurta sets. |
| **PrivacyBadge** | Small "On this phone" marker next to anything that touches photos. |
| **EmptyState** | One sentence and one action. No illustrations that duplicate the sentence. |

## 8. Voice and copy

- Plain verbs, sentence case, no filler, no cleverness at the expense of clarity.
- Name things the way users do: "wardrobe", "outfit", "Buy next", never "inventory" or "recommendation engine".
- A button says what will happen: **Add**, **Skip**, **Wear this**, **Save changes**. Toasts repeat it: "Added", "Logged for today".
- Failure: say what happened and what to do. No apologies. Example: *Couldn't read this photo. Try one where your full outfit is visible.*
- Empty: invite action. Example: *Nothing here yet. Scan your gallery to find your clothes.*
- Reasons are written for beginners: *The white top keeps your printed pants as the focus.* Not *Tonal contrast with a statement bottom.*
- Hindi and Kannada versions are written, not machine-translated, and checked by a native speaker.

## 9. Motion

- **Allowed unprompted:** the scan lift only. One orchestrated sequence.
- **Allowed on user action:** card swipe, sheet open, item added to rail, outfit swap (items crossfade).
- **Not used:** entrance slide-ups on every section, hover-style transitions, looping animations.
- **Durations:** 150-250 ms for UI responses; 400-600 ms for the lift.
- Respect the system "reduce motion" setting: replace the lift with a quick crossfade and a counter.

## 10. Accessibility

- Contrast meets WCAG 2.1 AA (4.5:1 body, 3:1 large text and icons).
- Visible focus indicator for keyboard and switch users: 2 dp Neel outline with Haldi offset.
- Screen reader labels describe garments in words: "Navy cotton kurta, seen in 14 photos". Swatches are read as colour names.
- Swipe gestures always have button equivalents.
- Text scales to 200% without clipping; layouts reflow rather than truncate reasons.
- No information conveyed only by colour or only by gesture.

## 11. Implementation notes (React Native / Expo)

- Tokens live in a single `theme.ts` and are exposed through a typed theme provider. No hex values in components.
- Fonts via `expo-font`; subset Bricolage Grotesque and Mukta to Latin plus Devanagari to keep size small.
- Gestures with `react-native-gesture-handler` and animations with `react-native-reanimated` (worklets for the confirm deck and the lift).
- Images: store cutouts as WebP with alpha, 768 px longest side; thumbnails at 256 px.
- Lists use `FlashList` for the wardrobe grid.
- Icons: a single outline icon set at 24 dp, 1.5 dp stroke.

## 12. Design review: changes made to avoid generic defaults

The first draft was checked against common AI-generated design patterns and revised:

| First instinct | Why it was generic | Change |
|---|---|---|
| Cream background with a warm serif and terracotta accent | Very common default for lifestyle and craft products | Cool chalk surface, indigo ink, grotesque plus Mukta |
| Every outfit in identical rounded cards with the same shadow | The "SaaS card kit" | Garments float unframed; hero and alternates differ in size; shape varies by role |
| Uppercase tracked section labels | Template chrome | Sentence-case headings only |
| Numbered 01/02/03 steps on onboarding | Content isn't really a sequence beyond three screens | Removed; onboarding is one idea per screen |
| Gradient washes behind hero | Decoration unrelated to the subject | Flat chalk surface so garment colours dominate |
| Decorative Indian patterns (paisley, mandala) | Costume-like and reductive | Reference to craft only through colour names, swatches and the indigo ink |
