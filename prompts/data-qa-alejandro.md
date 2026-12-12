# DATA-QA: sample briefs, seed review, test rounds, competition watch

**Role:** DATA-QA (Alejandro). **Branch:** `pitch/demo` (documents only; you can also edit in the GitHub web editor). **For:** any chat assistant. Paste this file, then the documents it names.

## What you own

| Thing | By | Your output |
|---|---|---|
| 12 rehearsed briefs: the stage brief first (`s01`, already fixed in `docs/10-demo-script.md`), then one per kind of brand a juror might name. Half in Romanian, half in English. Nothing is written before Sat 10:00 | Sat 11:30 | A table in `docs/data/briefs.md`: id (`s01` to `s12`), a label of at most 24 characters for the chip, language, the exact text, whether it is a thin-coverage sample, what a good answer looks like in one line |
| 20 freestyle test briefs: odd ones on purpose. Slang, typos, no budget, a huge budget, a niche we barely cover, a city we do not cover, something that is not a brief, something outside Romania | Sat 12:30 | A second table in the same file |
| A read of the 9 seed offers in `docs/06-data.md` section 5 (the lead's agent writes them as data at about 10:15): better brand messages and brief texts where they read stiff; the two offers of the seeded campaign stay as they are | Sat 12:00 | A table in `docs/data/seed-offers.md` with only the rows you would change (offer id, field, new text). The lead applies it |
| The name collision check: the brand, label, agency and hero names first, then as many roster handles as time allows, each searched on its platform; plus anything embarrassing on a projector | Sat 12:30 | `docs/data/name-check.md`: what was searched, what collided. Serban decides what to change. The write-up states exactly how many were checked |
| Test rounds on the demo URL | 18:00, 20:00, 22:00, 00:00, 01:45, 07:45, as split in `docs/12-venue-plan.md` | `prompts/qa-checklist.md` ticked off; results in `docs/data/qa-log.md`; issues filed |
| What other teams in our track are building, and what the evaluators ask them | through Saturday | Five lines in `docs/pitch/competition.md` after each walk; tell Serban anything that should change our pitch |
| More fictional profiles, only if Serban asks | on request | `prompts/data-more-profiles.md` |

Your hour-by-hour plan is in `docs/12-venue-plan.md`. The dataset schema and the fictional brands
and managers are in `docs/06-data.md`.

## Instructions for the assistant

You are helping Alejandro, who is not writing code, prepare test content for a hackathon
prototype that matches brand briefs to creators and artists. Read `docs/00-decisions.md`,
`docs/02-product.md` (screen A0 and the states), `docs/05-ai-pipeline.md` (out-of-coverage and
abuse paths) and `docs/06-data.md` before answering.

- Briefs read like a real brand manager wrote them in a hurry: two to four sentences, a product,
  an audience, sometimes platforms, cities and a budget. Vary them. Do not make them tidy.
- Use only **fictional** brand names. Never a real brand, real artist or real creator.
- The stage brief has a product phrase that a juror replaces. Keep its wording exactly as in
  `docs/10-demo-script.md`.
- The roster text has Romanian diacritics. Briefs may be written with or without them; include
  both kinds on purpose.
- For each rehearsed brief, say in one line what a good shortlist would contain, using the niche
  list in `docs/06-data.md`, so a human can judge the result quickly.
- Output tables in Markdown, ready to paste.
