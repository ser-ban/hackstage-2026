# 03. Architecture

Stack pins, hosting, the repository tree with ownership, the interfaces builders consume, and what happens when something fails.
Read by the lead and both builders; BRAND and INBOX code against the tables in section 5 literally.

## 1. The design in one paragraph

One repository, one `package.json`, one Node process. Fastify serves `/api/*` and the built Vite
single-page app from the same origin on Railway (EU region). State is one in-memory map of offers,
seeded at boot, optionally written through to a JSON file when `DATA_DIR` is set. The second laptop
sees offers by polling `GET /api/offers` every 1 000 ms; there is no SSE and no websocket. The
brief pipeline is two HTTP calls behind which sit two schema-constrained model calls and a
plain-code matcher that is built first and stays as the fallback and the no-key mode. Contracts
are zod schemas in `shared/`, imported by both sides. Each workstream owns a directory.

Why this and not the alternatives: a hosted backend service would still need our own server for
the model key, adds a third host on the demo path, and removes the offline mode; Next.js is outside
the team's daily stack and serverless functions share no memory; a split Vercel + Railway deploy
needs CORS, an API base variable and two URLs. One origin removes all of that.

## 2. Stack (pinned; the defaults of today's scaffolding tools differ)

| Piece | Choice | Why pinned |
|---|---|---|
| Runtime | Node 22 LTS, in `.node-version` and `engines` | |
| Package manager | pnpm 10, `packageManager` field | pnpm 10 skips dependency build scripts and warns; that is fine. Never run `pnpm approve-builds`: it is interactive and hangs an agent |
| Layout | Single package, no workspaces | nothing to build before something else |
| Web | React 18.3, Vite 6 with `@vitejs/plugin-react` 4.7, TypeScript 5.7, react-router-dom 7 in library mode (`createBrowserRouter`); `@types/react` 18.3, `@types/react-dom` 18.3, `@types/node` 22 | do not use `pnpm create vite`: it yields React 19 and a newer Vite. Write the few files by hand from this table |
| Styling | Tailwind **3.4.17**, `postcss` 8, `autoprefixer` 10, CSS variables for tokens | a bare `pnpm add tailwindcss` installs v4, which is set up differently |
| Motion, state, data | framer-motion 12, zustand 5 with `persist`, @tanstack/react-query 5 | |
| UI helpers | `clsx` 2, `tailwind-merge` 2.6, `class-variance-authority` 0.7, `@radix-ui/react-dialog` 1, `@radix-ui/react-slot` 1, `lucide-react` 1 | dialog and drawer focus handling is not hand-rolled |
| Font | Instrument Sans, two woff2 files in `web/src/styles/fonts/` (branch `frontend-reference`) | nothing on the demo path loads from a third-party host. The earlier font package is still listed in `package.json`, unused, until the lead removes it |
| Server | Fastify 5, @fastify/static 8, @fastify/rate-limit 10, `zod` 3.25 | zod 3, not 4 |
| Server run | `tsx` 4: `tsx server/index.ts` in production too; `moduleResolution: Bundler` | no server build step, no `.js`-extension import errors |
| Model SDKs | `openai` 6.x; `@anthropic-ai/sdk` 1, installed, used only if a key exists | |
| Match visual | `thinking-orbs` 0.3.x (third-party, MIT), Canvas 2D | see `08-match-field.md` |
| Tests, lint | vitest 3; `eslint` 9 with `typescript-eslint` 8 | |
| Dev runner | `concurrently` 9 | starts Vite and the server together |
| Ids | `nanoid` 5 | |

Build tools (vite, tailwindcss, typescript, tsx) go in `dependencies`, so a production install can
never miss them. The lead installs every dependency in the skeleton; builders never add one.

Scripts, one list of ten: `dev`, `build`, `start`, `verify`, `smoke`, `data:check`, `check:paths`,
`cache:warm`, `probe`, `demo:local`. At 10:30 `smoke` is real (health, offers list, `cmp_demo`
totals); any of the others not yet written is a stub that prints "not implemented" and exits 0.

| Script | Definition |
|---|---|
| `dev` | `concurrently -k "vite" "tsx watch server/index.ts"`: Vite on 5173, the server on 8787, restarting on change |
| `build` | `vite build` into `web/dist` |
| `start` | `tsx server/index.ts` |
| `verify` | `tsc --noEmit && eslint . && vitest run && vite build`; under 60 s |
| `smoke <baseUrl>` | walks health, offers, create, view, counter, accept, deal; asserts the `cmp_demo` totals |
| `data:check` | rules in `06-data.md` section 6 |
| `check:paths` | compares the files changed on a branch with the paths that branch may write |
| `cache:warm`, `probe` | `05-ai-pipeline.md` |
| `demo:local` | build, serve on `0.0.0.0:8787`, print the LAN URL |

