# 07. Design

> **Superseded in part (Sat 12 Dec, second pass).** `17-design-v2.md` wins wherever it and this file
> differ: the type scale, radii, control sizes, the figure rule (no tabular figures), texture, motion,
> the top bar and the page layouts. Token names, Tailwind keys and the props of the primitives below
> are unchanged; `17`, section 9 lists what was added and the values that moved.

Purpose: the one visual language of the app, stated as exact values and fixed component signatures, so three people and their agents produce screens that look like one product on a venue projector.

Read by: the lead (types the tokens into `web/src/styles/` and the Tailwind theme, builds `web/src/ui/`), BRAND and INBOX (use the primitives and never restyle them), VIZ (colours, type and motion of the Field). Where this file and `00-decisions.md` disagree, `00-decisions.md` wins.

Originality (A2): the direction is the captain's (true black, one typeface, violet and gold with strict meanings). Every name, value and sentence here was written for this project. No stylesheet, class name or component from any earlier codebase is used or opened.

## 1. Direction in five lines

1. True black page. Depth comes from three grey steps and hairlines, not from shadows or glows.
2. One typeface, Mona Sans Variable, bundled with `@fontsource-variable/mona-sans`. No CDN, no second family, no monospace.
3. Violet means matched, live, or the active choice. Gold means a money moment. Everything else is neutral.
4. Buttons are "ink": a light pill with black text for the primary action, a hairline pill for the rest.
5. One easing, three durations. Screens with money on them do not move.

## 2. Tokens

How tokens exist in code (described, not coded): each row is one CSS custom property declared on `:root` in `web/src/styles/tokens.css`, named `--<token>`. The Tailwind 3.4 theme references the variables, so a class and a variable always agree. The theme **replaces** Tailwind's default colour palette (only `transparent`, `current`, `black`, `white` and the tokens below exist), so a class such as a default violet or amber cannot be used by accident. Opacity modifiers on token colours are not supported and not used: every wash and hairline is its own token. Spacing keeps Tailwind's default 4 px scale. Tailwind key names are given in the last column.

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

### 2.2 Violet set (matched / live / active choice only)

| Token | Value | Used for | Tailwind key |
|---|---|---|---|
| `match` | `#7c6af7` | graphics: winner ring, live dot, selected border, winner links in the Field | `colors.match.DEFAULT` |
| `match-fg` | `#a99fff` | violet text (9:1 on black). Text is never set in `match` itself | `colors.match.fg` |
| `match-wash` | `rgba(124,106,247,0.14)` | fill of a selected chip or selected card | `colors.match.wash` |
| `match-rule` | `rgba(124,106,247,0.45)` | border of a selected chip or selected card | `colors.match.rule` |

### 2.3 Gold set (money moments only)

| Token | Value | Used for | Tailwind key |
|---|---|---|---|
| `money` | `#e8b84c` | the decisive amount: `Money` with `tone="gold"` (11:1 on black) | `colors.money.DEFAULT` |
| `money-wash` | `rgba(232,184,76,0.14)` | fill behind the one result row of a breakdown | `colors.money.wash` |
| `money-rule` | `rgba(232,184,76,0.40)` | the rule above a total | `colors.money.rule` |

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
| `lift-1` | fill `surface-1`; ring 1 px `rule-1`; inner top highlight 1 px `rgba(255,255,255,0.04)` | a flush panel on the page |
| `lift-2` | fill `surface-2`; ring 1 px `rule-2`; inner top highlight `rgba(255,255,255,0.06)`; drop `0 18px 40px -24px rgba(0,0,0,0.9)` | a card on a panel or on the page |
| `lift-3` | fill `surface-2`; ring 1 px `rule-2`; inner top highlight `rgba(255,255,255,0.08)`; drop `0 40px 80px -30px rgba(0,0,0,0.95)` | sheet, dialog, toast, sticky offer tray |
| `ease-stage` | `cubic-bezier(0.16, 1, 0.3, 1)` | every transition and animation |
| `dur-press` | 150 ms | hover, press, focus, toggle, pill colour change |
| `dur-move` | 400 ms | enter and exit of cards, sheet, dialog, toast; height changes |
| `dur-travel` | 900 ms | FlyIn, the Field's phase changes |
| `layer-sticky` | 10 | top bar, sticky offer tray |
| `layer-fly` | 20 | FlyIn while travelling |
| `layer-scrim` | 40 | scrim |
| `layer-sheet` | 50 | Sheet |
| `layer-dialog` | 60 | Dialog |
| `layer-toast` | 70 | Toast |

