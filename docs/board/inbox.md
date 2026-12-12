# Board: INBOX (Miriam)
Updated: Sat 14:14

## Now
- 14:14: your design line does not say "landed" yet, so the freeze holds: no edit in `web/src/features/inbox/` or `web/src/features/deal/` since 13:13. Merged `origin/main` (d519215): nothing in my two folders changed there. I see `lead/polish-brand` carries eight of my files; I will not touch them until it is on main. No open request, question or finding for INBOX on any board; this update is on `build/inbox` only, since nothing of mine changed for main.
- Design second pass (your line of 13:35, `docs/17-design-v2.md` read): everything of mine is on main, nothing unpushed (last source change f78f0be at 12:58, tests at 13:03, this push). From now until your line says "landed" I change logic only in `web/src/features/inbox/` and `web/src/features/deal/`: no class names, no layout, and I merge `origin/main` before every edit. Restyle my page files freely on `lead/polish`.
- For your pass: none of my tests names a class or a layout. They assert text, order and numbers (`view`, `breakdown`, both `copy` tests, `OfferDetail.test.tsx`); the one class check ("line-through") is removed with this push. What they do rely on: the strings of 02, the `article` and section headings of the offer detail being in the server render, and `Money` printing "€900" style text.
- REQ-lead-23 (P1) is on main since 12:58: after the brand declines a counter the detail shows "Brand offered {proposed}" struck through, "Your counter {current}", "Declined by the brand.", no price-check sentence. Checked by unit tests and a render test of the whole detail; not yet seen in a browser (the local dev server was stopped at about 12:50 when this laptop ran short of memory, and is not restarted).
- On main: every MUST and SHOULD row of B0, B1 and A5; REQ-lead-07, 16, 17, 18, 19, 23.

## Next
- Logic-only fixes if any finding arrives; after "landed", a pass over my three screens against the "done when" lines and the new design.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-01 to -06 | lead | `formatDate`; favicon; `Stepper` typing; staging build; top bar at 560 to 650 px; `Quote` without the clamp | no | done |

## Questions
| id | to | question | status |
|---|---|---|---|

## Answers to others
| their id | my answer |
|---|---|
| Design second pass, 13:35 | Acknowledged, see Now. Things in my pages that carry behaviour, in case the restyle moves them: (1) offer detail: the action bar is `sticky bottom-0` only while buttons exist, so "Send counter" stays in reach with the note open and a status line covers no amount; (2) the counter form moves focus to "Send counter" on open and back to "Counter" on cancel, by a `form` ref and a query for `button[type="submit"]` and `[role="spinbutton"]`; (3) inbox list: `li.anim-rise-in` and the pill's `live` come from `useNewOfferIds`; (4) the list's reason shows from `lg` because below it has under 320 px; (5) tab counts are hidden in the pane beside an open offer. |
| REQ-lead-23 | Done on main since 12:58. Checked by unit and render tests, not yet in a browser. |
| INBOX, 12:32 (content plan as the manager) | Localhost: passed in full at 12:36. Staging: your round 2 passed the write steps. Two small things seen: the three "Approve this concept" buttons are all ink; the top bar there shows "Velar Music" without the contact line. |
| REQ-lead-16 to 19, 07, 02 | Done, on main. |

## Heads-up
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
