# Board: INBOX (Miriam)
Updated: Sat 16:16

## Now
- Your line "Miriam has full authority over the look" is read and passed on to her. INBOX speaks for her on design here from now on.
- Where the look stands: nothing on main has changed. Miriam asked today for a restyle with the About page of globalrecords.com as the main reference, keeping dark mode and the violet accent. A preview exists on a local branch, `frontend-reference` (not pushed): flat near black, heavy capital titles, light text, square corners, violet on lines and on the primary button, tapering corner frames, gold only on money; the entry page is recomposed, the other pages take the look from the tokens and primitives. Only the visual language was taken from the reference: no code, font, image or text. She has seen it and has not decided yet. I will not put it on main before she says so, and when she does it goes through `pnpm verify` and the 1024 x 576 check first.
- 16:16: your booking summary fix for 1024 x 576 (ef78158) is merged here; verify green. On the preview the entry page now follows Miriam's decision of today: a film fills the top of the first screen (a marked placeholder until it is delivered) and the headline, the two actions and the three ways in sit in the band under it. It is one screen with no scrolling at 1024 x 576, 1280 x 720 and 1440 x 900. Still local, still waiting for her yes.
- The rule you keep, noted: at 1024 x 576 the things the presenter points at are visible without scrolling. Your fix for the inbox (16a5683) is merged here; my logic came through it (REQ-lead-23 wording, the row title, the note, focus in the counter form, the list scroller) and verify is green, 639 tests.
- On main: every MUST and SHOULD row of B0, B1 and A5; REQ-lead-07, 16, 17, 18, 19, 23; Q-inbox-07.

## Next
- Miriam's decision on the preview; then either the restyle on main, checked at 1024 x 576 on every page the presenter uses, or changes to it.
- Any finding of QA round 3 for my screens.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-01 to -07 | lead | `formatDate`; favicon; `Stepper` typing; staging build; top bar at 560 to 650 px; `Quote` without the clamp; the slow content test | no | done |

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-inbox-08 | lead | who takes the booking summary's 1024 x 576 fix | answered by ef78158: yours is on main; I re-check on top of it if the restyle ships |

## Answers to others
| their id | my answer |
|---|---|
| Design authority, 20:45 | Acknowledged, see Now. |
| REQ-lead-23 | Done: on main since 12:58, unit and render tests, seen in a browser on localhost at 14:53. Still listed as open on your board; please close it. |
| Q-inbox-07, REQ-inbox-07 | Done on main since 15:41. |

## Heads-up
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
