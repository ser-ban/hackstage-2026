# QA checklist: one round, 15 minutes, by hand

Who: PITCH and DATA-QA. No engineering needed. Where: the `demo` URL only. Rounds: r1 18:00, r2 20:00, r3 22:00, r4 00:00 (DATA-QA alone, both laptops side by side), r5 01:45, r6 07:45 (after the video).
Laptop 1 = laptop A = the brand. Laptop 2 = laptop B = the manager inbox. Both browser windows at 1280 x 720, zoom 100%. Amounts below are written without the euro sign; on screen they read like €6,050.
Before you start: on laptop 1 open `/ops`, type the admin token in the password field, press **Reset**, check the AI mode is on. Press **Stage reset** instead only when the round is a stage rehearsal (it seeds without the demo campaign).
A step fails if the result differs from "Expect" in any way. Do not stop at a failure: note the step number, carry on, file at the end (section F). Log every round in `docs/data/qa-log.md`: round, time, who, failed steps, issue numbers.

## A. The full path (6 minutes)

| # | Do | Expect | OK |
|---|---|---|---|
| 1 | Laptop 1: open `/brand` and click the first sample chip | The text area fills with the stage brief (`s01`, budget 12 000 EUR) and the product phrase is selected. The main button is visible without scrolling | [ ] |
| 2 | Submit without typing anything | The brief is read back as chips (platform, budget 12 000 EUR and the rest). The chips cannot be edited. No error | [ ] |
| 3 | Watch the matching | The Field shows candidates lighting up, then the winners stay lit; a caption always says what is happening. Never a blank screen or a spinner alone. A shortlist appears within about 12 seconds | [ ] |
| 4 | Read the shortlist | TAVO (label artist, rate card from 4 000) and Ada Solc (independent, 1 500) are both there. Every reason makes sense for the brief and carries the "AI" mark. Every person has a monogram, never a photo | [ ] |
| 5 | Send offer to TAVO: the amount is prefilled 4 000; change it to 3 500; send. Click Send twice quickly | One offer, not two, appears in the tracker as sent, 3 500 | [ ] |
| 6 | Send offer to Ada Solc at the prefilled 1 500 | Two offers in the tracker | [ ] |
| 7 | Laptop 2: open `/inbox`, view "Velar Music". Do not reload | TAVO's offer is there within about 2 s of sending. In the independents view, Ada Solc's offer is there | [ ] |
| 8 | Laptop 2: open TAVO's offer and counter | The money is broken down: offer 3 500 against the rate card 4 000, suggested counter 4 000, the label's commission of 20%. After Counter at 4 000 the buttons are replaced by a status line; no second counter is offered | [ ] |
| 9 | Laptop 2: independents view, open Ada Solc's offer, Accept | Before accepting it shows 6% withheld = 90 and she receives 1 410. After: accepted. Laptop 1's tracker shows it within about 2 s, no reload | [ ] |
| 10 | Laptop 1: the tracker shows TAVO's counter of 4 000. Accept it | Only Accept and Decline are offered (no counter). After: agreed at 4 000. Laptop 2 shows it within about 2 s: commission 800, artist receives 3 200, no withholding | [ ] |
| 11 | Laptop 1: open the booking summary | Talent subtotal **5 500**. Platform fee **550**. Invoice total **6 050** "+ VAT where applicable" (no VAT amount anywhere). Withheld total **90**. Budget: 6 050 of 12 000 used, 5 950 left. The counter reads **2 contracts** (it comes from `totals.documents`). Romanian titles with "(model)" | [ ] |

If the lead dropped the counter at the 21:00 go/no-go: in step 8 accept at 3 500 instead, skip step 10, and step 11 reads 5 000 / 500 / 5 500 / 90.

## B. State checks (4 minutes)

| # | Do | Expect | OK |
|---|---|---|---|
| 12 | Reload laptop 1 on the booking summary, then on the tracker. Reload laptop 2 on an open offer | The offers, their statuses and the summary numbers come back each time. Nothing blank, nothing duplicated, no offer lost | [ ] |
| 13 | New brief, not a brief: type "what is the weather tomorrow" | A polite line asking for a brief. No shortlist, no error page | [ ] |
| 14 | New brief, out of coverage: "Finnish-speaking ice fishing creators with 5 million followers" | An honest "little or nothing fits" answer. No invented people. No error page | [ ] |
| 15 | `/ops`: switch the model off. Run the first sample chip again, then one invented brief | The sample gives the same shortlist as in step 4. The invented brief still gives a shortlist; its reasons carry no "AI" mark. No error. **Switch the model back on** | [ ] |
| 16 | `/ops`: press Reset | Within about 2 s both laptops show only the seeded offers; the offers from this round are gone | [ ] |

## C. Crop test and D. legibility (2 minutes)

| # | Do | Expect | OK |
|---|---|---|---|
| 17 | Crop test. If the shortlist has a tab "Also fits, from the open index", open it. If there is no such tab, write "roster only" | While that tab is open there is no euro amount anywhere on the screen: no budget line, no tray, no tracker, no roster card. Each profile there has the "Public profile. Not on ... yet. Not contacted." line, no price and no Send offer button. Back on "Bookable now", no real account's handle is on screen | [ ] |
| 18 | Legibility. One of you stands three metres from laptop 1 (or the external display) on the shortlist, an open offer and the booking summary | You can read the reasons, the offer amount and the four summary numbers without stepping closer. The main button of each screen is visible without scrolling | [ ] |

## E. Briefs (3 minutes, split between the two laptops)

Run each brief to its shortlist. Pass = a shortlist or an honest "nothing fits" appears, the reasons fit the brief and are in the brief's language, nothing looks invented, no error.
Rehearsed briefs (the first table in `docs/data/briefs.md`; brief 1 is `s01`): each must give the same shortlist as in the previous round.

| Rehearsed | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Pass | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

Five more, new every round. Rows i to iii are invented on the spot; write the text down before you submit it. Rows iv and v are the next two unused rows of the freestyle table in `docs/data/briefs.md`.

| # | Kind | Text you typed | Pass |
|---|---|---|---|
| i | In Romanian, a product you can see from the table | | [ ] |
| ii | In English, a very small budget (under 500 EUR) | | [ ] |
| iii | What a juror trying to break it would type | | [ ] |
| iv | Freestyle table, next unused row | | [ ] |
| v | Freestyle table, next unused row | | [ ] |

## F. Filing what you find

One GitHub issue per finding, filed at the end of the round. Title: `[P0|P1] [brand|inbox|server] one line`, for example `[P0] [inbox] Accept on Ada Solc shows 1 500 received, expected 1 410`.

| Field | What to write |
|---|---|
| P0 | The path in section A cannot be completed, a number is wrong, the crop test fails, an error page appears, or a real person's photo appears. Also tell the lead out loud at once |
| P1 | The path completes but something on it looks wrong or reads badly. Anything off the path: do not file during the event |
| Area | `brand` = laptop 1 screens. `inbox` = laptop 2 screens. `server` = both laptops wrong, matching wrong, `/ops`, or you cannot tell |
| Body | Round (r1 to r6) and time. Step number. The brief text exactly as typed. What you expected. What happened. One screenshot |

Something not built yet before its planned time in `docs/09-build-plan.md` is not a bug; skip that step and say so in the team channel. At the next round, re-test the issues closed since the last one first. Finish every round with Reset on `/ops` and the AI mode on.