The six script files are `scripts/smoke.ts`, `data-check.ts`, `check-paths.ts`, `cache-warm.ts`,
`probe.ts` and `demo-local.ts`, each run as `tsx scripts/<file>`. L1 writes the manifest entries with
exactly these paths; L2 writes the files.

Build configuration, stated once:

- `vite.config.ts`: `root: 'web'`, `server.port 5173`, `server.proxy['/api'] = 'http://localhost:8787'`,
  `build.outDir 'dist'`, aliases `@` = `web/src` and `@shared` = `shared`.
- One `tsconfig.json` with the same two `paths` and `include: [web/src, shared, server, scripts]`.
  Vitest reads the same aliases. The server imports `shared/` by relative path.
- `web/src/ui/index.ts`, `web/src/lib/index.ts` and `web/src/app/index.ts` re-export everything, so
  builders import from `@/ui`, `@/lib`, `@/app`.

## 3. Hosting and configuration

- Railway, one project, EU West. Two services from the same repository: `staging` follows `main`,
  `demo` follows the `demo` branch (moved only by the lead, only by fast-forward).
- `railway.json` (written by L1 at 10:00) holds four values: build
  `pnpm install --frozen-lockfile && pnpm build`; start `pnpm start`; healthcheckPath `/api/health`;
  restartPolicyType `ALWAYS`. A Dockerfile is plan B if autodetection misbehaves.
- `railpack.json` (12 Dec, 15:50) adds one system package, `ffmpeg`, to the runtime image
  (`deploy.aptPackages`). The server works without it; with it, live preview clips are made
  lighter (`15-content-addon.md` section 17).
- Exactly one replica, sleeping off. Two replicas would show two different inboxes.
- The server listens on `0.0.0.0:$PORT`, serves `web/dist`, and answers every non-`/api` GET with
  `index.html`. Pages send `noindex`.
- Builders need no secrets: with no model key the server starts in `cache_only` and still answers
  every brief from the plain-code matcher.

| Variable | Meaning | Default |
|---|---|---|
| `PORT` | listen port | 8787 |
| `DATA_DIR` | if set, offers are also written to `<DATA_DIR>/offers.json` and reloaded at boot | unset (memory only) |
| `AI_MODE` | `live` or `cache_only` | `live` with a key, else `cache_only` |
| `AI_PROVIDER` | `openai` or `anthropic` | `openai` |
| `AI_FALLBACK_PROVIDER` | retry target, optional | unset |
| `AI_PARSE_MODEL`, `AI_RERANK_MODEL` | model ids, chosen from the probe | none; required in `live` |
| `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` | keys | Railway and the lead's `.env` only |
| `ADMIN_TOKEN` | guards `/api/admin/*`. Unset: the admin routes are open (local only; the server logs a warning). Set: the header `x-admin-token` must match, else 401 `unauthorized` | set on Railway |

Nothing with a `VITE_` prefix is secret. `/ops` has one password field; its value is kept in
`sessionStorage` under the key `ops.token` and sent as `x-admin-token`. `/ops` has two resets:
"Reset" (the seed with the demo campaign) and "Stage reset" (the seed without `cmp_demo`).

`APP_NAME` lives in `@shared/constants` only (default "Lyren Market"); `/api/health` and
`/api/meta` return it and every UI string that names the product uses it. `/api/health` reports
`sha` = `RAILWAY_GIT_COMMIT_SHA` or `dev`.

## 4. Repository tree and ownership

