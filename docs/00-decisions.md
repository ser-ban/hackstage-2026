# 00. Decisions

This file is the single source of truth where documents disagree. It records what was decided
after two independent proposals (architecture; product and rules red team) were reconciled on
12 Dec 2026, before the build started. Every other document in `docs/` follows it.

Words used everywhere: **lead** = Serban. **BRAND** = the builder of the brand flow (default
Octav). **INBOX** = the builder of the manager inbox and the deal documents (default Miriam).
**PITCH** = Ioan. **DATA-QA** = Alejandro. **L1 / L2** = the lead's two agent sessions (web
skeleton; server and shared). **VIZ** = the lead's agent session for the match visual.

## A. Rules position

| # | Decision |
|---|---|
| A1 | Before Sat 12 Dec 10:00 (Bucharest) the repository holds prose only: Markdown, with JSON and tables as examples inside Markdown. No source file, stylesheet, config, manifest, data file or runtime prompt. The last commit before 10:00 is tagged `pre-event-docs`. History is never squashed, rebased or force-pushed. |
| A2 | Nothing is copied from the Lyren repository, by a person or an agent. Agents do not open it. Lyren is a source of knowledge (facts, numbers, the design direction), written here in our own words. |
| A3 | The text of the two model prompts (parse, rerank) is written after 10:00 from the requirements in `05-ai-pipeline.md`. |
| A4 | Datasets are declared in the write-up. The example roster (fictional, written with an AI tool on 12 Dec before the build) is kept outside the repository until 10:00 and committed by the lead as the first data commit. |
| A5 | No real person's photo, voice or likeness anywhere. Avatars are generated monograms for everyone. |
| A6 | Every sentence written by a model at run time carries the "AI" mark on screen. Every person appends to their own AI log as they work. |
| A7 | The project name is one constant, `APP_NAME`, in `shared/constants`. Default "Lyren Market"; since Sat 12 Dec, 22:00, the constant is "Lyren" (the lead's call after QA round 4: the bar, the first page and the film already said Lyren, and the page titles, the inbox line and the invoice said "Lyren Market"). No UI string, document template or spoken line types the name: they use the constant (written `{APP_NAME}` in the documents). If the organiser says the name conflicts with Art. 4.5, it changes in one place (fallback name in `OPEN-ITEMS.md`). lyren.io, the Lyren app and the Lyren repository are never shown at the venue. |

## B. Product

| # | Decision |
|---|---|
| B1 | Positioning: "{APP_NAME} takes a brand's brief to a booked deal with a Romanian artist or creator in minutes: the brand sees who fits and why, the manager gets a complete offer in one inbox, and the contract, the invoice and the tax are worked out for both." The manager or label is the hero. Never say or imply "no agency needed". |
| B2 | Two flows that meet. Brand: brief, match, shortlist, offer, tracker, booking summary. Manager: inbox, offer detail with the money broken down, accept / counter / decline. |
| B3 | **Two lanes of people.** `roster` = the example roster: fictional profiles, bookable, with prices and a Send offer control. `index` = real public accounts from the open index: shown with a reason, the status line "Public profile. Not on {APP_NAME} yet. Not contacted.", no price, no offer control. |
| B4 | **Crop test.** No rectangle that could be cropped from any screen contains both a real handle and a euro amount. The contracts enforce it: an index item has no money field at all. |
| B5 | The index lane is optional data. With no index file the app runs on the example roster alone and the index tab is not rendered. Nothing else changes. Default at 10:00: roster only. When the index lane is on it is a separate tab of the shortlist, and while that tab is open no euro amount of any kind is on screen (this is what makes B4 hold). |
| B6 | Fees shown: one. The brand pays a 10% platform fee on top of the talent subtotal. Managers and creators pay nothing. A label's own commission (20%, "set by you", a demo default) is shown to the label only, as a preview. |
| B7 | Tax: an individual on a copyright-assignment contract has 10% of 60% = 6% of the fee withheld at source. Talent invoiced through a company: no withholding. The 6% is income tax only, for 2026, and only where the fee qualifies as income from intellectual property rights; health and pension contributions (thresholds 24 300 and 48 600 lei of yearly net income in 2026) are never computed. Where the withholding is shown the screen says "Withheld by {APP_NAME}, the payer of the fee." (decision B14) and "Social contributions not included." VAT is never computed; the invoice total reads "+ VAT where applicable". Vocabulary: "worked out", "template", "estimate", "example". Never used as a claim, on screen or spoken: "legal advice", "guaranteed", "official", "compliant", "signed", "paid", "filed". The only exceptions are the two fixed negative sentences: "Nothing is paid, signed or filed." and the disclaimer "not legal or tax advice". This is the one list; other documents point here. |
| B8 | Prices: every roster profile has an **anchor**: its rate card (`rateFromCents`) if it has one, else the mid estimate from the formula in `04-contracts.md`. The offer drawer prefills "Your offer" with the anchor. The manager sees the offer compared with the anchor and, when it is lower, a suggested counter equal to the anchor. |
| B9 | Negotiation depth: the manager may accept, decline or counter once. The brand may accept or decline a counter. No further rounds, no withdraw, no expiry. |
| B10 | One inbox component, three views: label (`mgr_label`, "Velar Music"), agency (`mgr_agency`), independents (all profiles with no manager; a demo convenience, labelled as such). |
| B11 | UI language: English. Briefs may be Romanian or English; model-written reasons follow the brief's language. Document templates (contract, invoice) carry Romanian titles with "(model)". |
| B12 | The worked example every screen and test reconciles with: brand "ZMEU Energy" (fictional), budget 12 000 EUR. Offer to TAVO (label artist, rate card from 4 000): brand offers 3 500, label counters 4 000, brand accepts; label commission 20% = 800, artist receives 3 200, invoiced through the label's company, no withholding. Offer to Ada Solc (independent, rate card 1 500): 1 500, accepted; 6% = 90 withheld, she receives 1 410. Subtotal 5 500, platform fee 550, invoice 6 050 "+ VAT where applicable", withheld total 90. Budget used 6 050 of 12 000 (fee included), 5 950 left. |
| B13 | Deliberately not built: accounts and login, payments, e-signature, messaging, creator onboarding, analytics, campaign reporting, search or browse outside a brief, more than one deliverable type per platform, a second negotiation round, real PDFs (the browser print dialog is the export), editing the parsed brief as chips (to change a result the brand edits the text and submits again). |
| B14 | **Who pays the creator.** Decided by Serban, Sat 12 Dec 2026, 23:07 EET: "we invoice the brand and we pay the creator." The model on every screen: {APP_NAME} contracts the creator, or the manager's company for managed talent; {APP_NAME} is the payer of their fees and the one that withholds the 6% for an individual; a manager's company invoices {APP_NAME}; {APP_NAME} issues one invoice to the brand, the creators' fees it passes on (the talent subtotal) plus its own fee. The brand is named on a contract as the campaign and the beneficiary of the content and its usage rights, not as a party. This describes how the model works, in templates: nothing reads as a payment that happened, and the vocabulary of B7 holds. Being the payer would, in a real product, put the withholding, the monthly declaration and the remittance on {APP_NAME}; none of that is built. |

## C. Architecture

| # | Decision |
|---|---|
| C1 | One repository, one package, one Node process: Fastify serves `/api/*` and the built Vite single-page app from one origin. No database. |
| C2 | State: one in-memory store of offers, seeded at boot. If `DATA_DIR` is set, every change is also written to one JSON file there and reloaded at boot. |
| C3 | Live offers: polling only. `GET /api/offers` every 1 000 ms, also when the window is unfocused. No SSE, no websockets. |
| C4 | Contracts: zod schemas in `shared/`, owned by the lead, imported by server and web. Money is integer euro cents on the wire. |
| C5 | The brief pipeline is two HTTP calls so the visual shows real data: parse (model call 1 + plain filter, returns up to 40 real candidates), then shortlist (model call 2 on exactly those candidates). |
| C6 | A plain-code matcher (heuristic parser, filter, naive score, template reasons) is built first and stays as the fallback and the no-key mode. The two brief endpoints never answer 5xx. |
| C7 | Model access: one provider-neutral function, two adapters. OpenAI is the default; Anthropic is used as the retry target if a key exists. Model ids live only in environment variables and are chosen from a probe on the day. |
| C8 | Hosting: Railway, EU region, one replica, sleeping off. Two services from one repository: `staging` follows `main`; `demo` follows the `demo` branch, which only the lead moves, only by fast-forward. |
| C9 | Ownership by directory. Lead: root config, `shared/`, `server/`, `data/`, `scripts/`, `web/src/{app,ui,lib,styles,viz}` (L1: root config and `web/`; L2: the other four and the ops page under `web/src/app/ops/`). BRAND: `web/src/features/brand/`. INBOX: `web/src/features/inbox/` and `web/src/features/deal/`. Builders never edit outside their folders; they build a local copy under `_local/` and ask. |
| C10 | Sequence: 10:00 the lead's two sessions build the walking skeleton (every endpoint, hook and UI primitive present with its final signature); builders' agents write a plan, no code. 10:30 (10:40 at the latest) the skeleton is on `main` and builders start. L1 and L2 never share a working tree: L1 is on `lead/foundation`, L2 on `lead/server` in its own checkout, and they exchange work only by push and merge. |
| C11 | The match visual (`MatchField`, spoken name "the Field") is a separate workstream behind a fixed component contract, with a DOM level 0 in the skeleton that always ships if nothing better passes the 22:00 gate. Levels 1 to 3 are written from the published API of the `thinking-orbs` package (third-party, MIT) and the design spec; level 0 uses no package. The same third-party package is used on lyren.io: that is disclosed in the write-up and asked at check-in, and no wrapper or component from Lyren is reused or re-created. If the organiser objects, the core is drawn with our own Canvas 2D geometry and the package is removed. |
| C12 | Avatars: the `Avatar` primitive draws a monogram from the name and a colour from the id. There is no image field in any contract. |

## D. Where the two proposals differed, and the ruling

| Topic | Ruling |
|---|---|
| Real creators with a live estimate next to them (architecture proposal) vs two lanes (product proposal) | Two lanes (B3, B4). |
| VAT computed at 21% vs not computed | Not computed (B7). |
| Payee type asked from the manager on accept vs known from data | From data. A roster profile with a manager is paid through the manager's company; one without is an individual. The offer freezes `payee` at creation. |
| SSE as an accelerator vs polling only | Polling only, 1 000 ms (C3). |
| Real profile photos as files vs monograms | Monograms (A5, C12). |
| Creator id `platform_handle` vs `platform:handle` | `platform:handle`, lowercase. Clients URL-encode it in paths. |
| Engagement as a fraction vs a percentage | `engagementPct`, a percentage with one decimal. |
| Region slugs vs free city | `city`: a display string or null. A soft score boost, never a strict filter. |
| Posts with views vs three captions | `recentCaptions`: up to 3 strings. |
| Seed personas kept out of matching vs matched | The whole example roster is matched. Seed offers use roster profiles. |
| Worked example: the landing's numbers vs the stage example | The stage example (B12). The landing's example is not reused. |
| Several deliverable types vs one per platform | One per platform: `tiktok_video`, `ig_reel`, `yt_integration`, quantity 1 to 3. |
| Brand may counter a counter | No (B9). |
| A stage rule that forces the same two profiles for any product | No special case. A plain rule guarantees the roster lane contains at least one managed profile and one independent when the candidates include them. The presenter reads amounts off the screen; rehearsed sample briefs are cached, so their numbers are fixed. |
| Pre-filled offer below the rate card "on purpose" | No. The prefill is the anchor. On stage the brand types a lower number for the label artist, which is what a brand does. |
| Branch protection and required CI | By convention, not by GitHub settings (private repository, plan unknown). `pnpm verify` green before any merge to `main`. A CI job is optional and written after 10:00. |

## E. Names and fixed values

| Item | Value |
|---|---|
| Branches | `main`, `demo`, `lead/foundation`, `lead/server`, `lead/viz`, `build/brand`, `build/inbox`, `pitch/demo` |
| Routes | `/` role entry; `/brand`; `/brand/c/:campaignId`; `/brand/c/:campaignId/summary`; `/inbox`; `/inbox/o/:offerId`; `/ops`; `/lab/matchfield` |
| Example brand | "ZMEU Energy", contact "Ilinca Pop, Brand Manager". Fictional. The constant `EXAMPLE_BRAND` in `web/src/app/`. |
| Managers | `mgr_label` = "Velar Music" (label; contact "Mara Dinu, Brand Partnerships"). `mgr_agency` = "Vireo Talent" (agency). Fictional. |
| Rates | `PLATFORM_FEE_BPS = 1000`, `WITHHOLDING_BPS = 600`, `MANAGER_COMMISSION_BPS = 2000` (display only) |
| Price step | 50 EUR. Minimum 50, maximum 100 000 |
| Tiers | nano under 25 000; micro 25 000 to 99 999; mid 100 000 to 499 999; macro 500 000 and above |
| Estimate | `0.5 * followers^0.65 * platformFactor * engagementFactor`, euros, rounded to 50, minimum 100. platformFactor: instagram 1.0, tiktok 0.9, youtube 1.4. engagementFactor: `clamp(engagementPct / 3.5, 0.8, 1.25)`. low = 0.85 * mid, high = 1.2 * mid, each rounded to 50 |
| Timeouts | parse: 3 500 ms, one retry of 2 500 ms, then heuristic. shortlist: 8 000 ms, a fast failure may retry inside a 12 000 ms total, then fallback |
| Poll | 1 000 ms |
| Local ports | web 5173, server 8787 |
| AI log | `docs/ai-log/<first-name>.md`, one per person |
| Fit level | `fitLevel`: `strong`, `partial` or `loose`, on every shortlist item and frozen on the offer. Computed by server code from the relaxations and the caveat, never by the model (rule in `04-contracts.md`) |
| Stage cast | Ioan is the only voice. Octav drives laptop A (brand). Alejandro drives laptop B (manager). Miriam runs the pre-demo ritual and `/ops`. Serban leads Q&A. If Ioan cannot present, the lead names the voice by Sat 14:00 |
| QA rounds | 18:00, 20:00, 22:00, 00:00, 01:45, 07:45 |
| Time | All clock times are Europe/Bucharest |

## F. Document map

| File | Content | Read by |
|---|---|---|
| `README.md` | What this is, who does what, how to start at 10:00 | everyone |
| `CLAUDE.md` | Rules every coding agent follows | every agent |
| `OPEN-ITEMS.md` | Decisions and actions only Serban can close | Serban |
| `docs/01-rules.md` | Event rules that bind us | everyone |
| `docs/02-product.md` | Positioning, personas, lanes, every screen and state, copy, per-screen done | BRAND, INBOX, PITCH |
| `docs/03-architecture.md` | Stack pins, hosting, tree and ownership, interfaces the builders consume, failure ladder | lead, builders |
| `docs/04-contracts.md` | Every shape, the offer state machine, money arithmetic, endpoints | lead, builders |
| `docs/05-ai-pipeline.md` | The two calls, budgets, guards, fallback, cache, kill switch | lead |
| `docs/06-data.md` | Dataset schema, the two lanes, seed, checks, how to make or export data | lead, DATA-QA |
| `docs/07-design.md` | Tokens, type, motion, stage legibility; section 4 is the only definition of the UI primitives | lead, builders, VIZ |
| `docs/08-match-field.md` | The Field: contract, phases, every caption it renders, levels, budget | VIZ, BRAND |
| `docs/09-build-plan.md` | Minute-by-minute start, the day's checkpoints, quality gates, merging, the only cut list (section 11) and the only stage ladder (section 12) | everyone |
| `docs/10-demo-script.md` | The 4-minute demo, second by second; stage setup | PITCH, everyone |
| `docs/11-qa-answers.md` | Likely jury questions and answers | PITCH |
| `docs/12-venue-plan.md` | Who the jury listens for (no names), walk-bys, the check-in message, the only hour-by-hour plan for PITCH and DATA-QA | PITCH, DATA-QA |
| `docs/13-submission.md` | Write-up skeleton, AI disclosure, submission checklist | PITCH |
| `docs/14-risks.md` | One risk table with the mitigation already built in | lead |
| `prompts/` | One starting prompt per agent session | each person |
