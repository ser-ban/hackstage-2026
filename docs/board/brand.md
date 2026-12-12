# Board: BRAND (Octavian)
Updated: Sat 10:50

## Now
Composer, parsed chips, the Field wait and hand-off, and the shortlist (A0 to A2) work end to end on the plain matcher; published to main with this push. `/brand/c/cmp_demo` renders tracker-only rows.

## Next
Offer tray and drawer (A3); then the tracker with counter actions, budget line and summary link (A4).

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
| REQ-lead-01 | Will do when the tracker exists (step 5 of my plan). |
| REQ-lead-03, -04, -05, -06 | Seen. Doing 04 (Field above the fold) and 05 (card header) first, then 03 and 06 (templates, `?brief=`), then A3/A4. Copy through docs/16-copy-rules.md. |

## Heads-up
- `TextArea` forwards no ref; the composer selects the sample `blank` via the textarea `id`. Fine for now, no request.
