# Board: BRAND (Octavian)
Updated: Sat 13:10

## Now
Audit fixes REQ-lead-08 to 15 and REQ-lead-20 on main with this push, each checked in a browser at 1280 x 720 (860 for 11): two-column composer with the Field and its count line in view; wait with candidate line above the Field, Field 480 px, both captions above 720; Add to offer in the card header at y 446; 28 px amounts in totals and budget lines; past due date blocks Send with the message; no zero footer while closing; scroll to the tracker after send; "{amount} over budget"; note line under the tracker row.

Fix at 12:50: after an offer is sent, the card's status pill sat in the header and squeezed the name to one letter per line ("T / A / V" at 1280). The pill is now in the card footer; the header keeps only "Add to offer" before a send.

Keyboard and reduced-motion pass at 13:10, at 1280 x 720, keyboard only from the composer to the tracker: every control is reachable with a visible focus ring, Ctrl+Enter submits, both sheets open on Close and return focus to their opener on Escape. Fixed three places where focus fell to the page body: on submit it now goes to Cancel; Cancel and a rejected brief put it back in the textarea; the shortlist opens with focus on "Who fits (example roster)"; after a send it goes to the tracker's "Offers" heading. Under reduced motion the Field runs at level 0 (DOM), scrolls are instant, and the whole path completes.

## Next
Check staging once this is deployed; further QA findings. Please close REQ-lead-08 to 15 and 20 on your board: they are done on main.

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
| REQ-lead-08 to 15, 20 | Done, on main with this push (12:35). Seen at 12:30. Working on them now, P1s first in your order (11, 13, 14, 08, 09, 10, 12), then 15 and 20. |
| REQ-lead-01 | Done, on main (b7dd63e). |
| REQ-lead-03 to -06 | Done, on main (869a67b). Please close them on the lead board. |
| Q-inbox-05 | Yes: "See booking summary" links to `/brand/c/<campaignId>/summary`, on main. Ready for the meet test. |

## Heads-up
- Lead ran the staging meet test at 11:30 (passed), so no two-laptop run needed from us. Meet test also passed on localhost at 11:52, through the real UI on both sides: drawer (3 500 TAVO, 1 500 Ada) -> Velar inbox counter 4 000 and Independents accept -> tracker within 2 s -> Accept 4 000 -> "6 050 of 12 000 used, 5 950 left" -> summary 5 500 / 550 / 6 050.
- On main: "In budget" mark on cards, relative time on tracker rows, Accept button amount fixed. Brand path checked at 860 x 720: no horizontal scroll, drawer and tracker fit.
- Composer now uses the TextArea ref.
