# 10. Demo script

The 4-minute stage demo, second by second, with setup, branches and what to do when something fails.
Read by PITCH and by everyone who stands on stage. Numbers follow the worked example in `00-decisions.md` B12. **[CHECK]** marks a claim the lead confirms before it is spoken.

## 1. Who does what

| Person | Job on stage |
|---|---|
| Ioan (PITCH) | The only voice. Does not touch a keyboard |
| Octav (BRAND) | Drives laptop A, the brand (`/brand`) |
| Alejandro (DATA-QA) | Drives laptop B, the inbox (`/inbox`) |
| Miriam (INBOX) | Pre-slot ritual, timer, second hotspot, `/ops` |
| Serban (lead) | Silent during the demo; leads the answers in Q&A |

If Ioan cannot present, the lead names the voice by Sat 14:00. The script does not change.

## 2. Stage setup

- Laptop A on the left, laptop B on the right. Laptop A = laptop 1 and laptop B = laptop 2 in the other documents. If the stage has one video input: one laptop, two windows, A about 60% of the width on the left, B on the right. Both layouts are rehearsed.
- Network: a phone hotspot first, a second hotspot on another carrier in Miriam's pocket, venue wifi last. If everything fails, the stage ladder in `09-build-plan.md` section 12 applies, ending with the backup video.
- Browser zoom 125% on both. A phone with a running timer lies where Ioan can see it.
- No slides. lyren.io, the Lyren app and the Lyren repository are never opened.

## 3. Pre-slot ritual (Miriam, about 10 minutes before the slot)

1. `/ops`: press **Stage reset** (the seed without the demo campaign, `06-data.md` section 5.1). The Velar Music inbox then holds no offer for TAVO.
2. `/ops`: mode check. AI mode is live, the visual mode is the one rehearsed, health is green. Note whether the index lane is on; tell Ioan "roster" or "with index".
3. On laptop A click the first template tile, "Lansare produs" (it fills the saved stage brief, `s01`), and submit it untouched, through to the shortlist. This warms the service and proves the path. Do not send an offer.
4. Stage reset again.
5. Laptop A: `/brand`, click the first template tile, "Lansare produs"; the stage brief is in the box and its product phrase is selected, ready to be typed over. Laptop B: `/inbox`, the Velar Music view.
6. Zoom 125%, notifications off, chargers in, hotspot connected on both, timer ready.

## 4. The brief

The first sample brief (`s01`) is the stage brief; the first template tile, "Lansare produs", fills it (the other tiles fill `s02` to `s06`: `web/src/features/brand/template-samples.ts`). Its text is exactly this frame with the default product phrase in place of the blank:

> "Lansăm ____ înainte de sezonul de festivaluri. Public 18-24, TikTok întâi, București, Cluj și Constanța. Vrem creatori care chiar ar folosi produsul și un artist care urcă pe scenă vara asta. 12.000 EUR."

Default product phrase: "o băutură energizantă fără zahăr". Submitted untouched, the sample returns a saved run: TAVO and Ada Solc appear and the numbers below are fixed. With a juror's word typed over the selected phrase the pipeline runs live and Ioan reads names and amounts off the screen (section 7).

## 5. The single most memorable moment

At about 1:30 the offer leaves the brand's screen and lands in the label's inbox, live, with the money already broken down. Ioan stops talking for two full seconds. The next words are "This is the label's inbox." Everything before it leads there; the Field is its first act, not the peak.

Balance rule: about 50 seconds on brief, wait and shortlist; about 115 seconds on offer, inbox and summary. Nobody praises the visual out loud, and nobody reads its captions aloud (they are on screen; their text is in `08-match-field.md` section 2.2).

## 6. Script (3:55)

Lines are in English. About 480 words at 130 words a minute.

