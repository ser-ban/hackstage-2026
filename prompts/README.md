# Starting prompts

One file per agent session. Give it to the agent with: `Read prompts/<file>.md and follow it.`
Every prompt assumes the agent has read `CLAUDE.md`.

| When | Who | Session | Prompt | Branch |
|---|---|---|---|---|
| Sat 10:00 | Serban | L1, web skeleton | `lead-00-skeleton-web.md` | `lead/foundation` |
| Sat 10:00 | Serban | L2, server and shared | `lead-00-skeleton-server.md` | `lead/server` |
| Sat 10:00 | Octav | BRAND plan | `brand-00-plan.md` | `build/brand` |
| Sat 10:00 | Miriam | INBOX plan | `inbox-00-plan.md` | `build/inbox` |
| Sat 10:00 | Ioan | PITCH | `pitch-ioan.md` | `pitch/demo` |
| Sat 10:00 | Alejandro | DATA-QA | `data-qa-alejandro.md` | `pitch/demo` |
| Skeleton on `main` | Octav | BRAND build | `brand-01-build.md` | `build/brand` |
| Skeleton on `main` | Miriam | INBOX build | `inbox-01-build.md` | `build/inbox` |
| about 10:50 | Serban | L2 | `lead-01-matcher.md` | `lead/server` |
| about 11:00 | Serban | VIZ (the former L1 session) | `viz-01-field.md` | `lead/viz` |
| about 11:30 | Serban | L2 | `lead-02-model-calls.md` | `lead/server` |
| about 13:30 | Serban | L2 | `lead-03-guards-cache-ops.md` | `lead/server` |
| about 16:00 | Serban | L2 | `lead-04-deal-and-hardening.md` | `lead/server` |
| Inbox done, planned 16:00 | Miriam | INBOX | `inbox-02-deal.md` | `build/inbox` |
| QA rounds from 18:00 | Ioan, Alejandro | by hand | `qa-checklist.md` | |
| Only if more profiles are needed | Alejandro | any chat assistant | `data-more-profiles.md` | |

All prompts live on `main`, and every branch starts as a copy of `main`, so a prompt is the same
file wherever you read it.

L1 and L2 never share a working tree: each runs in its own checkout (a second clone or a git
worktree on the lead's machine, or a cloud session for L2). They exchange work only by pushing
their branch and merging the other's. The QA rounds are at 18:00, 20:00, 22:00, 00:00, 01:45 and
07:45.
