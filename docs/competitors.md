# Competitors

What existing wardrobe apps do, what Almari borrows, and what only Almari does.

Related: [prd](prd.md) · [todo](todo.md)

> Researched 30 Nov 2026 from each product's own website (Stylebook, Whering) and press coverage (Google Photos Wardrobe, Apr-Sep 2026). Whering's `.co.uk` site says it has moved to `whering.co`, which was not checked. Re-check before quoting any of this publicly.

---

## 1. Summary

| | Stylebook | Whering | Google Photos Wardrobe | Almari |
|---|---|---|---|---|
| Platform | iOS only | iOS, Android, web, Chrome extension | Android 10+, iOS rolling out | Android first |
| Price | $4.99 one-time | Free | Paid Google One / AI Pro or Ultra, plus select users | Undecided |
| Markets | Global (no Indian languages) | Global, UK focus | India, US, Brazil | India |
| Adding items | Camera or library, AI background removal, bulk import, web clipper | Photo with background removal, 100M-product database, shop-link import | Automatic scan of your photos (face groups, last 4 years) | On-device gallery scan with confirm deck; manual and bulk add |
| Speed of first items | Manual | Manual | A few hours | First item ≤ 30 s (target) |
| Outfits | Manual canvas, random "Outfit Shuffle" | Daily suggestions, not explained | Manual combining, up to 6 items | Rule engine, reason line and swatch strip on every outfit |
| Occasion / weather | No | Not described | No | Yes |
| Check what I'm wearing | No | No | No | Fix my outfit |
| What to buy | Wishlist, clipper | Wishlist, moodboards | No | Gap finder with unlock counts |
| Calendar and stats | Plan and log, cost per wear | Planner, cost per wear, % worn | Sort by last worn | Wear log, 60-day nudge; stats in v1.5 |
| Packing | Yes | Yes | No | v1.5 |
| Try-on | No | No | AI try-on (unreliable in reviews) | Non-goal |
| Social | Share out | Friends, follow, 10M users claimed | Share | Non-goal |
| Indian wear | None | None | None mentioned | Core (D3) |
| Privacy | Device plus iCloud | Cloud plus third-party AI processors and analytics SDKs | Not stated for this feature; library is cloud-backed | Photos never leave the phone |

## 2. Stylebook

- Long-running indie iOS app (since 2009). One-time purchase.
- Strong manual tools: free-form outfit canvas, calendar, style stats, cost per wear, packing lists, shopping clipper, "Wardrobe Basics" catalogue.
- Suggestions are a random shuffle with no explanation.
- No Android, no Indian wear, no Indian languages.

## 3. Whering

- Free app on iOS, Android and web. Large user base and social features.
- Fast adding through a product database and shop links, not only photos.
- Daily AI suggestions that "get better with every tap", but no explanation of why.
- Sends photos to third-party AI services (remove.bg, Pixyle) per its privacy policy.
- No gap analysis, no Indian wear.

## 4. Google Photos Wardrobe

- Announced 29 Apr 2026; rolled out in India, US and Brazil.
- Scans the user's own photos (via Face Groups, "this is me") and sorts garments into categories. Reviewers rate detection highly.
- Outfit building is manual; "Try it on" generates an AI image, often failing in reviews.
- No reasons, no occasion or weather logic, no buying advice, no Indian-wear handling mentioned, no confirm step (delete only), duplicates need cleanup.
- Gated by subscription or photo count (reportedly 1,000+ photos of yourself for non-subscribers).
- **Biggest threat:** free gallery scan built into Android in our target market. It removes gallery scan as our headline.

## 5. What we borrow

| Idea | From | Where in Almari |
|---|---|---|
| Bulk import with background removal | Stylebook | M1 manual add (F4) |
| Starter catalogue of basics | Stylebook | M1 (F16); gap-finder previews |
| Surprise me / shuffle, with a reason | Stylebook, Whering | M2 Today (F17) |
| "This is me" face filter | Google Photos | M3 scan (F15), on-device only |
| Add from shop link or product search | Whering | v1.5 |
| Plan outfits on a calendar, linked to festivals | Stylebook, Whering | v1.5 |
| Cost per wear, % of wardrobe worn | Stylebook, Whering | v1.5 |
| Packing lists built from outfits | Stylebook, Whering | v1.5 |

## 6. What only Almari does

1. **Reasons on every outfit** (D2). Nobody else explains why an outfit works.
2. **Fix my outfit** (D2). Nobody else checks what you're wearing now.
3. **Indian wear** (D3). Saree and kurta sets, dupattas, festivals, Indian languages.
4. **Gap finder** (D4). Wishlists record what you want; we say what to buy and why.
5. **Private scan.** On-device, no cloud backup, no subscription, no photo-count gate, first item in seconds.

## 7. Positioning

Lead with D2 and D3: *outfits from your own clothes, with the reason each one works, including your sarees and kurtas.* Present the gallery scan as the fast, private way to get started, not as the product.
