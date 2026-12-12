# 08. The match visual: `MatchField` ("the Field")

Purpose: the one signature visual of the product. While a brief is being matched it shows, with real data, the profiles the system holds, the candidates the filter found, and the winners the model picked. This file is the complete brief for building it and for consuming it.

Read by: VIZ (builds it), BRAND (mounts it on `/brand` and never edits it).

| Item | Value |
|---|---|
| Owner | the lead's VIZ agent session |
| Directory | `web/src/viz/` (nothing outside it, except the `/lab/matchfield` route registration done by the lead) |
| Branch | `lead/viz` |
| Harness | route `/lab/matchfield` |
| Review points | 12:30, 14:00, 17:30, 22:00, ten minutes each |

**Originality rule (A2, Art. 5.2).** This component is written from two sources only: the published API of the `thinking-orbs` npm package (third-party, MIT) as recorded in section 6, and this specification with `07-design.md`. The Lyren repository is never opened, by a person or an agent, and nothing is ported or adapted from any earlier visual. The package is third-party, and nothing about any earlier use of it, by anyone, is assumed or relied on: section 6 lists what was confirmed from the package's published API and what VIZ must confirm by reading the installed package after 10:00. It is also a different object: a flat field of dots with a core, not a globe with text on it.

## 1. The idea

Every profile in the data is one dot in a quiet field, and a dotted core at the centre thinks while the brief is read. The real candidates returned by the filter light up and gather around the core, and attention travels between them while the model compares them. The winners lock in violet and fly out of the field into their cards.

Three statements must stay true at every level: **every dot is one profile in the data; every lit dot is a real candidate with its real handle; every number on screen came from the server.** Motion that corresponds to no data is either cut or declared below as choreography.

## 2. What is real, what is choreography, and the captions

| On screen | Real or choreography | Source |
|---|---|---|
| The number of dots in the field | Real | `field.length` (one tuple per profile, both lanes) |
| A dot's cluster, size, hollow or solid | Real | `nicheIndex`, follower tier from `followers`, `laneCode` |
| A dot's exact position inside its cluster, the slow drift | Choreography | position is a hash of the id (stable, same every run); drift is decoration and stops under reduced motion |
| The core thinking while `parsing` | Real that a request is in flight; its motion is choreography | `status` |
| Which dots light up, how many | Real | `candidates`, exactly as returned by the parse call |
| Handle, platform, followers, niche in the candidate panel | Real | fields of the focused `CreatorCard` |
| The order and rhythm in which attention visits candidates | **Choreography** | the server's candidate order, one visit about every 700 ms. The model compares all candidates in one call; nothing on screen may claim it is reading one of them "now" |
| Which nodes lock as winners, in which order | Real | `winnerIds`, in order |
| The moment the winners lock | Real (it happens when call 2 returns); the 150 ms stagger is choreography | `status` becoming `resolved` |
| The count line, the funnel line, the receipt line | Real | `coverage` from the parse response, `field`, and the shortlist |

### 2.1 Who renders what during the wait

`MatchField` renders, as DOM text inside its own box (bottom-left, in an `aria-live="polite"` region): the **phase caption** (`body-lg`, `fg-1`) and, under it, one **count line** that becomes the **funnel line** once the parse response has arrived (`body`, `fg-2`). Nothing else in the product renders these strings.

BRAND renders, outside the Field's box: the **brief quote block** with the parsed slots, the **candidate panel** fed by `onFocus`, and, on the shortlist, the **receipt line**. On the composer the Field's count line is the only count on the screen; no "Snapshot {date}" text exists anywhere in the product. BRAND passes the parse response's `coverage` object and `candidates` to `MatchField` unchanged.

### 2.2 Caption strings (canonical; other documents point to this table)

Symbols, all from server data: `r` = `coverage.rosterSize`, `x` = `coverage.indexSize`, `t` = `r + x`, `m` = `coverage.strictMatches`, `c` = `coverage.considered`, `w` = `winnerIds.length`. Before `coverage` exists (idle, parsing), `r` and `x` are counted from `field` by `laneCode`; with neither prop the count line is not shown. If `candidates.length` differs from `coverage.considered`, `c` is `candidates.length` everywhere, because that is what is drawn. Numbers use `en-GB` grouping (1,204).

