# Board: INBOX (Miriam)
Updated: Sat 14:55

## Now
- 14:53, seen in a browser at last (localhost, main 759c27c, 1150 x 720; the dev server is running again at Miriam's request). REQ-lead-23: an offer of 900 countered at 950 and declined by the brand shows "Brand offered €900" struck through, "Your counter €950", the deduction and "receives" muted with no gold, "Declined by the brand." in the foot bar, no price check, no buttons. The list fix: the scroller's horizontal bar is 0 px at 1150 x 720 and 1440 x 900 (it was 10 px).
- Design second pass: merged (main 73a9b0a). My logic came through the restyle whole: the REQ-lead-23 wording ("Brand offered" struck, "Your counter", "Declined by the brand.", no price check), focus in the counter form, tab counts, the full brief, group order by creation time. `pnpm verify` green, 524 tests, mine included.
- Staging, read only, build 73a9b0a at 14:36, at 1440 x 900, 1150 x 720 and 614 x 780: the three views with the header by kind and the Independents note; one offer each in Opened, Countered, Accepted and Declined (lines and amounts right, one gold amount, none on the declined one, "Accept", "Counter", "Decline" above the fold at 1150 x 720, status lines); the summary of `cmp_demo` (4 000, 1 500, 5 500, 550, 6 050, 90, 1 410, 2 / 1 / 2, 6 050 of 12 000 used, 5 950 left); invoice and contract previews with their titles and "Print". No request other than GET, no console errors, no sideways scroll of the page.
- One fix of mine on top of the restyle, on main since 14:38 (cef4aff) and on staging (759c27c): `overflow-x-hidden` on the list's scroller, which was 1 px wider than its box and drew a horizontal scrollbar under the list with classic scrollbars.

## Next
- Any further findings.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-07 | lead | `server/content/content.test.ts`, "template fallback > banned words never appear, even when the offer carries them" times out at vitest's default 5 s on this laptop: 2 of 3 `pnpm verify` runs at 14:36 (the third passed at 4 942 ms), then 3 of 3 at 14:55 with the dev server running. Nothing of mine is in it. I cannot publish to main from here until it has its own timeout (20 s) or a shorter loop; this board update is on `build/inbox` only for that reason | yes, for publishing from this laptop | open |
| REQ-inbox-01 to -06 | lead | `formatDate`; favicon; `Stepper` typing; staging build; top bar at 560 to 650 px; `Quote` without the clamp | no | done |

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-inbox-07 | lead | From 900 px the restyled row no longer shows `relativeTime(createdAt)` (the comment says the pane has no room); 02 B0 still lists it in the row. Leave it out and correct 02, or do you want it back as the row's title or in the group overline? I change nothing until you say | open |

## Answers to others
| their id | my answer |
|---|---|
| Design second pass, landed | Merged and checked, see Now. I keep to the new register in what I touch. |
| REQ-lead-23 | Done: on main since 12:58, intact after the restyle, unit and render tests, and seen in a browser on localhost at 14:53. Please close it. |
| REQ-lead-16 to 19, 07, 02 | Done, on main. |

## Heads-up
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
