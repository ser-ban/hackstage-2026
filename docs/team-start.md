# Team start (written before the event)

This is the onboarding page the team used on the morning of the event. It is kept as a record; the working name "Lyren Market" in it became "Lyren". The repository's front page is [README.md](../README.md).

Team repository for the Hackstage hackathon (Bucharest, 12 to 13 December 2026). Working name of
the project: **Lyren Market** (one constant, see `OPEN-ITEMS.md`).

**What we build in 24 hours:** a brand writes a brief in plain words; the system finds who fits
and says why; the brand sends an offer; the label or manager receives it in one inbox with the
money broken down and answers; the contract, the invoice and the tax are worked out for both
sides. Two laptops on stage: the offer leaves one and lands on the other.

Until Saturday 10:00 this repository contains documents only. That is deliberate: the event's
rules require all code to be written during the event (`docs/01-rules.md`).

## Start here, by person

| Who | Role | Branch | At 10:00 give your agent this |
|---|---|---|---|
| Serban | Lead. Scope, architecture, server, the model calls, merges, deploys | L1 on `lead/foundation`, L2 on `lead/server` (two separate checkouts), later `lead/viz` | Session L1: `prompts/lead-00-skeleton-web.md`. Session L2: `prompts/lead-00-skeleton-server.md` |
| Octav (default) | BRAND: the brand flow, brief to booking summary link | `build/brand` | `prompts/brand-00-plan.md`, then `prompts/brand-01-build.md` when the skeleton lands |
| Miriam (default) | INBOX: the manager inbox, then the booking summary documents | `build/inbox` | `prompts/inbox-00-plan.md`, then `prompts/inbox-01-build.md` |
| Ioan | PITCH: demo, questions, jury and organiser, write-up, AI disclosure | `pitch/demo` | `prompts/pitch-ioan.md` (for any chat assistant) |
| Alejandro | DATA-QA: sample briefs, name check, seed review, test rounds, competition watch | `pitch/demo` | `prompts/data-qa-alejandro.md` |

How to start an agent: open your coding agent in the repository root and type:
`I am <your first name>. Read START.md and follow it.` (`START.md` gives the branch, the setup
commands, the prompts and the way agents coordinate through `docs/board/`.) One agent session per checkout: never start a second
session in a folder where one is already working. Claude Code loads `CLAUDE.md` by itself; with any
other tool, paste `CLAUDE.md` first.

## The first ninety minutes

| Time | What happens |
|---|---|
| 09:30 | Everyone has the repository cloned, Node and pnpm installed, their branch checked out |
| 10:00 | Lead's two sessions build the walking skeleton. BRAND and INBOX agents write a plan, no code. PITCH logs the organiser's answers to the check-in questions (the lead sent them before 09:30). DATA-QA starts the sample briefs and the name check |
| 10:30 | Skeleton on `main` (10:40 at the latest). Builders merge `main`, run `pnpm install` and `pnpm dev`, start step 1 |
| 11:30 | Standing checkpoint: each builder shows one screen on real endpoint data and merges to `main` once |

The whole day is in `docs/09-build-plan.md`.

## Documents

| File | What it answers |
|---|---|
| `docs/00-decisions.md` | What was decided, and which document wins a disagreement (this one) |
| `docs/01-rules.md` | The event rules that bind us |
| `docs/02-product.md` | Every screen, state and string |
| `docs/03-architecture.md` | Stack, versions, folders, ownership, shared interfaces |
| `docs/04-contracts.md` | Shapes, endpoints, the offer state machine, money |
| `docs/05-ai-pipeline.md` | The two model calls and everything that keeps them safe on stage |
| `docs/06-data.md` | The dataset and how it is made, checked and loaded |
| `docs/07-design.md` | Tokens, type, motion, stage legibility, and the UI primitives with their props |
| `docs/08-match-field.md` | The match visual and every caption it renders |
| `docs/09-build-plan.md` | Sequence, checkpoints, gates, merging, cut list |
| `docs/10-demo-script.md` | The four minutes on stage |
| `docs/11-qa-answers.md` | Jury questions and answers |
| `docs/12-venue-plan.md` | Walk-bys, organiser questions, hour-by-hour for PITCH and DATA-QA |
| `docs/13-submission.md` | Write-up, AI disclosure, submission checklist |
| `docs/14-risks.md` | What can go wrong and what is already in place |
| `OPEN-ITEMS.md` | What only Serban can close |
| `prompts/` | One starting prompt per agent session (`prompts/README.md`) |

## Three rules nobody breaks

1. No code before Saturday 10:00, and nothing copied from the Lyren repository, ever.
2. Edit only the folders your role owns. Need something shared? Build it locally, ask the lead,
   keep going.
3. Only the lead moves the `demo` branch. What is on the demo URL is what the jury sees.

## Licence

All rights reserved. This repository is public so the jury of hackstage.ai can read it; it grants no licence to use, copy or deploy the code, prompts, data or media. See [LICENSE](LICENSE). Third-party material stays under its own terms.
