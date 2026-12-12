# 14. Risks

One table of what can cost us the entry, the demo or the pick, each with its early sign, the mitigation already built into the plan, and an owner.
Read by the lead at every checkpoint (11:30, 14:00, 18:00, 21:00, 00:00, Sun 06:00); owners read their rows.

## 1. Rules

| # | Risk | Trigger or early sign | Mitigation already built in | Owner |
|---|---|---|---|---|
| R1 | Art. 4.5: the project is read as the one we applied with (same name, same look, and the public site already describes a planned marketplace) | An organiser or another team asks "is this Lyren?"; a juror opens the site during the demo | The check-in message (`12-venue-plan.md`); the name is one constant with a fallback; the "Relation to Lyren" paragraph of `13-submission.md`, also spoken in the pitch; a before / during table in the write-up; lyren.io, the app and the old repository never on a screen at the venue; Q&A answer 1 rehearsed | lead |
| R2 | Art. 5.2: code from the old product leaks in, by memory or by an agent. The match visual is the sharpest case | An agent session has another repository on disk; a file looks familiar; class or token names from the old site appear | Agents never open the old repository (A2); specifications describe behaviour in our own words; the visual is written from the published API of the third-party package `thinking-orbs` and the design spec (C11), the package is disclosed in the write-up and asked about at check-in, and level 0 uses no package; search of the repository for foreign identifiers and identical files on Sun 08:45 | lead |
| R3 | Art. 5.2: something that counts as code is committed before 10:00 | A file that is not Markdown appears in the pre-event history | Prose only before 10:00, tag `pre-event-docs`, history never rewritten (A1); run-time prompts written after 10:00 (A3); the roster data file committed after 10:00 (A4) | lead |
| R4 | Art. 9: real names shown without permission | The index lane is switched on without a written answer | The index lane is off by default and needs both the file and the organiser's agreement (B5); question 3 of the check-in message; the roster is fictional | lead |
| R5 | A euro amount next to a real person, or a real person shown as available or booked | A screenshot of the index section contains a price | Two lanes and the crop test, enforced by the contracts: an index item has no money field (B3, B4); "done when" line on the shortlist | BRAND |
| R6 | A model states something false about a person or a profile | A reason mentions a fact that is not on the card | The model only ranks candidates picked by plain code; evidence is rendered from data; guards in `05-ai-pipeline.md`; with roster-only data no real person is described at all; DATA-QA reads every reason on the rehearsed briefs | lead, DATA-QA |
| R7 | AI-generated content not labelled (Art. 9, EU AI Act) | A model-written sentence without the mark; a fallback sentence with it | `AiMark` in every screen's definition of done (A6); disclosure line on the shortlist; caption in the backup video; no AI voice, face or image of anyone | BRAND, INBOX |
| R8 | Write-up incomplete: libraries, datasets, AI tools, what was AI-generated | An empty AI log at 15:00 | Per-person logs from 10:00; Ioan collects at 15:00, 21:00 and Sun 08:00; procedures in `13-submission.md` | PITCH |
| R9 | The jury cannot open the private repository | No list of accounts by Sat 22:00 | Asked on Saturday afternoon (`12-venue-plan.md` section 5); tested from a logged-out browser; written fallback question to the organiser by Sun 08:00 | PITCH, lead |
| R10 | Deadline missed or a dead link | Write-up not drafted by Sat 23:00 | Submit by 09:30, links checked in a private window, confirmation saved | PITCH |
| R11 | Overclaiming: "signed", "paid", "filed", "compliant", "legal" | The words appear in copy or in a rehearsal | Fixed vocabulary (B7); permanent tag on the booking summary; the "what is real" block in the script; [CHECK] marks in `11-qa-answers.md` | PITCH, INBOX |
| R12 | A fictional name collides with a real brand, label or person | Search finds a match | Collision check Sat morning; names live in the data file and one constants file | DATA-QA |
| R13 | Real brand names or partner logos in seed data or UI | A seeded offer names a real company | Fictional brands only; no organiser or partner logo in the product; a juror's spoken word is typed as said | DATA-QA |
| R14 | The amount of preparation looks unfair | A juror asks how much existed before | Said first, plainly, in the "what is real" block and Q&A answer 2; the write-up lists what was prepared and who confirmed it was allowed | PITCH |
| R15 | The app depends on the old product at run time (its API, database or hosting project) | A shared environment variable or URL | Static data only; new hosting project; no shared secrets | lead |

## 2. Product and demo

