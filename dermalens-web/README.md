# DermaLens web (companion demo)

A browser version of the DermaLens Android prototype: a local-first, **non-diagnostic** skincare guidance app. It is a student prototype, not a medical device.

## Run

```
npm install
npm run dev      # http://localhost:3000
```

The camera needs `localhost` or HTTPS. Scanning runs on the device:

- **Face detection**: MediaPipe Face Landmarker. The wasm runtime is in `public/mediapipe/wasm` and the model in `public/models/face_landmarker.task`. No CDN is used.
- **Analysis**: `src/lib/analysis/engine.ts` ports the Android `img-rules-0.1` (face gate, quality gate, cheek/forehead regions, CIELAB colour spread, redness-like spread, darker-spot fraction).
- **Routine**: `src/lib/routine.ts` ports `rules-1.0` exactly, using the same `catalogue.json` as the app.
- **Storage**: guests keep settings, answers, face details and opt-in text summaries in `localStorage`. Scan photos live only in memory and are dropped when you leave the result page.
- **Accounts (optional)**: email-code sign-in with Supabase. Answers, details, summaries, check-ins and a private profile photo are stored online under row level security. See [ACCOUNTS-SETUP.md](ACCOUNTS-SETUP.md).

## Ask (Google Gemini, optional, online)

`/ask` answers general skincare questions with Google Gemini. Apart from optional accounts, it is the only feature that goes online.

- The key lives in `.env.local` as `GEMINI_API_KEY`, which git ignores. It is read only by the server route `src/app/api/ask/route.ts`, so the browser never sees it. Never rename it to `NEXT_PUBLIC_…`.
- `GEMINI_MODEL` defaults to `gemini-3.5-flash`. If that model is busy or retired, the route falls back to `gemini-3.5-flash-lite`.
- Only the typed question is sent, plus your questionnaire answers if you tick the box. Photos are never sent.
- A system instruction keeps answers cosmetic and non-diagnostic: it never names conditions and points to a clinician for anything worrying. Answers are labelled as AI-generated.
- Restart `npm run dev` after changing `.env.local`.

## Screens

| Route | What it does |
|---|---|
| `/welcome` | Purpose, limits and privacy, with an 18+ and "not a medical tool" confirmation, or continue without photos (FR-01) |
| `/` | Scan button and this morning's routine |
| `/scan` | Webcam (started on request) with an oval guide and live lighting feedback, or file upload (FR-02) |
| `/scan/result` | Framed photo at once, with the real current stage and Cancel. Quality rejection says what to change. The report shows a skin map, scores, zones, estimated skin type, optional skin age, product matches, comparison with saved results, a downloadable picture (without the photo), uncalibrated values, limitations, and an opt-in text summary (FR-03/04) |
| `/store`, `/store/[id]`, `/store/bag` | Demo store: 38 real products, made-up prices, bag and demo orders in `localStorage`. Delivery address form, then cash on delivery (simulated); the address stays in `localStorage`. Photos: Open Beauty Facts, CC BY-SA |
| `/routine/answers` | Five-question questionnaire (FR-05) |
| `/routine` | Today's steps in three panels, combination warnings, product reminders, simplifier, rules-based generator with skin concerns, weather tips, then every step with reasons, ingredient sheet and cautions (FR-06) |
| `/routine/custom` | Routine creator: start from the generated routine or nothing; add, remove, rename and reorder steps; choose own or store products |
| `/routine/products` | Products the person owns: strong ingredients, opened date, patch test and replacement reminders |
| `/ingredients` | Search, product types and a "suits my answers" filter; unknown ingredients say so (FR-07) |
| `/history` | Saved summaries, delete one or all (FR-08) |
| `/signin` | Sign in or sign up with a one-time email code |
| `/profile` | Profile photo, name, email updates, records, and face details entered by hand |
| `/updates` | Routine follow-ups on days 3, 7, 14 and 28, then every four weeks |
| `/settings` | Photo consent, rules-only mode, reduce motion, delete data, about (FR-09) |

## Checks

`npm run lint` and `npm run build` pass. Pages were screenshotted at 1440×900 and 390×844.

The face-photo path (MediaPipe, then the engine, then the result overlay) has not been exercised with a real face here. Try it with your webcam.
