# 19. The look on branch `frontend-reference`: how it got here

Branch `frontend-reference`, Sat 12 Dec. A preview on this laptop (port 5174), not on `main`.
Miriam decides the look (lead board, Sat 20:45). The rules themselves are in `07-design.md`
(section 1, 2.2, 2.6, 3, the Accent rule in section 5, section 7 Top navigation, section 8
Motion). This file is the record of what was asked, in order, and what the branch does about it.

Nothing was copied from any site named here: each was looked at in a browser for its visual
language only. No code, stylesheet, image, logo or sentence was taken.

## 1. What was asked, in order

| # | Asked | What the branch does |
|---|---|---|
| 1 | Rework the site after the About page of globalrecords.com, keeping dark mode | Flat near black `#0F0F0F`, capital titles, light text. Its square corners and tapering frames were later replaced (6) |
| 2 | The first page has a film at the top; put a temporary placeholder | `HeroFilm` in `web/src/app/RoleEntry.tsx`: a marked placeholder that fills its slot (46% of the window height). Replace its inside with the `<video>` |
| 3 | Remove every purple; black and white with one accent, gold `#C9B37E` | One accent, written once (`07`, 2.2). No purple value, token or class is left in the code |
| 4 | Rebuild the top navigation as a grid bar | `07`, section 7 |
| 5 | Typeface: Instrument Sans in place of Mona Sans | `07`, section 3. Two woff2 files in `web/src/styles/fonts/` |
| 6 | Adapt the site to developer.apple.com/design: shadows, more movement | Raised grey panels with rounded corners (8, 12, 18 px) and soft black shadows; pill buttons and status tags; a clickable panel takes a deeper shadow under the pointer |
| 7 | Fluid motion on every interactive element | `07`, section 8: one curve, four durations, three states on every clickable thing, money never moves |
| 8 | The part of the first page under the film, after a picture ("three doors"); then: too many boxes on the first page, nothing can be understood | No grid, no dividing lines, no cells. A headline, one sentence that says what the product does, three role cards with no fill until the pointer is on them. The line of counts and the demo note were taken off this page on request (`web/src/app/EntryDoors.tsx`, `entry.css`) |

| 9 | Add the search: the creators as dots that are gathered into the ring | On `/`, beside the headline: the match visual at rest (every dot is one profile in the data, no frame, no captions) and a one-line brief field with "Find who fits". The brief is handed to the composer (`/brand?brief=...`), where the search runs and the dots are gathered |

## 2. Files

| Layer | Files |
|---|---|
| Tokens, type, depth, motion, the navigation's styles | `web/src/styles/tokens.css`, `tailwind.config.ts`, `web/src/styles/fonts/` |
| Shell and navigation | `web/src/ui/PageShell.tsx` |
| Primitives | `web/src/ui/`: Button, Surface, Segmented, StatusPill, Tabs, Money, Meter, Avatar, toast |
| Entry page | `web/src/app/RoleEntry.tsx`, `EntryDoors.tsx`, `entry.css` |
| Colour, bar height and motion in features | brand (composer focus, sticky offsets, the tick), content (switch, studio styles), inbox (row, money panel, layout height), `web/src/viz/` (the winners' colour, no coloured shadow) |
| Page head | `web/index.html` (the tab icon), `web/src/main.tsx` (the old font import removed) |

## 3. Decisions the request left open

1. **The third role card.** The picture has "I am a creator: See my offers". There is no creator screen; the card opens the inbox's Independents view (`/inbox?view=independent`), which holds the offers of creators with no manager. The song studio stays in the navigation. (Since Sat 12 Dec, evening: a creator page exists at `/creator`, and the card opens it. The navigation keeps its three areas: at 1024 px wide the bar has no free width for a fourth cell, the cell of who is acting already cuts its second line there.)
2. **"Set your rate card once"** on that card is the picture's sentence. The demo has rate cards in its data and no screen to set one. (Since QA round 4, Sat 12 Dec, night: the card opens the creator page, which sets no rate card and accepts no offer, so its sentence says what that page does: "See your offers, what you receive from each, and who may use your likeness.")
3. **Brand and "Write a brief"** in the navigation open the same page, `/brand`, as specified.
4. **Under 720 px** the navigation shows three cells, as specified; the connection square is then not on screen (it is still announced to assistive technology).
5. **Gold kept rare.** The word "Live" on something that just arrived, the dot of a live toast and the studio's "strategy only" tag are white, not gold. The record label in the studio is grey.
6. **The search on `/` does not run there.** The visual needs the real candidates of a search to gather them, and those come from the composer's own run. So `/` shows the dots at rest and hands the brief over; on `/brand` one press of "Find who fits" plays the gathering. Starting the run by itself on arrival would be a change in the composer (BRAND's file).
7. **No demo note on `/`.** `02-product.md` puts the one-line disclaimer under every page; the entry page no longer shows it. Profiles are still marked "Example. Fictional profile." where they appear.
8. **Avatars.** Two of the ten monogram hues were magenta and pink (310 and 335); they are 75 and 350 now. Profiles that hashed to those two change colour.

