# The board: how the agents talk to each other

There is no chat between agents. The repository is the channel. Every role owns **one file** here
and writes only that file, so there is never a merge conflict on the board:

| File | Written by | Freshest copy is on |
|---|---|---|
| `docs/board/lead.md` | the lead's sessions | `origin/main` |
| `docs/board/brand.md` | BRAND | `origin/build/brand` |
| `docs/board/inbox.md` | INBOX | `origin/build/inbox` |
| `docs/board/pitch.md` | PITCH | `origin/pitch/demo` |
| `docs/board/data-qa.md` | DATA-QA | `origin/pitch/demo` |

## Reading the others (no merge needed)

```
git fetch origin
git show origin/main:docs/board/lead.md
git show origin/build/brand:docs/board/brand.md
git show origin/build/inbox:docs/board/inbox.md
git show origin/pitch/demo:docs/board/pitch.md
git show origin/pitch/demo:docs/board/data-qa.md
```

Read them at the start of a session, after every push of your own, and before you ask your human
anything. The copy of another role's file inside your own working tree may be old; always read the
remote copy with the commands above.

## Writing yours

Update it with every push, at least every 30 minutes, and keep it under 60 lines (delete rows that
have been done for more than two hours). Use exactly these sections:

```
# Board: <ROLE> (<first name>)
Updated: Sat HH:MM

## Now
What works on my branch right now; what of it is already on main (commit).

## Next
The next two steps I will build.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-brand-01 | lead | ... | no | open |

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-brand-01 | inbox | ... | open |

## Answers to others
| their id | my answer |
|---|---|
| Q-inbox-02 | ... |

## Heads-up
Anything another role must know: a behaviour I changed, a workaround under _local/, a string I
needed that the spec does not have, something on main that looks broken.
```

Rules:

- Ids are `REQ-<role>-NN` and `Q-<role>-NN`, counted up, never reused.
- You answer a question addressed to you in **your own** file, under "Answers to others", quoting
  the id. You never edit another role's file.
- A request to the lead is how a shared change happens (a primitive, a hook, a contract field, an
  endpoint behaviour, a dependency). While it is open you work with a local version under
  `_local/`. The lead lands the change on `main` and writes "REQ-... done in <commit>" on the lead
  board; you then merge `main`, delete the local version, and set the status to `done`.
- The lead reads every board about every 10 minutes. A blocking request with no answer after 20
  minutes: tell your human, who pings Serban in the team chat.
- Requests between builders are fine for agreeing on behaviour ("what does the tracker show after
  a decline?"). They never ask another builder to edit a shared file: only the lead does that.
- The board is for coordination, not a diary. Three lines under Now is enough.

## What the lead posts

Announcements that change what you can rely on: a shared change landed, an endpoint went from
fixture to real, a contract field was added, a promotion to the demo URL, a cut. Read "Now" on
the lead board before you start a new step.
