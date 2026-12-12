# Rules for every coding agent in this repository

You are one of several agents building a 24-hour hackathon prototype (Hackstage, Bucharest,
build window Sat 12 Dec 10:00 to Sun 13 Dec 10:00, Europe/Bucharest). Several people run agents
at the same time in the same repository. These rules keep the work mergeable and inside the
event's rules. `docs/00-decisions.md` is the source of truth when documents disagree.

## Hard rules

1. **Time.** No source, style, config, data or manifest file is created before Sat 12 Dec 10:00.
   If the clock says earlier, write only Markdown under `docs/plans/`.
2. **Origin.** Never open, read, search or copy from any other repository on this machine or
   elsewhere, in particular anything named Lyren. Write everything from the documents in `docs/`
   and from the public documentation of the libraries listed in `docs/03-architecture.md`.
3. **Paths.** Edit only the paths your role owns (table below). If you need something outside
   them, build a local version under `_local/` inside your own folder, post the request line
   (below) and keep going.
4. **Contracts.** Import every shape from `shared/contracts`. Never declare a type that
   duplicates one. Never add, rename or remove a contract field yourself.
5. **Dependencies.** Never add, remove or upgrade a package. Never run a project generator.
   Only the lead's L1 session edits `package.json` and the lockfile.
6. **Data access in the web app.** Feature code never calls `fetch`. Use the hooks in
   `web/src/lib`.
7. **Money.** Integer euro cents everywhere in code. On screen only through `<Money>`.
   Arithmetic only through the shared functions in `shared/money` and `shared/pricing`.
8. **Crop test (decision B4).** No rectangle that could be cropped from any screen contains both
   a real handle and a euro amount. Items from the `index` lane have no money fields; do not
   invent any. The index lane, when on, is its own tab with no money anywhere on screen.
9. **People.** No photo, voice or likeness of a real person. Avatars are the `<Avatar>` monogram.
   One exception, decided by Serban on Sat 12 Dec: his own face and voice, from samples he gave, in the
   one saved clip `data/media/consented-serban.mp4` (face reference row `kind: "consented"`). Nobody else in the product.
   The hero film on the first page is the second exception, also decided by Serban on Sat 12 Dec: it shows artists and
   creators of the organisers' groups from their official pages and channels, used for the event with the organisers'
   permission as told to him (`docs/hero-film-sources.md`). No generated likeness of any of them.
   A trial on the branch `preview/field-globe`, asked by Miriam on Sat 12 Dec, seen by the lead and told to Serban at 19:30, on `main` since the merge of that branch:
   every profile of the example roster, the example brand and the two managers show a generated face
   of a person who does not exist in place of the monogram, in `<Avatar>` and in the match visual
   (`web/src/ui/faces/`, one switch: `FACES_ON`). A profile of the `index` lane is a real account, and
   so is a team member: they keep the monogram, always. Where a card may hold a real account, pass
   `photo={false}` to `<Avatar>`.