## 4. For the lead, before any of this reaches `main`

1. `CLAUDE.md` rule 12 still says "Violet only for matched, live or the active choice. Gold only for money". It needs the lead's edit.
2. `package.json` and the lockfile still list `@fontsource-variable/mona-sans`; only the lead removes a package. The Instrument Sans files are in the repository instead of a package for the same reason; `web/src/styles/fonts/README.md` says what to do with them.
3. `docs/08-match-field.md`, `docs/02-product.md` and the files under `prompts/` still describe violet.
4. This branch started from `main` at `da407bb`. `main` has since changed the entry page, the inbox and the booking summary for the 1024 x 576 rule; merging it will conflict in those files, and every presenter page has to be checked at 1024 x 576 after the merge.

## 5. The entry page

`/` is the film's slot, then `EntryDoors`: on the left the headline, the sentence and the search (a
brief typed there goes to the composer with `briefPrefillPath`; nothing is searched on `/` itself);
on the right, from 1000 px, the match visual at rest; then the three role cards.
The line of counts and the demo note under the page are left out on `/` (Miriam, Sat 12 Dec);
every other page keeps the note. A card is one link (`hover-edge press press-soft`): at rest it has
no fill and no border; under the pointer or keyboard focus the gold edge wipes in along its top,
it gets its fill and a shadow, and its arrow moves 6 px; pressed it gives to 0.99.

**The film is in its slot (Sat 12 Dec, evening).** `HeroFilm` (`web/src/app/HeroFilm.tsx`) plays
`web/public/hero/hero-C5-web-1080p.mp4` (the 720p file on a small or data-saving screen), muted and
looping, with its still as the poster. The film is 16:9 and is never cropped: the slot is
`min(56.25vw, 100dvh - the bar)` high and the film is fitted inside it on its own near-black
(`#09090b`, read from the still), so at 1024 x 576 it stands between two bands that do not show.
Two round controls at its foot on the right, clear of the words (low left) and the emblem (centre):
pause, and sound, which starts the loop again from its first frame with sound. With reduced motion
nothing starts by itself and the first control reads "Play the film". The doors part is still one
screen tall under it. What the film is made of: `docs/hero-film-sources.md`.

## 6. The match visual as a globe with a lens (branch `preview/field-globe`)

Asked by Miriam on Sat 12 Dec: the panel on the right of `/brand` should combine the globe on
lyren.io with the dots and the search lens on scoutnext.io. Both pages were looked at in a browser.
No code, text, image or data was taken from either, and the Lyren repository was not opened. The
geometry is public mathematics (points on the parallels of a sphere, three rotations, a flat
projection) and is in `web/src/viz/globe-layout.ts`.

It is level 3 of `MatchField`. Levels 0 to 2 are unchanged and still selectable on
`/lab/matchfield`; `STAGE_LEVEL` is 3 on this branch only. The contract, the captions, the timing
of `onFocus` and `onResolved` and the reduced-motion path (level 0) are the same.

| On screen | Real or choreography | Source |
|---|---|---|
| One dot on the globe | Real: one profile, never a filler | `field` |
| A run of dots along a parallel, with a gap after it | Real: one first niche | `nicheIndex` |
| Dot size; hollow or solid | Real | follower tier; lane, when both lanes are present |
| The globe turning; the lens drifting over it at rest | Choreography. The lens only enlarges the dots under it. It never names or colours one | |
| The lens going where the pointer is, at rest | It answers the person | pointer position |
| The lens sweeping the globe while the brief is read | Choreography for "a request is in flight". It does not stop on a dot: nothing is known yet | `status` |
| The find: when the candidates arrive, the whole face is under the lens for a moment and their dots light up | Real: exactly the candidates of the parse response. The moment is choreography | `candidates` |
| Each candidate becoming a small circle with its monogram and being brought to the ring | The circle is the profile's own monogram, the one its card and avatar show. The order they leave in (the server's order, 320 ms from first to last) is choreography | `candidates` |
| The lens resting on one candidate, with its handle in a tag | The handle is real; the order of the visits is choreography, as on levels 1 and 2 | `candidates`, in the server's order |
| Winners in the accent, with their tags | Real | `winnerIds` |

