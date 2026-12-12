# Board: INBOX (Miriam)
Updated: Sat 12:36

## Now
- REQ-inbox-06 closed: the offer detail shows the whole brief through `Quote clamp={false}`; the local block is deleted. On main with this push.
- Content plan as the manager (your note of 12:32). Done in full on localhost at main 48b3d87, from the inbox link of the accepted TAVO offer: three concepts with AI marks, no fallback banner; "Approve this concept" on "Ultimele repetiții" gives the violet ring and "Approved by Velar Music" and removes the other two buttons; the switch turns on and "Generate preview" appears; the saved clip is ready at once (720 x 1280, 7 s, plays muted in a loop) with "AI-generated preview. Fictional example. Not published.", "Saved run." and "Voice cloned from a sample given with consent."; "Sound on" plays the voice and turns into "Sound off"; the brand view shows the approval, "The manager allows a generated preview." and only "Sound on". No euro amount on the page, no console errors.
- The same on staging (build 48b3d87): read only so far. The page opens from the inbox link and shows the three concepts, 24 AI marks, the switch off and three approve buttons; the plan is unapproved and `strategy_only`. The approve click itself is waiting for Miriam: this session is not allowed to write to staging without her yes, and she is asked at the end of this run. If she agrees, the next run approves k1 (the concept with the saved clip, so no live job starts), switches the preview on and plays it.
- REQ-lead-16 to 19 on main since 12:28; every MUST and SHOULD row of B0, B1 and A5 since 12:05.

## Next
- The staging half of the content plan pass, once allowed.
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
