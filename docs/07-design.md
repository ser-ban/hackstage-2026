# 07. Design

> **Superseded in part (Sat 12 Dec, second pass).** `17-design-v2.md` wins wherever it and this file
> differ: the type scale, radii, control sizes, the figure rule (no tabular figures), texture, motion,
> the top bar and the page layouts. Token names, Tailwind keys and the props of the primitives below
> are unchanged; `17`, section 9 lists what was added and the values that moved.
>
> **Third pass (Sat 12 Dec, Miriam, who decides the look).** Colour, typeface, depth, the top
> navigation and motion are as written in this file: section 1, 2.2, 2.6, 3, the Accent rule in
> section 5, and sections 7 (Top navigation) and 8 (Motion). Where `17` says otherwise on those
> points, this file wins. `19-frontend-reference.md` tells how it got here.

Purpose: the one visual language of the app, stated as exact values and fixed component signatures, so three people and their agents produce screens that look like one product on a venue projector.

Read by: the lead (types the tokens into `web/src/styles/` and the Tailwind theme, builds `web/src/ui/`), BRAND and INBOX (use the primitives and never restyle them), VIZ (colours, type and motion of the Field). Where this file and `00-decisions.md` disagree, `00-decisions.md` wins.

Originality (A2): the direction is the captain's (near black, one typeface, one accent with strict uses). Every name, value and sentence here was written for this project. No stylesheet, class name or component from any earlier codebase is used or opened.

## 1. Direction in five lines

1. Near-black page (`#0F0F0F`). Depth comes from three raised grey steps, rounded corners and soft black shadows. No glow, no blur, no tinted shadow.
2. One typeface, Instrument Sans, weights 400 to 700, served from `web/src/styles/fonts/` and named once, in the token `--font-sans`. No CDN, no second family, no monospace.
3. Black and white with one accent, gold `#C9B37E`. Gold marks the primary action of a view, the active or selected state, a fit, a money amount and keyboard focus. Everything else is white and grey.
4. The primary button is the accent with dark text (`#0F0F0F`, never white); every other button is a hairline pill.
5. One curve, four durations (section 8). Money does not move.

## 2. Tokens

How tokens exist in code (described, not coded): each row is one CSS custom property declared on `:root` in `web/src/styles/tokens.css`, named `--<token>`. The Tailwind 3.4 theme references the variables, so a class and a variable always agree. The theme **replaces** Tailwind's default colour palette (only `transparent`, `current`, `black`, `white` and the tokens below exist), so a default palette class (a stock purple or amber) cannot be used by accident. Opacity modifiers on token colours are not supported and not used: every wash and hairline is its own token. Spacing keeps Tailwind's default 4 px scale. Tailwind key names are given in the last column.

### 2.1 Surfaces, text, lines

| Token | Value | Used for | Tailwind key |
|---|---|---|---|
| `surface-0` | `#000000` | the page, the Field's background | `colors.surface.0` |
| `surface-1` | `#0b0b0d` | elevation 1: panels, the top bar, list rows | `colors.surface.1` |
| `surface-2` | `#141417` | elevation 2 and 3: cards, sheet, dialog, toast | `colors.surface.2` |
| `surface-3` | `#1c1c20` | wells: inputs, hover fill, skeleton base, disabled button | `colors.surface.3` |
| `fg-1` | `#f4f3f7` | primary text, key numbers, the ink button fill (19:1 on black) | `colors.fg.1` |
| `fg-2` | `#c9c7d1` | secondary text, body copy in cards (12:1) | `colors.fg.2` |
| `fg-3` | `#9a98a6` | labels, metadata, placeholders (7:1) | `colors.fg.3` |
| `fg-4` | `#7d7b88` | hints and disabled text only; never something said on stage (5:1) | `colors.fg.4` |
| `rule-1` | `rgba(255,255,255,0.08)` | hairline around elevation 1, table row dividers | `colors.rule.1` |
| `rule-2` | `rgba(255,255,255,0.14)` | hairline around elevation 2 and 3, input border | `colors.rule.2` |
| `rule-3` | `rgba(255,255,255,0.28)` | input border on hover and focus-within, ghost button border | `colors.rule.3` |
| `focus` | `#f4f3f7` | the focus ring (2 px, 2 px offset). Neutral on purpose: focus is not a match | `colors.focus` |
| `scrim` | `rgba(0,0,0,0.72)` | behind Sheet and Dialog | `colors.scrim` |

### 2.2 The accent (gold)

One accent, written once in `web/src/styles/tokens.css`. No component writes the hex.

| Token | Value | Used for | Tailwind key |
|---|---|---|---|
| `accent` | `#C9B37E` | the fill of the primary button and of the navigation's call to action; accent text, lines, the active marker, the focus ring | `colors.accent.DEFAULT` |
| `accent-hover` | `#D6C293` | the accent fill under the pointer | `colors.accent.hover` |
| `accent-pressed` | `#B39E6C` | the accent fill while pressed | `colors.accent.pressed` |
| `accent-soft` | `rgba(201,179,126,0.14)` | the tint behind a selected card, chip or row | `colors.accent.soft` |
| `on-accent` | `#0F0F0F` | text and icons on the accent. White on gold is about 2:1 and is never used | `colors['on-accent']` |

Two families of older names point at the same colour, by meaning, so screens need no change: `match`, `match-fg`, `match-rule` (a fit, the active choice) are `accent`; `match-wash` is `accent-soft`; `money` and `money-rule` are `accent`; `money-wash` is `accent-soft`. `focus` is `accent`. On Paper (a light surface) amounts and the focus ring are `doc-fg`: gold is too light to read on white.

There is no purple, violet or lilac anywhere: no value, no token, no class.

### 2.3 Top navigation tokens

`nav-h` 64 px; `nav-bg` `#0F0F0F`; `nav-hover` `#161618`; `nav-active` `#1C1C1F`; `nav-pressed` `#121214`; `nav-rule` `#272727`; `nav-fg` `#C9C9D1`; `nav-fg-strong` `#FFFFFF`; `nav-live` is `state-ok` (`#4CCB8F`). Rules in section 7.

### 2.4 Offer status colours

Status is never carried by colour alone: every pill has a fixed word and a fixed glyph.

