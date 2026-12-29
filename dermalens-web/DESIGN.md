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
| `tint` | #E3ECCE | Tip panels, selected rows, pack tiles |
| `hair` / `shop` / `leaf` / `chat` (each with `-deep`, `-ink`) | #FFC2A6 / #B5DCEA / #C5DE8C / #F9C3CD | One colour per module on the dashboard: hairstyles, store, ingredients, Ask |
| `day` / `dusk` | #FFF0BD / #DCE7EC | Morning and evening routine columns |
| `side*` | #2A3620, active #FFD65C | Sidebar and phone tab bar |
| `danger` | #A3341C | Destructive actions only |

## Type

**SN Pro** (self-hosted variable font, SIL Open Font License) for everything. 800 for page titles, 700 for section titles and buttons, 400 for body. All sizes are in rem, so Settings > Text size > Large scales the whole interface.

## Components

- **Shell**: 15 rem sidebar from 1024 px up; below that, a top bar and a five-item tab bar. The disclaimer strip stays at the bottom of every screen (FR-10).
- **Panel**: white, 1.5 rem radius, no border or shadow. Never nested.
- **Buttons**: full pills, at least 48 px tall.
- **Pack** (`Pack.tsx`): one unbranded drawing per routine step, the same colours in every theme.
- **Shelf**: the packs in today's routine, on the dashboard; each gets a tick once the step is done. This is the signature element.
- **Dashboard** (`/`): the yellow scan tile is the largest and comes first. Every other tile has its module's colour and shows real content (today's packs, hairstyles, products), never an icon with a caption. Sizes differ on purpose.
- **Hair drawing** (`HairDrawing.tsx`): flat paper-coloured head, never a likeness or skin tone. The same drawing is laid over the photo, labelled as a drawing.
- **Face guide** (`FaceGuide.tsx`): white circle over the live camera, green when the photo is usable. The green fill is a real 0.5 s hold countdown to the automatic photo, never a decorative scan. No words unless the same problem lasts 1.5 s, then three or four at most.
- **Result photo** (`ResultPhoto.tsx`): the photo as a 4:5 portrait in a picture frame (green moulding, white mount, yellow line), the one place a shadow is used. A dot on each measured area with a white tooltip giving its value for the selected observation. No boxes, heatmap or score.
- **Store** (`Store.tsx`): product photos always sit on white, in every theme. Every store page carries the yellow "Demo store" tag. No ratings, discounts or urgency.
- **History table**: becomes stacked rows on phones. There is no trend line, because the values are uncalibrated and not comparable between photos.

## Motion

200 to 220 ms ease-out fades and dialog rise. Off with `prefers-reduced-motion` or the in-app setting.

## Icons

lucide-react, stroke 2. No emoji.