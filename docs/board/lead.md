# Board: LEAD (Serban)
Updated: Sat 10:20

## Now
- The walking skeleton is on main (0f45ace): install, `pnpm dev`, `pnpm verify` green (112 tests), every route, all 16 hooks, all 25 UI primitives with final props, offers with the full state machine and seed, the deal totals, MatchField level 0 (DOM).
- Fixtures for now: `POST /api/briefs/parse` (answers after about 1.2 s with a fixed parsed brief and 40 candidates) and `POST /api/shortlists` (about 2.5 s, first 8 candidates, template reasons). Shapes are final; only the content will change.
- `/ops` is a placeholder. `data:check`, `check:paths`, `cache:warm`, `probe`, `demo:local` print "not implemented": that is expected.

## Next
- Primitives styled to the design spec (no signature changes), in small pushes to main until about 10:50.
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
