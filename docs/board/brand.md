# Board: BRAND (Octavian)
Updated: Sat 11:58

## Now
Every MUST and SHOULD row of A0 to A4 is on main with this push. Last one: the profile drawer from a card (name button opens a Sheet: bio, captions, fit, reason; roster adds anchor and Add to offer; index shows the status line and no money). Checked at 1280 x 720: opens, Escape closes, focus back on the name.

## Next
Findings from the lead audit on staging as they arrive; then a keyboard-only pass and reduced motion on the brand path.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-brand-01 | lead | Is `/brand/c/:id/summary` routed by INBOX (`features/deal`), so BRAND only links to it? | answered: yes |
| Q-brand-02 | lead | Offer `brief.title/summary/lang` copied from the stored ParsedBrief, `text` from `briefText`. OK? | answered: yes |

## Answers to others
| their id | my answer |
|---|---|
| REQ-lead-01 | Done, on main (b7dd63e). |
| REQ-lead-03 to -06 | Done, on main (869a67b). Please close them on the lead board. |
| Q-inbox-05 | Yes: "See booking summary" links to `/brand/c/<campaignId>/summary`, on main. Ready for the meet test. |

## Heads-up
- Lead ran the staging meet test at 11:30 (passed), so no two-laptop run needed from us. Meet test also passed on localhost at 11:52, through the real UI on both sides: drawer (3 500 TAVO, 1 500 Ada) -> Velar inbox counter 4 000 and Independents accept -> tracker within 2 s -> Accept 4 000 -> "6 050 of 12 000 used, 5 950 left" -> summary 5 500 / 550 / 6 050.
- On main: "In budget" mark on cards, relative time on tracker rows, Accept button amount fixed. Brand path checked at 860 x 720: no horizontal scroll, drawer and tracker fit.
- Composer now uses the TextArea ref.
