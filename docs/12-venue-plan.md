# 12. Venue plan

Who judges and what they need to see, how we get picked as finalists during the build, the message to the organiser, and the hour-by-hour plan for Ioan (PITCH) and Alejandro (DATA-QA).
Read by PITCH and DATA-QA; the lead reads sections 3 and 4. Section 5 is the only schedule for PITCH and DATA-QA; `09-build-plan.md` points to it.

## 1. The jury, by what they listen for

No juror is named in this repository. The clusters below come from the roles listed publicly on the event site (unverified beyond that page). The organisers include a label, a festival and a creator network, so the manager is the hero of the product and we never say "no agency needed".

Press reports about 350 teams and 1 100 participants (unverified). With up to 11 finalists that is about 3%, so the walk-bys in section 3 matter more than the stage until we are picked.

| Cluster | What they listen for | What in our demo is for them |
|---|---|---|
| People who own or sell talent | Does this bring money or take margin? Would a partnerships team open it every morning? | The inbox, the commission line "set by you", "managers pay nothing", the 30-day pilot ask |
| Artists | Is a name used without the person? Is the artist treated fairly? | "No real person has a price put in their mouth." The independent's view: 1 410 received |
| Brand-side marketers | Is the shortlist any good and can the reason be trusted? | Reasons with evidence, the Authority score beside the follower count, the thin-coverage answer |
| Builders and founders | What is real, what was built in 24 hours, where is the business? | The "what is real" block, the commit history, the plain-code fallback |

## 2. What earns a 4 on each criterion

| Criterion | A 4 needs | A 2 looks like |
|---|---|---|
| Impact 30% | A juror recognises their own Monday in the first 20 seconds; the label is shown as the winner (complete offers, what it keeps, what the artist receives); one quote from a manager at the venue | "An influencer marketplace for Romania", a market-size slide, nothing for the label |
| Functionality 25% | A word from a juror runs live; an offer leaves one screen and lands on another without a reload; a counter travels back; the summary numbers add up in a juror's head; no dead button; an honest answer when coverage is thin | Pre-baked screens, a long silent wait, "imagine that here", a fine animation followed by two plain forms |
| Originality 20% | Both sides of a deal meeting live; the money and tax worked out for the Romanian case; a model that shows evidence and says "thin coverage"; Authority, which separates relevance from follower count | "Fiverr for influencers", "ChatGPT recommends creators" |
| Applicability 15% | No integration to start (a roster is a list of handles); fits how managers are paid; limits stated without bluffing; a concrete next step (one roster, 30 days) | Payments hand-waved, real artists with invented prices |
| Presentation 10% | One brief, one story, two screens, 3:55, a voice that does not type, a closing line, no slides | A feature tour, overtime, a dark screen the projector washes out |

## 3. Walk-bys: what the finalist pickers see

Standing rules:
- One screen always faces the aisle and always shows the product on the `staging` or `demo` URL, never an editor or a terminal. Ioan or Alejandro runs it. Builders keep building.
- lyren.io, the Lyren app and the Lyren repository are never open on any screen at the venue.
- A tent card on the table: "Scrie un brief. Vezi oferta ajungând la label." and under it "Brand Partnerships. {APP_NAME}." (the current value of `APP_NAME`).
- The 20-second pitch, known by Ioan and Alejandro: "A brand writes a brief. We show who fits and why. The offer lands in the label's inbox with the money and the paperwork worked out. Want to type a brief?"
- Every visitor gets one question back: "How do brand offers reach you today?" Company, time and their words go into `docs/pitch/visitors.md`; a person's name only with their permission.
- By 12:00 Ioan knows how the selection team moves and when our track is visited.