| Time | Voice (Ioan) | Laptop A, Octav | Laptop B, Alejandro |
|---|---|---|---|
| 0:00 to 0:18 | "Somewhere in this room there is a phone with a message from a brand. It says: how much for a post with your artist? No budget. No dates. No deliverable. That message is how most creator deals start in Romania, a market of about a hundred and twenty-one million euros a year. We built the other way round." **[CHECK]** figure and source; if not confirmed, end the sentence at "in Romania." | A0, the Field at rest, the first sample loaded with the product phrase selected | Velar Music inbox with seeded offers |
| 0:18 to 0:30 | "Give me a product. Anything a brand would launch." (three seconds) "Then ours: a sugar-free energy drink. The rest of the brief: festival season, eighteen to twenty-four, TikTok first, twelve thousand euros." | No word from the jury: presses "Find who fits" at 0:28 with the sample untouched | idle |
| 0:30 to 0:45 | ROSTER LINE or INDEX LINE, see below | A1 | idle |
| 0:45 to 1:10 | "The ones that fit, and why. Each reason quotes the profile. The ring is Authority: how much the audience acts on what this creator posts. Followers do not show that. SECOND ROSTER or INDEX LINE. Ilinca, the brand manager, picks an artist and a creator." | Shortlist; scrolls once; ticks TAVO and Ada Solc; "Send offers" | idle |
| 1:10 to 1:30 | "An offer has what that phone message never has. Deliverable. Date. Amount. For the artist she tries three thousand five hundred. Send." | Drawer: types 3 500 for TAVO, leaves 1 500 for Ada Solc, presses "Send 2 offers" at 1:28 | idle |
| 1:30 to 1:38 | (two seconds of silence) "This is the label's inbox." | Tracker shows both offers as sent | The TAVO offer rises in at the top with "Live" |
| 1:38 to 2:08 | "Mara runs partnerships for a label. The offer for TAVO: the brief as the brand wrote it, why he fits, and the money. The brand offers three thousand five hundred. His rate card starts at four thousand, so the counter is suggested. Her commission is hers: we take nothing from the label. Counter. Four thousand." | TAVO's row changes as the label acts | Opens the TAVO offer, points at the breakdown, "Counter", the breakdown moves from 700 to 800, "Send counter" |
| 2:08 to 2:23 | "Same inbox, for a creator with no manager. One thousand five hundred. Six percent income tax worked out at source, she receives one thousand four hundred and ten. Accept." | Ada Solc's row shows accepted | "Independents" tab, opens Ada Solc's offer, "Accept" |
| 2:23 to 2:33 | "Back at the brand, both answers have arrived. Accept the counter." | "Accept 4 000", then "See booking summary" | TAVO moves to Accepted |
| 2:33 to 3:02 | "And the part nobody wants to do. One invoice for the brand: five thousand five hundred, plus our ten percent: six thousand and fifty. We contract both creators and pass the fees on. TAVO's label invoices us, no withholding. Ada gets a copyright-assignment contract with us: ninety euros of income tax, worked out at source. Two creators. One invoice." | A5; "Preview contract" on Ada Solc's row for three seconds at 2:52 | idle |
| 3:02 to 3:28 | WHAT IS REAL, see below | A5 stays | stays |
| 3:28 to 3:49 | "Managers and labels pay nothing. The brand pays ten percent on a booked deal. Lyren, the product we applied with, is a research index of public accounts. What you saw is new and separate: built this weekend in a new repository, and it runs without that index. Next we want one roster, for thirty days." **[CHECK]** the fee model against the pricing text on lyren.io (see Q&A 4) | stays | back to the Velar Music list |
| 3:49 to 3:55 | "From brief to booking. We automated everything except the yes." | still | still |

### Line variants by mode

