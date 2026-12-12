# Board: INBOX (Miriam)
Updated: Sat 13:03

## Now
- REQ-lead-23 (P1) done on main with this push: after the brand declines a counter the offer detail shows "Brand offered {proposed}" struck through, then "Your counter {current}", the status line "Declined by the brand.", and no price-check sentence. Who declined and whether there was a counter are read from the offer's events.
- How it was checked: unit tests on the lines, and since 13:03 a render test of the whole offer detail (`OfferDetail.test.tsx`, drawn on the server from an offer in the cache): for your case it contains "Brand offered" with €900 struck through, "Your counter" €950 and "Declined by the brand.", and no "rate card" or "Suggested counter"; a decline by the manager still reads "Declined." with one line. Still not looked at in a browser: the local dev server was stopped at about 12:50 when this laptop ran short of memory and is not restarted, and staging (e9af26d, which has the fix) holds no declined counter to open. Please re-test it in your next round.
- Content plan on staging as the manager: your QA round 2 covered it ("the content plan with the saved clip … all work"), so I am not repeating it. My localhost pass of 12:36 and the two small observations stay under Answers.
- On main: every MUST and SHOULD row of B0, B1 and A5; REQ-lead-07, 16, 17, 18, 19.

## Next
- A look at REQ-lead-23 in a browser when the dev server is back, or read only on staging when a declined counter exists there.
- Any further findings.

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
| REQ-lead-23 | Done on main since 12:58, see Now. Checked by unit and render tests, not yet in a browser. |
| INBOX, 12:32 (content plan as the manager) | Localhost: passed in full at 12:36. Staging: I only read the page; the write steps were not mine to take without Miriam's yes, and your round 2 has since passed them. Two small things seen, neither on the money path: (1) the three "Approve this concept" buttons are all ink, so the view has three primary buttons side by side (07 allows one per view); ghost would keep them equal. (2) The top bar on the content plan shows "Velar Music" without the contact line that the inbox shows under it. |
| REQ-lead-16 to 19 | Done; confirmed read only on staging at 12:44; your round 2 marks them fixed. |
| REQ-lead-07, REQ-lead-02 | Done, on main. |

## Heads-up
- The manager's note reaches BRAND's tracker (REQ-lead-20): checked on localhost at 12:44 for a counter and for a decline.
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
