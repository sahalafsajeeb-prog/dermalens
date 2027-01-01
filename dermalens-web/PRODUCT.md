# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Adults (18+) curious about a basic skincare routine. They use the app on their own, at home, often in a bathroom or by a window, holding a phone or sitting at a laptop webcam. Their job: get a simple, gentle morning and evening routine they can trust, understand what common ingredients do, and optionally see plain observations about a selfie. Secondary audience: the project's academic examiners watching a live demo.

## Product Purpose

DermaLens is a final-year computer-science project (2026): a local-first cosmetic guidance prototype. It builds a general morning/evening routine from self-reported answers, explains ingredients from a small curated catalogue, and can describe simple colour and contrast characteristics in a quality-checked facial photo. Success is an honest, working demo: one quality-gated analysis, one rejected image with retake guidance, a preference-driven routine, ingredient information and deletion controls.

This web app is a **companion demo** to the primary Android app (`../DermaLens`, Kotlin/Compose). It mirrors the Android app's features and rules so the project can also be shown in a browser.

## Positioning

Honesty over impressiveness. Scanning runs on the user's device, scan photos are never uploaded or stored, an account is optional, the app abstains rather than guesses on poor images, and it never diagnoses or infers ethnicity. Scores, a skin type estimate and an optional skin age were added at the owner's request (1 January 2027); all are labelled as rough estimates and never change the person's own answers. The routine starts from the user's own answers. If they choose to use a scan, its measurements can add an optional step or a tip, and the step says so.

## Operating Context

- Run locally only (`npm run dev` / `npm start` on localhost) for demos; not deployed.
- Camera via browser `getUserMedia` (works on localhost), plus file upload.
- Face detection: MediaPipe Face Landmarker (Apache-2.0) with the model file bundled in the site and run in the browser. No external inference API.
- Guests: persistence in the browser only (localStorage). Signed-in users: profile, profile photo, answers, face details, opt-in summaries and check-ins in Supabase, protected by row level security.
- Follow-up emails are opt-in and sent by a daily Vercel Cron job.

## Capabilities and Constraints

Mirrors SRS FR-01..FR-10 and the Android implementation:
- Consent before image access (18+ confirmation; "continue without photos" path).
- Camera and file input; denial leaves the questionnaire usable.
- Quality gate: no face, multiple faces, face too small / cut off / turned, too dark, overexposed, uneven lighting, blurry → reject with actionable retake instructions.
- Ten experimental indicators (acne-like spots, pigmentation, pore visibility, texture, oiliness, redness, dark circles, fine lines, skin tone distribution, lip condition), each with a bar and a Low/Moderate/High band, raw values labelled uncalibrated. An indicator says "Not measured" and why when the photo can't support it.
- Rules-based routine (rule set `rules-1.0`): AM gentle cleanser → moisturiser → SPF 30+; PM cleanser → moisturiser; fragrance excluded for sensitivity; actives excluded for very sensitive skin; patch-test and clinician-referral cautions always shown.
- Ingredient catalogue with source notes; unknown ingredients say "not in catalogue" rather than inventing facts; sample entries labelled.
- History: text summaries only, saved only on explicit confirmation; delete one / delete all.
- Profile: name, photo, age (self-reported, 18+), goals and ingredients to avoid. The questionnaire answers, avoided ingredients, chosen skin concern and latest scan change the routine; answers outrank the scan.
- Settings: photo consent, rules-only mode, reduce motion, delete all data.
- Care guidance beside the result: everyday tips for what was measured, and when to get medical help, with NHS and AAD sources. It never names a condition.
- Routine page: what to do now, warnings, the generator (scan, answers, and an optional acne-prone, dry, oily or sensitive focus), weather tips, all steps, own routine editor, and email reminders at chosen times. The generator is fixed rules on the device, not a trained model; say so if asked. A focus never loosens a careful answer.
- My products: a self-entered list (up to 10) behind three reminders: combination warnings, patch test (7 to 10 days, twice a day, as the AAD advises) and nearly finished (opened date plus expected weeks). Combination rules are general advice, not clinician-reviewed; a prescriber's instructions come first. Sources: [AAD patch testing](https://www.aad.org/public/everyday-care/skin-care-secrets/prevent-skin-problems/test-skin-care-products), [British Skin Foundation on mixing ingredients](https://www.britishskinfoundation.org.uk/resources/which-pharmaceutical-skincare-you-shouldnt-mix-and-why).
- Weather tips: the person picks the weather. In India the month gives the first guess; no location or weather service is used.
- Demo store (added at the owner's request, 29 December 2026): 38 real products with Open Beauty Facts photos (CC BY-SA), made-up prices, a bag and demo orders kept in the browser. Orders are marked cash on delivery; a delivery address is asked for but stays in the browser; it takes no real payment or card, and has no reviews or medical claims. Answers, fragrance and ingredients to avoid always overrule the photo.
- Terminology (changed at the owner's request, 30 December 2026): plain feature names such as "acne-like spots", "pigmentation" and "dark circles" describe how the photo looks. Never say someone has a condition. The overall "skin confidence score" (1 January 2027) summarises what was visible in one photo, not skin health.

## Brand Commitments

- Name: DermaLens. Tagline used in the SRS: "AI-Based Skin Analysis and Skincare Recommendation System".
- Web design direction (chosen by the project owner, 31 December 2026, from the Velvetique Beauty reference): dusty rose and plum, a high-contrast serif, still-life photos, links across the top. It replaces the green dashboard of 28 December and its no-purple rule, and the SRS ivory/forest/sage look, on the web only. No shop claims that aren't true here (ratings, discounts, clinical proof). Still binding from the SRS: avoid generic AI gradients, excessive cards, beauty-filter effects, fake scanning lasers, alarming red heatmaps and fake clinical scores. Real stage-based progress; subtle 180–250 ms functional transitions; respect reduced motion.
- The Android app still uses the original SRS look, so the two differ until it is updated. Voice and rules stay the same.

## Evidence on Hand

- SRS: `../DermaLens_Final_One_Week_SRS_and_Claude_Prompt.pdf`.
- Android source and catalogue: `../DermaLens/app/src/main/assets/catalogue.json`, algorithm doc `../DermaLens/docs/ALGORITHM.md`.
- No user testing results, accuracy figures, testimonials or clinical validation exist. Do not fabricate any.

## Product Principles

1. Abstain rather than guess: a rejected photo with clear guidance beats a weak result.
2. Describe, never diagnose.
3. Self-reported answers come first. A scan may only add tips, an optional serum or store suggestions, within those answers (owner's decision, 29 December 2026).
4. Scan photos never leave the device. Other data goes online only when someone signs in or uses Ask; nothing is kept without explicit consent.
5. Show the measurement honestly, limitations included.

## Accessibility & Inclusion

Accessible text scaling, screen-reader labels, sufficient contrast, touch targets ≥ 48 px, keyboard navigation, reduced-motion support (SRS NFR). Skin-tone behaviour of the indicators is unvalidated and must be disclosed.