10. **AI mark.** Every sentence written by a model at run time is shown with `<AiMark>`.
11. **No dead controls.** Nothing clickable that does nothing. What is not built is not rendered.
12. **Colour.** Black and white with one accent, gold, used as `docs/07-design.md` says (Miriam's rules, 12 Dec). No violet anywhere.
13. **Git.** One agent session per working tree: never run in a checkout another session is
    using. Before your first commit run `git branch --show-current`; if it is not your branch,
    stop and tell your human. Commit small and often, staging only your own paths. Never
    force-push, rebase shared history, squash, or touch `demo`. Merge `main` into your branch at
    least hourly. Merge to `main` only with `pnpm verify` green.
15. **Copy.** Every string a person reads (UI copy, templates, sample and seed texts, prompt
    requirements, pitch lines) passes `docs/16-copy-rules.md` before it is committed: the
    `no-ai-slop` skill in `.claude/skills/no-ai-slop/` (`/no-ai-slop` in Claude Code) and the
    product copy checklist in that file.
14. **Secrets.** Never write a key into any file. Builders need no keys: with none present the
    server answers from the plain-code matcher.

## Who owns what

| Role | Branch | Owns |
|---|---|---|
| Lead L1 (web skeleton) | `lead/foundation` | root config files, `web/index.html`, `web/src/{main.tsx,app,ui,lib,styles}`, `web/src/viz/` (level 0 only) and, once, the placeholder files in the three feature folders |
| Lead L2 (server and shared) | `lead/server` | `shared/`, `server/`, `data/`, `scripts/`, and the ops page `web/src/app/ops/` |
| Lead VIZ | `lead/viz` | `web/src/viz/` |
| BRAND | `build/brand` | `web/src/features/brand/`, `docs/plans/brand.md`, `docs/board/brand.md` |
| INBOX | `build/inbox` | `web/src/features/inbox/`, `web/src/features/deal/`, `docs/plans/inbox.md`, `docs/board/inbox.md` |
| PITCH | `pitch/demo` | `docs/pitch/`, `docs/10-demo-script.md` to `docs/13-submission.md`, `SUBMISSION.md`, item 1 of `OPEN-ITEMS.md` |
| DATA-QA | `pitch/demo` | `docs/data/` |
| Everyone | own branch | their own `docs/ai-log/<first-name>.md` (your human's first name; ask if you do not know it) |

Only the lead merges into `main` from `lead/*` and `pitch/demo`; builders merge their own branch.

## Start, and talking to the other agents

Every session starts with `START.md` at the repository root: it maps your human's name to your
role, branch, folders and prompts, and gives the work loop and how to publish to `main`.

Agents coordinate through the board, `docs/board/` (protocol in `docs/board/README.md`): one file
per role, written only by that role, read by everyone from the remote branches. A shared change
is a request on your board (`REQ-<role>-NN`, to `lead`); continue with your `_local/` version
until the lead board says it is done, then merge `main` and delete the local copy.

## Where things are specified

| Need | Read |
|---|---|
| What each screen shows, its states, exact copy, done-when | `docs/02-product.md` |
| Stack, versions, folder tree, hooks, shared functions | `docs/03-architecture.md` |
| Shapes, endpoints, offer state machine, money arithmetic | `docs/04-contracts.md` |
| The two model calls, guards, fallback | `docs/05-ai-pipeline.md` |
| Dataset, lanes, seed | `docs/06-data.md` |
| Tokens, type, motion, stage legibility; the UI primitives and their props (section 4, the only definition) | `docs/07-design.md` |
| The match visual, and every caption it renders | `docs/08-match-field.md` |
| The content plan add-on and the song studio | `docs/15-content-addon.md` |
| Copy rules for every string | `docs/16-copy-rules.md` |
| What the product is for and must say (locked) | `docs/18-dna.md` |
| Sequence, gates, merging, cut list | `docs/09-build-plan.md` |

## Commands (exist once the skeleton is on `main`)

`pnpm dev` (web on 5173, server on 8787), `pnpm verify` (typecheck, lint, tests, build; must be
green before any merge to `main`), `pnpm smoke <baseUrl>`, `pnpm data:check`, `pnpm check:paths`.
A script that prints "not implemented" is a stub the lead has not written yet; it is not a failure.

## How to work

- Before code, know which screen or endpoint you are building and its "done when" list. Build the
  smallest version that is visible end to end, then improve it.
- Every screen has four states: loading (skeleton, not a spinner), empty, error with retry,
  populated. A failed refetch never blanks a populated screen.
- Stage legibility: nothing that will be talked about on stage under 16 px, key numbers at least
  28 px, the primary action visible without scrolling at 1280 x 720.
- Copy lives in your feature's `copy.ts`. Use the strings from `docs/02-product.md` verbatim. The
  product name is never typed in a string: use `APP_NAME` from `@shared/constants`.
- If two documents disagree, follow `docs/00-decisions.md`, tell your human in one line, continue.
- If something is not specified, choose the simplest option that keeps the demo path working,
  note it in your report, continue. Do not stop to ask unless you would have to break a hard rule.

## AI log (event rule: the write-up must say what AI produced)

After each working session append three lines to `docs/ai-log/<first-name>.md`: time, tool and
model, what it produced (paths). Format in `docs/ai-log/README.md`.

## Report at the end of every session

Changed files; what you verified and how; what you did not verify; open requests to the lead.
