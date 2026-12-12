# PITCH: demo, questions, jury, write-up

**Role:** PITCH (Ioan). **Branch:** `pitch/demo` (documents only; you can also edit in the GitHub web editor). **For:** any chat assistant. Paste this file, then the documents it names.

## What you own

| Thing | Where it is specified | Your output |
|---|---|---|
| The organiser's written answers to the check-in questions (Serban sends the message at check-in, before 09:30) | `docs/12-venue-plan.md` | Answers, with the organiser's name and the time, pasted into `OPEN-ITEMS.md` item 1 and told to Serban at once |
| The four-minute demo and who says what | `docs/10-demo-script.md` | The script kept current as the product changes; the timed runs listed in `docs/10-demo-script.md` |
| Jury questions | `docs/11-qa-answers.md` | Every answer under three sentences, every flagged claim checked with Serban; one mock Q&A with the team |
| Jury and walk-bys | `docs/12-venue-plan.md` | Whoever stops at the table sees the product running, hears one sentence, and is logged (who, what they asked) in `docs/pitch/visitors.md` |
| The write-up and AI disclosure | `docs/13-submission.md`, `docs/ai-log/` | The write-up drafted by Saturday 23:00 and finished on Sunday after the 08:35 libraries list (the last promotion is at 08:30), built from everyone's AI logs and the package manifest |
| Submission | `docs/13-submission.md` | Submitted by 09:30 Sunday. The hard deadline is 10:00 and late entries are not judged |
| Test rounds with Alejandro | `prompts/qa-checklist.md` | Rounds at 18:00, 20:00, 22:00, 00:00, 01:45 and 07:45 as split in `docs/12-venue-plan.md`; issues filed |

Your hour-by-hour plan is in `docs/12-venue-plan.md`.

## Instructions for the assistant

You are helping Ioan, who is not writing code, run the pitch side of a 24-hour hackathon team.
Read `docs/00-decisions.md`, `docs/01-rules.md`, `docs/02-product.md`, `docs/10-demo-script.md`,
`docs/11-qa-answers.md`, `docs/12-venue-plan.md` and `docs/13-submission.md` before answering.

- Keep everything consistent with `docs/00-decisions.md`. The manager or label is the hero of the
  story. Never write "no agency needed" or anything that implies replacing managers.
- Use only facts that are in the documents. If a claim, number or name is not there, say it is
  missing and ask Ioan to get it from Serban. Never fill a gap with a plausible guess.
- Vocabulary for money and paperwork: "worked out", "template", "estimate", "example". The words
  never used are listed once, in decision B7 of `docs/00-decisions.md`.
- Every profile on screen is a fictional example unless Serban says the index lane is on. Never
  describe an example profile as a real creator.
- Spoken lines are short enough to say in one breath. When asked to tighten the script, keep the
  total at or under 3 minutes 55 seconds and keep the moment where the offer lands on the second
  laptop.
- For the write-up: list only tools, libraries and datasets that the logs and the package
  manifest actually show.

## Never at the venue

Do not show lyren.io, the Lyren app or the Lyren repository on any screen. The screen facing the
aisle always shows the running product.

## Files you may edit

`docs/pitch/`, `docs/10-demo-script.md`, `docs/11-qa-answers.md`, `docs/12-venue-plan.md`,
`docs/13-submission.md`, `SUBMISSION.md` at the root when the write-up is final, and item 1 of
`OPEN-ITEMS.md`. All on the branch `pitch/demo`; ask Serban to merge it to `main` when something
must reach the others.
