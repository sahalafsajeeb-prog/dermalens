---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: []
---

# Surface brief: DermaLens web app (all routes)

Scope: whole web companion app: /welcome (consent), / (home), /scan (capture), /scan/result (processing + result), /routine, /routine/answers, /ingredients, /history, /settings.
Mode: Operate.
Audience and job: see PRODUCT.md. Adult at home by a window or bathroom mirror, laptop webcam or phone browser; wants a gentle routine and honest photo observations. Examiners watch a live demo.
Proof: real pipeline output only (measured values, rejected-photo reasons). No invented accuracy.
Constraints: SRS §05 screen treatments; no gradients, no scan animation, no red heatmaps, no clinical scores; FR-10 persistent disclaimer; 48 px targets; reduced motion respected; local only.

## Direction contract

THESIS: The bathroom shelf in daylight: today's routine stands on a shelf and gets ticked off. It refuses the category default of a purple "AI skin score" dashboard.

OWN-WORLD: Aloe green (#435A22, sidebar #2A3620) and sunscreen yellow (#FFD65C) on cool white (#F1F4EA), white borderless panels, pill buttons, SN Pro rounded type, flat unbranded packs.

STORY: The visitor sees which steps are left today, scans or answers five questions, and reads plain observations with limits stated.

FIRST VIEWPORT: Sidebar left; the yellow scan tile is largest, with today's routine and its shelf beside it; then one coloured tile per module (hairstyles coral, store sky, ingredients leaf, Ask pink, history green), each showing real content. Colourful dashboard asked for by the owner on 29 December 2026.

FORM: Layout pinned by the owner's mock-up. seed: none (pinned): "Redesign the entire ui in this screenshot but don't not use purple colour, instead use a non ai looking colour also font should be professional and round".

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
Open decisions: none.