Where it departs from `08-match-field.md`. The first point is for Serban to decide before this
reaches `main`; the other two are choices of look.

1. Section 8 describes level 3 as "a flat field with depth, not a globe", section 10 says "no text
   mapped onto a sphere, no globe of handles", and decision C11 says no component from Lyren is
   "reused or re-created". This level is a globe. It carries dots, not text: no handle is drawn on
   the sphere, and a handle appears only in a flat tag beside a candidate on the ring. Whether a
   globe of dots is far enough from the globe of handles on lyren.io is his call (A7 also says
   lyren.io is never shown at the venue).
2. Section 5 has the field at rest when idle. Here the lens moves over it.
3. The thinking core drawn from `thinking-orbs` is not used on level 3: the globe is the centre.
   Levels 1 and 2 still use the package.

4. Section 7 allows monograms only for the candidate under attention and the winners. Here every
   candidate on the ring is its monogram circle (the bitmaps are made once, when the candidates
   arrive). Under 7 px of radius, on a crowded or small orbit, candidates are plain nodes again.

**Faces: a trial.** Miriam asked for the circles to carry faces from thispersondoesnotexist.com.
The first answer was the monogram, because decision A5 and rule 9 of `CLAUDE.md` say avatars are
monograms and `08` section 10 says no photos in the Field. She then asked for a try with faces,
for `CLAUDE.md` to say so, and for every user everywhere to have a picture, not initials. Rule 9
on this branch now names the trial. What is there:

- `<Avatar>` shows a face in place of the monogram for every profile of the example roster, for
  the example brand and for the two managers: on the cards, in the inbox, the tracker, the
  documents' rows, the studio and the top bar. The Field draws the same face in a candidate's
  circle, so a winner's circle and the card it flies to show the same person.
- `web/src/ui/faces/` holds it: `faces.jpeg` (332 faces), `map.ts` (which profile shows which),
  `index.ts` (the switch `FACES_ON`), and `README.md`, which says where each face came from, how
  the file was made and how a face was matched to a name.
- TAVO and Ada Solc show the portraits they already have in `data/media/people/`. The other 330
  faces are of people who do not exist, fetched from that page; pictures of children and of people
  who might be under 18 were left out. No two profiles share a face.
- A real person never gets one: a profile of the `index` lane is a real account and keeps the
  monogram (`photo={false}` on the cards that may hold one, the lane check in the Field), and so
  does a team member. Tests hold this.

For the lead: A5, `08` section 10 and `CLAUDE.md` rule 9 on `main` still say monograms only; the
page states no licence for its pictures; the write-up has to name them as fetched from a third
party; the generated pictures elsewhere in the product carry the line "Fictional person. Generated
face.", which an avatar does not; and the picture adds 750 KB to the first page that shows an
avatar.

Checked on localhost in a browser: `/brand` at rest (pointer on and off the panel) and one full
match from a sample brief; `/` with the visual at rest; `/brand` and `/` in a 1024 x 576 frame;
on `/lab/matchfield`, fields of 60, 520 and 3 000 profiles, both lanes, 40 candidates, the find,
the error path, the 320 x 240 frame, one match on `/brand` with faces, and the soak of 20 matches
in a visible tab before the find was added (20 calls of `onResolved`, none missed or doubled, level 3, degrade step 0, script time
0.3 ms a frame on this laptop). `pnpm verify` is green. Not checked: the soak again with the find,
the demo laptop with a second display.

## 7. The demo note under the pages

Miriam asked on Sat 12 Dec for the notes of this kind to go. On this branch the footer "Demo.
Example roster of fictional profiles. No offer reaches a real person." is no longer under any
page (`web/src/ui/PageShell.tsx`). `02-product.md` item 16 asks for it on every page, so this is
for the lead to know. Profiles are still marked "Example. Fictional profile." where they appear.

The notice in the song studio ("Demo with a Global Records artist, within the event's rules. INNA
has not taken part. Nothing is published.") is still there. It is about a real artist, and
`15-content-addon.md` (sections 3 and 10) makes it the condition for showing her name: only the
lead can lift it. Also left as they are, each for its own reason: "Demo. Templates. Nothing is
paid, signed or filed." on the documents, "AI-generated preview. Fictional example. Not
published." and "Fictional person. Generated face." on generated pictures, and the line of the
demo view in the inbox.

## 8. The first page and the brand page, later the same evening

Asked by Miriam on Sat 12 Dec, after the globe:

- **`/`.** The brief search (the "What are you promoting?" field and "Find who fits") is gone from
  the first page. A brief is written on `/brand`. The globe beside the headline has no mask.
- **`/brand`, the heading.** "Write a brief. See who fits and why." sits between the `h1` size and
  the display size: 36 to 60 px by the window's width, two lines on a wide window. (It was first
  cut to 30 px; Miriam found that too small and asked for about twice that.)