| Time | On the aisle screen | What the visitor does | What they leave thinking |
|---|---|---|---|
| Sat 15:00 | Composer with the Field at rest; a typed brief runs to a shortlist. Second window: the inbox with seeded offers (real screen, seeded data, said so) | Says a product; we type it | "It already runs, at hour five." |
| Sat 19:00 | The full path, rough in places: brief, shortlist, send, the offer lands on the second laptop, accept, summary | Types a brief, presses Send, presses Accept as the manager | "Both sides of the deal, end to end. I sent an offer myself." |
| Sat 23:00 | The polished path with the counter, the recomputing breakdown, summary numbers that add up; a thin-coverage brief on request | Tries to break it and gets an honest answer | "Finished, honest, and they will be good on stage." |

If the live path is broken while a picker is at the table: open the previous deployment and say which part is from an hour ago.

## 4. Check-in message to the organiser

The lead sends it at check-in, before 09:30, in the event's official channel, or follows a spoken answer with a written recap. Ioan pastes the answer, the name of who gave it and the time into `OPEN-ITEMS.md` item 1.

> "We are team Lyren, Brand Partnerships track. Five things we want to be sure about before 10:00.
> 1. We applied by showing Lyren, our existing creator index and research tool. At the event we are building something that does not exist in it: a brief-to-booking flow for brands and an offer inbox for labels and managers. New repository, all code from 10:00. Our public site already says a marketplace is planned; none of it has been built. We would like to keep the Lyren name on it, as 'Lyren Market'. Is that fine under Art. 4.5?
> 2. Our data is an example roster of fictional profiles, written before the event with an AI tool and declared in the write-up. We may also add a static file of public profile fields (handle, platform, follower count, niche, public post text) exported from our own index of public Romanian accounts before the event, with no code from our product. Is each of the two fine under Art. 5.2?
> 3. Every bookable profile has a fictional name; there are no images, no music, no generated voice or likeness. Is that enough for Art. 9? If we add the static file, it lists public handles of Romanian creators and some artists only as search results, with no prices: is listing those names acceptable, or should we leave the file out?
> 4. We prepared written specifications and starting prompts for our coding agents before 10:00, Markdown only. Is that fine under Art. 5.2?
> 5. One visual uses the open-source package `thinking-orbs` (MIT, third-party), which our existing site also uses. We reuse the package only, no component or wrapper of our own. Is that fine under Art. 5.2?"

Effect of the answers: 1 no → the lead changes `APP_NAME` to the fallback. 2 (the roster) or 4 no → stop and ask what is allowed before 10:00. 2 or 3 no for the static file, or no answer → the index lane stays off, which is the default. 5 no → the visual ships at level 0, which uses no package.

## 5. Hour by hour, Sat 09:30 to Sun 11:00 (Bucharest time)

Ownership: Ioan owns the pitch, the Q&A cards, the selection team, the venue interviews, the walk-bys, the write-up and the submission. Alejandro owns `docs/data/briefs.md` (the 12 rehearsed briefs), the freestyle test set (20), the name-collision check, the seed wording and copy review, the QA log `docs/data/qa-log.md` and laptop B on stage.

QA rounds, all on the `demo` URL with `prompts/qa-checklist.md`, the freestyle set inside each: r1 18:00, r2 20:00, r3 22:00, r4 00:00 (Alejandro alone), r5 01:45, r6 07:45 (after the video).

