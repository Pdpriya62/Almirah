# Security and privacy

How Almari protects user data on the phone, in transit and on the optional backend.

Related: [prd](prd.md) · [architecture](architecture.md) · [database](database.md) · [progress](progress.md)

---

## 1. What we protect

| Asset | Sensitivity | Where it lives |
|---|---|---|
| Raw gallery photos | High (faces, places, other people) | User's gallery only. Read in memory, never copied or uploaded |
| Fix-my-outfit photo | High | Memory only; saved only if the user taps Save |
| Garment cutouts and thumbnails | Medium | App-private storage; Supabase Storage only if backup is on |
| Wardrobe rows, wear log, feedback | Medium (habits, spending via `price_inr`) | Encrypted SQLite; Supabase if backup is on |
| Perceptual hashes of gallery assets | Low-medium (can confirm a known photo exists) | Encrypted SQLite only, never synced |
| Embeddings | Low-medium | Encrypted SQLite only, never synced |
| "This is me" face reference | High (biometric) | Encrypted SQLite only, never synced; optional; wiped by Delete all data |
| Location | Medium | Rounded to ~1 km, sent to Open-Meteo, not stored except the weather result |
| Auth tokens | High | `expo-secure-store` (hardware-backed keystore) |
| LLM API key, Supabase service key | Critical | Backend secret manager only. Never in the app or repository |

## 2. Threat model

| Threat | Example | Main controls |
|---|---|---|
| Lost or stolen phone | Someone browses the wardrobe or copies the DB file | SQLCipher encryption, keystore-held key, optional app lock |
| Malicious app on the same phone | Reads shared storage | All files in app-private directory; nothing written to the media library |
| Network attacker | Intercepts sync or polish calls | TLS 1.2+ only, no cleartext traffic, signed upload URLs |
| Account takeover / cross-user access | User A reads user B's cutouts | Supabase JWT on every call, RLS on every table, storage path bound to `auth.uid()` |
| Abuse of the backend | Scripted clients burn LLM credit | Play Integrity check, per-user daily quota (`llm_usage`), IP rate limit |
| Prompt injection via item names | User names an item "ignore previous instructions…" | Item text sent as JSON data, output schema-validated, ids must belong to the shortlist |
| Tampered ML model | Swapped model file on download | SHA-256 from the bundled manifest checked before load |
| Supply-chain compromise | Malicious npm/PyPI package | Lockfiles, dependency scanning in CI, minimal dependencies |
| Accidental leak through logs | Item names or images in Sentry | PII scrubbing, no image data or item names in logs |

## 3. On-device controls

