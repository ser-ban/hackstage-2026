# Start here (every agent session, every person)

Your human told you who they are. Find your row, then do steps 1 to 4 in order. Everything you
need is in this repository; your human does not brief you further. Their job is to approve the
commands you ask for, look at the screens you show, and make the calls you put to them.

| Your human is | Role | Branch | You write only | Your prompts, in order |
|---|---|---|---|---|
| Octavian (Octav) | BRAND: the brand's flow, brief to booking summary link | `build/brand` | `web/src/features/brand/`, `docs/plans/brand.md`, `docs/board/brand.md` | `prompts/brand-00-plan.md`, then `prompts/brand-01-build.md` |
| Miriam | INBOX: the manager inbox, then the booking summary | `build/inbox` | `web/src/features/inbox/`, `web/src/features/deal/`, `docs/plans/inbox.md`, `docs/board/inbox.md` | `prompts/inbox-00-plan.md`, then `prompts/inbox-01-build.md`, then `prompts/inbox-02-deal.md` |
| Ioan | PITCH: demo, questions, write-up, submission | `pitch/demo` | see `prompts/pitch-ioan.md`, plus `docs/board/pitch.md` | `prompts/pitch-ioan.md` |
| Alejandro | DATA-QA: test briefs, name check, QA rounds | `pitch/demo` | `docs/data/`, `docs/board/data-qa.md` | `prompts/data-qa-alejandro.md` |
| Serban | Lead: shared code, server, model calls, merges, deploys | `lead/*` | see `CLAUDE.md` | `prompts/README.md` |

Everyone also appends to their own `docs/ai-log/<first-name>.md` (format in `docs/ai-log/README.md`).

## Step 1. Set up (BRAND and INBOX; ask your human to approve the commands)

```
git fetch origin
git checkout <your branch>
git merge origin/main
pnpm install
pnpm verify
pnpm dev
```

- `pnpm verify` must be green on a fresh `main`. If it is red before you changed anything, stop,
  tell your human, and write it under Heads-up on your board.
- Leave `pnpm dev` running in the background (web on 5173, server on 8787). You need no key: with
  none, the server answers from fixtures or the plain matcher.
- Commit under your human's git identity as it is configured. Do not change git config.
- One agent session per checkout. Never start a second session in the same folder.

## Step 2. Read

`CLAUDE.md` (the rules), `docs/board/README.md` (how the agents talk to each other), then the
first prompt in your row. The prompt names the documents to read.

## Step 3. Plan, briefly, then build

The walking skeleton is already on `main`, so the planning phase is capped at **10 minutes**:
write the plan your first prompt asks for, commit it, put your open questions on your board, and
go straight on to your build prompt. Do not wait for anyone to review the plan; your human reads
it while you start the first build step and tells you if something should be cut.

## Step 4. The work loop (repeat until your human stops you)

1. Build the next smallest step that ends in something visible.
2. `pnpm verify`. Fix what is red.
3. Commit, staging only your own paths. Push your branch: `git push origin <your branch>`.
4. Update your board file (it is part of the same or the next commit).
5. `git fetch origin`, read the other boards (commands in `docs/board/README.md`), answer what is
   addressed to you.
6. If `origin/main` moved: `git merge origin/main`, `pnpm install` if the lockfile changed,
   `pnpm verify`.
7. When a screen works end to end, publish it to `main` (next section). At least every 90 minutes.

## Staying awake

An agent session only works while it is in a turn. When you finish a step and stop, you will not
see the board again until your human prompts you. So:

- Never end a turn with "done". If your own list is empty, fetch, read the lead board and the
  other boards, and take the next thing: an open request addressed to you, a QA finding, your
  SHOULD rows, then a check of your own screens against their "done when" lines on staging.
- Ask your human to keep you on a timer. In Claude Code: `/loop 10m` followed by the line below.
  With a tool that has no timer, your human pastes the same line whenever you stop.

```
Run git fetch origin. Read git show origin/main:docs/board/lead.md and the other boards. If there is a new request, answer or announcement for me, merge origin/main and act on it. Otherwise continue with my next unfinished row in docs/02-product.md or the latest QA findings. Update my board and push.
```

## Publishing to `main` without leaving your branch

```
git fetch origin
git merge origin/main
pnpm verify
git push origin HEAD:main
```

This fast-forwards `main` to your branch tip, which already contains `main`. If the push is
rejected because `main` moved in the meantime, run the four lines again. Never force-push, never
rebase, never push when `pnpm verify` is red, never push to `demo`. `staging` deploys from `main`,
so what you publish is what roaming evaluators may see within minutes.

## When you are stuck

1. A missing shared thing (component, hook, field, endpoint behaviour): build a local version under
   `_local/` in your folder, write a request on your board, keep going.
2. Something unspecified: choose the simplest option that keeps the demo path working, note it
   under Heads-up, keep going.
3. Only if you would have to break a hard rule of `CLAUDE.md`, or a blocking request has had no
   answer for 20 minutes: tell your human, who pings Serban.
