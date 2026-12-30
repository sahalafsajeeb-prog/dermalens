# DermaLens web: design system

Direction: **the bathroom shelf in daylight**. A friendly dashboard with a deep green sidebar, a sunscreen-yellow scan tile, white panels and one colour per module. The layout follows the owner's reference mock-up (sidebar, banner, action tiles, status ring, three-column routine, history table, settings columns). No purple, gradients, glows, skin scores or scan animations.

## Colour

Tokens live in `src/app/globals.css`. Three themes, chosen in Settings: Light (default), Dark, Blush.

| Token | Light | Use |
|---|---|---|
| `canvas` / `surface` / `sunk` | #F1F4EA / #FFFFFF / #E8EDDA | Page, panels, secondary buttons and the disclaimer strip |
| `ink` / `muted` | #222B17 / #566046 | Text, secondary text |
| `primary` | #435A22 | Main button, ticks, selected controls |
| `banner` / `banner-ink` / `disc` | #FFD65C / #2B2A10 / #FFE9A6 | Home and welcome banner, its text, the sun or moon |
| `tint` | #E3ECCE | Tip panels, selected rows, tiles |
| `hair` / `shop` / `leaf` / `chat` (each with `-deep`, `-ink`) | #FFC2A6 / #B5DCEA / #C5DE8C / #F9C3CD | One colour per module on the dashboard: hairstyles, store, ingredients, Ask |
| `day` / `dusk` | #FFF0BD / #DCE7EC | Morning and evening routine columns |
| `side*` | #2A3620, active #FFD65C | Sidebar and phone tab bar |
| `danger` | #A3341C | Destructive actions only |

## Type

**SN Pro** (self-hosted variable font, SIL Open Font License) for everything. 800 for page titles, 700 for section titles and buttons, 400 for body. All sizes are in rem, so Settings > Text size > Large scales the whole interface.

## Components

- **Shell**: the 15 rem side menu is closed on every visit so pages use the full width (up to 120 rem). The menu button opens it beside the page from 1024 px up, and over the page on phones, which also keep a five-item dock: white, one colour per item, a filled tile for the current page, and a larger raised coral Scan button in the centre. The coral (`dock-scan`) is used for nothing else in the dock. The disclaimer strip stays at the bottom of every screen (FR-10).
- **Panel**: white, 1.5 rem radius, no border or shadow. Never nested.
- **Buttons**: full pills, at least 48 px tall.
- **Step photo** (`StepPhoto.tsx`): a square, unbranded photo per routine step, or the store product the person chose. Real photos only: no drawn products or people (owner's decision, 29 December 2026). Sources in `public/photos/CREDITS.md`.
- **Dashboard** (`/`): the yellow scan tile is the largest and comes first. Every other tile has its module's colour and shows real content (today's steps, hairstyles, products), never an icon with a caption. Sizes differ on purpose.
- **Hairstyle photos**: after a scan, every style is shown on the visitor's own photo, using cut-outs of real hair in their own hair colour. Without a scan, real photos of each cut. Never described as a face shape.
- **Face guide** (`FaceGuide.tsx`): white circle over the live camera, green when the photo is usable. The green fill is a real 0.5 s hold countdown to the automatic photo, never a decorative scan. No words unless the same problem lasts 1.5 s, then three or four at most.
- **Result photo** (`ResultPhoto.tsx`): the photo as a 4:5 portrait in a picture frame (green moulding, white mount, yellow line), the one place a shadow is used. A dot on each measured area with a white tooltip giving its value for the selected feature. Acne-like spots get small white rings. No heatmap or overall score.
- **Result bars:** each feature is a row with its name, a word (Low, Moderate, High) and a bar in `primary`. The bar never carries the meaning alone. Tapping a row opens its details.
- **Store** (`Store.tsx`): product photos always sit on white, in every theme. Every store page carries the yellow "Demo store" tag. No ratings, discounts or urgency.
- **History table**: becomes stacked rows on phones. There is no trend line, because the values are uncalibrated and not comparable between photos.

## Motion

200 to 220 ms ease-out fades and dialog rise. Off with `prefers-reduced-motion` or the in-app setting.

## Icons

lucide-react, stroke 2. No emoji.