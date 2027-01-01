# DermaLens web: design system

Direction: **a beauty house's site, used as a tool**. Dusty rose and plum on near-white, rounded type, still-life photography, crisp corners and hairline borders. The layout follows the owner's reference (the Velvetique Beauty mock-up, 31 December 2026): notice bar, header with links across the top, photo hero, overlapping facts strip, oval photos, rose split panel, product cards, plum footer. It replaces the green and yellow dashboard of 28 December.

On 31 December 2026 the owner asked for an exact match, so sizes, colours, type and section order now follow the mock-up closely.

Not copied from the reference, because they would be untrue here: star ratings, discounts, "clinically proven" style claims, payment logos, newsletter and social links. Also no gradients or scan animations. Skin scores were added on 1 January 2027 at the owner's request.

## Colour

Tokens live in `src/app/globals.css`. Three themes, chosen in Settings: Light (default), Dark, Aloe (the earlier green).

| Token | Light | Use |
|---|---|---|
| `canvas` / `surface` / `sunk` | #FBFBFB / #FFFFFF / #F7F0F2 | Page, panels, chips and segmented controls |
| `line` | #EBE3E5 | 1 px borders on panels and cards |
| `ink` / `muted` | #1F1318 / #6E5862 | Text, secondary text |
| `primary` | #9D4E60 | Main button, links, prices, ticks, bars, current page |
| `rose` | #A5646E | The solid panel on the home page, white text |
| `banner` / `tint` | #F3DCDF / #F6ECEF | Notices; tip panels, selected rows |
| `day` / `dusk` | #FBF1E9 / #F0E8EF | Morning and evening routine columns |
| `side*` | #562B3F | Footer, phone menu |
| `notice` | #A05263 | Disclaimer bar |
| `danger` | #A3261C | Destructive actions only |

The hero photos are light in every theme, so the text and buttons on them use fixed colours.

## Type

- **Quicksand** (700) for `h1`, `h2` and the wordmark.
- **Nunito** (400, 600, 700) for everything else. The Latin Extended file is there for the rupee sign.

Rounded faces were the owner's choice on 31 December 2026, replacing the reference's serif.

Both are self-hosted under the SIL Open Font License. Sizes are in rem, so Settings > Text size > Large scales the whole interface. As in the reference, buttons, header links, eyebrows and home section titles are in capitals (by CSS, so screen readers get normal words), and hero lines are in title case.

## Components

- **Shell**: the disclaimer bar is always in view at the top (FR-10). From 1024 px the header sticks with it; below that only the bar does. Links run across the header from 1280 px, and sit behind the menu button below that. Phones also keep a five-item dock with a raised Scan button. Plum footer on every page.
- **Panel**: white, 0.5 rem radius, 1 px `line` border. Never nested. The facts strip on the home page is the only panel with a shadow.
- **Buttons**: 0.25 rem radius, at least 48 px tall. Primary is filled, secondary is a `primary` outline.
- **Home** (`/`): three-slide photo hero with arrows (`Hero.tsx`, never moves by itself), overlapping facts strip (true statements only), six oval photos for the modules, rose panel with today's routine beside a flat-lay photo, four demo products, pale strip, footer with the Ask box. Ticking steps happens on the routine page.
- **Routine** (`/routine`): three level panels from the owner's reference (1 January 2027), stacked on phones: greeting with step cards and next step; photo with care overview, tip and Log routine; Today / Upcoming / Completed with round ticks (`RoutineToday.tsx`). Status dots always have words. Warnings use `banner`. Everything else sits in plain panels below.
- **Step photo** (`StepPhoto.tsx`): a square, unbranded photo per routine step, or the store product the person chose. Real photos only: no drawn products or people (owner's decision, 29 December 2026). Sources in `public/photos/CREDITS.md`.
- **Face guide** (`FaceGuide.tsx`): white circle over the live camera, green when the photo is usable. The green fill is a real 0.5 s hold countdown to the automatic photo, never a decorative scan. No words unless the same problem lasts 1.5 s, then three or four at most.
- **Result report** (`/scan/result`, from the owner's "Analysis Report" reference, 1 January 2027, in our own colours and type): photo map beside six score rings, key concerns beside tabbed recommendations, then zones, progress comparison, details and care guidance.
- **Photo map** (`FaceMap.tsx`): plain photo left of a draggable line, skin areas right of it. Each area takes the colour of its strongest reading, and stronger colour means a stronger reading. It replaces the picture frame and tooltips.
- **Scores** (`ScoreRing.tsx`, `lib/analysis/report.ts`): 100 minus the reading's level, so 67 and up is the low band. Always shown with a word. Reading colours are fixed in all themes and never carry the meaning alone. Hydration in the reference is replaced by redness, because a photo can't measure water.
- **Skin age**: hidden until asked for, always a range, always called unreliable.
- **Store** (`Store.tsx`): bordered cards with centred text; photos always on white, in every theme. Every store page carries the "Demo store" tag. No ratings, discounts or urgency.
- **History**: one card per saved summary, with the newest compared with an earlier one. Differences under 8 points read "Similar", and the note about light and camera stays beside the table.

## Motion

200 to 220 ms ease-out fades and dialog rise; oval photos ease up by 5% on hover. On scroll, sections and panels fade up once (`Reveal.tsx`), and the hero and flat-lay photos drift slightly in browsers with CSS scroll timelines. All off with `prefers-reduced-motion` or the in-app setting; content never depends on an animation to appear.

## Icons

- **Full colour** (`ColorIcon.tsx`, files in `public/icons`) wherever an icon stands for a thing: header, menu, dock, home facts, morning and evening, search. Microsoft Fluent UI System Icons, MIT licence; `bag`, `cash`, `moon` and `search` were drawn to match. On plum they sit on a white tile.
- **lucide-react**, one colour, inside buttons and for small actions (arrows, close, ticks, delete), at stroke 1.6 (set in `globals.css`); ticks, plus and minus keep a heavier stroke.
- No emoji.