| String | Rendered by | When | Exact text |
|---|---|---|---|
| Count line, roster only (`x` = 0; the default data) | `MatchField` | idle, parsing, error | "{t} example profiles" |
| Count line, index lane present | `MatchField` | idle, parsing, error | "{x} public profiles + {r} example profiles" |
| Funnel line (replaces the count line) | `MatchField` | ranking, resolved | "{t} profiles → {m} match every constraint → {c} closest compared" ("1 matches every constraint" when `m` is 1) |
| Phase caption, idle and error | `MatchField` | idle, error | none (the count line stands alone) |
| Phase caption, parsing | `MatchField` | parsing | "Reading your brief." |
| Phase caption, candidates arrive | `MatchField` | ranking, first 600 ms | "{c} candidates from the plain filter. No AI yet." ("1 candidate") |
| Phase caption, comparing | `MatchField` | ranking, from 600 ms until call 2 returns | "AI is comparing {c} candidates with your brief." |
| Phase caption, long wait | `MatchField` | ranking, after 10 s | "AI is comparing {c} candidates with your brief. Still ranking." |
| Phase caption, nothing to compare | `MatchField` | ranking with zero candidates | "No candidates for this brief." |
| Phase caption, resolved | `MatchField` | resolved, until BRAND navigates to the shortlist | "{w} chosen." |
| Candidate panel line | BRAND, from `onFocus` | ranking | "Candidate {i} of {c}: @{handle}, {Platform}, {followers short}, {first niche}" where `i` is the candidate's position in the server's order |
| Receipt line | BRAND, above the shortlist, text only | after resolved | "{w} chosen. {c} compared. {t} searched." with `w` = the number of shortlist items. Example with the default data: "8 chosen. 40 compared. 302 searched." |

Wording rules: with the default data the profiles are the fictional example roster, so the count line says **"example profiles"** and nothing in or around the Field says "Romanian creators", "creators" or "accounts". "Public profiles" appears only when the index lane is present. The candidate panel's word is "Candidate", never "Analysing" or "Reading". No percentage, no progress bar, no timer-driven counter: every number in the table is a field of a server response. The `MatchField` strings live in one file in `web/src/viz/` so a test can assert them.

## 3. Component contract

Exists in the skeleton at 10:30 as the level-0 implementation. The signature never changes afterwards.

| Prop | Type | Meaning |
|---|---|---|
| `status` | `'idle' \| 'parsing' \| 'ranking' \| 'resolved' \| 'error'` | BRAND maps request state to it: no request = `idle`; parse pending = `parsing`; parse done and shortlist pending = `ranking`; shortlist done = `resolved`; `error` returns to the resting look |
| `field` | array of `[id, nicheIndex, platformCode, followers, laneCode]`, or `undefined` | every profile in both lanes as background dots, from `useField()`. Optional: without it only candidates are drawn. `nicheIndex` indexes `meta.niches` (primary niche); `platformCode` 0 instagram, 1 tiktok, 2 youtube; `laneCode` 0 roster, 1 index (as in `04-contracts.md`) |
| `coverage` | `Coverage \| null`, optional | the `coverage` object of the parse response, passed unchanged. Source of the numbers in the count line and the funnel line (`rosterSize`, `indexSize`, `strictMatches`, `considered`). Null or absent before the parse response; then the count line is counted from `field` |
| `candidates` | `CreatorCard[] \| null` | required non-null when `status` is `ranking` or `resolved`. Up to 40, in the server's order. Fields used: `id`, `handle`, `platform`, `name`, `kind`, `niches`, `followers`, `tier`, `city`, `engagementPct`, `lane`, `manager` |
| `winnerIds` | `string[] \| null` | required non-null when `status` is `resolved`: the ids of the shortlist's roster list followed by the ids of its index list, each in rank order. Every id is one of the candidates |
| `onFocus` | `(creatorId: string \| null) => void` | the candidate currently under attention; at most 4 calls per second; `null` when attention ends. BRAND renders the candidate panel from it |
| `onResolved` | `(origins: { id: string; x: number; y: number; size: number }[]) => void` | viewport centre and diameter of each winner node at hand-off, in `winnerIds` order. BRAND passes each to `FlyIn` (`origin`) around the matching card's Avatar |
| `mode` | `'auto' \| 'canvas' \| 'dom'`, default `'auto'` | `auto` reads the `?viz=` query parameter, then the `/ops` override in localStorage (key `matchfield.mode`), then picks `canvas`; it picks `dom` under reduced motion or after an internal failure. `dom` is level 0. `canvas` is the one canvas level named by the constant `STAGE_LEVEL` (1, 2 or 3) in `web/src/viz/`, which changes only by a commit; `/ops` switches `mode` only, never the level |
| `className` | `string` | the component fills its parent; the parent sets the size. Design size 960 x 540 CSS px inside a 1280 x 720 viewport; minimum 320 x 240; it follows parent resizes |

