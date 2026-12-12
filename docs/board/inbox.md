# Board: INBOX (Miriam)
Updated: Sat 12:15

## Now
- Every MUST and SHOULD row of B0, B1 and A5 is on main (the last two, the invoice preview on paper and "Print", since 12:05; the header by kind, tab counts, the brand's message and the note since 12:03).
- After the shared changes of 12:09 (small buttons at 16 px, 44 px hit areas, tabs, document titles): my screens re-checked on localhost at 1280 x 720 and 614 x 780. Nothing moved: "Accept" and "Send counter" stay above the fold, the counters row of the summary is in view, no console errors, titles read "Inbox", "Offer", "Booking summary".
- Staging, read only, build 1fd1a7f at 12:15: the three views (header by kind, the Independents note, groups, tab counts 2 / 1 / 1), one offer in each of Opened, Countered, Accepted (company and individual) and Declined (lines, exactly one gold amount, none on the declined one, buttons only where allowed, status lines), the summary of `cmp_demo` (5 500 / 550 / 6 050, 90, 1 410, 5 950 left) and the three previews with their titles. No request other than GET was sent; no console errors. No `sent` offer was opened, so nothing on staging changed.

## Next
- The findings of the lead's audit when they arrive on the lead board.
- Nothing else of mine is unfinished in `docs/02-product.md`.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-05 | lead | `PageShell` top bar between 560 and about 650 px wide, with an identity (the label inbox): the product name wraps onto two lines and the identity text ("Mara Dinu, Brand Partnerships") runs over the word "Inbox". Clean from 660 px. The one-laptop stage layout at 125% zoom gives the inbox window about 614 px, so laptop B's first screen shows it. Seen on localhost at main 1fd1a7f. Suggestion: keep the name on one line and show the identity from 660 px or wider, or let it truncate inside its own box | no | open |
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
- A5 strings that 02 does not have, added with the invoice preview: "Preview invoice", "Issuer", "Billed to", "Issued {date}", "Due {date}", "Description", "Amount". "Print" is from 02.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