| Slot | Roster-only (default) | With index |
|---|---|---|
| 0:30 to 0:45 | "First it reads the brief. Now plain code, no AI, narrows three hundred example profiles to the closest forty. And now the AI compares those forty with the brief." | "First it reads the brief. Now plain code, no AI, narrows every profile to the closest forty. And now the AI compares those forty with the brief. Some of the names you see are real public accounts." |
| 0:45 to 1:10, second line | "Every profile tonight is an example: fictional people, so no real person has a price put in their mouth." | "This tab is bookable tonight: an example roster, fictional. The other tab holds real public accounts from our index, with a reason and no price. None of them has been contacted." |
| 3:02 to 3:28, WHAT IS REAL | "What is real tonight. Every line of our code was written since ten o'clock yesterday, by coding agents we directed, in a new repository. The offers, the inbox and the arithmetic run live. That sample brief is a saved run; give us any product and the matching runs live. The contract and the invoice are templates; nothing was paid." | Same |
| 3:28 to 3:49, last clause about the index | "...and it runs without that index." | "...in a new repository; the public profiles you saw are a static export from that index." |

Numbers in the wait line follow the screen: say the counts the Field shows, not the ones written here.

## 7. If a juror gives the word

- Octav types exactly the word over the selected product phrase and submits. The run is live; names and amounts are whatever the screen shows.
- Octav ticks the top managed profile and the top independent. In the drawer he types an amount 500 under the anchor for the managed one and leaves the independent at the prefill.
- Ioan reads from the screen: "For {name} she tries {amount}." "The brand offers {amount}. The rate card starts at {anchor}." "Counter. {anchor}." "{amount}. Six percent income tax worked out at source, {name} receives {net}." "One invoice: {subtotal}, plus our ten percent: {total}."
- Alejandro opens the view the managed offer went to (Velar Music or Vireo Talent; the drawer says which) before Ioan says "This is the label's inbox." If it went to the agency, Ioan says "This is the agency's inbox."
- At WHAT IS REAL, replace the saved-run sentence with: "The matching ran live on your word."
- Thin or outside coverage: "It tells you when it does not know. That is a feature." Continue with the profiles shown.
- Two words shouted, or alcohol, betting, tobacco: Ioan chooses what he heard.
- A fully free brief is not invited inside the four minutes. If a juror asks in Q&A to try one, Octav types it at once while Serban keeps answering.

## 8. Failure branches

| What happens | What we do | What Ioan says |
|---|---|---|
| The wait passes 10 seconds (the Field shows its long-wait caption) | Nothing; wait | The filler: the quote collected at the venue, "Yesterday we asked managers in this hall how long a deal takes today. The answer was ..." Only if such a quote exists |
| The fallback banner appears (plain matcher) | Continue; the path to offers works | Reads the banner once: "The model is slow right now, so this is the plain matcher, and the screen says so." Never apologises twice |
| "Not a brief" comes back | Octav clicks the first template tile, "Lansare produs", and submits it untouched | "Then ours." |
| The offer does not appear on B within 3 seconds | Alejandro waits two more seconds, then reloads B once | Keeps the silence, then "This is the label's inbox." |
| Wrong profile ticked or wrong amount sent | Do not undo. Continue with what was sent; Ioan reads the screen | Nothing about it |
| Wrong click that leaves the page | Browser Back; the campaign URL restores the shortlist and the tracker | Keeps talking |
| Laptop A loses the network | Miriam switches A to the second hotspot; Octav retries | The filler |
| The hosted service is down | Miriam follows the stage ladder in `09-build-plan.md` section 12, step by step | "Thirty seconds." then continues |
| Nothing works after 40 seconds | Play the backup video from the laptop, Ioan narrates live over it | "This is the recording from seven this morning. Same build." |
| The timer shows more than 2:20 when Alejandro switches to Independents | Accept without reading the breakdown | Skips to "Accept." |

## 9. Rehearsal targets

- Eight timed runs: four on Saturday evening (20:30, then three by 23:00), two at 06:00 to 07:00, two after submission.
- Every run starts with the pre-slot ritual and ends with a Stage reset.
- One run in each stage layout; one run with the juror-word branch; one with AI mode switched to cache only so the fallback line is practised.
- The backup video is recorded Sun 07:00 from the `demo` URL: both windows on one screen, live voice, a caption "Fit reasons marked AI are generated by a model", three takes at most.