Guarantees BRAND can rely on:

- It never throws. Any internal error switches to the DOM level for the rest of the session.
- `onResolved` fires **exactly once** for each new `winnerIds` value, 900 ms after the prop arrives (always between 600 and 1 200 ms in a visible tab), in every mode. It is timer-driven, not frame-driven. In a hidden tab the browser may delay timers; the call still fires once, at most about 2 s late. If BRAND receives no origin for an id, the card uses FlyIn's standard entrance.
- Ids missing from `candidates`, an empty list, fewer than 40 candidates, a missing `field` and props changing in any order are all handled without error. An unknown winner id is skipped and gets no origin.
- It fetches nothing and holds no global state. All data arrives through props.
- It paints only black, neutrals and violet. Gold never appears in it. It shows no money and no estimate.
- Canvas levels are lazy-loaded; while the chunk loads, and if it fails to load, level 0 renders.
- A new `parsing` after `resolved` starts a clean run; nothing from the previous match remains lit.

### 3.1 Hand-off to the shortlist

The Field is not rendered on the shortlist screen. BRAND navigates to the shortlist when `onResolved(origins)` fires, passes the origins in router state, and each card whose id has an origin enters with `FlyIn origin`; the other cards, and every card after a reload (no router state), use FlyIn's standard entrance. `MatchField` is unmounted by that navigation and must clean up its loop and timers without error. The Field never resizes into a band or a header.

## 4. Visual encoding (every pixel that means something)

| Variable | Meaning | Detail |
|---|---|---|
| One dot | one profile | never a filler dot; with fewer than 150 profiles the dots are drawn 1.5 times larger rather than padded with fake ones |
| Cluster | first niche (`nicheIndex`) | cluster centres on a fixed layout derived from the index; clusters are not labelled inside the canvas (niche names are not in the tuple) |
| Dot radius | follower tier | nano and micro 1.5 px, mid 2.25 px, macro 3 px (CSS px, before the small-data scale) |
| Hollow or solid dot | lane | only when both lanes are present: roster hollow, index solid. With roster only, all dots are solid and the count line says "example profiles" |
| Bright `fg-1` node with a handle | a candidate | 4 px radius minimum; labels for at most 6 nodes at once |
| Enlarged node with monogram and white ring | the candidate named in the candidate panel | monogram from `monogram(id, name)` in `web/src/ui`; ring is `fg-1`, not violet |
| Thin neutral link from core to node | "under consideration" | alpha 0.25 to 0.5 |
| Violet node, violet link | a winner | the first and only violet in the Field |

Platform is not encoded visually (it is in the candidate panel). Colour hue carries exactly one meaning: violet = chosen.

## 5. Phase by phase