```
/
  README.md, CLAUDE.md, OPEN-ITEMS.md        prose, written before 10:00
  docs/                    lead; exceptions: docs/plans/<feature>.md (its builder),
                           docs/ai-log/<first-name>.md (each person, own file only)
  prompts/                 lead
  package.json, pnpm-lock.yaml, tsconfig.json, vite.config.ts, tailwind.config.ts,
  postcss.config.js, eslint.config.mjs, railway.json, .node-version, .env.example      LEAD
  shared/                  LEAD   pure code, no I/O
    contracts.ts           zod schemas + inferred types for every shape in 04-contracts.md
    money.ts               fee, withholding, commission, offerBreakdown, offerTotals, deal totals (integer cents)
    pricing.ts             estimate, anchor, priceVerdict, forQuantity
    offer-machine.ts       transition table, allowedActions
    format.ts              formatEur, compactFollowers, relativeTime, formatCount, deliverableLabel
    constants.ts           APP_NAME, rates, price step, tiers, niches
  server/                  LEAD
    index.ts               boot, static serving, error envelope
    routes/                one file per resource
    store/                 offers store, optional write-through, seed loader, dataset loader
    match/                 heuristic parser, filter, naive score, coverage
    ai/                    provider adapters, parse call, rerank call, guards, cache, breaker
  data/                    LEAD commits; content from DATA-QA (see 06-data.md)
    roster.json, index.json (optional), managers.json
    seed/offers.json, seed/briefs.json
    cache/
  scripts/                 LEAD   data-check, check-paths, cache-warm, smoke, probe, demo-local
  web/
    index.html
    src/
      main.tsx, app/       LEAD   providers, router, PageShell, role entry, /ops, example brand constant
      styles/              LEAD   tokens.css
      ui/                  LEAD   primitives (section 5.1)
      lib/                 LEAD   API client, hooks, campaign store (section 5.2)
      viz/                 LEAD (VIZ session)   MatchField and /lab/matchfield
      features/
        brand/             BRAND  composer, parsed chips, match stage, shortlist, offer drawer, tracker
        inbox/             INBOX  inbox views, offer detail, accept / counter / decline
        deal/              INBOX  booking summary, contract and invoice sheets
```

Branches: `main`, `demo`, `lead/foundation`, `lead/server`, `lead/viz`, `build/brand`, `build/inbox`,
`pitch/demo`.

Two lead checkouts, two branches: L1 (root config and `web/`) works on `lead/foundation`; L2
(`shared/`, `server/`, `data/`, `scripts/`) works on `lead/server` in its own checkout (a second
clone, a `git worktree` or a cloud session). No two sessions ever share a working tree. At 10:00
L1 pushes the manifest, lockfile, tsconfig, lint config and ignore file first (the install commit, minute 4, announced as "install commit pushed")
while L2 writes `shared/contracts.ts`; L2 then merges `origin/lead/foundation`, installs, and
pushes `lead/server` (contracts by minute 8, then at 15 and 25); L1 merges `origin/lead/server`
when L2 says "contracts pushed" and again at minute 25 when L2 says "L2 pushed", runs `pnpm verify`
once (the only session that does), and the lead (the human) fast-forwards `main` to `lead/foundation`. After 10:30 L2 stays on `lead/server` and the lead merges it to `main`. The minute-by-minute
version is `09-build-plan.md` section 2.

Routes: `/` role entry (lead); `/brand`, `/brand/c/:campaignId` (BRAND); `/brand/c/:campaignId/summary`
(INBOX, from `features/deal/`); `/inbox`, `/inbox/o/:offerId` (INBOX; the view is the query
`?view=mgr_label|mgr_agency|independent`, default `mgr_label`); `/ops`, `/lab/matchfield` (lead).

Conflict hot-spots, removed up front:

| Hot-spot | How it is removed |
|---|---|
| Router file | Each feature folder exports `routes.tsx` (`brandRoutes`, `inboxRoutes`, `dealRoutes`). `app/router.tsx` imports all three from the skeleton commit on. Builders edit only their own `routes.tsx` |
| Navigation | `PageShell` reads the role from the route prefix; there is no shared nav list |
| Copy | Each feature has its own `copy.ts` |
| `package.json`, lockfile | lead only; everything is pre-installed |
| Types | only `shared/contracts.ts`; builders import shapes, never redeclare them |
| Fetching | builders never call `fetch`; they use the hooks in `web/src/lib` |
| Numbers | only `shared/format.ts` and the `Money` primitive |
| Global CSS | tokens only in `styles/tokens.css`; features use Tailwind classes |

## 5. Interfaces the builders consume

All of these exist in the skeleton at 10:30 with these names and signatures. Primitives start
unstyled and are styled later without signature changes. Every primitive also accepts `className`.

### 5.1 UI primitives (`@/ui`)

**Names and props are defined in one place only: `07-design.md` section 4.** L1 creates every one
of them as a stub with the props given there. The exports are:

`Button`, `Surface`, `Avatar`, `Chip`, `Money`, `AnchorLabel`, `FitTag`, `StatusPill`, `AiMark`,
`Skeleton`, `Sheet`, `Dialog`, `Stepper`, `PlatformIcon`, `EvidenceChips`, `EmptyState`,
`ErrorState`, `Banner`, `Paper`, `FlyIn`, `Tabs`, `TextArea`, `Quote`, `PageShell`, and the
imperative `toast()`, and the helper `monogram(id, name)`.

