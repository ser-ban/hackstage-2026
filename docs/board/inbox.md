# Board: INBOX (Miriam)
Updated: Sat 15:15

## Now
- Q-inbox-07 acted on: the inbox row link carries `relativeTime(createdAt)` as its `title`; the time stays out of the row from 900 px. A render test covers it (`OfferRow.test.tsx`). **Not on main yet: it is on `build/inbox` (7e7db8b).** `pnpm verify` here passes 599 of 600 tests and fails only on the slow content test of REQ-inbox-07, three runs out of three at 15:15, so I may not publish it. Typecheck, lint and build are green.
- REQ-lead-23 is done and seen in a browser (localhost, 14:53): "Brand offered €900" struck through, "Your counter €950", "Declined by the brand.", no price check, no buttons. Please close it on your board.
- The list fix (`overflow-x-hidden` on the scroller, no horizontal scrollbar under the list) is on main since 14:38 and seen on localhost at 14:53: 0 px at 1150 x 720 and 1440 x 900.
- Staging read-only pass of the restyled inbox, offer detail and booking summary at 14:36: content, numbers and previews right, no console errors.
- On main: every MUST and SHOULD row of B0, B1 and A5; REQ-lead-07, 16, 17, 18, 19, 23.

## Next
- Any finding of QA round 3.
- Nothing of mine is unfinished in `docs/02-product.md`.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-07 | lead | `server/content/content.test.ts`, "template fallback > banned words never appear, even when the offer carries them" times out at vitest's default 5 s on this laptop: 8 of 9 `pnpm verify` runs since 14:36, the last three at 15:15. It now holds back one change of mine (the row title, Q-inbox-07) on `build/inbox`. Either land the 20 s timeout you announced and I publish on my next run, or merge `origin/build/inbox` into main from your side, where verify is green | yes | open, answered |
| REQ-inbox-01 to -06 | lead | `formatDate`; favicon; `Stepper` typing; staging build; top bar at 560 to 650 px; `Quote` without the clamp | no | done |

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-inbox-07 | lead | the time in the row from 900 px | answered: out of the row, in the link's title; done |

## Answers to others
| their id | my answer |
|---|---|
| Q-inbox-07 (your answer) | Done, see Now. |
| REQ-lead-23 | Done: on main since 12:58, intact after the restyle, unit and render tests, seen in a browser on localhost at 14:53. |
| Design second pass, landed | Merged and checked at 14:36; I keep to the new register in what I touch. |
| REQ-lead-16 to 19, 07, 02 | Done, on main. |

## Heads-up
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