| # | Risk | Trigger or early sign | Mitigation already built in | Owner |
|---|---|---|---|---|
| P1 | Pitching against the organiser's own business | "Direct", "no middleman" or "no agency" appears in copy or speech | Manager as hero (B1); managers pay nothing; the defensive line; the pilot ask | PITCH |
| P2 | The visual outshines a thin booking half | At 18:00 the Field is polished and the inbox is not; a rehearsal spends more than 15 s on the wait | Level 0 always ships; the 22:00 gate (C11); the script gives the booking half about twice the time; the money screens have their own crafted moments; thinness is said out loud | lead |
| P3 | The model step fails or embarrasses on a juror's word | Slow or failed calls in the freestyle rounds; odd reasons | The brief endpoints never answer with a server error; plain matcher underneath; thin, outside-coverage and not-a-brief are designed answers; saved rehearsed briefs; kill switch on `/ops`; the freestyle set (20) run inside each QA round; the juror supplies one word, not a brief | lead, DATA-QA |
| P4 | A juror's word produces no managed or no independent profile | A freestyle round shows a list with one kind only | The server rule guarantees one of each when candidates include them; the stage frame names festival season and TikTok; the presenter reads the screen; the "agency's inbox" variant in the script | lead, PITCH |
| P5 | The demo runs over four minutes | A rehearsal over 3:55 | Script with cut lines; ten timed runs; visible timer | PITCH |
| P6 | The projector washes out a dark interface | Text unreadable from three metres on the aisle screen | Size and contrast rules in `02-product.md` and `07-design.md`; zoom 125%; tech check asked for on Saturday | PITCH, lead |
| P7 | Not picked as a finalist because nothing is visible in time | No deployed URL by 12:00; nothing to type into at 15:00 | Build order serves the walk-bys; the aisle screen; the 20-second pitch; visitors use it themselves at 19:00 and 23:00 | PITCH, lead |
| P8 | Scope drift | A builder's plan contains a screen or control that is not in `02-product.md` | The "do not build" list; plans reviewed before code; cut order decided in advance | lead |

## 3. Build and operations

| # | Risk | Trigger or early sign | Mitigation already built in | Owner |
|---|---|---|---|---|
| B1 | The lead is a single point of failure | The lead is stuck for more than 30 minutes; builders waiting | The skeleton ships every interface with its final signature, so builders depend on signatures, not progress; the `_local/` rule; data, QA, write-up and organiser questions owned by others; scope calls batched into checkpoints | lead |
| B2 | The skeleton slips, or a builder stalls or drifts | No skeleton on `main` at 10:40; at 12:00 a builder's first screen does not render endpoint data | Hard push at 10:40 whatever the state; a plan per builder before code; ownership by directory; contracts validated on the server so an invented field fails loudly. Tripwires in `09-build-plan.md`: 12:00 pair with the lead for 15 minutes; 14:00 reduce the inbox to list, detail, accept and decline (the counter then waits for the 21:00 go/no-go) | lead |
| B3 | The two flows do not meet until late | At 13:00 an offer created by hand does not show in the inbox on a second machine | One offer shape and one store, real from the skeleton; a smoke walk of create, view, counter, accept, summary; meet tests at 13:00 and 15:00; the status machine is shared code; seed offers cover every status | lead |
| B4 | The example roster is thin or wrong for a niche | A rehearsed brief returns thin coverage; a profile reads as nonsense | 12 profiles per niche; data checks in `06-data.md`; DATA-QA's rehearsed briefs (`docs/data/briefs.md`) by 11:30; fixes go into the data file only | DATA-QA |
| B5 | Network or hosting fails on stage | Venue wifi unusable on Saturday; a slow first request after idle | One origin, nothing loaded from third parties at run time; polling only; one replica that does not sleep; team hotspots; the stage ladder in `09-build-plan.md` section 12, ending in the backup video | lead |
| B6 | The demo build regresses overnight or its state is dirty at showtime | A QA round fails on `demo`; rehearsal offers in the inbox | `demo` moves only by the lead, by fast-forward, after smoke and a human click-through; freeze at 00:00; last promotion 08:30; "Reset" and "Stage reset" on `/ops`; seed with relative timestamps; six QA rounds (`12-venue-plan.md` section 5); the pre-slot ritual | lead, DATA-QA |
| B7 | Numbers disagree between screens | The summary does not show 6 050 for the stage example | One worked example (B12) in every screen's "done when"; money arithmetic in shared code only; cents on the wire; one `<Money>` primitive | lead, INBOX |
| B8 | The stage has one video input | Learned on Saturday or at the tech check | Both surfaces fit side by side on one screen (sizes in `02-product.md`); both layouts rehearsed | PITCH |
| B9 | The voice has not slept, or the team runs the demo cold | No rehearsal recorded by 22:00 | Sleep slots in `12-venue-plan.md`; eight timed runs (`10-demo-script.md` section 9) | PITCH |

## 4. Open questions that change a row

| Question | Changes | Who asks |
|---|---|---|
| Does the organiser accept the name and the project under Art. 4.5? | R1 | lead, at check-in |
| Is a static export of public profile fields acceptable, and may real names be listed? | R4, R5, R6 and whether the index lane is ever on | lead, at check-in |
| How does the jury get repository access, and can the form be edited? | R9, R10 | PITCH, Sat by 17:30 |
| One video input or two on stage? | B8 | PITCH, Sat by 17:30 |
| How many teams are there and how does the selection team move? | P7 | PITCH, Sat 10:00 to 12:00 |