| Phase | On screen | Caption | What is real |
|---|---|---|---|
| `idle` | the field at rest: all dots in `fg-3` at alpha 0.55 to 0.8, grouped by niche, slow drift; the core is a small still ring of dots | count line only | one dot per profile |
| `parsing` | the core thinks (section 6); the field dims slightly and its drift slows; faint pulses travel outward from the core every 1.2 s. No dot is highlighted: nothing is known yet | "Reading your brief." | call 1 is in flight |
| `ranking`, first 600 ms | the candidates' dots turn bright `fg-1`, grow to nodes and move to an orbit around the core; everything else dims to alpha 0.3; thin links form | "{c} candidates from the plain filter. No AI yet."; the funnel line appears | exactly the candidates the filter returned; the funnel numbers are the parse response's |
| `ranking`, until call 2 returns | the orbit turns slowly; attention moves from node to node about every 700 ms: the node enlarges, shows its monogram and handle, its link brightens; `onFocus` fires. Loops cleanly for any duration up to 25 s | "AI is comparing {c} candidates with your brief.", with "Still ranking." added after 10 s | the set and every label are real; the visiting order is choreography |
| `resolved` | winners lock in `winnerIds` order with a short pulse (stagger 150 ms, compressed so all lock within 600 ms) and turn violet with their links; the other candidates return to their field positions; at 900 ms `onResolved` fires and the winner nodes vanish from the canvas on that frame; BRAND then navigates to the shortlist, where `FlyIn` carries the avatars (section 3.1) | "{w} chosen." | the winners are the shortlist result |
| `error` | everything returns to the `idle` look in `dur-move`; `onFocus(null)` | count line only | |

Thin results are shown as they are: six candidates make an orbit of six. The visual being honest about a thin answer is its best argument for being real.

## 6. How `thinking-orbs` is used

`thinking-orbs` is a third-party package. This section assumes nothing about how it has been used anywhere before: it records only what was confirmed from the published package itself, and what is still open. Facts confirmed by reading the published package (version 0.3.2, licence MIT, author Jakub Antalik; README and type declarations only):

| Fact | Detail |
|---|---|
| Peer dependency | `react >= 18.0.0`; no other dependency |
| Entries | `thinking-orbs` (React component and helpers) and `thinking-orbs/engine` (exists; ESM and CJS, typed) |
| Component | `ThinkingOrb`, renders one 2D canvas; all other canvas attributes pass through |
| Component props | `state` (`working`, `searching`, `solving`, `listening`, `connecting`, `weaving`, `composing`, `breathing`, `shaping`; default `working`); `size` (`64`, `32` or `20` CSS px only; default 64); `theme` (`auto`, `dark`, `light`); `speed` (multiplier, default 1); `paused`; `color` (ink tint: hex or `rgb()`); `dots` (density multiplier); `dotSize` (radius multiplier); `opts` (raw per-mode numeric options); `frame` (replace the geometry with a custom function); `gravity` (pointer effect, off unless configured); `style`; `aria-label` |
| Built-in behaviour (README) | monochrome; static frame under reduced motion; pauses offscreen and in a hidden tab; pixel ratio capped at 2; `role="img"` |
| Engine exports | `MODE_FRAMES` (pure geometry per mode: `(size, t, opts) => { dots, lines }`), `MODE_DRAWS` (canvas painter per mode: `(ctx, size, t, dark, opts)`), `resolvePreset(state, size)` returning `{ mode, speed, opts }`, `STATE_TO_MODE`, `finalizeFrame`, `paintFrame(ctx, frame, dark, tint?)`, `paint`, `paintLines`, `radiusScale`, `makeProj`; types `Dot` (`x, y, z, r, white, a?`), `Line`, `OrbFrame`, `ModeFrame`, `ModeDraw`, `ModeOpts`, `ModeKey` |
| Mode keys | `orbits`, `globe`, `rubik`, `wave`, `web`, `braid`, `ribbon`, `ring`, `morph` |
| Size | the engine entry re-exports from one shared file of about 27 KB (about 7 KB gzipped) that contains no import of React or anything else |