Three rules that hold for all of them: amounts only through `Money` (integer cents in); no image
anywhere (`Avatar` is a monogram from `name`, coloured from a hash of `id`); `Sheet` and `Dialog`
are built on Radix Dialog so focus is trapped and restored. `PageShell` also renders
`<ScrollRestoration />` and, from `useConnection()`, the chip "Reconnecting."; features render no
connection state of their own.

### 5.2 Hooks and client helpers (`@/lib`)

Query hooks return a react-query `UseQueryResult<T, ClientError>`; mutation hooks return
`UseMutationResult<T, ClientError, Vars>`. `ClientError` = `{ status: number, code: string, message: string, details?: unknown }`,
declared in `web/src/lib` (`ApiError` in the contracts is the wire envelope it is read from).
Types are the shapes in `04-contracts.md`.

| Hook | Arguments or mutation variables | Data | Notes |
|---|---|---|---|
| `useMeta()` | | `Meta` | fetched once |
| `useHealth()` | | `Health` | for `/ops` |
| `useField()` | | `FieldTuple[]` | fetched once; the hook returns `nodes` of `FieldResponse`; feeds `MatchField` |
| `useParseBrief()` | `{ text: string }` | `ParseResponse` | mutation |
| `useShortlist()` | `{ brief: ParsedBrief, candidateIds: string[] }` | `Shortlist` | mutation |
| `useCreator(id)` | `id: string \| null` | `CreatorProfile` | disabled when null; the hook URL-encodes the id |
| `useOffers(filter)` | `{ inbox?: "mgr_label" \| "mgr_agency" \| "independent", campaignId?: string }` | `OffersResponse` | polls every 1 000 ms, also unfocused; keeps previous data on error |
| `useOffer(id)` | `id: string` | `Offer` | polls every 1 000 ms |
| `useCreateOffer()` | `CreateOfferRequest` | `Offer` | mutation; idempotent on `id`; invalidates offers |
| `useOfferAction()` | `OfferActionRequest & { offerId: string }` | `Offer` | mutation; invalidates offers and the deal |
| `useDeal(campaignId)` | `campaignId: string` | `DealDocuments` | polls every 1 000 ms |
| `useNewOfferIds(offers, key)` | `offers: Offer[] \| undefined`, `key: string` (the view) | `Set<string>` | ids first seen after the first successful response for `key`; never the first response; resets when `key` changes; each id stays in the set for 10 000 ms; state is module-level, so a remount does not replay. Features use this and write no detection of their own |
| `useConnection()` | | `{ state: "ok" \| "reconnecting" }` | `reconnecting` after 6 s of failed polls; rendered by `PageShell` only |
| `useAdminStats(token)` | `token: string` | `AdminStats` | `/ops` |
| `useAdminReset()` | `{ token: string, includeDemoCampaign?: boolean }` | `AdminResetResponse` | `/ops` |
| `useAiMode()` | `{ token: string, mode: "live" \| "cache_only" }` | `AiModeResponse` | `/ops` |

| Helper | Signature | Notes |
|---|---|---|
| `useCampaignStore` | zustand store, persisted to localStorage: `{ campaignId: string \| null, briefText: string, brief: ParsedBrief \| null, coverage: Coverage \| null, candidates: CreatorCard[], shortlist: Shortlist \| null, sentOfferIds: string[] }` and actions `start(briefText): string` (creates and returns a `campaignId`), `setParsed(resp: ParseResponse)`, `setShortlist(s: Shortlist)`, `addSentOffer(id)`, `reset()` | survives a page reload on stage |
| `newId(prefix)` | `(prefix: "off" \| "cmp") => string` | prefix + `_` + 10 nanoid chars |
| `EXAMPLE_BRAND` | `{ name: "ZMEU Energy", contact: "Ilinca Pop, Brand Manager" }`, declared in `web/src/app`, exported from `@/app` | the brand on every offer sent from the composer |

Campaign (mirrors `02-product.md` section 4): BRAND calls `start(text)` at submit; the id is used
for navigation only after the shortlist succeeds. The store holds one campaign. On
`/brand/c/:campaignId`: if the id equals `store.campaignId`, the shortlist is rendered from the
store plus `useOffers({ campaignId })`; otherwise the page is tracker-only from
`useOffers({ campaignId })` (rows, budget line, summary link; no shortlist, no tray) and, with zero
offers, an `EmptyState` "This campaign was started in another browser." with a link to `/brand`.
`/brand/c/cmp_demo` (the seeded campaign) is the tracker-only case and must render.

Pure functions builders may import from `@shared` (signatures and examples in `04-contracts.md`):

