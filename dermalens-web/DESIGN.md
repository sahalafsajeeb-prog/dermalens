# DermaLens web: design system

Direction: **a beauty house's site, used as a tool**. Dusty rose and plum on near-white, a high-contrast serif, still-life photography, crisp corners and hairline borders. The layout follows the owner's reference (the Velvetique Beauty mock-up, 31 December 2026): notice bar, header with links across the top, photo hero, overlapping facts strip, oval photos, rose split panel, product cards, plum footer. It replaces the green and yellow dashboard of 28 December.

Not copied from the reference, because they would be untrue here: star ratings, discounts, "clinically proven" style claims, payment logos, newsletter and social links. Also no gradients, skin scores or scan animations.

## Colour

Tokens live in `src/app/globals.css`. Three themes, chosen in Settings: Light (default), Dark, Aloe (the earlier green).

| Token | Light | Use |
|---|---|---|
| `canvas` / `surface` / `sunk` | #FDFAFA / #FFFFFF / #F8EFF0 | Page, panels, chips and segmented controls |
| `line` | #EADADD | 1 px borders on panels and cards |
| `ink` / `muted` | #2A1A21 / #6E5862 | Text, secondary text |
| `primary` | #9B4958 | Main button, links, prices, ticks, bars, current page |
| `rose` | #9C5A67 | The solid panel on the home page, white text |
| `banner` / `tint` | #F3DCDF / #F6E5E7 | Notices; tip panels, selected rows, hairstyle band |
| `day` / `dusk` | #FBF1E9 / #F0E8EF | Morning and evening routine columns |
| `side*` | #4E2539 | Footer, phone menu |
| `notice` | #8C4251 | Disclaimer bar |
| `danger` | #A3261C | Destructive actions only |

The hero and the Ask panel are light photos in every theme, so the text and buttons on them use fixed colours.

## Type

- **Bodoni Moda** (600) for `h1`, `h2` and the wordmark. Always `"opsz" 11`: the large-size cut loses its hairlines on screen.
- **Figtree** for everything else, including `h3`, prices and buttons.

Both are self-hosted under the SIL Open Font License. Sizes are in rem, so Settings > Text size > Large scales the whole interface. Sentence case everywhere except the desktop header links and the wordmark.

## Components

- **Shell**: the disclaimer bar is always in view at the top (FR-10). From 1024 px the header sticks with it; below that only the bar does. Links run across the header from 1280 px, and sit behind the menu button below that. Phones also keep a five-item dock with a raised Scan button. Plum footer on every page.
- **Panel**: white, 0.5 rem radius, 1 px `line` border. Never nested. The facts strip on the home page is the only panel with a shadow.
- **Buttons**: 0.25 rem radius, at least 48 px tall. Primary is filled, secondary is a `primary` outline.
- **Home** (`/`): hero with the scan button, facts strip (true statements only), six oval photos for the modules, today's routine, four demo products (matched to the answers when there are any), hairstyles, Ask.
- **Step photo** (`StepPhoto.tsx`): a square, unbranded photo per routine step, or the store product the person chose. Real photos only: no drawn products or people (owner's decision, 29 December 2026). Sources in `public/photos/CREDITS.md`.
- **Hairstyle photos**: after a scan, every style is shown on the visitor's own photo, using cut-outs of real hair in their own hair colour. Without a scan, real photos of each cut. Never described as a face shape.
- **Face guide** (`FaceGuide.tsx`): white circle over the live camera, green when the photo is usable. The green fill is a real 0.5 s hold countdown to the automatic photo, never a decorative scan. No words unless the same problem lasts 1.5 s, then three or four at most.
- **Result photo** (`ResultPhoto.tsx`): the photo as a 4:5 portrait in a picture frame (plum moulding, white mount, rose line). A dot on each measured area with a white tooltip giving its value for the selected feature. Acne-like spots get small white rings. No heatmap or overall score.
- **Result bars:** each feature is a row with its name, a word (Low, Moderate, High) and a bar in `primary`. The bar never carries the meaning alone. Tapping a row opens its details.
- **Store** (`Store.tsx`): bordered cards with centred text; photos always on white, in every theme. Every store page carries the "Demo store" tag. No ratings, discounts or urgency.
- **History**: one card per saved summary. There is no trend line, because the values are uncalibrated and not comparable between photos.

## Motion

200 to 220 ms ease-out fades and dialog rise; oval photos ease up by 5% on hover. Off with `prefers-reduced-motion` or the in-app setting.

## Icons

lucide-react, drawn at stroke 1.6 (set in `globals.css`); ticks, plus and minus keep a heavier stroke. No emoji.