Not confirmed (the package code was not executed): the unit of `t` (seconds or milliseconds); the coordinate origin and extent of a frame (assumed a `size` by `size` box in CSS px); whether a preset resolved for size 64 still looks right when the geometry is asked for a larger size such as 180; whether `MODE_FRAMES` output must pass through `finalizeFrame`. VIZ must confirm these after 10:00, before level 2 starts, by reading the installed package (its README and type declarations under `node_modules`) and by drawing one frame at size 180 on the lab page and logging its bounds; the answers are recorded at the top of the core's source file. The table above is re-checked against the installed version at the same time.

Use by level:

- **Level 0 (no package):** nothing is imported from `thinking-orbs`. The core is a CSS ring of twelve dots: still when idle, one brighter dot travelling round the ring while parsing and ranking, still again when resolved and under reduced motion. Level 0 therefore works before the package is installed and if it is ever removed.
- **Level 1 (DOM core over the canvas field):** the `ThinkingOrb` component, `size={64}`, `theme="dark"`, no `color`: `state="breathing"` with `paused` when idle, `searching` while parsing, `connecting` while ranking, `paused` when resolved. It sits at the centre of the field as an absolutely positioned element. This is the first level that uses the package.
- **Level 2 and 3 (drawn core):** import only `thinking-orbs/engine`. Resolve a preset once per phase (`searching` for parsing, `connecting` for ranking), call the mode's geometry function each frame, and paint the returned dots and lines into the Field's own canvas at the core's position, in our neutrals, at a diameter of about 160 px so it reads on a projector. The core stays neutral; it is never tinted violet.
- **Fallback if the engine entry is not usable** (import fails in the build, geometry does not scale, or frame cost exceeds 1 ms): own geometry, written from the public mathematics only: about 180 points on a golden-angle spiral sphere, rotated about a tilted axis and projected orthographically, radius and alpha by depth, with a bright band sweeping around it while parsing and short links to the nearest candidates while ranking. If neither works by 17:30, the level-1 DOM core stays.

## 7. Technology and performance budget

Canvas 2D: one canvas, one `requestAnimationFrame` loop, DOM text for captions. Target machine: a 2020-class laptop with integrated graphics mirroring to a 1080p projector.

| Budget | Number |
|---|---|
| Frame rate | 60 fps target; never under 45 fps sustained |
| Script time per frame | at most 4 ms at p95 on the target machine |
| Long tasks | none over 50 ms at any phase change (sprites and monogram bitmaps are prepared at mount and when candidates arrive, never during a transition) |
| Backing store | device pixel ratio capped at 2; at 1.5 when the canvas is larger than 1.2 million CSS pixels |
| Draw rules | no `shadowBlur` (pre-rendered glow sprites, additive compositing); no per-frame allocations; no per-frame layout reads; text labels for at most 6 nodes; monograms only for the focused node and the winners |
| Field size | must hold the budget from 30 to 3 000 dots |
| Chunk size | at most 40 KB gzipped including the library, lazy-loaded |
| Idle cost | the loop stops when the tab is hidden, when the component is off-screen, after 10 s of `idle` off-screen, and 2 s after `resolved` (the cards need the main thread) |

Auto-degrade ladder: when a rolling 30-frame average exceeds 20 ms, step down once and stay there for the session: (1) pixel ratio 1; (2) no links and no glow sprites; (3) half of the non-candidate dots, chosen by id hash, and the count line is unchanged because the count is still the data's; (4) DOM level 0. Steps never go back up during a match.

Projector legibility: field dots at least 1.5 CSS px radius; lit nodes at least 4 px; handle labels at least 16 px in `fg-1`; captions `body-lg`; no meaning carried by alpha under 0.25; violet is always the `match` token at full alpha on black. Checked on the real projector or a television on Saturday evening.

## 8. Levels

Every level implements the full contract, so each one is shippable and the level on `demo` is simply the last one that passed review.