| Time | Ioan (PITCH) | Alejandro (DATA-QA) |
|---|---|---|
| Sat 09:30 to 10:00 | Opening. Paste the organiser's answers into `OPEN-ITEMS.md` item 1. Table on an aisle near power; test both hotspots | Read `02-product.md` and `06-data.md`. Start the collision check: brand, label, agency and the two hero names first. Nothing is written before 10:00 |
| 10:00 to 11:30 | Walk the hall: teams per track, anyone building a creator marketplace; how the selection team moves. Start own AI log. Pitch v1 from `10-demo-script.md`; the 20-second pitch; the tent card | Finish the collision check of names, then as many handles as time allows; report collisions and the count checked to the lead. Write `docs/data/briefs.md`: the 11 rehearsed briefs after `s01` (Romanian and English, across niches), each with expected niches and platforms, **by 11:30**. Start own AI log |
| 11:30 to 13:00 | At the first deploy: set up the aisle screen. Write-up skeleton filled in (`13-submission.md`) | Review the wording of the seed offers **by 12:00** (`docs/data/seed-offers.md`). Name check written up in `docs/data/name-check.md` **by 12:30**. Freestyle test set **by 12:30**: 20 briefs a juror might type (slang, no budget, two languages, a regulated product, nonsense, an out-of-coverage topic, a prompt-injection attempt), each with what a good answer looks like |
| 13:00 to 15:00 | Five short interviews with industry people in the hall: how offers reach you, how long a deal takes, what is missing from most briefs, what a 100k TikTok account charges for one video. Exact words and permission to quote, into `docs/pitch/visitors.md` | As soon as the pipeline answers on `staging`: run the 12 rehearsed briefs, log each in `docs/data/qa-log.md` as usable / weak reason / wrong parse / thin / failed. Review every copy string on the screens that exist |
| 15:00 | Walk-by 1: leads | Walk-by 1: types for visitors |
| 15:00 to 17:30 | Q&A cards v1 from `11-qa-answers.md`; go through each [CHECK] with the lead. Report interview answers on prices to the lead by 16:00. Ask how submission works, which accounts need repository access, whether the form can be edited, whether the stage has one video input or two, and for a tech-check time | Read each contract and invoice string against B12. Run the freestyle set once on `staging`; log results |
| 17:30 to 19:00 | 17:30: drill Serban on Q&A, 15 minutes. 18:00: QA r1 with Alejandro | 18:00: **QA r1**, five runs of the demo path. Bugs filed as P0 (breaks the path) or P1 (visible on the path); anything off the path is not filed during the event (`prompts/qa-checklist.md` section F). Re-test fixes |
| 19:00 | Walk-by 2: leads; visitors type and send themselves | Walk-by 2: plays the manager on the second laptop |
| 19:00 to 21:00 | Eat. Pitch v2 against the real product. 20:30: first timed run with Octav and Alejandro | Eat. 20:00: **QA r2**. Check every reason on the stage brief by hand. 20:30: timed run on laptop B |
| 21:00 to 23:00 | Three timed runs by 23:00; record one on a phone and watch it with Serban. Write-up full draft | 22:00: **QA r3**. Laptop B in the timed runs |
| 23:00 | Walk-by 3: leads; "try to break it" | Walk-by 3 |
| 23:00 to 00:00 | Freeze triage with the lead: every open item is fixed, cut or written into the "what is real" block | Same meeting; hands over the P0 and P1 list |
| Sun 00:00 to 02:00 | Sleep (00:15 to 04:30). The voice must have slept | 00:00: **QA r4** on the frozen build, plus 30 more briefs; count usable shortlists (N and M in Q&A answer 8). 01:45: **QA r5** |
| 02:00 to 06:00 | From 04:30: final Q&A cards; shot list for the backup video; both stage layouts checked | Sleep (02:00 to 06:00) |
| 06:00 to 07:00 | Two timed runs with the pre-slot ritual, hotspot and timer | Same, on laptop B. 06:30: reads the re-warmed saved results for the 12 rehearsed briefs before the lead commits them |
| 07:00 to 08:00 | Backup video: directs and voices; three takes at most | Backup video: laptop B. 07:45: **QA r6** |
| 08:00 to 09:30 | AI logs collected. 08:35, after the last promotion (08:30): libraries list and final write-up. **Submit by 09:30** and verify every link in a private window | Re-checks every submitted link from a second device. After 08:30 nobody touches the build |
| 09:30 to 10:00 | Two timed runs. 10:00 is the hard deadline; nothing is sent after 09:45 | Laptops charged, Stage reset, laptop B in the timed runs |
| 10:00 to 11:00 | Finalists announced. If picked: stage tech check, the first 30 seconds and the close once, quietly | If picked: pre-slot ritual with Miriam |