- **`/brand`, the templates.** "Start from a template" is a row of large tiles
  (`web/src/features/brand/TemplateCards.tsx`): one button per template, at least 118 px wide and
  112 px high, radius 18 px, a 24 px glyph at the top and the name at the bottom (15 px, weight
  600), 12 px apart. The one in the brief box carries the accent edge and a tick. The sizes are
  from Apple's guidance read for this (controls of at least 44 pt, a headline of 15 to 17 pt
  semibold); a web page takes those as principles, not as platform rules.
- **`/brand`, sample briefs.** The whole "Sample briefs" row is gone, with `SampleChips.tsx`. The
  server still holds the samples and their saved results; a brief with the same words still gets
  its saved result, but nothing on the page offers one. `10-demo-script.md` starts from a sample
  brief: PITCH has to know.
- **The globe out of its frame, as a ball.** At rest on `/brand` the Field has no panel round it
  (`.mf-free` in `matchfield.css`): the globe stands on the page, with the count line centred
  under it. During a match it is the framed panel again, with its bar. On level 3 the globe is
  drawn as a solid ball: a body lit from the upper left, a shadow under it, the far dots behind
  the body and the near ones on it, larger towards the viewer, and the ring in the plane of the
  equator, passing behind the ball and in front of it. This is one more step away from
  `08-match-field.md` ("a flat field with depth, not a globe"); the points for the lead in
  section 6 stand.
- **The opened offer in the inbox.** Three strings changed, at Miriam's word: the tag "Example.
  Fictional profile." is no longer beside the handle (she will say once, in one place on the
  site, that the data is mock data; that place is still to be made); the heading "The brief, as
  {brand} wrote it" is "The brief"; the line "Your commission {n}% (set by you)" is "Your
  commission is {n}%". `02-product.md` (B1) still has the old strings.
- **`/studio`.** The page is called "AI studio" (title and browser tab; the top bar still says
  "Studio"). The three empty concept columns that stood on the page before a strategy was
  written are gone; the loading columns stay. The bar that makes the strategy is a raised panel
  with a soft black shadow, built like the brief composer on `/brand`: the song and its mood on
  top, and a footer bar with the concept language, the output and the one button. The line under
  the roster's title ("...example roster stands in for your signed creators. No prices on this
  screen.") is gone. The notice about the artist is still there.
- **`/studio`, the concept cards.** After "Write the strategy" a card shows the format, the title,
  the preview control if there is one and the hook; a bar at its foot, "Show details", opens the
  rest (what is said, the shots, the on-screen text, the caption, the sound, why it fits) and
  "Hide details" closes it. Closed cards share one height; once one is open each keeps its own.
  A new strategy starts with every card closed. The card on the stage (a clip rendering or
  playing) is whole, as before. `ConceptCard` takes this as an option (`details`); the content
  plan of a deal does not use it.
- **`/studio`, the strategy bar.** "Concept language" and "Output" are plain labels in sentence
  case; their options sit together in a dark well, the chosen one on a raised thumb, so a
  category and its options no longer look alike.
- **`/brand`.** "Start from a template" sits 40 px under the brief box, not 20.
- **The mark.** The top bar and the browser tab show the ring of twelve gold dots from the logo
  Miriam supplied on 12 Dec (`lyren-logo-dots-gold-on-black.svg`, kept outside the repository);
  it is drawn in `PageShell` from the same geometry, in the accent.
- **`/`, under the film.** That part is one laptop screen by itself: as tall as the window under
  the bar, the words and the globe in the middle, the role cards at its foot. The page now scrolls
  from the film to it; `02` and the lead's 1024 x 576 rule had the whole first page on one screen.
- **The Field's slow-frame ladder.** On a 60 Hz screen two dropped frames in half a second were
  enough to step down, and four such half seconds, which a loading page can produce, left the
  canvas for the plain grid until a reload. Frames in the first three seconds after the loop
  starts are no longer judged, and one long frame counts as 50 ms at most
  (`web/src/viz/FieldCanvas.tsx`). The rule of `08` section 7 is otherwise the same. Seen twice
  on `/brand` while this was built; not reproduced on demand, so the cause is likely, not proved.

