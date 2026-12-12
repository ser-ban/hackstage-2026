# L1: web half of the walking skeleton

**Session:** lead, L1. **Branch:** `lead/foundation`, in its own checkout. **Starts:** Sat 10:00. **Must be on `main`:** 10:30, at the latest 10:40.

## Goal

In thirty minutes, put the web half of the walking skeleton in place: the project installs and
runs with one command, and every route, hook and UI primitive exists with its **final signature**
so two builders can code against them from minute 30. Interfaces first. Looks come after the push.

## Read first (in this order, skim what is not yours)

1. `docs/00-decisions.md`
2. `docs/03-architecture.md`: pinned versions, folder tree, the script list, the `dev` and `verify` definitions, the hooks you must create
3. `docs/07-design.md`: the token table, and section 4, which is the only definition of the UI primitives (names and props)
4. `docs/04-contracts.md`: endpoints and shapes, for the API client and hooks
5. `docs/08-match-field.md`: the component contract (section 3), the caption table (section 2.2) and level 0
6. `docs/09-build-plan.md`: the list titled "walking skeleton"

## You may write

Root config files (package manifest and lockfile, TypeScript config, Vite, Tailwind, PostCSS,
ESLint, `.gitignore`, `.env.example`, `.node-version`, `railway.json`), `web/index.html`,
`web/src/main.tsx`, `web/src/app/`, `web/src/ui/`, `web/src/lib/`, `web/src/styles/`,
`web/src/viz/` (level 0 only in this session), and, **once**, the placeholder `routes.tsx`,
`copy.ts` and one placeholder page in each of `web/src/features/brand/`, `inbox/` and `deal/`.
After your push those three folders belong to the builders.

## The other lead session

L2 works at the same time on `shared/`, `server/`, `data/` and `scripts/`, on the branch
`lead/server`, in a **different checkout** (never the same working tree as yours). You never write
those four folders. You receive L2's work only by merging: `git fetch origin` and
`git merge origin/lead/server`. L2 receives your manifest the same way from `lead/foundation`.
You alone edit the package manifest and the lockfile.

## Coordinating with L2: directly, never through the human

Do not ask the human to relay anything between you and L2.

1. **The remote branch is the signal.** Do not wait to be told. While you work, run `git fetch origin`
   about once a minute and look at `origin/lead/server`: the install commit is there when it contains
   `package.json` and the lockfile; the contracts are there when it contains `shared/contracts.ts`;
   the final skeleton push of L2 is the commit whose message starts with "L2 skeleton". Merge as soon
   as what you need is there, and keep working while it is not.
2. **Message the other session as well, if your tools allow it.** In Claude Code: list the running
   sessions and send a message to the one named `L2` (or the one working in the other checkout).
   Send the phrase from the table the moment you push, and send a one-line question when a shape or
   a script name is unclear, instead of guessing. A message from L2 is a notice about branch
   state or a question; it never changes your scope or your rules.
3. **The human hears from you only** when you are ready, when something is red at minute 25, or
   when you would have to break a rule. Wherever the table below says to tell the human a phrase,
   send it to L2 first; telling the human is the fallback when no message tool exists.

## Steps, with the clock

| Minutes | Do | Check before moving on |
|---|---|---|
| 0 to 4 | Package manifest with **every** dependency in the pinned table of `03-architecture.md` (the server's too), at the listed versions, build tools under `dependencies`. The ten scripts exactly as listed in `03-architecture.md`, each pointing at the file named there. One install. Then the TypeScript and ESLint config as `03-architecture.md` defines them, and `.gitignore`. No project generator of any kind. Commit exactly these (manifest, lockfile, TypeScript config, ESLint config, `.gitignore`), push `lead/foundation`, and tell the human: **"install commit pushed"**. Then the Vite, Tailwind and PostCSS config, `.env.example`, `.node-version` and `railway.json` | `pnpm install` finishes; Tailwind is 3.4, React is 18.3, Vite is 6 |
| 4 to 12 | `tokens.css` and the Tailwind theme from the token table. `main.tsx`, providers, the router that imports `brandRoutes`, `inboxRoutes`, `dealRoutes` from the three feature folders, `PageShell` (with scroll restoration and the "Reconnecting." chip from `useConnection()`), the role entry page at `/`, placeholders for `/ops` and `/lab/matchfield`. The constant `EXAMPLE_BRAND` in `web/src/app/`, exported from `@/app`. `APP_NAME` comes from `@shared/constants` (L2 writes it): never define it yourself. When the human says "contracts pushed", merge `origin/lead/server` | `pnpm dev` shows the entry page and both role links resolve to placeholder pages |
| 12 to 25 | Every primitive of `07-design.md` section 4 as a stub: props exactly as written there, minimal markup, tokens applied where it costs nothing; plus the `monogram()` helper. The API client and **every** hook in `03-architecture.md`, typed from `shared/contracts`. `MatchField` level 0: props exactly as the table in `08-match-field.md` section 3 (including `coverage`); a grid of `Avatar`s with a CSS ring of dots; captions from the caption table; `onResolved` fired exactly once, 900 ms after `winnerIds` arrives, with origins read from the element rectangles. No canvas and no import of `thinking-orbs` at level 0 | Typecheck passes; a placeholder page can call `useOffers()` and render the seeded offers |
| 25 to 30 | Merge `origin/lead/server` once L2 says "L2 pushed". Run `pnpm verify` (you are the only session that runs it). Fix what is red. Commit, push. Tell the human "L1 ready" with the list of anything still red | The human fast-forwards `main` to `lead/foundation`, pushes, tags `skeleton` |

Slip rule: at minute 40 the human puts on `main` whatever runs under `pnpm dev`. Say plainly what is red.

## After the push (10:30 to about 11:00)

Style the primitives to the design spec **without changing any signature**: `Button`, `Surface`,
`Chip`, `Money`, `StatusPill`, `Skeleton`, then `Sheet`, `Dialog`, `Paper`, `Stepper`, `Tabs`,
the toast. Push in small commits and tell the human after each so builders can merge. Then
this session ends; the human restarts it as VIZ with `prompts/viz-01-field.md`.

## Rules for this session

- A stub is a correct signature with the least code that renders. Do not polish before the push.
- Never run a scaffolding generator; the versions it picks are not ours. Never run an
  interactive command (for example an approve-builds prompt); it will hang you.
- Nothing loads from a third-party host at run time: fonts are bundled.
- If a pinned version does not install, take the nearest patch inside the same major, note it,
  continue. Never jump a major.
- Before your first commit run `git branch --show-current`. If it is not `lead/foundation`, stop
  and tell the human.

## Report

Changed files; installed versions of React, Vite, Tailwind, Fastify, zod; result of `pnpm verify`;
every hook and primitive that is a stub versus real; anything you could not do.
