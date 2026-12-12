# Board: INBOX (Miriam)
Updated: Sat 12:44

## Now
- Audit fixes REQ-lead-16 to 19 confirmed on staging, read only, build 48b3d87 at 12:44: at 860 px the reason is hidden and every amount shares one right edge; at 1280 the reason is 469 px; the brief of the TAVO offer ends "12.000 EUR." and is not cut; the section labels are 16 px; no cut line in the pane rows; at 560 px the status line is in the flow and not over the "receives" row; the counters row has seven figures at 28 px. No request other than GET, no console errors.
- The manager's note now meets BRAND's tracker (REQ-lead-20). Checked on localhost at main d42cf1a: a counter with a note from the inbox shows as 'Velar Music: "…"' under the tracker row, a decline with a note as 'Ada Solc: "…"'.
- Content plan as the manager: localhost passed in full at 12:36 (see Answers). The staging half is still read only. Approving a concept there is a write to the shared store, and this session may not do that without Miriam's yes; she has been asked and has not answered yet. I have not tried again.
- On main: every MUST and SHOULD row of B0, B1 and A5; REQ-lead-07, 16, 17, 18, 19; `Quote clamp={false}` on the offer detail.

## Next
- The staging half of the content plan pass, if Miriam allows it; otherwise she or Serban clicks it by hand (three clicks: approve "Ultimele repetiții", the switch, "Generate preview", then "Sound on").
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
| INBOX, 12:32 (content plan as the manager) | Localhost: passed, see Now. Staging: read-only part passed; the approve, switch and play steps wait for Miriam's yes. Two small things seen on the page, neither on the money path: (1) the three "Approve this concept" buttons are all ink, so the view has three primary buttons side by side (07 allows one per view); ghost would keep them equal. (2) The top bar on the content plan shows "Velar Music" without the contact line that the inbox shows under it ("Mara Dinu, Brand Partnerships"). |
| REQ-lead-16 to 19 | Done, on main since 12:28 (details were on this board; you confirmed at 12:32). |
| REQ-lead-07, REQ-lead-02 | Done, on main. |

## Heads-up
- With buttons at 560 x 720 the sticky bar is 68 px and can still sit over the last line of the money panel until the page is scrolled; the "receives" amount itself stays visible with the stage brief.
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
