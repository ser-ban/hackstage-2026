# 19. Frontend look after a reference: flat black, heavy capitals, one accent

Branch `frontend-reference`, Sat 12 Dec. A preview, not on `main`. Miriam asked for the site to be
reworked with the About page of globalrecords.com as the main reference, keeping dark mode and the
violet accent.

**What was taken from the reference is its visual language, read from the public page in a
browser. No code, stylesheet, font file, image, logo or sentence was copied.** The typeface stays
Mona Sans (already bundled); no package was added.

Where this file and `17-design-v2.md` disagree, this file wins on this branch only. Token names,
class names and the props of every primitive are unchanged.

## 1. The language

| The reference does | This branch does |
|---|---|
| A flat near-black page (`#0F0F0F`): no gradient, glow or texture | `surface-0` and `surface-1` are `#0F0F0F`. The grain, the two light sources and the dot grid are off |
| Very large, very heavy capital headlines, tight leading, set at the left | `display` is 44 to 97 px, weight 800, capitals, leading 0.88. `h1` and `h2` are heavy capitals too |
| A large, light sentence with open tracking under the headline | Lead text on `/` is 22 to 36 px at weight 300 with 0.04em tracking; `body-lg` is 18 px at weight 300 |
| Light body text, dim grey for secondary lines | `body` is 15 px at weight 350; `fg-3` is `#8E8E8E` |
| Square corners; no cards, fills or shadows | Every radius token is 0. A panel is a 1 px line. Only sheets and dialogs keep a shadow |
| One accent (a muted gold) on lines, links and the one filled button | The accent is the app's violet: `#7C6AF7` on lines, `#A99FFF` as the fill of the primary button (dark text on it) and as link and focus colour |
| Blocks framed by two tapering corner strokes in the accent | `.frame-taper`: a top-left and a bottom-right stroke that thin out. Violet on the three blocks of `/`, gold on the money panel of the offer detail |
| A dark picture fills the first screen, the headline sits at its bottom left | On `/` a film fills the top of the screen (Miriam's decision, 12 Dec). Until it is delivered a marked placeholder stands there (`HeroFilm` in `RoleEntry.tsx`). Everything else sits in the band under it, so the page is one laptop screen with no scrolling: measured at 1024 x 576, 1280 x 720 and 1440 x 900 |

Gold still means money and nothing else. It moved to the reference's muted tone, `#B7A985`.

## 2. What the branch changed

| Layer | Files |
|---|---|
| Tokens: colour, radius, depth, texture off, base type, buttons, fields, top bar, the frame | `web/src/styles/tokens.css` |
| Type scale | `tailwind.config.ts` |
| Button (square, a short heavy capital label), Segmented, StatusPill (a square tag: a line and a word) | `web/src/ui/` |
| Top bar: capital name, capital area links, the active one on a 2 px violet line | `web/src/ui/PageShell.tsx` |
| Entry page `/`, recomposed | `web/src/app/RoleEntry.tsx` |
| The money panel's gold frame | `web/src/features/inbox/MoneyBreakdown.tsx` |

Every other page takes the look from the tokens and primitives and is not recomposed.

## 3. Checked

In a browser on localhost: `/` (both screens) and the offer detail. No console errors, no sideways
scroll. Typecheck and lint pass. Not checked yet: the composer, the shortlist, the tracker, the
booking summary, the content plan, the studio, narrow widths, the 1150 x 720 demo size.

## 4. Open points for the lead

1. The primary button is filled with the accent. `07` and `17` say no button is violet.
2. Capitals come from CSS (`text-transform`), so no copy string changed. Long titles in capitals
   (a creator's name as a page title, dialog titles) should be looked at one by one.
3. The amounts keep the count-up of `17`; the reference has no moving numbers.
4. The match visual keeps its own colours and its centre ring.
