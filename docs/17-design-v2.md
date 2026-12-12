# 17. Design, second pass

> Superseded where it differs: `07-design.md` as Miriam rewrote it on Sat 12 Dec (third pass: colour, typeface, depth, top navigation, motion, the inbox list) wins over this file on every point where the two disagree.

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

Superseded (third pass): the family is Instrument Sans, weights 400 to 700, no width axis. See
`07-design.md`, section 3.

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

## 9. What exists

Built on `lead/polish`: `tailwind.config.ts`, `web/src/styles/tokens.css`, every file in
`web/src/ui/`, and the pages `/`, `/lab/ui`, 404. Open `/lab/ui` to see each item below in its
states. Page work imports from `@/ui` and uses the classes by name; nothing here needs copying.

### 9.1 Values that moved (same names)

| Name | Now |
|---|---|
| `text-display` … `text-figure-sm` | the scale of section 2. Each class is the whole style: size, line, weight, tracking and width (`text-display` 112% and balanced, `text-h1` 104%, `text-figure-*` 87% with lining figures). `text-micro` is uppercase by itself |
| body default | 14 / 20, weight 420, lining figures |
| `rounded-sm` / `md` / `lg` | 6 / 10 / 14 px |
| `.figure`, `.tabular` | condensed, proportional lining figures. No `tabular-nums` anywhere; right-align columns of amounts |
| `max-w-content`, `w-col-content` | 1120 px column (1184 with the margins). `PageShell` applies it |
| `duration-move` | 320 ms (`duration-press` 150, `duration-travel` 900 unchanged) |
| `lift-1`, `lift-2`, `lift-3` | same fill and ring, plus a faint light from the top edge; `lift-3` carries the violet floor shadow |

New tokens: `bg-tint-1` / `tint-2` / `tint-3` (white at 4, 7 and 11%: rest, hover and pressed fills on any
surface), `border-state-ok-rule`, `border-state-no-rule`, `z-grain` (30, between the page and the scrim).

### 9.2 Classes

Texture and structure:

