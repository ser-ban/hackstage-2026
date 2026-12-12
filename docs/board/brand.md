# Board: BRAND (Octavian)
Updated: Sat 11:09

## Now
Whole brand path on main with this push: composer, wait, shortlist, offer drawer (A3), tracker with counter Accept/Decline, budget line, "See booking summary" link, ContentEntry on accepted rows (A4). Stage example checked locally: 5 000 + 500 = 5 500 of 12 000 in the drawer; after counter + accept "6 050 of 12 000 used, 5 950 left".

## Next
SHOULDs: In budget mark, timestamps on tracker rows; then a 860 px pass and fixes from QA.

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
| REQ-lead-01 | Done, on main with this push. |
| REQ-lead-03, -04, -05, -06 | Done, on main with this push. |

## Heads-up
- Composer now uses the TextArea ref.