| Function | From | Signature |
|---|---|---|
| `formatEur` | `shared/format` | `(cents: number) => string` |
| `formatCount` | `shared/format` | `(n: number) => string` (grouped integer, e.g. "1,187,400") |
| `compactFollowers` | `shared/format` | `(n: number) => string` ("205k") |
| `relativeTime` | `shared/format` | `(iso: string) => string` |
| `deliverableLabel` | `shared/format` | `(type: string, qty?: number) => string` |
| `priceVerdict` | `shared/pricing` | `(currentCents: number, anchorCents: number) => { verdict: "below" \| "meets" \| "above", diffCents: number, suggestedCounterCents: number \| null }` |
| `forQuantity` | `shared/pricing` | `(unit: { estimate: Estimate, anchorCents: number }, qty: number) => { estimate: Estimate, anchorCents: number }` |
| `allowedActions` | `shared/offer-machine` | `(offer: Offer, actor: Actor) => Array<"accept" \| "counter" \| "decline">` |
| `offerBreakdown` | `shared/money` | `(feeCents: number, payee: Payee) => { feeCents: number, commissionCents: number \| null, withheldCents: number, netCents: number }` |
| `offerTotals` | `shared/money` | `(priceCents: number[], budgetCents: number \| null) => { subtotalCents: number, platformFeeCents: number, totalCents: number, budgetLeftCents: number \| null }` |

Constants from `@shared/constants`: `APP_NAME`, `PLATFORM_FEE_BPS`, `WITHHOLDING_BPS`,
`MANAGER_COMMISSION_BPS` (display only; there is no control for it), the price step and limits, the
tier bounds, the niche list. The match visual's contract (`MatchField`) is in `08-match-field.md`
section 3.

## 6. Changing shared code

1. Never blocked: build what you need inside your own feature folder under `_local/` and continue.
2. Write it as a request to the lead on your board (`docs/board/README.md`).
3. The lead's agent makes the change on its `lead/*` branch; the lead merges it to `main` (target
   15 minutes) and announces it; the builder merges `main` and deletes the `_local` copy.
4. Contract changes are additive and optional until both sides use them. No renames after 11:30.
5. New dependencies follow the same path; after 18:00 the default answer is no.

The ownership table lives in `CLAUDE.md`; `pnpm verify` is green before any merge to `main`.

Deal documents: `features/deal/` belongs to INBOX and is started when the inbox reaches its
definition of done. It is a pure render of the deal view-model. If the inbox is late, the lead
reassigns it at a checkpoint (`09-build-plan.md`); it does not move to the lead.

## 7. How the offer appears on the second laptop

`useOffers()` polls `GET /api/offers` every 1 000 ms with `refetchIntervalInBackground: true`
(react-query pauses interval refetch in unfocused windows by default, and the second laptop is
often unfocused) and `placeholderData: keepPreviousData`. Worst case 1 s, average 0.5 s. The
payload is under 50 offers. Arrivals are detected by `useNewOfferIds(offers, key)` only (section 5.2).
The server tracks no per-client read state beyond the `viewed` status.

## 8. Failure

| Event | What happens | Why it is survivable |
|---|---|---|
| Error in a route | the error envelope is returned; the process keeps running. `unhandledRejection` and `uncaughtException` are logged, not fatal | no restart |
| Process crash | Railway restarts in about 5 to 15 s. The store loads `<DATA_DIR>/offers.json` if `DATA_DIR` is set and the file exists, else the seed | clients keep the last data on screen, retry silently, show "reconnecting" only after 6 s. No blank screen, no red banner |
| Redeploy of `demo` | as a crash; with a volume attached expect 10 to 30 s of downtime | `demo` is frozen before the presentations (`09-build-plan.md`) |
| `DATA_DIR` unset or unwritable | memory only; logged once | the seed makes every inbox look alive after a restart; re-sending one offer takes 10 s |
| Dirty state from rehearsals | "Reset" or "Stage reset" on `/ops` (`POST /api/admin/reset`) restores the seed | one click before going on stage |
| Model provider slow or down | timeout, one retry, fallback tier, breaker, kill switch (`05-ai-pipeline.md`) | the brief endpoints never answer 5xx |
| Venue wifi down | the stage ladder, `09-build-plan.md` section 12 | |

Write-through detail: on every change the store serialises all offers to `offers.json.tmp` and
renames it. Seed offers carry `ageMinutes` and get timestamps at boot, so the inbox always looks
recent. Whether a Railway volume is attached is the lead's call on the day; nothing depends on it.

The stage ladder (hosted on a hotspot, local server, local with `AI_MODE=cache_only`, backup video)
is defined in `09-build-plan.md` section 12 only.

Nothing on the demo path is fetched from a third-party host at run time except the model call:
fonts are bundled, avatars are drawn, there are no analytics and no external scripts.
