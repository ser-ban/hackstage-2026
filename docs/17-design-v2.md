# 17. Design, second pass

Sat 12 Dec, 13:30. Serban's verdict on the first pass: static pages, big text, default containers,
no texture, no motion. He is right, and the cause is `07-design.md`: it carried a landing page's
reading sizes into a working tool and asked for no motion outside the Field.

This file wins over `07-design.md` wherever they disagree. Token names and the props of every
primitive in `@/ui` stay as they are (additions only), so pages keep compiling while they are restyled.

## 1. What changes, in one screen

| Was | Is |
|---|---|
| One register: 16 to 18 px body, 36 px page titles, 52 px buttons | Two registers. **Stage** for `/`, the composer before a brief is sent, and the studio header. **Tool** for everything else: 14 px body, 24 px page titles, 32 px controls |
| "Nothing under 16 px" for the projector | Dropped. The demo runs at 125 to 150% browser zoom. Every layout holds at a 1150 px wide viewport |
| Flat black, grey boxes | Black that reads as a surface: grain, two fixed light sources, hairlines that fade, an inner top highlight on every panel |
| Pages appear | Pages arrive. Lists settle in order, new rows announce themselves, numbers count, work in progress shimmers, controls give under the pointer |
| Slashed tabular zeros in every amount | Proportional lining figures, condensed. No slashed zero anywhere |
| Content hugging the top-left, the rest of the viewport empty | Composed pages: a column grid, a side column that earns its place, and a deliberate empty state when there is little data |

## 2. Type

Family stays Mona Sans Variable with the width axis (`wdth.css`). Check in the browser that
`font-stretch` takes effect: a 112% headline must be visibly wider than a 100% one.

| Style | Size / line | Weight | Width | Tracking | Register and use |
|---|---|---|---|---|---|
| `display` | clamp(40px, 4.6vw, 68px) / 0.96 | 640 | 112% | -0.035em | Stage only, one per page, `text-wrap: balance` |
| `h1` | 24 / 28 | 600 | 104% | -0.025em | page title in the tool |
| `h2` | 16 / 22 | 600 | 100% | -0.01em | section title, sheet and dialog title |
| `h3` | 14 / 20 | 600 | 100% | -0.005em | card and row title |
| `body-lg` | 16 / 25 | 420 | 100% | -0.005em | the brief as written, AI reasons, stage lead text |
| `body` | 14 / 20 | 420 | 100% | 0 | default |
| `label` | 13 / 18 | 480 | 100% | 0 | metadata, helper lines, table cells |
| `micro` | 11 / 14 | 560 | 100% | +0.07em, uppercase | overlines, column heads, the AI mark |
| `figure-xl` | 34 / 36 | 580 | 87% | -0.02em | the one decisive amount on a screen |
| `figure-lg` | 22 / 26 | 580 | 87% | -0.02em | key numbers |
| `figure-md` | 15 / 20 | 580 | 87% | -0.01em | amounts in rows |
| `figure-sm` | 13 / 18 | 560 | 87% | 0 | line items |

Figures: `font-variant-numeric: lining-nums` without `tabular-nums` (the bundled tabular zero is
slashed and no feature removes it). Columns of amounts are right-aligned. A number that counts up
sits in a box with `min-width` in `ch` so its neighbours do not move.

Overlines are the tool's quiet structure: a `micro` label in `fg-3` above each group ("BRIEF",
"TERMS", "WHY THIS FITS"), never a 14 px grey sentence.

## 3. Shape and density