| Status | Text | Fill | Border | Glyph | Token names |
|---|---|---|---|---|---|
| `sent` | `fg-2` | none | `rule-2` | arrow up-right | uses neutrals |
| `viewed` | `fg-2` | `surface-3` | none | eye | uses neutrals |
| `countered` | `#000000` | `fg-1` | none | two opposed arrows | uses neutrals (inverted pill: a number is on the table and someone must answer) |
| `accepted` | `#4ccb8f` | `rgba(76,203,143,0.14)` | none | check | `state-ok`, `state-ok-wash` |
| `declined` | `#f2766b` | `rgba(242,118,107,0.14)` | none | cross | `state-no`, `state-no-wash` |

`state-no` is also the only error colour (ErrorState icon, invalid input border, danger button). There is no warning colour: thin-coverage, fallback and saved-result notices use `Banner`, which is neutral ink in both tones.

### 2.5 Paper set (documents)

| Token | Value | Used for | Tailwind key |
|---|---|---|---|
| `doc` | `#f5f4f0` | the sheet of a contract or invoice | `colors.doc.DEFAULT` |
| `doc-fg` | `#16161a` | text on paper | `colors.doc.fg` |
| `doc-fg-2` | `#55545c` | secondary text on paper (6.8:1) | `colors.doc.fg2` |
| `doc-rule` | `rgba(22,22,26,0.14)` | table lines on paper | `colors.doc.rule` |
| `doc-band` | `#eae8e1` | table header band, totals band | `colors.doc.band` |
| `doc-money` | `#8a6410` | the total label and the 2 px rule above the total on paper (gold `#e8b84c` is illegible on paper) | `colors.doc.money` |

### 2.6 Radii, spacing, elevation, motion, layers

| Token | Value | Used for |
|---|---|---|
| `radius-sm` | 8 px | inputs, skeleton lines, small wells |
| `radius-md` | 12 px | cards, panels, list rows |
| `radius-lg` | 18 px | sheet, dialog, toast, floating things |
| `radius-full` | 999 px | buttons, chips, pills, avatars |
| `radius-doc` | 3 px | Paper (documents are nearly square) |
| spacing | 4 px unit; allowed steps 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80 | gap inside a card 12 or 16; card padding 20 (24 from 1440 wide); gap between cards 24; section gap 40 or 48 |
| `lift-1` | fill `surface-1` (`#161618`); a hairline at 6% white; a lit top edge; a soft black shadow | a panel on the page |
| `lift-2` | fill `surface-2` (`#1C1C1F`); the same, with a deeper shadow | a card on a panel or on the page; a clickable `lift-1` under the pointer |
| `lift-3` | fill `surface-2`; the deepest shadow | sheet, dialog, toast, sticky offer tray |
| `ease` (also `ease-stage`) | `cubic-bezier(0.16, 1, 0.3, 1)` | every transition and animation |
| `dur-press` | 120 ms | press down, the focus ring, exits |
| `dur-quick` | 180 ms | hover, colour, small state changes, menus opening |
| `dur-move` | 240 ms | release after a press, selection, route content |
| `dur-panel` | 320 ms | panels, sheets, accordions, the sliding marker |
| `dur-long` (also `dur-travel`) | 480 ms | the ceiling: a bar filling from zero, once |
| `layer-sticky` | 10 | top bar, sticky offer tray |
| `layer-fly` | 20 | FlyIn while travelling |
| `layer-scrim` | 40 | scrim |
| `layer-sheet` | 50 | Sheet |
| `layer-dialog` | 60 | Dialog |
| `layer-toast` | 70 | Toast |

Elevation is three levels and no more. Shadows are black, never tinted, and never a glow. A clickable panel takes the next level's shadow under the pointer.

## 3. Type

Family: the token `--font-sans`, which is `"Instrument Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`. Two woff2 files (Latin and extended Latin, for ă, ș, ț) in `web/src/styles/fonts/`, loaded by two `@font-face` rules at the top of `tokens.css`; `fonts/README.md` has the source and the licence. The typeface has one axis, weight, from 400 to 700: body text is 400, labels 500, titles 600 or 700. Nothing is set above 700 or below 400, and there is no width axis (no `font-stretch`). Sizes are in `tailwind.config.ts`; the weight and width columns of the table below are superseded by this paragraph. Titles stay in capitals.

| Style | Size / line height | Weight | Width | Tracking | Used for |
|---|---|---|---|---|---|
| `display` | 56 / 56 px | 640 | 110% | -0.03em | one per surface at most: the role entry and the composer headline |
| `h1` | 36 / 40 | 600 | 100% | -0.025em | page title |
| `h2` | 24 / 30 | 600 | 100% | -0.015em | section title, sheet and dialog title, creator name on a card |
| `h3` | 19 / 26 | 600 | 100% | -0.01em | card title, row title |
| `body-lg` | 18 / 28 | 420 | 100% | 0 | the brief text, AI reasons, anything read aloud |
| `body` | 16 / 24 | 420 | 100% | 0 | default |
| `label` | 14 / 20 | 520 | 100% | +0.005em | metadata, chips, table headers. Never the subject of a spoken line |
| `micro` | 12 / 16 | 600 | 100% | +0.05em, uppercase | the AiMark badge and overlines only |
| `figure-xl` | 44 / 48 | 580 | 88% | -0.02em | the one decisive amount of a screen |
| `figure-lg` | 28 / 34 | 580 | 88% | -0.02em | key numbers; the minimum for any number named on stage |
| `figure-md` | 20 / 26 | 580 | 88% | -0.01em | amounts in rows and cards |
| `figure-sm` | 16 / 24 | 560 | 88% | 0 | line items in a breakdown or invoice table |

Numbers: every amount and every count that can change uses tabular lining figures (`font-variant-numeric: tabular-nums lining-nums`), so digits do not shift when a value updates. Money format: euro sign, `en-GB` grouping, no decimals for whole euros, two decimals otherwise: `€4,000`, `€82.50`. A negative is a true minus sign: `−€90`. Follower counts are short: `48k`, `1.2M`. Counts in sentences use grouping: `2,940`.

Stage minimums (MUST): nothing the presenter talks about is under 16 px; key numbers are 28 px or more (`figure-lg`): the budget line on the tracker, the amounts of the drawer's totals line and the counters on the booking summary are key numbers, their labels may be smaller; no meaning is carried by text below `fg-3` or by opacity under 0.55; text on `surface-*` uses `fg-1` to `fg-3` only. Rehearse at 125% browser zoom on a 1920 x 1080 output.

## 4. Primitives (`@/ui`, source in `web/src/ui/`)

This section is the only definition of the primitives' names and props; other documents point here.

