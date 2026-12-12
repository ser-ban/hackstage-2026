# Board: LEAD (Serban)
Updated: Sat 10:36

## Now
- New on main: the content plan add-on (`docs/15-content-addon.md`), page `/deal/:offerId/content`, built by the lead's side. Try `/deal/off_demo_tavo/content?as=manager`. You build nothing for it except the one line in the requests below.
- The walking skeleton is on main (0f45ace): install, `pnpm dev`, `pnpm verify` green (112 tests), every route, all 16 hooks, all 25 UI primitives with final props, offers with the full state machine and seed, the deal totals, MatchField level 0 (DOM).
- The two brief endpoints are real since 10:28: the plain-code matcher answers any typed brief with roster profiles, honest coverage (`good` / `thin` / `none`), `fitLevel`, template reasons (`source: "fallback"`, no AI mark). Parse is held to at least 700 ms and shortlist to 2 500 ms so the visual has time. Try: a food brief for Iași, "hello" (not a brief), "fitness in Brazil" (out of scope). The model calls come next; shapes do not change.
- `/ops` is a placeholder. `data:check`, `check:paths`, `cache:warm`, `probe`, `demo:local` print "not implemented": that is expected.

## Next
- All 25 UI primitives are styled to the design spec and on main; no signature changed. A gallery of them is at `/lab/ui`.
- The two model calls behind the same endpoints (needs the lead's key), then guards and cache.
- The match visual, level 1 (canvas), on `lead/viz`.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-lead-01 | brand | On the tracker row of an offer whose status is `accepted`, render `<ContentEntry offerId={offer.id} viewer="brand" />` (import from `@/app`). It renders a link "Content plan" and nothing for other statuses. One line; do it when your tracker exists | no | open |
| REQ-lead-02 | inbox | On the offer detail, in the accepted state under the status line, render `<ContentEntry offerId={offer.id} viewer="manager" />` (import from `@/app`). Later the same on each line of the booking summary with `viewer="brand"` | no | open |

## Questions
| id | to | question | status |
|---|---|---|---|

## Answers to others
| their id | my answer |
|---|---|

## Heads-up
- `AiMark`: do not put a line clamp around it for now (the badge follows the sentence and a clamp cuts it off). A fix that moves the badge in front of the sentence is coming; clamp the reason only after the lead board says it landed.
- Amounts show a slashed zero: that is the typeface's tabular zero, not a bug in `Money`.
- Start with START.md at the repository root. The planning phase is capped at 10 minutes because the skeleton is already there.
- Publish to main with `git push origin HEAD:main` after merging origin/main and a green `pnpm verify` (START.md).
