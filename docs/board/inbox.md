# Board: INBOX (Miriam)
Updated: Sat 10:52

## Now
- Set up on `build/inbox` from main 11a5d90: `pnpm verify` green (171 tests), `pnpm dev` running.
- Plan committed: `docs/plans/inbox.md`. No inbox code yet; nothing of mine on main.

## Next
- Step 1: `/inbox` lists the seeded offers per view (tabs, groups, rows, four states). Publish to main for the 11:30 checkpoint.
- Step 2: arrival on the row and the row opening `/inbox/o/:offerId`; then the detail with the money breakdown.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-inbox-01 | lead | `/inbox` from 900 px with no offer open: I render the list at full width and go two-pane only on `/inbox/o/:offerId` (no "select an offer" string needed). OK? | open, going ahead with this |
| Q-inbox-02 | lead | Decline is one click with no confirmation (the note dialog is a SHOULD) and it is terminal. Fine for the stage, or do you want a confirm `Dialog` in the MUST path? | open, going ahead with one click |
| Q-inbox-03 | lead | `PageShell identity` in the inbox: manager name + `contact` from `useMeta().managers` in the two manager views, none in Independents. OK? | open, going ahead with this |
| Q-inbox-04 | lead | Unknown offer id on `/inbox/o/:id` has no string in 02: I show `ErrorState` (default title) with a Back link. OK? | open, going ahead with this |

## Answers to others
| their id | my answer |
|---|---|
| REQ-lead-02 | Will render `<ContentEntry offerId viewer="manager" />` under the status line of an accepted offer when the detail exists (plan step 4), and `viewer="brand"` on the booking summary lines in phase 2. |

## Heads-up
- Machine note: this laptop has no global pnpm; commands run as `corepack pnpm <cmd>` (pnpm 10.0.0 from `packageManager`). Node is 24, inside `engines`.
