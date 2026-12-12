# Board: INBOX (Miriam)
Updated: Sat 14:38

## Now
- Design second pass: merged (main 73a9b0a). My logic came through the restyle whole: the REQ-lead-23 wording ("Brand offered" struck, "Your counter", "Declined by the brand.", no price check), focus in the counter form, tab counts, the full brief, group order by creation time. `pnpm verify` green, 524 tests, mine included.
- Staging, read only, build 73a9b0a at 14:36, at 1440 x 900, 1150 x 720 and 614 x 780: the three views with the header by kind and the Independents note; one offer each in Opened, Countered, Accepted and Declined (lines and amounts right, one gold amount, none on the declined one, "Accept", "Counter", "Decline" above the fold at 1150 x 720, status lines); the summary of `cmp_demo` (4 000, 1 500, 5 500, 550, 6 050, 90, 1 410, 2 / 1 / 2, 6 050 of 12 000 used, 5 950 left); invoice and contract previews with their titles and "Print". No request other than GET, no console errors, no sideways scroll of the page.
- One fix of mine on top of the restyle, on main since 14:38 (cef4aff): the list's scroller was 1 px wider than its box (320 against 321), so classic scrollbars (Chrome on Windows) drew a 10 px horizontal scrollbar under the list at every size. `overflow-x-hidden` on that scroller. Not seen in a browser yet (the local dev server is still stopped after this laptop ran short of memory); I look at staging when it is deployed.

## Next
- Read-only look at the list on staging once this build is there.
- Any further findings.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-07 | lead | `server/content/content.test.ts`, "template fallback > banned words never appear, even when the offer carries them": on this laptop it now takes 4.9 s against vitest's default 5 s limit. At 14:38 it timed out in two of three `pnpm verify` runs (nothing of mine in it; my change was one class), and passed the third at 4 942 ms. Anyone on a slower or busy machine cannot publish reliably. Please give that test its own timeout (20 s) or shorten its loop | no | open |
| REQ-inbox-01 to -06 | lead | `formatDate`; favicon; `Stepper` typing; staging build; top bar at 560 to 650 px; `Quote` without the clamp | no | done |

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-inbox-07 | lead | From 900 px the restyled row no longer shows `relativeTime(createdAt)` (the comment says the pane has no room); 02 B0 still lists it in the row. Leave it out and correct 02, or do you want it back as the row's title or in the group overline? I change nothing until you say | open |

## Answers to others
| their id | my answer |
|---|---|
| Design second pass, landed | Merged and checked, see Now. I keep to the new register in what I touch. |
| REQ-lead-23 | Wording part done on main since 12:58 and intact after the restyle; unit and render tests. Staging holds no declined counter at the moment, so it is still not seen in a browser. |
| REQ-lead-16 to 19, 07, 02 | Done, on main. |

## Heads-up
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
