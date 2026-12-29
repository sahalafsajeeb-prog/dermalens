# DermaLens: work progress

Last updated: 29 December 2026

DermaLens is an AI-assisted skin observation and skincare routine prototype, built from `DermaLens_Final_One_Week_SRS_and_Claude_Prompt.pdf`. It is local-first and **non-diagnostic**: it never names skin conditions and always points to a clinician for concerns.

There are two apps:

| | Folder | Status |
|---|---|---|
| Android app (main SRS deliverable) | `DermaLens/` | Code complete, **never compiled** (this PC has no JDK or Android SDK) |
| Web companion demo | `dermalens-web/` | Live at https://dermalens-flax.vercel.app; database ready, first real sign-in still to be tested |

## Work history

| Date | Work |
|---|---|
| 28 Dec 2026 | Ran the web app locally and checked every page |
| 28 Dec 2026 | Redesigned the web app: sidebar layout, green and yellow colours, rounded font, three themes |
| 28 Dec 2026 | Added the automatic face scan with live guidance and the green fill |
| 28 Dec 2026 | Published the project to GitHub (`3966748`) |
| 28 Dec 2026 | Added email-code sign-in, profiles, profile photo, manual face details, routine follow-ups and opt-in emails (`ce2a99e`) |
| 28 Dec 2026 | Deployed to Vercel. All pages, the 13 guest checks and a simulated face scan passed on the live site |
| 28 Dec 2026 | Connected a Supabase project locally and on Vercel. Tables and private photo storage created and checked |
| 28 Dec 2026 | Set the sign-in return addresses in Supabase and made emailed sign-in links work as well as codes |
| 28 Dec 2026 | Designed the emails: two sign-in code emails and the routine check-in. All 42 account checks pass on a stand-in server (`ac20682`) |
| 29 Dec 2026 | Set up a daily Supabase keep-alive task on this PC |
| 29 Dec 2026 | Made scanning quicker with almost no prompts, and put the photo in a frame with result tooltips (`5d67879`) |
| 29 Dec 2026 | Added shine, fine texture and area difference, nose and chin, care guidance, and the demo store with suggestions from the result (`d50849d`) |
| 29 Dec 2026 | Rebuilt the routine page: last scan, suggested routine, own routine editor and email reminders (`5e378cd`). Tested against stand-in account and mail servers |
| 29 Dec 2026 | Added hairstyle suggestions (`/hairstyle`) and turned the home page into a colourful dashboard that opens before the consent page (`f642504`) |
| 29 Dec 2026 | Side menu closed by default with full-width pages, and real photos in place of drawings |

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

**Screens:** `/welcome` (consent), `/` (home), `/scan`, `/scan/result`, `/routine`, `/routine/answers`, `/ingredients`, `/history`, `/settings`, `/ask`, `/signin`, `/profile`, `/updates`, `/store`, `/store/[id]`, `/store/bag`, `/routine/custom`.

**Done:**
- The analysis and routine rules come from the Android app and use the same catalogue. The web app can also leave out ingredients the person avoids.
- Guest storage is `localStorage` only (settings, answers, details, opt-in summaries). The photo stays in memory and is dropped when you leave the result.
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

**Accounts and follow-ups (28 December 2026):** optional email-code sign-in, profile photo, face details, synced records, in-app check-ins and opt-in emails, built on Supabase. Setup: `dermalens-web/ACCOUNTS-SETUP.md`. Tested against a stand-in server and a local Postgres; the real Supabase project responds, but sign-in has not been tested on it.

**Not yet verified:**
- [ ] A real face photo end to end: MediaPipe detection, then measurements, then the results overlay and per-area values. Nothing has been tested with an actual face yet.
- [ ] The live camera on a phone.
- [ ] Real sign-in codes, photo upload and follow-up emails.

**To do / ideas:**
- [x] Run `dermalens-web/supabase/schema.sql` in Supabase.
- [ ] Save the SMTP password in Supabase (Authentication > Emails > SMTP Settings), so emails reach people outside the project team. Then paste the two designs from `dermalens-web/supabase/templates/` into the email templates; Supabase locks them until then.
- [ ] Add the mail settings, `APP_URL` and `CRON_SECRET` on Vercel for follow-up emails and reminders.
- [ ] Run `dermalens-web/supabase/reminders.sql` in Supabase, with the real `CRON_SECRET` pasted in, so reminders are sent.
- [ ] Create fresh Gemini, Supabase and mail credentials before sharing the site, then update them everywhere they are used.
- [x] Permanent link: https://dermalens-flax.vercel.app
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
| Accounts setup and database | `dermalens-web/ACCOUNTS-SETUP.md`, `dermalens-web/supabase/schema.sql` |
| Gemini route | `dermalens-web/src/app/api/ask/route.ts` |
| Screenshots | `dermalens-web/.impeccable/review/` |