Built by the lead as unstyled stubs with these signatures in the skeleton (10:30), styled later without signature changes. Builders import from `@/ui` and never copy or restyle them. Every primitive accepts `className` (merged last); none fetches data. Types are TypeScript in prose; shared types (`Evidence`, offer status) are the ones in `04-contracts.md`.

The exports of `@/ui` are exactly these 25, in stub order, plus the helper `monogram(id, name)`, which stays an export next to `Avatar`:

| # | Export | Purpose |
|---|---|---|
| 1 | `Button` | every action; ink, ghost, quiet, danger |
| 2 | `Surface` | the three elevations |
| 3 | `Avatar` | generated monogram from `id` and `name`; no image. The helper `monogram(id, name)` is exported next to it |
| 4 | `Chip` | a small fact or a toggle; two sizes |
| 5 | `Money` | every euro amount, from integer cents |
| 6 | `AnchorLabel` | "Rate card, from" or the fixed estimate sentence |
| 7 | `StatusPill` | offer status and whose turn, worded for the viewer |
| 8 | `FitTag` | Strong / Partial / Loose, from the contract field `fitLevel` |
| 9 | `AiMark` | the "AI" label on every model-written sentence |
| 10 | `Skeleton` | the loading look |
| 11 | `Sheet` | drawer with a sticky footer |
| 12 | `Dialog` | short confirmation, or one document preview |
| 13 | `Tabs` | a strip of tabs with optional counts |
| 14 | `Stepper` | price in 50 EUR steps or quantity 1 to 3 |
| 15 | `TextArea` | multi-line text with a label and a length limit |
| 16 | `PlatformIcon` | Instagram, TikTok, YouTube glyph |
| 17 | `EvidenceChips` | the server's evidence items as chips |
| 18 | `Quote` | the brief quote block |
| 19 | `EmptyState` | one sentence and at most one action |
| 20 | `ErrorState` | one sentence and "Retry" |
| 21 | `Banner` | view-level notice: coverage, fallback, saved result, demo |
| 22 | `Paper` | the light document sheet, optional watermark |
| 23 | `FlyIn` | moves a child from a viewport point to its place |
| 24 | `PageShell` | the frame of every route |
| 25 | `toast()` | imperative brief notice; host mounted by PageShell |

### Button
Purpose: every action. Renders a native button (or its child when `asChild`).

| Prop | Type | Meaning |
|---|---|---|
| `variant` | `'ink' \| 'ghost' \| 'quiet' \| 'danger'`, default `'ink'` | `ink`: fill `fg-1`, black text, the one primary action of a view. `ghost`: transparent, border `rule-3`. `quiet`: text only. `danger`: border and text `state-no` (Decline) |
| `size` | `'sm' \| 'md' \| 'lg'`, default `'md'` | 36 px with 16 px label and a 44 px hit area (dense rows, never the primary action); 44 px with 16 px label; 52 px with 18 px label |
| `loading` | `boolean` | keeps the width, shows three pulsing dots after the label, blocks clicks |
| `iconLeft`, `iconRight` | `ReactNode` | optional 18 px glyph |
| `asChild` | `boolean` | render the child element with button styling (links) |
| native button attributes | | `type`, `disabled`, `onClick`, ... |

