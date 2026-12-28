# DermaLens: work progress

Last updated: 28 December 2026

DermaLens is an AI-assisted skin observation and skincare routine prototype, built from `DermaLens_Final_One_Week_SRS_and_Claude_Prompt.pdf`. It is local-first and **non-diagnostic**: it never names skin conditions and always points to a clinician for concerns.

There are two apps:

| | Folder | Status |
|---|---|---|
| Android app (main SRS deliverable) | `DermaLens/` | Code complete, **never compiled** (this PC has no JDK or Android SDK) |
| Web companion demo | `dermalens-web/` | Built, lint and build pass, running and shared |

---

## 1. Android app: `DermaLens/`

**Stack:** Kotlin 2.0.21, AGP 8.7.3, Gradle 8.11.1, Jetpack Compose (Material 3), CameraX 1.4.1, ML Kit face detection (bundled), Room 2.6.1, DataStore. The INTERNET permission is removed, so it runs fully offline.

**Done:**
- **Screens:** onboarding/consent, home, capture, processing, results, preferences questionnaire, routine, ingredient catalogue, history, settings.
- **Photo analysis** (`img-rules-0.1`): a face gate, then a quality gate (dark, overexposed, uneven lighting, blur, pose), then forehead and cheek regions. Measurements use CIELAB:
  - colour variation
  - redness-like variation, suppressed when lighting or skin tone makes it unreliable
  - darker-spot fraction
- **Routine engine** (`rules-1.0`) and a 15-ingredient, 12-category catalogue in `assets/catalogue.json`, with the cosmetic ingredient database CosIng named as its source.
- **Privacy:** photos are never stored. History keeps text summaries only, and only if the user opts in. There is a delete-all option.
- **Tests:** unit tests for the quality gate, analysis engine and routine engine, plus an instrumented Room test.
- **Docs:** `README.md`, `docs/ARCHITECTURE.md`, `docs/ALGORITHM.md`, `docs/TEST_REPORT.md`.

**To do:**
- [ ] Open in Android Studio, sync Gradle, fix any compile errors, run the tests and run on a device.
- [ ] Remove the `Eyebrow` labels above headings to match the web design rules (optional).

---

## 2. Web app: `dermalens-web/`

**Stack:** Next.js 16.5.3 (App Router, Turbopack, Cache Components), React 19, Tailwind 4, TypeScript, MediaPipe Face Landmarker (bundled locally, no CDN), lucide-react icons.

**Run locally**
```
cd dermalens-web
npm install
npm run dev            # http://localhost:3000  (phone on same Wi-Fi: http://192.168.1.157:3000)
npm run build; npx next start -p 3001   # production
```

**Screens:** `/welcome` (consent), `/` (home), `/scan`, `/scan/result`, `/routine`, `/routine/answers`, `/ingredients`, `/history`, `/settings`, `/ask`.

**Done:**
- The analysis and routine rules match the Android app exactly, using the same catalogue.
- Storage is `localStorage` only (settings, answers, opt-in summaries). The photo stays in memory and is dropped when you leave the result.
- **Design** (redesigned 28 December 2026 from the SkinSense mock-up): sidebar dashboard in aloe green and sunscreen yellow, SN Pro rounded font, Light/Dark/Blush themes, two text sizes. Documented in `dermalens-web/DESIGN.md`. The Android app still has the older ivory look.
- **Automatic face scan:** the camera opens with the Scan page, tracks the face on the device, gives live instructions (`src/lib/analysis/guide.ts`), fills the circle green and takes the photo itself. Manual capture and upload remain.
- Daily routine checklist with a progress ring, top-bar ingredient search, and backup/restore of answers and summaries as a JSON file (no photos).
- **Ask page (Google Gemini):**
  - The server route `src/app/api/ask/route.ts` keeps the key server-side in `.env.local` (`GEMINI_API_KEY`, git-ignored).
  - Model `gemini-3.5-flash`, falling back to `gemini-3.5-flash-lite`.
  - Prompt rules forbid diagnosis; tested, it refused to name a condition.
  - Requests from other websites are blocked; tested.
  - Rate limit of 6 per minute and 60 per day per visitor.
  - Text only: photos are never sent.
- **Phone and LAN access:** `allowedDevOrigins: ["192.168.1.157"]` in `next.config.ts`. Uploads accept `image/*`, so phones can take a selfie through the file picker.
- **Checks:** `npm run lint` and `npm run build` pass. I screenshotted the pages at 1440×900 and 390×844 and fixed what they showed.

**Sharing (temporary):**
- A Cloudflare quick tunnel serves the production server on port 3001: https://seek-round-nothing-commonwealth.trycloudflare.com
- It works only while this PC is on and both `next start -p 3001` and the tunnel are running. Restarting gives a **new random URL**.
- Tunnel command: `%LOCALAPPDATA%\cloudflared\cloudflared.exe tunnel --no-autoupdate --url http://localhost:3001`
- Code changes need `npm run build` and a restart of `next start` before they appear on the link.

**Not yet verified:**
- [ ] A real face photo end to end: MediaPipe detection, then measurements, then the results overlay and per-area values. Nothing has been tested with an actual face yet.
- [ ] The live camera on a phone over the https tunnel.

**To do / ideas:**
- [ ] **Rotate the Gemini API key.** It was pasted into chat, so treat it as exposed. Create a new key in Google AI Studio, delete the old one, update `.env.local` and restart the servers.
- [ ] Permanent link: a named Cloudflare tunnel (free account) or hosting on Vercel. If public, add a password or turn Ask off.
- [ ] If the PC's LAN IP changes, update `allowedDevOrigins` in `next.config.ts`.
- [ ] Optional: disable Next.js telemetry with `npx next telemetry disable`.
- [ ] Optional: fix the Impeccable setup issues it reported (`/impeccable doctor`).

---

## Key files

| What | Where |
|---|---|
| SRS | `DermaLens_Final_One_Week_SRS_and_Claude_Prompt.pdf` |
| Android docs | `DermaLens/README.md`, `DermaLens/docs/` |
| Web overview | `dermalens-web/README.md` |
| Web product and design notes | `dermalens-web/PRODUCT.md`, `dermalens-web/DESIGN.md`, `dermalens-web/.impeccable/surfaces/` |
| Analysis engine (web) | `dermalens-web/src/lib/analysis/engine.ts`, `pipeline.ts` |
| Routine rules (web) | `dermalens-web/src/lib/routine.ts` |
| Gemini route | `dermalens-web/src/app/api/ask/route.ts` |
| Screenshots | `dermalens-web/.impeccable/review/` |