| Level | Content | Planned | Ships if |
|---|---|---|---|
| 0 | DOM only, no package: the core is a CSS ring of dots. Up to 40 candidate Avatars appear in a staggered grid (8 columns at design size), a white ring hops between them every 700 ms, winners gain the violet ring while the others fade to 0.3, origins come from element rectangles. All `MatchField` captions of section 2.2. Also the reduced-motion version | in the skeleton, 10:30 | always available |
| 1 | Canvas field with the `ThinkingOrb` component as the core: clusters by niche, tier sizes, candidates ignite and orbit, attention travel, `onFocus`, timer-driven `onResolved`, auto-degrade | 14:00, in the first promotion | soak test passes on the lead's laptop |
| 2 | Drawn thinking core from the library's geometry, links, winner lock pulse, clean hand-off (origins exact to the pixel at 900 ms) | 17:30 | soak test passes on the demo laptop |
| 3 | Depth: clusters on three depth planes with slight parallax and a slow camera drift, monogram bitmaps in focus, tuned timing. Still a flat field with depth, not a globe | 22:00 | budget holds on the demo laptop with an external display attached |

**Go / no-go at 22:00.** The highest level that has run 20 consecutive matches on the demo laptop with an external display attached, inside the budget and without a missed or doubled `onResolved`, is frozen as the stage default by committing its number as `STAGE_LEVEL`. Work on higher levels stops at 22:00 regardless; after 00:00 only fixes. If no canvas level qualifies, level 0 ships: it still shows the real candidates and the real winners, which is the substance. On stage `/ops` can switch `mode` between `canvas` and `dom` without a deploy; it cannot change the level.

**Hard cap.** The pipeline (the server session, the two flows meeting, the money arithmetic) always has priority over the Field. When the lead is busy, the VIZ session waits; whatever level is merged is what ships. VIZ never asks BRAND for a contract change, never touches files outside `web/src/viz/`, and never adds a dependency.

## 9. The lab page, `/lab/matchfield`

It must offer:

- A generated fixture field at three sizes (60, 520, 3 000 profiles) with a lane switch (roster only; roster plus index). Fixtures are produced by code from a seeded generator with invented handles; no real handle appears in a fixture.
- Candidate sets of 40, 6 and 0, and winner sets of 8, 3 and 1.
- One button per `status`, and "Play a match" with selectable delays: parse 1.5 s; ranking 3 s, 12 s or 25 s; plus an error path.
- The slow case is checked here and nowhere else: with ranking at 12 s and 25 s (call 2 longer than 10 s), "Still ranking." appears at 10 s, the attention loop stays clean, and `onResolved` still fires once.
- Selectors for `mode`, level (0 to 3; a lab-only override of `STAGE_LEVEL`, so unfinished levels can be reviewed), degrade step, and a reduced-motion switch.
- A frame-time readout: average, p95, worst frame, current degrade step, chunk load time.
- A soak button that runs 20 matches in a row and reports: matches run, `onResolved` calls (must equal 20), earliest and latest `onResolved` delay, worst frame, final degrade step.
- A log of `onFocus` calls with their rate, the last `onResolved` payload, and a fixture `coverage` (good, thin, none) with a switch to omit it.
- Eight dummy cards below the Field wired through `FlyIn`, to check the hand-off lands on the avatars.
- Frame outlines for 960 x 540 and 320 x 240, a resizable container, and the captions shown exactly as on `/brand`.

## 10. Do not

- No WebGL, no three.js, no extra animation library. Canvas 2D and the DOM only.
- No sound.
- No gold, no money, no estimates, no price near a handle. The Field never appears on money screens: offer detail, breakdown, booking summary, documents.
- Not a generic loader. It is used only for a match; page loads, sending an offer and saving use Skeleton or a button's loading state. It never appears on an error state.
- No meaning in pixels that are not data: no filler dots, no invented intermediate counts, no fake progress, no claim that one candidate is being read "now".
- No attract loop that replays fake matches.
- No violet before the winners lock; no violet core; no violet focus ring.
- No text mapped onto a sphere, no globe of handles, no photos.
- No fetching, no global state, no reading of anything but its props, the `?viz=` parameter and the `/ops` override.
- No opening of the Lyren repository, and no code from anywhere but this project and the `thinking-orbs` package's public entries.
