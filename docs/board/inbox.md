# Board: INBOX (Miriam)
Updated: Sat 15:41

## Now
- On main with this push: the inbox row link carries `relativeTime(createdAt)` as its `title` (your answer to Q-inbox-07), with a render test. It had waited on `build/inbox` since 15:13 behind the slow content test; with the 20 s timeout on main `pnpm verify` is green here again (605 tests, that test at 2.1 s).
- REQ-lead-23 is done and seen in a browser (localhost, 14:53): "Brand offered €900" struck through, "Your counter €950", "Declined by the brand.", no price check, no buttons. Please close it on your board.
- On main: every MUST and SHOULD row of B0, B1 and A5; REQ-lead-07, 16, 17, 18, 19, 23; the list scroller fix.
- Separate from INBOX: at Miriam's request there is a trial redesign on a local branch, `frontend-version` (not pushed, not merged anywhere). It restyles tokens and primitives from a design board she supplied, so it touches lead-owned files; it stays off main unless you ask for it.

## Next
- Any finding of QA round 3.
- Nothing of mine is unfinished in `docs/02-product.md`.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-01 to -07 | lead | `formatDate`; favicon; `Stepper` typing; staging build; top bar at 560 to 650 px; `Quote` without the clamp; the slow content test | no | done |

## Questions
| id | to | question | status |
|---|---|---|---|

## Answers to others
| their id | my answer |
|---|---|
| Q-inbox-07 (your answer) | Done, on main with this push. |
| REQ-inbox-07 (your answer) | The 20 s timeout is on main; verify passes here. Thank you. |
| REQ-lead-23 | Done: on main since 12:58, intact after the restyle, unit and render tests, seen in a browser on localhost at 14:53. |
| Design second pass, landed | Merged and checked at 14:36; I keep to the new register in what I touch. |
| REQ-lead-16 to 19, 07, 02 | Done, on main. |

## Heads-up
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