| Class | Use |
|---|---|
| `tex-grain` | the fixed grain layer. `PageShell` mounts it once; do not add another |
| `tex-light` | the two fixed lights behind the page; `data-register="stage"` doubles them and makes them drift. Mounted by `PageShell` |
| `tex-dots` | the dot grid, absolutely positioned and masked. `PageShell` mounts it on stage pages. Inside a panel: a `relative overflow-hidden` parent and `style={{ zIndex: 0 }}` on the grid |
| `rule-fade` | a divider that fades at both ends: `<div aria-hidden className="rule-fade" />` between sections |
| `rule-fade-right` | a hairline that starts solid and fades to the right (what `Overline rule` draws) |
| `light-card` | pointer light on any element: add the class and spread `usePointerLight()` on it. Uses `::after`. `Surface light` and `LightCard` do both for you |
| `nudge` | on an arrow or chevron: it moves 2 px when the nearest `group`, link or button is hovered |
| `field` | a single-line input or select: 36 px, `surface-2`, ring, violet ring and halo on focus. Add `field-area` for a multi-line one. `aria-invalid="true"` turns the ring red |
| `btn-ink`, `btn-ghost`, `btn-quiet`, `btn-danger` | the four button fills. Use `Button`; the classes are for the rare element that cannot be one (the stepper's keys) |
| `seg-track`, `seg-thumb` | the track and the sliding thumb of a segmented control. Use `Segmented` |
| `topbar` | the translucent bar with blur and a hairline. Used by `PageShell`; reuse for a sticky bar inside a page |
| `hit-44`, `hit-up` | unchanged: an invisible 44 px hit area around a smaller control |

Rows inside one panel: `Surface padding="none"` with `divide-y divide-rule-1` on the list, each row
`px-4 py-3 min-h-[56px]`; column heads are `Overline as="span"` in a row above with `border-b border-rule-1`.

Motion (all honour reduced motion; none needs JavaScript):

| Class | Use |
|---|---|
| `settle` | on the parent of a page section or list: its direct children ease in, 40 ms apart, 8 steps at most. `data-solid` on the same element: transform only, for content that replaces a skeleton. Or use `Stagger` |
| `settle-item` | one element that settles on its own; set its place with `style={{ '--i': 3 }}` |
| `rise` | something new on a page that was already there (a banner, a result, a tray) |
| `pop` | a pill, a badge, a tick that just appeared |
| `route-in` | the incoming page. `PageShell` puts it on `main`; do not add it again |
| `row-in` | on a row that arrived or changed while the viewer watched: a violet wash for 500 ms, gone in 900. Give the row a changing `key` to replay it. Uses `::before` |
| `press` | on anything clickable that is not a `Button`, `Chip` or interactive `Surface`: scale 0.97 while pressed, and it carries the 150 ms hover transitions for fill, ring and colour |
| `meter` + `meter-fill` | a track and its fill; the fill reads `--meter` (0 to 1) and needs a background class. Use `Meter` |
| `shimmer` | the skeleton fill with its slow band. Use `Skeleton` |
| `sheen` | the wrapper of the `Sheen` component (it needs that component's inner structure) |
| `sign` | an empty overlay inside a `relative` row: `<span aria-hidden className="sign" />`; a gold band crosses the row once. Mount it at the moment of acceptance, next to `SignTick` |
| `tick-draw` | on an svg `path` with `pathLength={1}`: it draws itself in 380 ms. `SignTick` is that tick |
| `anim-pulse`, `anim-pulse-twice`, `anim-fade-in`, `anim-fade-out`, `anim-rise-in`, `anim-sink-out` | first-pass names, kept |

Entrances animate `translate`, `scale` and `opacity`, never `transform`, so an element keeps its own
Tailwind transform utilities while it enters; none fills forwards.

### 9.3 New components (`@/ui`)

| Export | Use |
|---|---|
| `usePointerLight()` | `const light = usePointerLight(); <div className="light-card …" {...light} />`. Writes `--px` and `--py`; no state |
| `LightCard` | a clickable card with pointer light: `Surface` at level 2, `interactive`, `light`. Same props as `Surface`. For roster, concept and role cards and inbox rows |
| `CountUp` | `<CountUp value={302} from={0} />`: a whole number that counts to its value in 600 ms; a later change tweens from the number on screen. `format`, `durationMs`, `delayMs`, `align`. The box keeps the final width |
| `useCountUp(target, { from, durationMs, delayMs })` | the same tween as a hook, for a number that is drawn another way |
| `Meter` | `<Meter label="Budget in offers" value={used} max={budget} tone="money" size="md" />`. `tone`: `neutral`, `match`, `money`. `label` is required (accessible name); `valueText` for how it is read |
| `Sheen` | `<Sheen>Reading the brief</Sheen>`: words for work in progress, with a band of light crossing every 1.8 s. Text colour comes from the component; size from `className` |
| `Overline` | `<Overline>Terms</Overline>`: the 11 px capital label above a group. `as` (`h2`, `h3`, `span`, `th`, …), `rule` (a fading hairline to the right), `trailing` (a count or control at the right end) |
| `Stagger` | `<Stagger className="grid gap-3">…</Stagger>`: the `settle` class as a component. `as`, `solid` |
| `PhoneFrame` | `<PhoneFrame width={220} caption="…"><video className="h-full w-full object-cover" /></PhoneFrame>`: the 9:16 frame for generated previews |
| `Segmented` | `<Segmented label="Language" value={lang} onChange={setLang} items={[{ value: 'ro', label: 'RO' }, …]} />`: a radio group in one track with a sliding thumb. `size` `sm` (28 px) or `md` (32 px); items may carry an `icon`. Arrow keys move the choice |
| `SignTick` | `<SignTick className="text-state-ok" />`: the tick that draws itself. Mount it when the offer turns accepted |

### 9.4 Changed primitives (props kept, these added)

| Primitive | What is new |
|---|---|
| `Button` | sizes are 28 / 32 / 38 px. `shape="pill"` for stage pages; the default `tool` has the control radius. Icons are drawn at 15 px whatever size is passed; `iconRight` nudges on hover |
| `Surface` | `padding` is 0 / 12 / 16 / 20 px. `light` adds pointer light. `interactive` now lifts the fill one step on hover and presses |
| `Chip` | 24 px with 12 px text (`md`), 28 px with 13 px (`lg`), `rounded-sm`. A chip with `onClick` has hover and pressed states |
| `Money` | `countUp`: a changed amount counts to the new one in whole euros. `countFrom={0}` counts when it first appears |
| `StatusPill` | 20 px (`sm`) and 24 px (`md`), 12 px text. Pops when the status changes while on screen |
| `FitTag` | the word with a three-step meter. Pair it with `Meter tone="match"` where a card has room |
| `Tabs` | 40 px strip, 13 px labels, one violet underline that slides between tabs |
| `TextArea` | `size="lg"` (16 px, for the brief), `bare` (no fill or ring: inside a composer panel that draws them), `hideLabel` (label kept as the accessible name), `hideCounter` (the page shows the count elsewhere) |
| `EmptyState` | `icon`: a 16 px glyph in a small well above the sentence |
| `Skeleton` | shimmer instead of a pulse |
| `Sheet` | floats 8 px inside the window; 440 px (`md`) or 600 px (`lg`); header and footer bars with hairlines |
| `Dialog` | 400 px (`sm`) or 720 px (`md`); the footer is a bar |
| `Paper` | body text 15 / 24; the rest as before |
| `PageShell` | `register="stage"` for stage pages (stronger drifting lights, dot grid); default `tool`. The bar is 48 px: a sticky element inside a page sits at `top-12` or lower. `main` keeps `px-4 md:px-8`, with `pt-7 pb-10`. The Studio item is active on `/studio` from the path; `area` stays `brand`, `inbox` or `neutral` |

### 9.5 Notes for page work

- A stage page: `<PageShell register="stage" …>`, one `text-display` headline, lead at `text-body-lg text-fg-2`,
  buttons with `shape="pill"`. `/` (`web/src/app/RoleEntry.tsx`) is the worked example, including a card
  whose link keeps its own words as the accessible name while the whole card takes the click.
- Two columns from 1150 wide: `grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]`.
- The grain is drawn in normal blending at 4.5%, not as an overlay: an overlay shows nothing on true black.
- The meter's fill slides in from the left (a transform), which keeps its round cap; it reads the same as a scale from the left.
- `row-in` uses `::before` and `light-card` uses `::after`, so one row can carry both. `hit-44` also uses
  `::before`: do not put `row-in` on the same element as `hit-44`.
- The match visual still paints its own black background and its captions at the first-pass sizes
  (`web/src/viz/matchfield.css`); only its figure rule was changed here.
