# DermaLens

A student prototype (2026) for gentle, general skincare guidance. It builds a morning and evening routine from your own answers, explains common ingredients, and can describe simple colour and contrast in a well-lit selfie. **It is not a medical device and does not diagnose.**

| Folder | What it is | Status |
|---|---|---|
| [`dermalens-web/`](dermalens-web/) | Next.js web app with an automatic guided face scan | Working |
| [`DermaLens/`](DermaLens/) | Android app (Kotlin, Jetpack Compose) | Code complete, not yet compiled |

## Run the web app

```
cd dermalens-web
npm install
npm run dev
```

Open http://localhost:3000. The camera works on localhost or over https.

The optional Ask page uses Google Gemini. To turn it on, create `dermalens-web/.env.local` with `GEMINI_API_KEY=your-key`. Never commit that file.

## Privacy

Scan photos are analysed on the device and are never uploaded or saved. As a guest, only questions typed on the Ask page go online. If you sign in, your profile, profile photo, answers, saved summaries and check-ins are stored online with Supabase, and you can delete the account at any time.

Accounts need a one-time setup: [dermalens-web/ACCOUNTS-SETUP.md](dermalens-web/ACCOUNTS-SETUP.md).

See [PROGRESS.md](PROGRESS.md) for status and open tasks.