States: rest; hover (`ink`, the accent fill, goes to `accent-hover`; `ghost`'s hairline goes to white); press (scale 0.97 from pointer down, `ink` goes to `accent-pressed`); focus (the 2 px accent ring); disabled (no fill, text `fg-4`); loading. One `ink` button per view.

### Surface
Purpose: the three elevations.

| Prop | Type | Meaning |
|---|---|---|
| `level` | `1 \| 2 \| 3`, default `1` | `lift-1`, `lift-2`, `lift-3` |
| `padding` | `'none' \| 'sm' \| 'md' \| 'lg'`, default `'md'` | 0, 12, 20, 32 px |
| `interactive` | `boolean` | hover raises the ring to `rule-3`; cursor pointer |
| `selected` | `boolean` | the active choice: ring `match-rule`, fill gains `match-wash` |
| `as` | element name, default `'div'` | semantic element |

States: rest, hover (if interactive), selected, focus-visible (if interactive).

### Avatar
Purpose: the only picture of a person or company: a generated monogram. There is no image prop.

| Prop | Type | Meaning |
|---|---|---|
| `id` | `string` | hashed to pick the colour; same id, same colour, everywhere |
| `name` | `string` | initials: first letters of the first two words; one word gives its first two letters; uppercase |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` or a number, default `'md'` | 24, 32, 40, 56, 72 px circle; a number is a diameter in px, for a screen whose own rules give one (the inbox list: 44) |
| `ring` | `'none' \| 'example' \| 'match'`, default `'none'` | `example`: 1.5 px dashed `fg-3` ring (roster-lane profiles). `match`: 2 px solid `match` ring (a winner, a selected profile) |

Colour rule: FNV-1a 32-bit hash of `id`, modulo 10, into ten fixed hues: 0, 18, 95, 140, 165, 190, 210, 225, 75, 350 degrees; fill `hsl(h 32% 22%)`, initials `hsl(h 60% 84%)`, weight 600. The palette has no hue between blue and red (no purple, magenta or pink) and none near the accent's gold, so an avatar can never read as "matched" or "money". The same file exports `monogram(id, name)` returning `{ initials, fill, text }` so the Field can draw identical monograms on canvas.

### Chip
Purpose: a small fact (niche, city, tier, parsed brief field, quoted evidence, a sample brief's label) or a toggle.

| Prop | Type | Meaning |
|---|---|---|
| `tone` | `'neutral' \| 'match' \| 'evidence'`, default `'neutral'` | `neutral`: `surface-3`, `fg-2`. `match`: `match-wash`, `match-fg` (a parsed field that drove the match). `evidence`: hairline border, text in quotation marks |
| `icon` | `ReactNode` | optional 14 px glyph |
| `selected` | `boolean` | only with `onClick`: the active choice, the accent |
| `onClick` | `() => void` | makes it a toggle button with `aria-pressed` |
| `size` | `'md' \| 'lg'`, default `'md'` | `md`: 28 px high, `label` type (14 px). `lg`: 36 px high, `body` type (16 px), for the parsed brief chips, which are read on stage |

Chips are read-only facts unless `onClick` is given; there is no remove or edit control (the parsed chips cannot be edited). States: rest, hover and focus (if clickable), selected.

### Money
Purpose: every euro amount on every screen. No amount is ever rendered another way.

| Prop | Type | Meaning |
|---|---|---|
| `cents` | `number` | integer euro cents, as on the wire |
| `size` | `'sm' \| 'md' \| 'lg' \| 'xl'`, default `'md'` | `figure-sm` to `figure-xl` |
| `tone` | `'plain' \| 'gold' \| 'muted'`, default `'plain'` | `fg-1`; `money`; `fg-3` |
| `negative` | `boolean` | prefix a true minus (withholding, commission) |
| `strike` | `boolean` | struck through, `fg-3`: a superseded amount after a counter |

States: static. When `cents` changes the new value cross-fades in `dur-press`; digits never roll or count up.

### AnchorLabel
Purpose: says what kind of number a price anchor is. Sits directly beside or under the `Money` it describes; an estimate is never shown without it.

| Prop | Type | Meaning |
|---|---|---|
| `kind` | `'rate_card' \| 'estimate'` | the profile's or offer's `anchorKind`, passed straight through |
| `short` | `boolean` | compact form for cards |

Fixed text, never reworded: `rate_card` renders **"Rate card, from"** (placed before the amount; identical in short form). `estimate` renders **"Estimate from public audience data. Not a quote."** (placed under the amount); its short form is "Estimate. Not a quote." with the full sentence as title and accessible name. Any screen that uses the short form shows the full sentence at least once (footer or drawer). `label` type, `fg-3`. Never gold, never an AiMark: the estimate is a formula, not model text.

### StatusPill
Purpose: the state of an offer and whose turn it is, identical in the tracker and the inbox.

| Prop | Type | Meaning |
|---|---|---|
| `status` | `'sent' \| 'viewed' \| 'countered' \| 'accepted' \| 'declined'` | the offer's `status`; colours and glyphs from 2.4 |
| `awaiting` | `'manager' \| 'brand' \| null` | the offer's `awaiting`, passed straight through; `null` when the offer is closed |
| `viewer` | `'manager' \| 'brand'` | who is looking; decides the wording |
| `live` | `boolean` | adds a 6 px `match` dot that pulses twice and the word "Live" in `match-fg` before the status word. The screen sets it for 10 s after the offer arrived or changed while the viewer was watching |
| `size` | `'sm' \| 'md'`, default `'md'` | 24 px with `label` type; 32 px with `body` type |

Wording (fixed; the pill owns it, screens never write status text):

| `status` | Brand sees | Manager sees |
|---|---|---|
| `sent` | Sent | New |
| `viewed` | Viewed | Opened |
| `countered` | Countered | Countered |
| `accepted` | Accepted | Accepted |
| `declined` | Declined | Declined |

When `awaiting` is not null a second part follows the word after a middle dot: "Waiting for you" when `awaiting` equals `viewer`, otherwise "Waiting for the manager" or "Waiting for the brand". Example for the brand: "Countered · Waiting for you". At `size="sm"` the second part is dropped and kept as the title.

### FitTag
Purpose: how well a profile fits the brief, in a word, never a number or a percentage.

| Prop | Type | Meaning |
|---|---|---|
| `level` | `'strong' \| 'partial' \| 'loose'` | the item's contract field `fitLevel` (computed by server code, not by the model), passed straight through. Renders "Strong", "Partial" or "Loose" with a three-bar glyph (3, 2 or 1 bars filled) |

`strong`: text `match-fg`, bars `match` (a strong fit is a match, so the accent is allowed). `partial`: `fg-1`. `loose`: `fg-3`. No fill, `label` type, 24 px high. Static.

### AiMark
Purpose: the "AI" label that sits on every sentence a model wrote at run time (A6).

| Prop | Type | Meaning |
|---|---|---|
| `children` | `ReactNode` | optional: the model-written sentence. Rendered right after the badge, on the same baseline: the badge leads the sentence, so a line clamp on the parent can never cut it off and the two cannot be cropped apart |
| `source` | `'ai' \| 'template'`, default `'ai'` | pass the item's `reasonSource` straight through; `template` renders the children with no badge |

The badge: the letters "AI" in `micro` type, `fg-2` on `surface-3`, 20 px high, `radius-sm`, with the title "Written by an AI model from public profile data. Can be wrong." Neutral, never the accent.

### Skeleton
Purpose: the loading look. Spinners do not exist in this app.

| Prop | Type | Meaning |
|---|---|---|
| `shape` | `'line' \| 'block' \| 'circle'`, default `'line'` | text line, card or panel, avatar |
| `width`, `height` | `number \| string` | CSS size; a line defaults to 100% by 1em |
| `lines` | `number` | for `line`: stack this many, the last one at 60% width |

Fill `surface-3` with a slow opacity pulse (1 to 0.6, 900 ms). Static under reduced motion.

### Sheet
Purpose: the drawer (offer drawer over the shortlist). Radix dialog underneath: focus trapped and restored, Esc closes.

| Prop | Type | Meaning |
|---|---|---|
| `open` | `boolean` | controlled |
| `onOpenChange` | `(open: boolean) => void` | |
| `title` | `string` | required; the accessible name and the visible `h2` |
| `description` | `string` | optional line under the title |
| `side` | `'right' \| 'bottom'`, default `'right'` | under 560 px wide it is always bottom |
| `width` | `'md' \| 'lg'`, default `'md'` | 480 or 640 px |
| `footer` | `ReactNode` | sticky action bar; the primary button lives here |
| `children` | `ReactNode` | scrollable body |

### Dialog
Purpose: a short confirmation or a single decision (decline with a note, reset demo state), and the contract preview: one `Dialog` at `size="md"` holding exactly one `Paper` with a `watermark`.

| Prop | Type | Meaning |
|---|---|---|
| `open`, `onOpenChange`, `title`, `description`, `footer`, `children` | as Sheet | |
| `size` | `'sm' \| 'md'`, default `'sm'` | 420 or 720 px wide (never wider than the window minus 48 px); the body scrolls |

### Tabs
Purpose: switches between views of one screen: the inbox views, and the two lanes of the shortlist when the index lane is on. It renders the strip only; the screen renders the panel for `value`.

| Prop | Type | Meaning |
|---|---|---|
| `value` | `string` | the active item's `value` |
| `onChange` | `(value: string) => void` | |
| `items` | `{ value: string; label: string; count?: number }[]` | in display order; `count` is shown after the label in a neutral `surface-3` badge with tabular figures |

One row, `body` type at weight 520, 44 px high. Active tab: `fg-1` with a 2 px `match` underline (the active choice). Others: `fg-3`, `fg-1` on hover. `role="tablist"`; Left and Right move between tabs. The strip scrolls sideways if it does not fit; it never wraps.

### Stepper
Purpose: a number moved in fixed steps. One generic component for the price (in 50 EUR steps) and the quantity (1 to 3); there is no separate price or quantity stepper.

| Prop | Type | Meaning |
|---|---|---|
| `value` | `number` | integer cents when `unit` is `eur`; a plain integer when `count` |
| `onChange` | `(value: number) => void` | always a valid, clamped, snapped value |
| `unit` | `'eur' \| 'count'`, default `'eur'` | display and defaults |
| `step` | `number` | default 5 000 (cents) for `eur`, 1 for `count` |
| `min`, `max` | `number` | defaults 5 000 and 10 000 000 (cents) for `eur`; 1 and 3 for `count` |
| `anchorCents` | `number` | `eur` only, optional: draws a small neutral tick with the caption "anchor" at this amount on the track under the value, and the value shows a neutral "at anchor", "below anchor" or "above anchor" hint. Never gold |
| `label` | `string` | required accessible name |
| `disabled`, `invalid` | `boolean` | |

Minus button, the value (typed digits allowed, `figure-lg` for `eur`), plus button. Up and Down move one step, Page Up and Page Down ten; blur snaps to the nearest step and clamps.

### TextArea
Purpose: multi-line text: the brief on the composer, the note on an offer or a decline.

| Prop | Type | Meaning |
|---|---|---|
| `value` | `string` | controlled |
| `onChange` | `(value: string) => void` | |
| `maxLength` | `number` | typing stops at the limit; a counter "{n} / {max}" sits bottom-right in `label` type, `fg-3` |
| `label` | `string` | visible above the field in `label` type, and the accessible name |
| `placeholder` | `string`, optional | `fg-3` |
| `rows` | `number`, default 4 | initial height; the field grows with its content up to 10 rows, then scrolls |
| `onSubmit` | `() => void`, optional | called on Cmd/Ctrl+Enter |

Fill `surface-3`, border `rule-2` (`rule-3` on hover and focus), `radius-sm`, text `body-lg`, padding 16 px. States: rest, hover, focus, at limit (counter in `fg-1`), disabled through the native attribute.

### PlatformIcon
| Prop | Type | Meaning |
|---|---|---|
| `platform` | `'instagram' \| 'tiktok' \| 'youtube'` | own simple monochrome glyph in `currentColor`; no brand colours, no brand artwork |
| `size` | `16 \| 20 \| 24`, default `20` | px |
| `withLabel` | `boolean` | adds the platform name as text (Instagram, TikTok, YouTube) |

### EvidenceChips
Purpose: the facts behind a fit reason, exactly as the server sent them.

| Prop | Type | Meaning |
|---|---|---|
| `evidence` | `Evidence[]` | the server's `{ kind, label }` items, rendered in order, as given: no rewording, no reordering |
| `max` | `number`, optional | render only the first `max` items; cards pass `max={2}`. Absent: all items |

Each item is a `Chip` with `tone="evidence"`. Kinds `caption` and `bio` are quotations: the label is shown in quotation marks. Kinds `city`, `niche`, `engagement` and `reach` are facts: a 14 px glyph for the kind, then the label, no quotation marks. A label longer than one line is cut with an ellipsis by CSS and kept whole in the title. An empty array renders nothing (no placeholder). A caveat, when the item has one, is not a chip: the screen renders it as one muted line (`body`, `fg-3`) directly under the reason.

### Quote
Purpose: the brief quote block: the brand's own words shown back, on the wait, on the shortlist and on the offer detail in the inbox.

| Prop | Type | Meaning |
|---|---|---|
| `children` | `ReactNode` | the quoted text, as written by the brand |
| `attribution` | `string`, optional | who said it, e.g. the brand name; one line under the text in `label` type, `fg-3` |
| `clamp` | `number \| false` | lines shown before the text is cut; default 4; `false` shows the whole text |

A 2 px `rule-3` rule on the left, 16 px inset, text `body-lg` in `fg-1`, clamped to four lines with the full text in the title. No quotation-mark artwork, no fill. It is the brand's text, not model text, so it never carries an AiMark.

### EmptyState and ErrorState
| Component | Prop | Type | Meaning |
|---|---|---|---|
| EmptyState | `title` | `string` | one sentence, `h3` |
| EmptyState | `body` | `string` | optional second sentence, `fg-3` |
| EmptyState | `action` | `ReactNode` | optional single Button |
| ErrorState | `title` | `string`, default "Something went wrong." | one sentence, human words, no codes |
| ErrorState | `body` | `string` | what to do |
| ErrorState | `onRetry` | `() => void` | shows a ghost button with the fixed text "Retry" |
| ErrorState | `compact` | `boolean` | a one-line banner for a failed refetch above content that stays on screen |

### Banner
Purpose: a notice that belongs to the whole view: thin or no coverage, ranked by the plain matcher (fallback), saved result shown, demo notices.

| Prop | Type | Meaning |
|---|---|---|
| `tone` | `'info' \| 'warn'` | `info`: fill `surface-1`, ring `rule-1`, text `fg-2`, info glyph. `warn`: fill `surface-2`, ring `rule-3`, text `fg-1`, triangle glyph in `fg-1` |
| `action` | `ReactNode` | optional single ghost Button at the right ("Retry") |
| `children` | `ReactNode` | one or two sentences, `body` type |

Neutral ink in both tones: never red, never the accent. Full width of the content column, `radius-md`, `role="status"`. It does not dismiss itself and does not animate beyond the standard entrance.

### Paper
Purpose: the light document sheet for the contract and the invoice. The only light surface.

| Prop | Type | Meaning |
|---|---|---|
| `title` | `string` | document title, e.g. a Romanian title ending in "(model)" (B11) |
| `meta` | `ReactNode` | top-right block: number, date, parties |
| `footnote` | `string`, default "Template. Example data." | printed at the foot of the sheet |
| `watermark` | `string`, optional | one word set large and diagonal across the sheet behind the text, in `doc-fg` at 6% opacity (the contract preview passes "MODEL"). Decorative: hidden from assistive technology; it also prints |
| `children` | `ReactNode` | the document body |

Fill `doc`, text `doc-fg`, `radius-doc`, max width 794 px (A4 at 96 dpi), padding 56 px (32 px when the sheet is narrower than 760 px, as inside a Dialog; 24 px under 560). Inside Paper the text, rule and money variables are re-pointed to the `doc-*` set, so `Money`, `Chip` and table rules placed inside are legible with no extra props. Print (the browser dialog is the export): only the Paper prints, white background, no shadow.

### FlyIn
Purpose: moves its child from a point in the viewport to the child's own layout position; the hand-off of a winner from the Field to its card.

| Prop | Type | Meaning |
|---|---|---|
| `origin` | `{ x: number; y: number; size: number }`, optional | viewport centre and diameter of the starting point (one element of `MatchField`'s `onResolved` payload). Absent: use the standard entrance |
| `delayMs` | `number`, default 0 | for staggering by rank |
| `onArrive` | `() => void` | called once when the child is at rest |
| `children` | `ReactNode` | usually the card's Avatar |

Travel: transform only (translate and scale), `dur-travel`, `ease-stage`, on `layer-fly`. Standard entrance (no origin, or reduced motion): opacity 0 to 1 and 8 px rise in `dur-move`.

### PageShell
Purpose: the frame of every route: the top navigation (64 px, section 7), content column, toast host, the corner switch between the two surfaces, and a one-line footer for the demo disclaimer.

| Prop | Type | Meaning |
|---|---|---|
| `area` | `'brand' \| 'inbox' \| 'neutral'` | which surface; sets the top-bar label and the corner switch target |
| `identity` | `{ name: string; detail?: string }` | who the viewer is, right side of the bar ("ZMEU Energy", "Ilinca Pop, Brand Manager") |
| `actions` | `ReactNode` | optional controls in the bar |
| `width` | `'narrow' \| 'default' \| 'wide'`, default `'default'` | content max width 720, 1216, or full bleed |
| `footer` | `boolean`, default `true` | the demo note under the page; `false` on `/` |
| `children` | `ReactNode` | |

### toast()
Purpose: a brief notice. Not a component: an imperative function exported from `@/ui`, `toast({ title, body?, tone?, durationMs? })`, where `tone` is `'neutral' | 'live' | 'error'` (default neutral; `live` carries a white dot: an answer or a counter just arrived for the viewer; an offer arriving in the inbox list is shown by the row's "Live" marker, not by a toast) and `durationMs` defaults to 4 000. The host is mounted once by PageShell. Bottom-right, `lift-3`, at most three stacked, `role="status"`. Money amounts inside a toast use `Money`.

## 5. Rules

**Accent.** The platform is black and white with one accent, gold `#C9B37E`. Gold is an accent, not a theme. It is used only for: the one primary action in a view; the active or selected state (a selected card, chip or row, the active tab's marker, the active navigation cell's edge, a switch that is on, a checked box); a fit (the `FitTag` at `strong`, a fit meter, a winner in the Field); a money amount (`Money tone="gold"`: the one decisive amount of a card or screen, and a budget meter); the keyboard focus ring. Headings, body text, secondary buttons, cards, panels, borders and icons stay white and grey. No large gold surface, no gold gradient, no gold glow. If a screen ends up with more than a few gold elements, the less important ones turn white (this is why the word "Live" on something that just arrived, and the dot of a live toast, are white). Text on gold is `#0F0F0F`. On a light surface (Paper) gold is not used for text.

**Motion.** Section 8.

**Layout at 1280 x 720.** Top bar 56 px, leaving 664 px. Twelve columns, 24 px gutters, 32 px outer margins: content 1216 px. The primary action of every view is visible without scrolling, at least 24 px above the bottom edge. Shortlist cards are three columns at 1280 px (from 1150 wide), two at 860, one below. The composer at 1100 px and wider is two columns: the composer on the left, the Field on the right, filling the height with its count line in view; below 1100 px the Field sits under the composer. Breakpoints (Tailwind `screens`, replacing the defaults): `sm` 560, `md` 860, `lg` 1150, `xl` 1440. At 1920 x 1080 the content column stays 1216 px, centred; type does not grow (the presenter zooms the browser to 125% instead).

**Two-window stage layout.** One 1920 x 1080 output, two browser windows side by side: brand about 1150 px, inbox about 770 px. The brand surface works down to 860 px wide. The inbox is a single column from 560 to 899 px (list, then detail replacing it), two panes (list 360 px, detail) from 900 px, and remains usable at 390 px (a juror's phone). Nothing important sits in the outer 32 px of either window. The same build also runs as two laptops; no layout depends on which.

**Focus and keyboard.** Every interactive element has a visible `focus` ring on keyboard focus (2 px, 2 px offset; `doc-fg` on Paper). Tab order follows reading order. Enter submits the primary form of a view; Cmd/Ctrl+Enter submits the brief from the text area. Esc closes Sheet and Dialog and returns focus to the opener. Hit targets are at least 44 x 44 px: a control drawn smaller (a 28 px chip, a 36 px button, a tab) keeps its drawn size and takes the pointer in an invisible 44 px box centred on it. No keyboard trap, no hover-only information.

**Loading, empty, error.** Loading is a Skeleton in the shape of what will appear, never a spinner and never the Field. Empty is one sentence and at most one action, left-aligned inside the panel, no illustration. Error is one sentence, one "Retry" button, `state-no` only on a 16 px glyph. A failed refetch never blanks a populated screen: the content stays and a compact ErrorState sits above it.

## 6. What good looks like

**Composer.** At 1100 px and wider two columns: the composer on the left, the Field at rest on the right, with its count line as the only count on the screen. One `display` headline; one large `TextArea` and a single ink button, "Find who fits". All sample briefs are shown as neutral chips, wrapping to two rows at most. Nothing else: no sidebar, no settings. From two metres a passer-by sees dots, a sentence and a button.

**Shortlist card.** `lift-2`. Top row: Avatar (56 px), name in `h2`, `@handle` and PlatformIcon with label in `fg-3`. Second row: niche chips and followers as `figure-md`. Then `FitTag` on its own line; under it the one-sentence reason in `body-lg`, at most three lines, wrapped in AiMark (the "AI" badge leads the sentence, so the clamp cannot hide it); the optional caveat as one muted line under the reason; `EvidenceChips` with `max={2}`. Roster card, in addition: dashed-ring avatar and the tag "Example. Fictional profile."; the manager line ("Managed by {manager}" or "Independent"); the anchor in plain ink with `AnchorLabel` in its `short` form ("Rate card, from" before a rate; "Estimate. Not a quote." under an estimate range); the checkbox "Add to offer", which turns the card's ring to the accent when ticked. Index card, in addition: the status line "Public profile. Not on {APP_NAME} yet. Not contacted." and nothing else: **no amount, no estimate, no Money component, no AnchorLabel, no checkbox, no button anywhere on the card**. All cards in a row are the same height; the reason clamps, the card never grows.

**Inbox row.** One row per offer on `surface-1`, 72 px high: Avatar and name of the profile, brand name, deliverable, current amount in plain ink, StatusPill, relative time of creation, unread dot while `sent` (8 px, `fg-1`, at the row's left edge). The one-line reason (truncated, with AiMark when the reason source is `ai`) appears only at 860 px and wider. Arrival: the row rises in once (`dur-move`) and its StatusPill is `live` (a white dot plus the word "Live") for 10 s; no toast. The selected row has the accent ring. Rows never reorder under the cursor.

**Money breakdown.** A still panel, `lift-2`, read top to bottom like a receipt. Each line: a plain-words label in `body` on the left, a `figure-sm` or `figure-md` amount right-aligned in a tabular column; deductions carry the true minus. One hairline, then the "receives" row with `money-wash` behind it, its label in `h3` and its amount in gold at `figure-xl`. That is the only gold amount in the breakdown. Worked example, managed profile: brand offers €3,500, your commission 20% −€700, TAVO receives €2,800, with the neutral note that this is €500 under the rate card and the suggested counter is €4,000; at €4,000: commission −€800, receives €3,200. Independent: brand offers €1,500, income tax withheld at source (6%) −€90, Ada Solc receives €1,410. Arithmetic is visible: a juror can add the lines up.

**Document on paper.** A Paper sheet centred on black with 40 px of black around it: title at `h1` in `doc-fg`, a meta block top right, body at 16 / 26 px, tables with `doc-rule` lines and a `doc-band` header, amounts right-aligned in tabular figures, the total row marked by a 2 px `doc-money` rule and the words "+ VAT where applicable". The footnote is always printed. The contract preview is one `Dialog` at `size="md"` holding one `Paper` with `watermark="MODEL"`; nothing else is in the dialog but a close control. It must look like something a finance team would accept as a draft, not like a dark-mode card turned white.

**The crop test (B4), applied to design.** No rectangle that could be cropped from any screen contains both a real handle and a euro amount. Index-lane cards have no money at all. When the index lane is on, it is a separate tab of the shortlist, built with `Tabs`: "Bookable now" and "Also fits, from the open index". While the index tab is open, no budget line, tray, tracker, roster card or euro amount is rendered anywhere on the screen, so no crop of that screen can hold both. With the lane off (the default) there are no tabs and no real handles. A toast with an amount never names an index profile.

## 7. Top navigation

A "grid bar": one row of full-height square cells, in `PageShell`. Styles are the `nav-*` classes in `tokens.css`; colours are the `nav-*` tokens (section 2.3).

- **Bar.** 64 px high, solid `#0F0F0F` (never transparent: it sits above a film), a 1 px `#272727` line and a soft black shadow under it, sticky at the top, above the page in z-order. No radius anywhere in it.
- **Cells, left to right.** The mark and the name (a ring of twelve gold dots, 32 px, from faint at the top to full after one turn, as in the logo Miriam supplied on 12 Dec; the first word of `APP_NAME` at 20 px, weight 700, tracking 0.04em; links to `/`). Brand, Inbox, Studio: one cell each, padding 0 32 px, a 1 px line at the right. Then who is acting (monogram; name and detail from 1024 px), not a control. Then the connection: an 8 px green square and "Live" while the polls answer, a grey pulsing square and "Reconnecting." while they do not. Last, the call to action "Write a brief": the accent fill, dark text, to `/brand`.
- **Text.** 13 px, weight 700, capitals, tracking 0.08em.
- **States.** Rest: no fill, text `#C9C9D1`. Hover: fill `#161618`, text white. Active route: fill `#1C1C1F`, text white, a 3 px gold top edge, `aria-current="page"`; the edge is one element that slides from the old cell to the new one (`dur-panel`). Pressed: scale 0.97 and a darker fill. Keyboard focus: a 2 px gold ring set 2 px in; on the call to action the ring is dark, because gold on gold does not show.
- **Gold in the bar.** Four places only: the dots of the mark, the active cell's edge, the call to action, the focus ring.
- **Accessibility.** A `nav` named "Main" with real links; every cell at least 44 px each way; the active cell is marked by its edge and its fill, not by colour alone.
- **Width.** From 720 to 899 px the cells' padding is 20 px and the connection keeps its square only. Under 720 px the bar shows the mark, a 64 x 64 "Menu" cell and the call to action; "Menu" opens a full-width list under the bar, one 64 px cell per area, 1 px lines between them, same states. Escape closes it; so does a route change.

## 8. Motion

Calm and quick: things respond at once and settle softly. No bounce, no overshoot, no glow, no blur.

- **One curve, four durations**, as tokens (section 2.6): `ease` `cubic-bezier(0.16, 1, 0.3, 1)`; `dur-press` 120 ms; `dur-quick` 180 ms; `dur-move` 240 ms; `dur-panel` 320 ms. Nothing runs longer than 480 ms (`dur-long`). A component does not write a duration or a curve by hand.
- **What moves.** Transform and opacity; on small elements also fill, colour, border colour and shadow. Never width, height, position, margin or padding. Nothing shifts the layout around it.
- **Every clickable thing has three states**, from the shared classes: hover (fill or colour, `dur-quick`); press (`press`: scale 0.97 from pointer down in `dur-press`, back in `dur-move`; `press-soft`: 0.99 for a large card or a row); keyboard focus (the 2 px gold ring, in `dur-press`).
- **Named moves.** The active marker of the navigation, Tabs and Segmented is one element that slides (`dur-panel`). A role card or a list row (`hover-edge`): the gold top edge wipes in from the left (`dur-move`), the fill goes to `#161618`, the arrow (`nudge`) moves 6 px. Selecting: the tint fades in (`dur-quick`), the tick draws itself, a fit or budget bar fills from zero once (480 ms). A switch's thumb and a box's tick: `dur-quick`. The menu under the bar: opacity and 6 px, `dur-quick` in, `dur-press` out. Dialog and sheet: the backdrop fades in `dur-quick`, the panel comes in `dur-panel`, out in `dur-quick`. A toast comes up 12 px in `dur-move`, leaves in `dur-quick`. A new page's content fades in and rises 8 px in `dur-move`; the bar does not animate.
- **What stays still.** Money never animates: amounts, fees and totals change at once, no counting, no sliding digits. Body text does not move after the page has entered. No scroll-driven effect, parallax or decorative loop. (A skeleton's shimmer and a "working" pulse are loading indicators, not decoration; the match visual is the product's own picture and keeps its sequence.)
- **Reduced motion.** With `prefers-reduced-motion: reduce` nothing moves or scales; short opacity and colour changes stay.

## 9. Inbox list

The inbox while no offer is open: one list of offers across the content width, no empty pane and
no block per status. Built in `web/src/features/inbox/InboxIndex.tsx` with the classes of
`inbox-list.css`. With an offer open the screen is as before (the tabs, the list as a pane, the
offer beside it); nothing in the opened offer changed.

**Tokens.** Page `surface-0` `#0F0F0F`, panel `surface-1` `#161618`, hover `surface-2` `#1C1C1F`.
Lines `line-1` `#272727`, `line-2` `#2A2A2D`, `line-3` `#3A3A3A`. Text `text-1` `#FFFFFF`,
`text-2` `#C9C9D1`, `text-3` `#A1A1AA`. Gold `accent`, text on it `on-accent`. Green `state-ok`
`#4CCB8F` with `ok-line` (50%), red `no` `#FF6166` with `no-line` (50%). No colour is written in
the feature's own files.

**Page.** A column of at most 1040 px, centred, padding 40 px 48 px, 28 px between blocks. Under
720 px the padding is 24 px 16 px. In a window shorter than 640 px the top and bottom padding is
24 px and the gap 20 px, so the four example offers fit a 1024 x 576 screen without scrolling.
Since QA round 4 (Sat 12 Dec, night; the label's seed grew to six offers and a seventh arrives on
stage): in a window under 900 px high the top and bottom padding is 28 px and the gap 20 px, so
seven rows fit 1512 x 860; under 800 px high the padding is 20 px, the gap 16 px, a row is 60 px
and its avatar is shown at 36 px, so seven rows fit 1280 x 720; under 640 px high the padding and the gap are 12 px, a row is
48 px and its avatar is shown at 32 px, so seven rows fit 1024 x 576, the stage at 125%. A taller window keeps the 76 px row. This is a fit to the data, not a choice of look:
Miriam may set other values.

1. **Header row**, wraps, centred on its line. Left: the title "Inbox" (40 px, weight 700,
   line-height 1, tracking -0.01em, capitals by style), alone: the roster line that stood under it
   was taken out (Miriam: it crowded the page). Right: a small question, "Who are you?" (14 px, `text-3`), and
   one button that answers it with the point of view in use: 44 px high, radius 999 px, a 1 px
   `line-2` border, a 28 px avatar, the name (14 px, weight 600, `text-1`) and a chevron. Hover
   and open: `surface-2`, a `line-3` border; open turns the chevron over. It opens a short list
   under it (`surface-1`, a `line-2` border, radius 16 px, a black shadow), a `role="group"` named
   by the question, with one button per point of view: Velar Music, Vireo Talent, Independents,
   each 44 px high with its avatar, its name, the number of offers waiting for an answer (12 px,
   weight 700, `text-3`, tabular figures) and a tick on the one in use (`aria-pressed`). Choosing
   one closes the list and puts focus back on the button; so do Escape, a click outside and focus
   leaving. Under 720 px the question sits under the title and the list opens from the left.
2. **Status filter** (`role="group"`, named "Filter by status"): All, New, Accepted, Declined, each
   with its count for the selected roster, over a 1 px `line-2` bottom line. A button is 44 px
   high, padding 0 16 px, no fill, 13 px, weight 700, capitals, tracking 0.08em, `text-2`, the
   count in `text-3`. Selected: `text-1` and a 2 px gold bottom edge, `aria-pressed="true"`. All
   is the default; another point of view starts from All again; coming back from an offer keeps the
   filter.
3. **The list**: one panel, `surface-1`, a 1 px `line-1` border, radius 16 px, one row per offer
   with a 1 px `line-1` line between rows. Order: New, then countered, Accepted, Declined; inside
   each, newest first, as before.

**Row.** The whole row is the link to the offer. 76 px high, padding 0 24 px, 16 px between its
parts. Left to right: the avatar, 44 px (hidden from assistive technology); the name (16 px,
weight 700 while the offer is New, 500 otherwise) over "Brand · deliverable" (14 px, `text-3`),
each on one line with an ellipsis; the amount, in a 96 px column, right-aligned, 18 px, weight 700,
tabular figures, through `Money`; the status chip, right-aligned in a 128 px column; a chevron,
18 px, `text-3`. Hover: `surface-2`, and the chevron moves 4 px to the right and turns gold.
Pressed: scale 0.985. Focus: a 2 px gold outline. The row's name, as read aloud, is the name, the
brand, the deliverable, the amount and the status. Under 720 px the chevron is hidden, the amount
sits above the chip, and the row may grow.

**Status chip.** 28 px high, padding 0 10 px, radius 999 px, 12 px, weight 700, tracking 0.06em,
capitals, a 14 px icon and the word, never colour alone.

| Offer | Chip |
|---|---|
| sent, viewed | "New": gold fill, `on-accent` text, a filled dot |
| countered | "Countered": no fill, a `line-3` border, `text-2`, two arrows. The word is the status pill's own; the filter has no button for it, so it shows under All |
| accepted | "Accepted": no fill, an `ok-line` border, `state-ok`, a check |
| declined | "Declined": no fill, a `no-line` border, `no`, an x |

**Gold on this screen**: the New chip, the selected filter's edge, the focus ring and the chevron of
the row under the pointer. The tick in "Who are you?" is white.

**Empty.** A roster or filter with no offers shows one box in place of the panel: padding
28 px 24 px, a 1 px dashed `line-3` border, radius 16 px, 15 px, `text-2`, "No offers here yet."
Loading shows three still rows; an error shows the retry in the panel's place.

**Motion.** Fill, border colour and transform on the one curve: 120 ms for the press, 180 ms for
hover and colour, 240 ms for the chevron. An offer that arrives while the list is open rises in
(`rise`). Amounts never move. With reduced motion every transition is off.

**Arrival.** An offer that arrives while the list is open carries a white dot and the word "Live"
beside its name for ten seconds (the "Inbox row" rule of section 5; white, as the Accent rule says
of "Live"). The demo script points at it.

**Left out on this screen**, by the requests that shaped it: the roster line under the title, the
dashed "example" ring round the avatar, the unread dot (the New chip and the heavier name say it)
and the time of the offer.