| Thing | Value |
|---|---|
| Radii | `radius-sm` 6 (chips, tags, inputs' inner wells), `radius-md` 10 (controls, cards, rows), `radius-lg` 14 (sheets, dialogs, hero panels), `radius-full` for avatars, status pills and stage buttons only |
| Button heights | 32 default, 28 small, 38 large. One large button per page at most. Text 13 px, weight 560. Tool buttons use `radius-md`; stage buttons stay pills |
| Inputs | 36 high single line, text 14, fill `surface-2`, ring `rule-2`, focus: ring `match-rule` plus a 3 px `match-wash` halo |
| Chips | 24 high, 12 px text, `radius-sm`. A chip that is a choice shows a pressed state |
| Rows | 52 to 60 high, 12 px vertical padding, hairline between rows inside one panel instead of a gap between boxes |
| Card padding | 16, or 20 for a hero panel |
| Top bar | 48 high, translucent `surface-0` at 72% with `backdrop-filter: blur(14px) saturate(140%)`, hairline below |
| Content column | max 1120, centred. Two columns from 1150 wide: main 1fr, side 340 to 380 |

Primary action: ink on black (`fg-1` fill, black text) with an inner top highlight. Never violet.
Violet stays for match, live and the active choice; gold stays for money.

## 4. Surface and texture

1. **Grain.** One fixed, pointer-transparent layer over the whole app: SVG `feTurbulence` noise as a
   data URI, `opacity: 0.05`, `mix-blend-mode: overlay`.
2. **Light.** Two fixed radial gradients behind the content: violet at the top left
   (`rgba(124,106,247,0.10)`, 700 px), gold at the top right (`rgba(232,184,76,0.05)`, 600 px).
   On stage pages they are twice as strong and drift slowly (40 s loop, transform only).
3. **Panels.** `lift-1` and `lift-2` keep their fill, ring and inner highlight. The rule in `07`
   that no shadow is tinted is lifted for one case: a `lift-3` floating element may carry
   `0 24px 60px -40px rgba(124,106,247,0.35)`.
4. **Pointer light.** Interactive cards (role cards, roster cards, concept cards, inbox rows) track
   the pointer with two CSS variables and show a soft radial wash plus a lit edge (a masked
   1 px border gradient). One hook, `usePointerLight`, in `web/src/ui/`.
5. **Rules.** Section dividers fade out at both ends. Inside a panel, hairlines run edge to edge.
6. **Dot grid.** Stage pages carry a faint dot grid (1 px dots, 24 px pitch, `rule-1`) masked by a
   radial gradient so it fades before the edges.

## 5. Motion

One vocabulary. Transform and opacity only. Everything honours `prefers-reduced-motion`
(instant, no delays). Nothing loops except work in progress and the stage light.

| Name | What | Values |
|---|---|---|
| `settle` | children of a page or list ease the last few pixels into place, in order | translateY 6 px to 0, 320 ms, `ease-stage`, 40 ms stagger, cap at 8 steps. Content is visible from frame one when it replaces a skeleton |
| `rise` | something new on a page that was already there | opacity 0 and translateY 8 px, 220 ms |
| `pop` | pills, badges, a tick | scale 0.94 and opacity 0, 180 ms |
| `row-in` | a row that arrived or changed while you watched (new offer, status change) | `match-wash` background held 500 ms then fading over 900 ms |
| `count` | a number that changed | tween 600 ms `ease-stage`, whole euros |
| `meter` | a bar's fill | scaleX from the left, 700 ms, 120 ms delay |
| `sheen` | words that describe work in progress ("Reading the brief") | a light band crossing the text, 1.8 s linear loop |
| `shimmer` | skeletons | 2.8 s linear loop, low contrast |
| `press` | every button and clickable card | `active: scale(0.97)` in 75 ms, back in 150 ms |
| `route` | moving between pages | the outgoing page is not animated; the incoming one fades from 0.6 and rises 8 px in 220 ms |
| `tab` | Tabs, segmented choices | one indicator that slides between options (framer-motion `layoutId`), 260 ms |
| `sign` | the moment an offer is accepted | a gold sheen crosses the row once, the tick draws itself (stroke-dashoffset, 380 ms) |

Hover on anything clickable changes something within 150 ms: fill one step up, ring one step
brighter, an arrow that moves 2 px.

## 6. Pages

Each page is composed for 1440 x 900 at 100% and checked at 1150 x 720 (the demo at 125%).
No page leaves the bottom half of the viewport as plain black: either the layout fills it or a
designed empty state sits there.

- **Top bar.** Mark and name at 14 px weight 600; the area as a segmented control (Brand, Inbox,
  Studio) with a sliding indicator instead of an "Open the inbox" button; identity as a 24 px
  avatar with name and role in 12 px; the connection state as a dot.
- **Entry `/`.** Stage. The Field runs full width behind the content, masked at the edges. Overline,
  display headline, lead at `body-lg`. Three role cards in a row: icon, `h2` title, one line at
  `label`, an arrow that moves on hover, pointer light. A stats line under them with counted numbers.
- **Composer `/brand`.** Stage until a brief is sent. The textarea lives in one raised composer
  panel: field on top, a footer bar inside the panel with the counter, the language toggle and the
  primary button. Templates and samples sit under it as one compact row each with an overline.
  The Field sits in its own framed panel on the right with a caption. After sending, the page
  moves to the tool register: the brief collapses to a quoted strip and the shortlist takes the space.
- **Shortlist and offers.** Cards in a grid with pointer light; fit as a small meter, not only a
  word; evidence chips at 12 px. The budget is a meter (used in gold, left in `rule-2`) with counted
  amounts. Offers are rows in one panel with column heads at `micro`.
- **Inbox.** Left list: rows in one panel, hairlines between, the selected row marked by a 2 px
  violet bar on its left and a one-step-up fill. Right: the offer as a document-like panel with
  overlines, the money breakdown as the side column, actions in a bar pinned to the panel's foot.
- **Deal summary, content plan, studio.** Same grid. Generated previews play inside a phone frame
  (9:16, `radius-lg`, ring, a soft floor shadow). Concept cards are three columns; the approved one
  carries a gold hairline.

## 7. What must not change

Routes, data, API calls, state machines, copy strings (a string may be shortened only if it still
passes `16-copy-rules.md`), accessible names and roles the tests rely on, keyboard paths, focus
rings, the reduced-motion path, and contrast (text stays on `fg-1` to `fg-3`, 4.5:1 or better).
`pnpm verify` stays green. No new package: `framer-motion` and `lucide-react` are already here.

## 8. Reference

Serban pointed at two of his own products for the bar to meet: the Lyren landing page (same
palette and typeface as here) and an internal recruiting tool (dense app register, motion
vocabulary). They were read for the level of finish. No code, asset or copy was taken from either.