Elevation is three levels and no more. No shadow or ring is ever tinted violet or gold. On black the drop shadows are nearly invisible; the fill step and the ring do the work, which is also what survives a projector.

## 3. Type

Family: `"Mona Sans Variable", system-ui, sans-serif`. Import the package's `wdth.css` stylesheet (confirmed in version 5.3.1: it carries both the weight and the width axis; the default `index.css` carries weight only), because figures are set slightly condensed and the display style slightly expanded. Weights are variable-axis values, not the usual hundreds.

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

States: rest; hover (`ink` goes to `#ffffff`, `ghost` fills `surface-2`); press (scale 0.98, `dur-press`); focus (ring); disabled (fill `surface-3`, text `fg-4`); loading. No violet or gold button exists.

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
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'`, default `'md'` | 24, 32, 40, 56, 72 px circle |
| `ring` | `'none' \| 'example' \| 'match'`, default `'none'` | `example`: 1.5 px dashed `fg-3` ring (roster-lane profiles). `match`: 2 px solid `match` ring (a winner, a selected profile) |

Colour rule: FNV-1a 32-bit hash of `id`, modulo 10, into ten fixed hues: 0, 18, 95, 140, 165, 190, 210, 225, 310, 335 degrees; fill `hsl(h 32% 22%)`, initials `hsl(h 60% 84%)`, weight 600. The palette skips the violet and gold bands on purpose, so an avatar can never read as "matched" or "money". The same file exports `monogram(id, name)` returning `{ initials, fill, text }` so the Field can draw identical monograms on canvas.

