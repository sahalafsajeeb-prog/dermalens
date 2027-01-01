# DermaLens: work progress

Last updated: 1 January 2027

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
| 29 Dec 2026 | Showed scan results as tooltips instead of squares (`d9818b0`) |
| 29 Dec 2026 | Set up a daily Supabase keep-alive task on this PC (`4e3625f`) |
| 29 Dec 2026 | Corrected which sign-in email goes to new and returning people in the setup guide (`5226fa7`) |
| 29 Dec 2026 | Made scanning quicker with almost no prompts, and put the photo in a frame with result tooltips (`5d67879`) |
| 29 Dec 2026 | Added shine, fine texture and area difference, nose and chin, care guidance, and the demo store with suggestions from the result (`d50849d`) |
| 29 Dec 2026 | Rebuilt the routine page: last scan, suggested routine, own routine editor and email reminders (`5e378cd`). Tested against stand-in account and mail servers |
| 29 Dec 2026 | Added hairstyle suggestions (`/hairstyle`) and turned the home page into a colourful dashboard that opens before the consent page (`f642504`) |
| 29 Dec 2026 | Side menu closed by default with full-width pages, and real photos in place of drawings (`caa5022`). Live on Vercel |
| 30 Dec 2026 | Hairstyles now appear on the scanned person's own photo, in their own hair colour, made in the browser. Optional realistic Gemini pictures built but switched off (`2a39012`) |
| 30 Dec 2026 | Scan files now download in the background from the home page and are kept for a day, so the first scan starts sooner (`43aba57`, `67220be`) |
| 30 Dec 2026 | Added 22 products to the demo store and redesigned the phone dock with a raised scan button in the middle (`9a6df45`) |
| 30 Dec 2026 | Scan results now cover ten features with bars, and spots are ringed on the photo (`img-rules-0.3-web`) (`7a63e1d`) |
| 31 Dec 2026 | Redesigned the web app from the owner's beauty-site reference: rose and plum, serif headings, photo hero, links across the top, footer (`cb45cc4`) |
| 31 Dec 2026 | Removed the hairstyle module: page, try-on, AI tips, photos and hair model (`313b855`) |
| 31 Dec 2026 | Matched the reference closely: Newsreader and DM Sans, Unsplash photos, slide hero, stacked logo, footer Ask box, scroll animations (`43af64d`) |
| 31 Dec 2026 | Rounded fonts (Quicksand, Nunito) and full-colour icons (Fluent, MIT) at the owner's request (`70b1ebc`) |
| 31 Dec 2026 | Demo store orders are placed as cash on delivery, shown in the bag, confirmation and order history (`1f872f5`) |
| 31 Dec 2026 | Delivery address form in the bag (Indian mobile, PIN and state), saved with the order in this browser only (`f2eef92`) |
| 1 Jan 2027 | Rebuilt the scan result as a report from the owner's reference: skin map with a draggable line, score rings, zones, concerns, tabbed recommendations, progress comparison, skin type estimate, optional skin age, download and share (`1c7979a`) |
| 1 Jan 2027 | Rebuilt the routine page from the owner's reference and added the generator by skin concern, combination warnings, simplifier, weather tips, product list with patch test and replacement reminders, and starting a manual routine from nothing (`8045da1`) |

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

**Screens:** `/welcome` (consent), `/` (home), `/scan`, `/scan/result`, `/routine`, `/routine/answers`, `/ingredients`, `/history`, `/settings`, `/ask`, `/signin`, `/profile`, `/updates`, `/store`, `/store/[id]`, `/store/bag`, `/routine/custom`, `/routine/products`.

**Done:**
- The analysis and routine rules come from the Android app and use the same catalogue. The web app can also leave out ingredients the person avoids.
- Guest storage is `localStorage` only (settings, answers, details, opt-in summaries). The photo stays in memory and is dropped when you leave the result.
- **Design** (redesigned 31 December 2026 from the Velvetique Beauty reference): dusty rose and plum, Quicksand headings with Nunito text, full-colour icons, a photo hero, links across the top, a footer, real photos (credits in `dermalens-web/public/photos/CREDITS.md`), Light/Dark/Aloe themes, two text sizes. Documented in `dermalens-web/DESIGN.md`. The Android app still has the older ivory look.
- **Automatic face scan:** the camera opens with the Scan page, tracks the face on the device, shows a short hint only if someone is stuck (`src/lib/analysis/guide.ts`), fills the circle green and takes the photo itself. The camera is `src/components/FaceCamera.tsx`. Manual capture and upload remain.
- **Scan result:** a report with a skin map, score rings, zones, ten features (acne-like spots, pigmentation, pores, texture, oiliness, redness, dark circles, fine lines, skin tone, lips), skin type estimate, optional skin age, recommendations, comparison with saved results, download and share. Cut-offs were set on about 25 stock and archive portraits and are not validated. It never names a condition.
- **Routine:** today's steps in three panels, a rules-based generator (scan, answers and an optional skin concern), combination warnings, simplifier, weather tips, a manual routine editor, and a product list with patch test and replacement reminders. Answers count for more than the scan (`src/lib/plan.ts`). The combination rules (`src/lib/checks.ts`) are general advice, not reviewed by a clinician.
- **Demo store:** 38 real products with made-up prices. Checkout uses cash on delivery, simulated: nothing is sold, delivered or collected.
- Daily routine checklist on the dashboard, top-bar ingredient search, and backup/restore of answers and summaries as a JSON file (no photos).
- **Ask page (Google Gemini):**
  - The server code in `src/lib/server/gemini.ts`, used by the Ask route, keeps the key server-side in `.env.local` (`GEMINI_API_KEY`, git-ignored).
  - Model `gemini-3.5-flash`, falling back to `gemini-3.5-flash-lite`.
  - Prompt rules forbid diagnosis; tested, it refused to name a condition.
  - Requests from other websites are blocked; tested.
  - Rate limit of 6 per minute and 60 per day per visitor.
  - Text only: photos are never sent.
- **Phone and LAN access:** `allowedDevOrigins: ["192.168.1.157"]` in `next.config.ts`. Uploads accept `image/*`, so phones can take a selfie through the file picker.
- **Checks:** `npm run lint` and `npm run build` pass. I screenshotted the pages at 1440×900 and 390×844 and fixed what they showed.

**Accounts and follow-ups (28 December 2026):** optional email-code sign-in, profile photo, face details, synced records, in-app check-ins and opt-in emails, built on Supabase. Setup: `dermalens-web/ACCOUNTS-SETUP.md`. Tested against a stand-in server and a local Postgres; the real Supabase project responds, but sign-in has not been tested on it.

**Not yet verified:**
- [ ] A real person's own photo end to end. Stock portraits work from upload to results and routine.
- [ ] The live camera on a phone.
- [ ] Real sign-in codes, photo upload, follow-up emails and routine reminders.
- [ ] Syncing the product list and skin concern to a signed-in account, and product reminders in a real email.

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
| Routine rules (web) | `dermalens-web/src/lib/routine.ts`, `plan.ts`, `checks.ts`, `shelf.ts`, `season.ts` |
| Accounts setup and database | `dermalens-web/ACCOUNTS-SETUP.md`, `dermalens-web/supabase/schema.sql`, `reminders.sql` |
| Gemini code | `dermalens-web/src/lib/server/gemini.ts` |
| Screenshots | `dermalens-web/.impeccable/review/` |
