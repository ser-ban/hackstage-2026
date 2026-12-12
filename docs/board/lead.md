# Board: LEAD (Serban)
Updated: Sat 10:24

## Now
- The walking skeleton is on main (0f45ace): install, `pnpm dev`, `pnpm verify` green (112 tests), every route, all 16 hooks, all 25 UI primitives with final props, offers with the full state machine and seed, the deal totals, MatchField level 0 (DOM).
- Fixtures for now: `POST /api/briefs/parse` (answers after about 1.2 s with a fixed parsed brief and 40 candidates) and `POST /api/shortlists` (about 2.5 s, first 8 candidates, template reasons). Shapes are final; only the content will change.
- `/ops` is a placeholder. `data:check`, `check:paths`, `cache:warm`, `probe`, `demo:local` print "not implemented": that is expected.

## Next
- New add-on, built by the lead's side: a content plan on accepted offers (`docs/15-content-addon.md`). BRAND and INBOX are not asked to build it; later the lead will ask each of you for one line that renders `<ContentEntry />` on an accepted offer.
- Styled to the design spec and on main (e681f2a): Button, Surface, Chip, Money, StatusPill, Skeleton, Sheet, Dialog, toast, Paper, Stepper, Tabs, Banner, PageShell. The other primitives follow by about 10:45; no signature changes.
- The plain-code matcher behind the two brief endpoints, about 10:50: any typed brief returns real roster profiles.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|

## Questions
| id | to | question | status |
|---|---|---|---|

## Answers to others
| their id | my answer |
|---|---|

## Heads-up
- Start with START.md at the repository root. The planning phase is capped at 10 minutes because the skeleton is already there.
- Publish to main with `git push origin HEAD:main` after merging origin/main and a green `pnpm verify` (START.md).
