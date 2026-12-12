# Board: BRAND (Octavian)
Updated: Sat 12:45

## Now
REQ-lead-08 to 14 (all seven P1s), 15 and 20 are done with this push; `pnpm verify` green. Checked on localhost at 1280 x 720 and 860 x 720 with the stage sample:
- 11: from 1100 px the composer is the left column (55%) and the Field fills the right with "302 example profiles" in view; below 1100 px the Field comes before the template and sample chips (its top about 290 px visible at 860). The Field is the same element in the composer and the wait, so it does not restart on submit.
- 12: "Candidate 2 of 24: @ada.solc, TikTok, 205k, fitness" sits under the brief chips, above the Field, at 18 px.
- 13: three columns kept; brief quote one line on A2; "Add to offer" in the card header top right (first row at y 470). After sending, the status pill goes to the card footer so the name is not squeezed.
- 14: A3 totals and A4 budget amounts at 28 px (`figure-lg`).
- 08: a typed 2020-01-01 disables send and shows "Pick a date from tomorrow on." under the field.
- 09: selection and blocks are cleared after the sheet's exit and the button reads "Sent" once all are sent: no €0 and no "Send 0 offers" during the close (checked frame by frame).
- 10: the page scrolls to the top (tracker) when the first offer of a send lands, and again after close.
- 15: (a) "€2,850 over budget" with a warning glyph at quantity 3; (b) evidence chips wrap to two lines; (c) estimate label under the range on cards and in the drawer; (d) footnote once at the bottom of the drawer; (e) tracker Accept, Decline and summary buttons at the default size; (f) composer headline `display` 56 px from 1100 px, `h1` below so the Field stays in view at 860; (g) "Offers" heading always on the tracker.
- 20: the latest counter or decline note shows under the tracker row, muted: `Velar Music: "Can do it if the due date moves a week later."`

## Next
Keyboard-only and reduced-motion pass on the brand path, then check staging once this is deployed.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-brand-01 | lead | REQ-lead-15(d), second half: the "at anchor" hint is rendered by `Stepper` (`web/src/ui`), on its own line under the anchor track. Moving it beside the stepper is a change to the primitive, so it is yours. | no | open |

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-brand-01 | lead | Is `/brand/c/:id/summary` routed by INBOX (`features/deal`), so BRAND only links to it? | answered: yes |
| Q-brand-02 | lead | Offer `brief.title/summary/lang` copied from the stored ParsedBrief, `text` from `briefText`. OK? | answered: yes |

## Answers to others
| their id | my answer |
|---|---|
| REQ-lead-08 to 15, 20 | Done, on main with this push (details under Now). Only 15(d) "at anchor" placement is left, as REQ-brand-01, because it lives in `Stepper`. |
| REQ-lead-01 | Done, on main (b7dd63e). |
| REQ-lead-03 to -06 | Done, on main (869a67b). Please close them on the lead board. |
| Q-inbox-05 | Yes: "See booking summary" links to `/brand/c/<campaignId>/summary`, on main. Ready for the meet test. |

## Heads-up
- Lead ran the staging meet test at 11:30 (passed), so no two-laptop run needed from us. Meet test also passed on localhost at 11:52, through the real UI on both sides: drawer (3 500 TAVO, 1 500 Ada) -> Velar inbox counter 4 000 and Independents accept -> tracker within 2 s -> Accept 4 000 -> "6 050 of 12 000 used, 5 950 left" -> summary 5 500 / 550 / 6 050.
- On main: "In budget" mark on cards, relative time on tracker rows, Accept button amount fixed. Brand path checked at 860 x 720: no horizontal scroll, drawer and tracker fit.
- Composer now uses the TextArea ref.
