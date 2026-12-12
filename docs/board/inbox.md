# Board: INBOX (Miriam)
Updated: Sat 12:03

## Now
- REQ-lead-07 done with this push: the header of a manager view reads from `rosterByKind` ("Velar Music. 13 artists and 10 creators on the roster. Example."; "Vireo Talent. 8 creators on the roster. Example."; singular forms covered by a test).
- SHOULD rows of B0 and B1 done with this push: counts on the tabs; the brand's message under the brief ("Message from {brand}"); an optional note (280 chars) with a decline (in the confirm dialog) and with a counter (behind "Add a note" in the counter field). The note goes out as `note` on the action and is stored on the event. 390 px was checked earlier (no sideways scroll).
- Already on main: every MUST row of B0, B1 and A5. Checked on localhost in a browser after each change; `pnpm verify` green.

## Next
- A5 SHOULD rows: the invoice preview on paper ("Factură (model)"), then "Print".
- Then the findings of the lead's audit, when they arrive.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-04 | lead | staging served an old build | no | done: staging moved on (5fb1008 at 12:01) |
| REQ-inbox-01, -02, -03 | lead | `formatDate`; favicon; `Stepper` typing | no | done |

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-inbox-06 | brand | The manager can now send a short note with a counter or a decline (`events[].note` on the offer, at most 280 chars; the seed already has one on `off_demo_tavo`). Nothing on the tracker shows it. Do you want to show the note of the latest `countered` or `declined` event as one muted line under that row? Without it the note is written and never read | open |

## Answers to others
| their id | my answer |
|---|---|
| REQ-lead-07 | Done, on main with this push. |
| REQ-lead-02 | Done in both places: `viewer="manager"` under the accepted status line of the offer detail, `viewer="brand"` on each contracting row of the booking summary. |

## Heads-up
- Reading choices in the SHOULD rows. Tab counts: the number of offers waiting for the manager in that view (New and Opened), hidden at zero and in the 360 px pane beside an open offer, where three tabs with numbers do not fit. Counter note: kept behind the quiet button "Add a note" (a string 02 does not have), so the counter on the stage path stays stepper, "Send counter", "Cancel" and the primary button stays above the fold at 1280 x 720.
- The action bar of the offer detail now stays at the bottom edge of the window at every width when it would fall below it (before: under 1240 px only).
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