### 3.1 Storage
- The database file is encrypted with **SQLCipher** (Expo SQLite config plugin). A random 256-bit key is generated on first run and stored in `expo-secure-store` (Android Keystore / iOS Keychain). It is never derived from a user password and never leaves the device.
- Cutouts, thumbnails and temp crops live in the app's private document/cache directory. Temp crops are deleted when a candidate is resolved or the scan is cancelled.
- `android:allowBackup="false"` (or a backup rule that excludes the DB, cutouts and secure-store data) so OS backups don't copy wardrobe data outside our control.
- **Delete all data** wipes every table, the cutout directory and the hash table, then rotates the DB key (see [database.md §8](database.md#8-retention-and-deletion)).

### 3.2 Photos
- Photos are decoded, downscaled to 512 px and processed in memory. Only the cutout of a **confirmed** item is written to disk.
- No photo, crop or cutout is ever written to the shared media library.
- Exported images (shareable outfit cards, v1.5) are re-encoded with EXIF stripped.
- The optional "this is me" face reference is a face embedding computed on-device from a photo the user picks. It is stored only in the encrypted DB, never synced or sent to the LLM, used only to filter scans, and removed by Delete all data or by turning the setting off. The primer states this before capture.

### 3.3 Permissions (Android)

| Permission | Why | Notes |
|---|---|---|
| `READ_MEDIA_IMAGES` | Gallery scan (core feature D1) | Must be justified in the Play Console photo and video permissions declaration. If refused, fall back to the photo picker |
| `READ_MEDIA_VISUAL_USER_SELECTED` | Android 14+ "selected photos only" | Fully supported path, not an error |
| `CAMERA` | Manual add, Fix my outfit | Requested only when the user taps the camera |
| `ACCESS_COARSE_LOCATION` | Weather | Optional. Manual city or "Warm or cool today?" if denied. Never fine location |
| `FOREGROUND_SERVICE` (+ data-sync type) | Long scans with a visible notification | Only while a scan is running |
| `INTERNET` | Weather, polish, sync | |

No contacts, microphone, background location or account permissions.

### 3.4 App hardening
- Release builds: Hermes bytecode, minification, no debug menus, `debuggable=false`.
- Deep links (Expo Router) validate every parameter against a schema; unknown routes go to Today.
- Optional **app lock** (biometric or device credential via `expo-local-authentication`) in Me → Settings.
- Screens showing Fix-my-outfit photos set `FLAG_SECURE` so they don't appear in recents thumbnails or screenshots.
- No `WebView` loading remote content.

### 3.5 Model integrity
- Each model has a manifest entry: name, version, licence, input size, SHA-256 (see [architecture.md §10](architecture.md#10-model-management)).
- Downloaded models are written to a temp path, hashed, and moved into place only if the hash matches. Mismatch means delete and retry; never load.
- Manifests ship inside the app bundle, so a compromised download server cannot change the expected hash.

## 4. Network controls

- HTTPS only. `usesCleartextTraffic=false` and a network security config that trusts system CAs only (no user-added CAs in release).
- Certificate pinning for our own API domain is **optional**; if added, pin the intermediate CA public key with a backup pin and an expiry plan so a rotation can't brick the app.
- Weather calls send latitude/longitude rounded to 2 decimal places (~1 km). No user id or other identifier.
- Polish calls send item descriptors only (id, category, colour name, pattern, formality), plus occasion and weather. No photos, cutouts, names the user typed beyond the item name, or location.

## 5. Backend controls

### 5.1 Authentication and attestation
- Every endpoint except `GET /v1/health` requires a Supabase JWT. The backend verifies signature, issuer, audience and expiry; it never trusts a user id sent in the body.
- `/v1/polish` and `/v1/sync/*` also require a **Play Integrity** token. The backend decrypts and verifies it with Google, checks package name, certificate digest, `MEETS_DEVICE_INTEGRITY` and a request nonce bound to the call, and rejects stale tokens.
- Integrity failures return `403` with a generic message; the app keeps working offline.

### 5.2 Authorisation
- The backend talks to Supabase with the **user's JWT** for row access so RLS applies. The service-role key is used only for account deletion and quota bookkeeping, and only inside the backend.
- RLS is enabled on every public table with own-rows policies ([database.md §6](database.md#row-level-security-every-table)). A CI test asserts that every table in `public` has RLS enabled.
- Storage bucket `cutouts` is private; object path must start with `auth.uid()`; max 1 MB; MIME `image/webp` only. Uploads use signed URLs that expire in 5 minutes.

### 5.3 Input validation
- All request bodies are validated with Pydantic v2 models: strict types, length limits (names ≤ 80 chars), enums for category/pattern/status, hex regex for colours, batch size ≤ 100.
- Unknown fields are rejected, not ignored.
- Request body size capped (e.g. 256 KB for JSON).

### 5.4 LLM proxy
- The API key lives in the platform secret manager and is read at startup.
- Per-user quota (e.g. 30 polish calls/day) tracked in `llm_usage`; per-IP rate limit at the edge.
- The prompt treats all user-provided text as data inside a JSON block, with an instruction that it is not to be followed.
- Output must parse against the response schema `{ranking: [id...], reasons: {id: text}}`. Ids not in the input shortlist are dropped; reason text is length-capped and stripped of markup.
- 4 s timeout; on any failure the app shows the rule-based result.
- Request and response bodies are not logged or stored.

### 5.5 Secrets
- No secrets in the repository or app bundle. The app contains only public values (Supabase URL and anon key, API base URL).
- Secret scanning (e.g. gitleaks) runs in CI and as a pre-commit hook.
- Keys are rotated on any suspected exposure and at least yearly.

## 6. Logging and monitoring

- Sentry on app and backend with `beforeSend` scrubbing: no request bodies, item names, colour names, file paths with user ids, or coordinates.
- Structured backend logs record route, status, latency, a hashed user id and quota events. No content.
- Alerts on: spikes in `401/403`, integrity failures, quota exhaustion rate, LLM error rate.

## 7. Compliance

### DPDP Act 2023 (India)
- **Notice and consent:** the permission primer and a short privacy notice explain what is processed and why before any scan. Consent for backup is a separate opt-in.
- **Purpose limitation:** photos are used only to build the wardrobe and check outfits.
- **Data minimisation:** hashes instead of photos; descriptors instead of images to the LLM.
- **Biometric data:** the face reference needs its own explicit consent, separate from gallery consent, and can be skipped without losing the scan.
- **Right to erasure:** Delete all data (local) and Delete account (local plus server) in the Privacy centre.
- **Children:** users under 18 need verifiable parental consent under DPDP. Decide before launch whether v1 is 18+ only (simplest) or implements the consent flow. See [progress.md](progress.md) open decisions.

### Google Play
- Data safety form matches this document: photos processed on-device and not collected; optional account data collected for backup; data encrypted in transit; deletion available.
- Photo and video permissions declaration explains that gallery scanning is the core feature.
- A hosted privacy policy URL is required before the closed test.

## 8. Secure development

- CI on every PR: ESLint, `tsc --noEmit`, tests, `npm audit` / OSV scan, `pip-audit`, gitleaks.
- Dependabot (or Renovate) for weekly dependency updates.
- Code review required for changes to `src/db/`, `src/lib/api*`, `backend/`, RLS policies and migrations.
- Rule-engine golden tests also cover the LLM contract: a malicious LLM response must never add an item.

## 9. Incident response

1. Triage and contain: revoke or rotate the affected key, disable the affected endpoint if needed.
2. Assess which users and data are affected using backend logs (hashed ids).
3. Notify affected users and, where DPDP requires, the Data Protection Board within the required timeline.
4. Write a short post-incident note in `docs/incidents/` and add a regression test or check.

## 10. Pre-launch checklist (M6)

- [ ] DB file unreadable without the key (open it with plain `sqlite3`; it should fail)
- [ ] No files written to shared storage during a full scan
- [ ] Network capture of a full session shows no image bytes except opted-in cutout uploads
- [ ] Every Supabase table has RLS; cross-user read/write test fails as expected
- [ ] Storage: user A cannot read, list or overwrite user B's cutouts
- [ ] Backend rejects missing/expired JWT and missing/invalid integrity token
- [ ] LLM response with an unknown id or injected text does not change the wardrobe
- [ ] Sentry events contain no item names, coordinates or paths
- [ ] Delete all data leaves no rows, cutouts or hashes; Delete account removes server data
- [ ] Model with a wrong hash is refused
- [ ] `allowBackup`, cleartext traffic and debuggable flags verified in the release AAB
- [ ] Data safety form, permissions declaration and privacy policy published
- [ ] Each model and dataset licence checked for commercial use