### Chip
Purpose: a small fact (niche, city, tier, parsed brief field, quoted evidence, a sample brief's label) or a toggle.

| Prop | Type | Meaning |
|---|---|---|
| `tone` | `'neutral' \| 'match' \| 'evidence'`, default `'neutral'` | `neutral`: `surface-3`, `fg-2`. `match`: `match-wash`, `match-fg` (a parsed field that drove the match). `evidence`: hairline border, text in quotation marks |
| `icon` | `ReactNode` | optional 14 px glyph |
| `selected` | `boolean` | only with `onClick`: the active choice, violet |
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

`strong`: text `match-fg`, bars `match` (a strong fit is a match, so violet is allowed). `partial`: `fg-1`. `loose`: `fg-3`. No fill, `label` type, 24 px high. Static.

### AiMark
Purpose: the "AI" label that sits on every sentence a model wrote at run time (A6).

| Prop | Type | Meaning |
|---|---|---|
| `children` | `ReactNode` | optional: the model-written sentence. Rendered right after the badge, on the same baseline: the badge leads the sentence, so a line clamp on the parent can never cut it off and the two cannot be cropped apart |
| `source` | `'ai' \| 'template'`, default `'ai'` | pass the item's `reasonSource` straight through; `template` renders the children with no badge |

The badge: the letters "AI" in `micro` type, `fg-2` on `surface-3`, 20 px high, `radius-sm`, with the title "Written by an AI model from public profile data. Can be wrong." Neutral, never violet.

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

Neutral ink in both tones: never red, never gold, never violet. Full width of the content column, `radius-md`, `role="status"`. It does not dismiss itself and does not animate beyond the standard entrance.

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
Purpose: the frame of every route: top bar (56 px) with `APP_NAME`, content column, toast host, the corner switch between the two surfaces, and a one-line footer for the demo disclaimer.

| Prop | Type | Meaning |
|---|---|---|
| `area` | `'brand' \| 'inbox' \| 'neutral'` | which surface; sets the top-bar label and the corner switch target |
| `identity` | `{ name: string; detail?: string }` | who the viewer is, right side of the bar ("ZMEU Energy", "Ilinca Pop, Brand Manager") |
| `actions` | `ReactNode` | optional controls in the bar |
| `width` | `'narrow' \| 'default' \| 'wide'`, default `'default'` | content max width 720, 1216, or full bleed |
| `children` | `ReactNode` | |

### toast()
Purpose: a brief notice. Not a component: an imperative function exported from `@/ui`, `toast({ title, body?, tone?, durationMs? })`, where `tone` is `'neutral' | 'live' | 'error'` (default neutral; `live` carries the violet dot: an answer or a counter just arrived for the viewer; an offer arriving in the inbox list is shown by the row's "Live" marker, not by a toast) and `durationMs` defaults to 4 000. The host is mounted once by PageShell. Bottom-right, `lift-3`, at most three stacked, `role="status"`. Money amounts inside a toast use `Money`.

## 5. Rules

**Violet.** Allowed: a winner (ring, link, lock pulse in the Field); a `FitTag` at `strong`; a selected card or chip; a parsed brief field that drove the match; the live dot and the word "Live" on something that just arrived or changed; the active tab's underline; the current step of a flow. Not allowed: buttons, headings, links, focus rings, icons for decoration, gradients, glows, candidates that have not won (they are bright `fg-1`).

**Gold.** Allowed, through `Money tone="gold"` and the two gold tokens only, on these figures and no others: the `{total}` at the end of the offer drawer's totals line (the first gold in the product; the sum and the fee beside it stay plain ink); the "receives" row of a money breakdown (exactly one gold amount per breakdown); the agreed price of an accepted offer; the invoice total on the booking summary and on the invoice. At most one gold figure per card and three per screen. Not allowed: rate cards and estimates on shortlist cards (plain ink), amounts in inbox rows, the platform fee or the commission on their own, tax lines, buttons, status, the Field, anything that is not an amount. No gold appears before the offer drawer.

**Motion.** Only `ease-stage` with the three durations. Animate opacity and transform only; height changes use `dur-move`. Lists enter with a 40 ms stagger, capped at 8 items. Money screens (offer detail, breakdown, booking summary, documents) are still: values cross-fade, nothing slides. With `prefers-reduced-motion: reduce`: no travel, no stagger, no pulse; everything cross-fades in `dur-press`; FlyIn uses the standard fade; the Field runs its DOM level.

**Layout at 1280 x 720.** Top bar 56 px, leaving 664 px. Twelve columns, 24 px gutters, 32 px outer margins: content 1216 px. The primary action of every view is visible without scrolling, at least 24 px above the bottom edge. Shortlist cards are three columns at 1280 px (from 1150 wide), two at 860, one below. The composer at 1100 px and wider is two columns: the composer on the left, the Field on the right, filling the height with its count line in view; below 1100 px the Field sits under the composer. Breakpoints (Tailwind `screens`, replacing the defaults): `sm` 560, `md` 860, `lg` 1150, `xl` 1440. At 1920 x 1080 the content column stays 1216 px, centred; type does not grow (the presenter zooms the browser to 125% instead).

**Two-window stage layout.** One 1920 x 1080 output, two browser windows side by side: brand about 1150 px, inbox about 770 px. The brand surface works down to 860 px wide. The inbox is a single column from 560 to 899 px (list, then detail replacing it), two panes (list 360 px, detail) from 900 px, and remains usable at 390 px (a juror's phone). Nothing important sits in the outer 32 px of either window. The same build also runs as two laptops; no layout depends on which.

**Focus and keyboard.** Every interactive element has a visible `focus` ring on keyboard focus (2 px, 2 px offset; `doc-fg` on Paper). Tab order follows reading order. Enter submits the primary form of a view; Cmd/Ctrl+Enter submits the brief from the text area. Esc closes Sheet and Dialog and returns focus to the opener. Hit targets are at least 44 x 44 px: a control drawn smaller (a 28 px chip, a 36 px button, a tab) keeps its drawn size and takes the pointer in an invisible 44 px box centred on it. No keyboard trap, no hover-only information.

**Loading, empty, error.** Loading is a Skeleton in the shape of what will appear, never a spinner and never the Field. Empty is one sentence and at most one action, left-aligned inside the panel, no illustration. Error is one sentence, one "Retry" button, `state-no` only on a 16 px glyph. A failed refetch never blanks a populated screen: the content stays and a compact ErrorState sits above it.

## 6. What good looks like

**Composer.** At 1100 px and wider two columns: the composer on the left, the Field at rest on the right, with its count line as the only count on the screen. One `display` headline; one large `TextArea` and a single ink button, "Find who fits". All sample briefs are shown as neutral chips, wrapping to two rows at most. Nothing else: no sidebar, no settings. From two metres a passer-by sees dots, a sentence and a button.

**Shortlist card.** `lift-2`. Top row: Avatar (56 px), name in `h2`, `@handle` and PlatformIcon with label in `fg-3`. Second row: niche chips and followers as `figure-md`. Then `FitTag` on its own line; under it the one-sentence reason in `body-lg`, at most three lines, wrapped in AiMark (the "AI" badge leads the sentence, so the clamp cannot hide it); the optional caveat as one muted line under the reason; `EvidenceChips` with `max={2}`. Roster card, in addition: dashed-ring avatar and the tag "Example. Fictional profile."; the manager line ("Managed by {manager}" or "Independent"); the anchor in plain ink with `AnchorLabel` in its `short` form ("Rate card, from" before a rate; "Estimate. Not a quote." under an estimate range); the checkbox "Add to offer", which turns the card's ring violet when ticked. Index card, in addition: the status line "Public profile. Not on {APP_NAME} yet. Not contacted." and nothing else: **no amount, no estimate, no Money component, no AnchorLabel, no checkbox, no button anywhere on the card**. All cards in a row are the same height; the reason clamps, the card never grows.

**Inbox row.** One row per offer on `surface-1`, 72 px high: Avatar and name of the profile, brand name, deliverable, current amount in plain ink, StatusPill, relative time of creation, unread dot while `sent` (8 px, `fg-1`, at the row's left edge). The one-line reason (truncated, with AiMark when the reason source is `ai`) appears only at 860 px and wider. Arrival: the row rises in once (`dur-move`) and its StatusPill is `live` (violet dot plus the word "Live") for 10 s; no toast. The selected row has the violet ring. Rows never reorder under the cursor.

**Money breakdown.** A still panel, `lift-2`, read top to bottom like a receipt. Each line: a plain-words label in `body` on the left, a `figure-sm` or `figure-md` amount right-aligned in a tabular column; deductions carry the true minus. One hairline, then the "receives" row with `money-wash` behind it, its label in `h3` and its amount in gold at `figure-xl`. That is the only gold amount in the breakdown. Worked example, managed profile: brand offers €3,500, your commission 20% −€700, TAVO receives €2,800, with the neutral note that this is €500 under the rate card and the suggested counter is €4,000; at €4,000: commission −€800, receives €3,200. Independent: brand offers €1,500, income tax withheld at source (6%) −€90, Ada Solc receives €1,410. Arithmetic is visible: a juror can add the lines up.

**Document on paper.** A Paper sheet centred on black with 40 px of black around it: title at `h1` in `doc-fg`, a meta block top right, body at 16 / 26 px, tables with `doc-rule` lines and a `doc-band` header, amounts right-aligned in tabular figures, the total row marked by a 2 px `doc-money` rule and the words "+ VAT where applicable". The footnote is always printed. The contract preview is one `Dialog` at `size="md"` holding one `Paper` with `watermark="MODEL"`; nothing else is in the dialog but a close control. It must look like something a finance team would accept as a draft, not like a dark-mode card turned white.

**The crop test (B4), applied to design.** No rectangle that could be cropped from any screen contains both a real handle and a euro amount. Index-lane cards have no money at all. When the index lane is on, it is a separate tab of the shortlist, built with `Tabs`: "Bookable now" and "Also fits, from the open index". While the index tab is open, no budget line, tray, tracker, roster card or euro amount is rendered anywhere on the screen, so no crop of that screen can hold both. With the lane off (the default) there are no tabs and no real handles. A toast with an amount never names an index profile.
