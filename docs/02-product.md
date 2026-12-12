# 02. Product

What the product is, who it is for, and every screen with its states, copy and "done when" list.
Read by BRAND, INBOX and PITCH. `00-decisions.md` wins wherever this file disagrees with it.

This file is the copy source for screens. It does not restate what other documents own: primitive names, props and the `StatusPill` words are in `07-design.md` section 4; the wait captions, the count line and the funnel line are in `08-match-field.md` section 2.2; shapes and shared functions are in `04-contracts.md` and `03-architecture.md`; the cut order is in `09-build-plan.md` section 11.

## 1. Positioning

> Lyren takes a brand's brief to a booked deal with a Romanian artist or creator in minutes: the
> brand sees who fits and why, the manager gets a complete offer in one inbox, and the contract,
> the invoice and the tax are worked out for both.

- Short form: "From brief to booking."
- The defensive line, used in copy and on stage: **"We do not replace the manager. We replace the inbox, the spreadsheet and the paperwork."**
- The manager or label is the hero. Never write or imply "no agency needed" or "book creators directly".
- Vocabulary and the words never used: `00-decisions.md` B7, the only list. Two fixed negative sentences stand as written although they contain listed words: the tag on the booking summary and the deal `disclaimer`.

## 2. Personas

| Role | On screen | Notes |
|---|---|---|
| Brand manager | Ilinca Pop, Brand Manager, ZMEU Energy (`EXAMPLE_BRAND` from `@/app`) | Fictional brand. Budget 12 000 EUR. Uses `/brand` |
| Label partnerships manager | Mara Dinu, Brand Partnerships, Velar Music | Fictional label with 23 people on the example roster: 13 music artists and 10 creators of all sizes. Uses `/inbox`, view `mgr_label` |
| Agency manager | Vireo Talent | Fictional agency, 8 profiles. Same inbox, view `mgr_agency` |
| Independent creator | Ada Solc, `tiktok:ada.solc`, fitness and lifestyle, 205 300 followers, rate card 1 500 EUR | No manager, no company. Appears in the "Independents" view |
| Label artist (hero) | TAVO, `tiktok:tavo`, 1 187 400 followers, rate card from 4 000 EUR | Managed by Velar Music |

Every name of a fictional person, brand, label and agency in this repository is unchecked for collisions with real ones. DATA-QA checks them by search on Saturday morning; a collision is fixed in the data file and the constants, nowhere else.

## 3. The two lanes and the crop test

| Lane | Who | Shows | Never shows |
|---|---|---|---|
| `roster` (always on) | The example roster: 302 fictional profiles, all bookable | Reason, evidence, anchor price, manager line, "Add to offer" | Anything implying a real person |
| `index` (optional, off by default) | Real public accounts from the open index | Reason, public handle and figures, the status line "Public profile. Not on {APP_NAME} yet. Not contacted." | A price, an estimate, a `Money` component, an offer control, a photo |

- **Crop test** (decision B4): no rectangle that could be cropped from any screen contains both a real handle and a euro amount. The layout keeps it: when the index lane is on, it is a separate tab of the shortlist, and while that tab is open no budget line, tray, tracker, roster card or any euro amount is rendered.
- With no index file there are no tabs and nothing else changes. Every screen below is specified for roster-only mode; a line marked **With index:** says what is added.
- The roster list always contains at least one managed profile and one independent when the candidates include them. This is a plain rule on the server.

## 4. Rules for every screen

1. **Routes:** `/` role entry (two choices: Brand, Inbox); `/brand`; `/brand/c/:campaignId`; `/brand/c/:campaignId/summary`; `/inbox`; `/inbox/o/:offerId`. No login. `/ops` belongs to the lead.
2. **Campaign.** BRAND calls `start(text)` at submit; the id is used for navigation only after shortlist success. The store holds one campaign. On `/brand/c/:id`: if `id === store.campaignId`, render A2 from the store plus `useOffers({campaignId})`; otherwise render tracker-only from `useOffers({campaignId})` (rows, budget line, summary link; no shortlist, no tray) and, with zero offers, an `EmptyState` "This campaign was started in another browser." with a link to `/brand`. `/brand/c/cmp_demo` (the seeded campaign) is the tracker-only case and must render.
3. **Primitives:** only those of `07-design.md` section 4, with its props. Offer status is shown with `StatusPill`, whose words are defined there; this file writes none.
4. **Money:** every amount is a `Money` rendered from integer cents. Amounts in this document are written without the euro sign and with a space (6 050); on screen `Money` renders €6,050. Strings below write amounts as `{amount}`. No component does arithmetic: sums, fees, net amounts and differences come from the shared functions named on each screen. A rate or an estimate is labelled with `AnchorLabel`, with 07's fixed strings.
5. **Counts and labels:** counts through `formatCount`; follower counts on cards, rows and the candidate panel through `compactFollowers`; deliverable names through `deliverableLabel(type)`.
6. **Product name:** every string that names the product uses `APP_NAME` from `@shared/constants`, written `{APP_NAME}` below.
7. **AI mark:** every sentence written by a model at run time (`reasonSource` is `ai`) carries `AiMark`. Template reasons and fixed UI strings carry none.
8. **People:** `Avatar` monograms only. Every roster card carries "Example. Fictional profile."
9. **Colour:** as `07-design.md` section 5. Violet only for matched, live and the active choice. Gold only on amounts, through `Money tone="gold"`: exactly one gold amount in a money breakdown (the "receives" row); the first gold in the product is the `{total}` at the end of the offer drawer's totals line (A3), and nothing before the drawer is gold.
10. **The Field** (`MatchField`, `08-match-field.md`) appears on `/brand` only (A0 at rest, A1 during the wait). It is not rendered on A2, never on a money screen, never as a generic loader.
11. **Live data:** offers arrive by polling every 1 000 ms, focused or not. A failed refetch never blanks a populated screen. "Reconnecting." is rendered by `PageShell` from `useConnection()`; screens render nothing of their own for it.
12. **Four states everywhere:** loading (`Skeleton`, not a spinner), empty (`EmptyState`), error (`ErrorState`, button "Retry"), populated.
13. **No dead controls.** Anything not built is not rendered.
14. **Sizes:** laid out for 1440 x 900 and 1280 x 720; the primary action is visible without scrolling at 1280 x 720. The brand surface works at 860 px wide and the inbox at 560 px, so both fit side by side on one projector. Nothing the presenter talks about is under 16 px; key amounts are 28 px or more.
15. **Keys:** Enter submits the primary form; in a text area, Cmd/Ctrl+Enter.
16. **Footer on every page:** "Demo. Example roster of fictional profiles. No offer reaches a real person."
17. Copy lives in the feature's `copy.ts`, final, in English.

Common "done when" for every screen: the four states exist; data comes from the real endpoints through the `lib` hooks; zero console errors on the path; focus is visible and dialogs trap and restore it; reduced motion respected; `pnpm verify` green; the screen's lines in the click-through checklist pass on `staging`.

## 5. Screens, in demo order

Legend: MUST = on the demo path or needed at a walk-by. SHOULD = only after the 18:00 click-through passes. CUT = do not build, do not stub.

### A0. Brief composer. `/brand`. Owner: BRAND

| Element | Level | Copy and behaviour |
|---|---|---|
| Heading | MUST | "Write a brief. See who fits and why." |
| `TextArea`, 2 000 chars max | MUST | Label "Your brief". Placeholder: "What are you promoting, to whom, on which platform, in which cities, and roughly what can you spend?" |
| Primary button | MUST | "Find who fits" |
| Brief templates | MUST | Group label "Start from a template", above the sample chips. Chips from `useMeta().briefTemplates` (each has `id`, `label`, `lang`, `text` with placeholders in square brackets), filtered by a two-option switch "RO" / "EN" (default RO). Clicking a chip fills the text area with its `text` and selects the first bracketed placeholder; Tab moves to the next one. While the text still contains a bracketed placeholder the main button is disabled and the hint reads "Fill in the brackets." Templates are never sent as they are |
| Sample chips | MUST | Group label "Sample briefs". All samples from `useMeta().sampleBriefs`, each chip showing its `label`, wrapping to two rows at most. Clicking a chip fills the text area with its `text`. If the sample has `blank`, that character range is selected and focused, so typing replaces the product phrase and submitting untouched sends the cached text. The first sample (`s01`) is the stage brief. There is no key combination |
| The Field at rest | MUST | `MatchField status="idle"` with `field` from `useField()`. The count line is the Field's own caption (08 section 2.2); BRAND renders no count |
| A sample marked `thin` | SHOULD | Rendered last, with its own `label` |
| Form fields, file upload, saved briefs, history | CUT | |

States: empty (button disabled under 5 characters; hint "A sentence or two is enough."); loading (a `Skeleton` block in the Field's box); error loading the page data (`ErrorState`).

Done when:
- Clicking a sample fills the box; for a sample with `blank` the product phrase is selected.
- Submitting `s01` untouched returns the cached result.
- Submit is disabled under 5 characters and text is cut at 2 000.
- The Field's caption shows `meta.rosterSize`.

### A1. Matching (the wait). In place on `/brand`. Owner: BRAND (the visual itself: VIZ)

BRAND runs the two calls (parse, then shortlist), maps request state to `MatchField`'s `status`, passes the parse response's `coverage` and `candidates` unchanged, and passes `winnerIds` as 08 section 3 defines it (the shortlist's roster ids, then its index ids, in rank order).

| Element | Level | Who renders it |
|---|---|---|
| The brief in a `Quote` with the six parsed slots (Product, Audience, Platforms, Cities, Budget, Niches) as read-only `Chip size="lg"` | MUST | BRAND |
| Phase captions, count line, funnel line | MUST | `MatchField` itself; text and thresholds in 08 section 2.2. BRAND renders none of them and adds no `AiMark` to them |
| Candidate panel line | MUST | BRAND, from `onFocus`; exact text in 08 section 2.2 |
| "Cancel" link (sets `status` back to `idle`) | SHOULD | BRAND |

Hand-off and failures:
- On shortlist success BRAND sets `status="resolved"`. On `onResolved(origins)` it navigates to `/brand/c/:id`, passing the origins in router state. A2 cards mount their `Avatar` in `FlyIn origin={origin}`; with no router state (a reload) cards use the standard entrance.
- `not_a_brief`, or a brief with zero candidates: stay on `/brand`, Field `idle`, no navigation, the message under the text area with the text kept (strings in the A2 state table).
- The shortlist request does not reach the server: stay on `/brand`, Field `error`, the network banner there.

Done when:
- The visual receives the real candidates and the real winners; no number on screen is invented by the client.
- Navigation happens on `onResolved`, once, and the cards fly in from the origins.
- A `not_a_brief` answer and a network failure both leave the text in the box and the Field usable.

### A2. Shortlist. `/brand/c/:campaignId`. Owner: BRAND

| Element | Level | Copy and behaviour |
|---|---|---|
| The brief in a `Quote` with the read-only parsed chips; a link back to A0 with the text kept | MUST | "Edit brief". Not rendered once an offer exists |
| Receipt line, text only | MUST | Exact text in 08 section 2.2. Numbers from the shortlist response: chosen = `roster.length + index.length`, compared = `coverage.considered`, searched = `coverage.rosterSize + coverage.indexSize` |
| Budget line | MUST | "Budget {budget}." Not rendered when the brief has no budget |
| List heading | MUST | "Who fits (example roster)" |
| Roster card | MUST | `Avatar`, name, handle, `PlatformIcon`, niche, followers; `FitTag` from `fitLevel`; the reason (with `AiMark` when model-written); the caveat, if present, as a muted line under the reason; `EvidenceChips max={2}`; manager line "Managed by {manager}" or "Independent"; the rate as `Money`, or the estimate range "{low} to {high}", with `AnchorLabel short`; tag "Example. Fictional profile."; checkbox "Add to offer" (a native `input type="checkbox"`; the ticked card is its `Surface` with `selected`). A card that already has an offer shows its `StatusPill` instead of the checkbox |
| Sticky offer tray once something is ticked | MUST | "{k} selected" and button "Send offers" |
| Disclosure under the list | MUST | "Reasons marked AI are generated from profile data and can be wrong." Followed by `AnchorLabel` in full form once, when any card shows an estimate |
| In-budget mark on cards | SHOULD | "In budget" |
| Profile drawer from a card | SHOULD | |
| Editing the parsed chips, filters, sort, search, pagination, charts, a fit score out of 100 (the fit stays a word; Authority, added on 12 Dec, is a separate figure, see `18-dna.md`), export, compare | CUT | To change the result the brand edits the brief text and submits again |

**With index:** rendered when the shortlist response's `index` array has items. The page gets `Tabs` with two items, "Bookable now" (everything above) and "Also fits, from the open index". The index tab shows only index cards: `Avatar`, @handle, `PlatformIcon`, niche, followers, `FitTag`, reason, caveat, `EvidenceChips max={2}` and the status line "Public profile. Not on {APP_NAME} yet. Not contacted." While the index tab is open, no budget line, tray, tracker, roster card or euro amount is rendered anywhere on the page.

States. Banners (`Banner`) read the shortlist response (`source`, `cached`, `coverage`); where the response carries its own `coverage.message`, show that text and treat the string here as the default. "Retry" re-runs `useShortlist` with the stored brief and candidate ids, in place, cards as skeletons.

| State | When | Copy |
|---|---|---|
| Thin coverage | `coverage.level` is `thin` | "Thin coverage for this brief. These are the closest matches, not good ones." |
| Outside coverage | `coverage.level` is `none` | "Outside what this roster covers. These are the closest profiles by audience." |
| Fallback | `source` is `fallback` | "Ranked by the plain matcher. AI reasons are unavailable right now." with "Retry". Reasons render without `AiMark` |
| Saved run | `cached` is true | "Saved result for this sample brief." |
| Not a brief (shown on `/brand`) | parse `kind` is `not_a_brief` | "That does not read like a brief. Tell us what you are promoting, to whom, and roughly what you can spend." |
| No candidates (shown on `/brand`) | parse returns none | "No profile fits this brief. Edit the brief and try again." |
| Network error (shown on `/brand` or in place on retry) | the request did not reach the server | "Could not reach the server. Check the connection and try again." with "Retry" |
| Nothing selected | | tray hidden |

Done when:
- Every card's reason, evidence and `fitLevel` come from the response; a fallback response renders without `AiMark`.
- The list contains at least one managed and one independent profile whenever the response does.
- Each banner appears for its state and for no other.
- Reloading the URL in the same browser restores the shortlist and any offers already sent; another browser gets the tracker-only view (rule 2).
- With the index lane on, no screenshot of the index tab contains a euro amount.

### A3. Offer drawer. `Sheet` over `/brand/c/:campaignId`. Owner: BRAND

One block per ticked profile.

| Element | Level | Copy and behaviour |
|---|---|---|
| Who | MUST | "Offer to {name}" and "Goes to {manager}'s inbox" or "Goes to {name}'s inbox" |
| Deliverable (fixed by the profile's platform) and quantity | MUST | `deliverableLabel(type)`; `Stepper` 1 to 3, label "Quantity" |
| Due date | MUST | Label "Due date". Native `input type="date"`, default today + 30 days, minimum tomorrow, required |
| Amount | MUST | `Stepper`, label "Your offer", step 50, prefilled with the anchor. Beside it the rate or the estimate range as `Money` with `AnchorLabel` in full form. Changing quantity sets the amount to anchor x quantity (through `forQuantity`) unless the brand has typed an amount; the anchor beside it always shows the value for the current quantity |
| Footnote | MUST | "An offer is not an agreement until it is accepted." |
| Totals line, from `offerTotals` | MUST | "Offers {subtotal} + 10% platform fee {fee} = {total} of {budget}". With no budget it ends at "= {total}" |
| Primary button | MUST | "Send {k} offers" (singular: "Send offer") |
| Optional message, 500 chars, `TextArea` | SHOULD | "Message to the manager (optional)". Sent as a string, or `null` when empty or not built |
| AI-written outreach, attachments, usage or exclusivity terms, several deliverable types | CUT | |

Sending: each block gets its `newId('off')` when the block is created and keeps it until the drawer closes after success. The create request carries the brief text (`brief.text` from `useCampaignStore.briefText`). Offers are sent in sequence. States: sending ("Sending"); a block that succeeded shows "Sent"; a block that failed shows "Not sent. Try again." and the drawer stays open; "Try again" skips blocks already sent.

Done when:
- The prefill equals the anchor; quantity behaves as described; amounts move in steps of 50 between 50 and 100 000.
- A double click or a retry cannot create two offers.
- For the stage example, typing 3 500 for TAVO and leaving 1 500 for Ada Solc shows "Offers 5 000 + 10% platform fee 500 = 5 500 of 12 000".

### A4. Tracker. Same page, above the list. Owner: BRAND

The tracker sits above the list as soon as `useOffers({campaignId})` returns one offer. Rows come from that hook only; `sentOfferIds` in the store is used only to disable a checkbox before the poll returns. The tray returns when another card is ticked.

| Element | Level | Copy and behaviour |
|---|---|---|
| One row per offer: name, deliverable, amount, `StatusPill` (viewer: brand) | MUST | Pill words in 07 |
| Countered row: new amount, old amount struck through, two buttons | MUST | "{manager} countered: {amount}", or with no manager "{name} countered: {amount}"; "Accept {amount}"; "Decline". After the brand declines the counter the line stays, without the buttons, so the row's amount still reads as the counter beside the brand's own offer |
| Link to the summary from the first acceptance | MUST | "See booking summary" |
| Budget line | MUST | "{used} of {budget} used, {left} left". Reads `useDeal(campaignId).totals` (`budgetUsedCents`, `budgetCents`, `budgetLeftCents`). Hidden while the deal state is `empty` and when there is no budget. Over the budget (`budgetLeftCents` below zero) the second half reads "{over} over" in the error colour, `{over}` = `-budgetLeftCents`; a negative amount is never shown as left |
| Timestamps on rows | SHOULD | |
| Chat, a second counter, reminders, email | CUT | |

Done when:
- A manager action shows within about 2 s without a reload, with the window unfocused.
- Buttons come from `allowedActions(offer, "brand")`: a button that would be refused is never rendered.
- After the stage example the budget line reads "6 050 of 12 000 used, 5 950 left".
- `/brand/c/cmp_demo` renders the tracker-only view.

### B0. Inbox. `/inbox`. Owner: INBOX

| Element | Level | Copy and behaviour |
|---|---|---|
| View `Tabs` | MUST | Three items; value = `?view=` = `mgr_label` / `mgr_agency` / `independent`, default `mgr_label`. The list is `useOffers({ inbox: view })`. The two manager labels come from `useMeta().managers`; only "Independents" is in `copy.ts` |
| Header of a manager view | MUST | "{manager}. {r} on the roster. Example." Name and `rosterCount` from `useMeta().managers` |
| Independents view | MUST | No header, only the note: "Demo view: every profile without a manager, together. In the product each creator has their own inbox." |
| Offer groups | MUST | "New" (sent, viewed) / "Waiting on brand" (countered) / "Accepted" / "Declined". A group with no offers is not rendered. Inside a group: the server's order |
| Row | MUST | `Avatar` and name of the profile, brand name, deliverable, `currentPriceCents` in plain ink, `StatusPill` (viewer: manager), unread dot while `sent`. `relativeTime(createdAt)` shows in the row only below 900 px wide; from 900 px the list is a narrow pane and the time is the row's `title`. No gold in rows. The one-line reason (truncated, with `AiMark` when `fit.reasonSource` is `ai`) only at 860 px and wider |
| Arrival | MUST | From `useNewOfferIds(offers, view)`; do not write your own detection. The row rises in (`dur-move`) and its `StatusPill` gets `live` (the violet dot and the word "Live") for 10 s. No toast |
| Seeded offers | MUST | Every status appears in at least one view (seed table in `06-data.md`) |
| Count on tabs (`Tabs` `count`) | SHOULD | |
| Layout at 390 px wide | SHOULD | |
| Search, bulk actions, roster editing, assignment, calendar, settings | CUT | |

All inbox routes act with `actor: "manager"`, including the Independents view.

States: empty view (`EmptyState` "No offers yet. They appear here the moment a brand sends one."); loading; error. Polling failures: rule 11.

Done when:
- A new offer appears within about 2 s with the arrival, while the window is unfocused; first load, a tab switch and Back from the detail do not replay it.
- Each view shows only its own offers; the Independents note is visible.
- Opening a row goes to `/inbox/o/:offerId`.

### B1. Offer detail. `/inbox/o/:offerId`. Owner: INBOX

The detail reads `useOffer(offerId)`; every action goes through `useOfferAction()` with `actor: "manager"`. Opening the detail sends the `view` action. The Back link goes to `/inbox?view=` + (`offer.managerId ?? "independent"`).

| Element | Level | Copy and behaviour |
|---|---|---|
| The brief as the brand wrote it | MUST | Heading "The brief, as {brand} wrote it"; `offer.brief.text` in a `Quote`. `brief.summary` is not rendered |
| Terms | MUST | `deliverableLabel(type)`, quantity, due date |
| Fit | MUST | "Why {name} fits"; `FitTag` from `offer.fit.level`; the reason with `AiMark` when model-written; the caveat, when not null, under the reason; `EvidenceChips` |
| Money breakdown | MUST | Table below. Amounts from `offerBreakdown(feeCents, payee)`. Exactly one gold amount: the "receives" row |
| Price check, from `priceVerdict(offer.currentPriceCents, offer.anchorCents)` | MUST | `{diff}` is `diffCents` shown without its sign, `{anchor}` is `anchorCents`, `{suggested}` is `suggestedCounterCents`; the first sentence of each pair is for `anchorKind` `rate_card`, the second for `estimate`. `below`: "{diff} under the rate card (from {anchor}). Suggested counter: {suggested}." or "{diff} under the estimate. Suggested counter: {suggested}." `meets`: "Meets the rate card." or "Within the estimate." `above`: "Above the rate card." or "Above the estimate." When `anchorKind` is `estimate`, `AnchorLabel` in full form under the line |
| Actions, from `allowedActions(offer, "manager")` | MUST | "Accept" / "Counter" / "Decline" |
| Counter | MUST | One `Stepper`, label "Your counter", step 50. Prefill: `suggestedCounterCents` when the verdict is `below`, else `currentPriceCents`. Button "Send counter", disabled while the amount equals `currentPriceCents` |
| Status line after an action | MUST | "Countered. Waiting on the brand." / "Accepted. {APP_NAME} prepares the paperwork (template in this demo)." / "Declined." After a counter the three buttons are replaced by the status line; the breakdown stays |
| Message from the brand, when not empty, under the brief | SHOULD | "Message from {brand}" |
| A note with a decline or counter, 280 chars, `TextArea` | SHOULD | "Note (optional)" |
| The `events` list, chat, editing other terms, forwarding to the artist, e-signature | CUT | |

Breakdown lines by payee:

| Payee | Lines after the first |
|---|---|
| Through a manager's company | "Your commission {pct}% (set by you) {commission}" / "{name} receives {net}" / "Your company invoices {APP_NAME}. No withholding." (decision B14: {APP_NAME} is the payer of the fee) `{pct}` is `MANAGER_COMMISSION_BPS / 100` from `@shared/constants`; there is no control to change it |
| Individual | "Income tax withheld at source (6%) {tax}" / "{name} receives {net}" / "Copyright-assignment contract with {APP_NAME} (template). Example for an individual with no company." / as a second line of the note, the limits of decision B7 and the payer of decision B14: "Applies when the fee is copyright income. Withheld by {APP_NAME}, the payer of the fee. Social contributions not included." |

Once the offer is accepted the money column ends with one button, "Preview contract" (SHOULD). It opens the same contract template the brand opens from the booking summary (A5, "Contract preview"), with "Print" in its footer. The line on the paper is built by `dealLine(offer)` of `shared/money`; the parties are {APP_NAME} and the creator or the manager's company, the beneficiary is `offer.brand`, the campaign is `offer.brief.title`, the footnote is `DEAL_DISCLAIMER`.

First line and basis by status:

| Status | First line | Breakdown computed on |
|---|---|---|
| `sent`, `viewed` | "Brand offers {currentPriceCents}" | `currentPriceCents` |
| `sent`, `viewed` with the counter field open | unchanged, plus a second line "Your counter {draft}" | the draft, recomputed as it changes |
| `countered` | "Brand offered {proposedPriceCents}" struck through, then "Your counter {currentPriceCents}" | `currentPriceCents` |
| `accepted` | "Agreed {agreedPriceCents}" | `agreedPriceCents` |
| `declined` | "Brand offered {currentPriceCents}" | `currentPriceCents`, muted |
| `declined` after a counter | "Brand offered {proposedPriceCents}" struck through, then "Your counter {currentPriceCents}"; status line "Declined by the brand."; no price-check sentence | `currentPriceCents`, muted |

Done when:
- For TAVO at 3 500: commission 700, receives 2 800, "500 under the rate card (from 4 000). Suggested counter: 4 000." With the counter field at 4 000: commission 800, receives 3 200.
- For Ada Solc at 1 500: tax 90, receives 1 410, "Meets the rate card."; the counter field is prefilled with 1 500 and "Send counter" is disabled until it changes.
- The payee route comes from the offer; the manager is never asked for it.
- After the brand accepts the counter, the detail shows "Agreed 4 000", commission 800, receives 3 200.
- The brand's tracker reflects each action within about 2 s.

### A5. Booking summary. `/brand/c/:campaignId/summary`. Owner: INBOX

Every figure comes from `useDeal(campaignId)`; the client computes nothing. Field map (`04-contracts.md` section 7): invoice lines `lines[].feeCents`; `{subtotal}`, `{fee}`, `{total}` = `totals.subtotalCents`, `totals.platformFeeCents`, `totals.totalCents`; in a contracting row `{manager}` = `viaManager`, `{tax}` = `withheldCents`, `{net}` = `netToPayeeCents`; in the counters row `{tax}` = `totals.withheldTotalCents` and `{used}`, `{budget}`, `{left}` = `totals.budgetUsedCents`, `totals.budgetCents`, `totals.budgetLeftCents`; `{over}` = `-totals.budgetLeftCents`; `{o}` = `openOffers`. On the invoice statement the foot row reads `totals.subtotalCents`, `totals.withheldTotalCents` and `totals.netToPayeesCents`.

| Element | Level | Copy and behaviour |
|---|---|---|
| Heading and permanent tag | MUST | "Booking summary" and "Demo. Templates. Nothing is paid, signed or filed." |
| One invoice block: a line per accepted offer, subtotal, fee, total. Issuer: `{APP_NAME}`, then the invoice number with "(model)" after it (every campaign's model invoice carries the same example number) | MUST | "Talent subtotal {subtotal}" / "Platform fee 10% {fee}" / "Invoice total {total}" followed by the deal's `vatNote` |
| Contracting rows, one per accepted offer | MUST | Company: "Through {manager}'s company. They invoice {APP_NAME}. No withholding." Individual: "Individual. Copyright-assignment contract. Income tax withheld at source, 6% of the fee: {tax}. Receives {net}." and under it, smaller, the working and the limits of decision B7: "The 6% is 10% of 60% of the fee (40% flat-rate deduction). Withheld by {APP_NAME}, the payer of the fee. Social contributions not included." |
| Advertising label, one line under the contracting rows | SHOULD | "Sponsored posts carry a visible advertising label: #publicitate, #ad or "parteneriat plătit"." |
| Counters row | MUST | "{k} creators. 1 invoice. {c} contracts. {tax} income tax withheld (estimate). {used} of {budget} used, {left} left." `{k}` = `totals.creators`, `{c}` = `totals.documents`. Singular forms: "1 creator", "1 contract". With no budget (`totals.budgetCents` is null) the row ends after "{tax} income tax withheld (estimate)." Over the budget the last sentence reads "{used} of {budget} used, {over} over.", `{over}` in the error colour; a negative amount is never shown as left |
| Contract preview | MUST | One button "Preview contract" per contracting row. It opens a `Dialog size="md"` holding one `Paper` with `watermark="MODEL"`. Title: individual "Contract de cesiune a drepturilor de autor (model)"; company "Contract de prestări servicii (model)". Body in English, exactly these lines, in this order. First the parties and the money, so the fee, the tax and the net are in view when the dialog opens at 1024 x 576, 1280 x 720 and 1512 x 860 without scrolling: "Parties": "{APP_NAME}, as payer of the fee, and {name}", or for managed talent "{APP_NAME}, as payer of the fee, and {viaManager} for {name}" (decision B14); fee; then withholding and net (individual); then one line, "Withheld by {APP_NAME}, the payer of the fee. Social contributions not included. Calculated in lei at payment." (individual) or "{viaManager} invoices {APP_NAME}. No withholding." (company). Then the terms: the campaign (`deal.briefTitle`); "Beneficiary": the brand's name and contact, and under it "The brand of the campaign. The content is made for it. Rights and uses are set out below."; deliverable and quantity; due date (`DealLine.dueDate`); "Rights and uses" and "Duration and territory", both "To be agreed by the parties. Template placeholder." (an offer carries neither term); "Advertising label": "Each sponsored post carries a visible label: #publicitate, #ad or "parteneriat plătit"." `Paper` footnote = `deal.disclaimer` |
| Invoice preview, two `Paper`s in one dialog | SHOULD | First "Factură (model)": issuer, billed to, campaign (`deal.briefTitle`), a line per accepted offer, subtotal, fee, total with the VAT note, and "The talent subtotal is the creators' fees, which {APP_NAME} would pass on to each payee. The next page shows how each creator is contracted, what is withheld and what each payee receives." Second "Anexă la factură (model)", the statement: "Where the talent subtotal of this invoice goes, creator by creator. {APP_NAME} is the payer of each fee. Worked out from the accepted offers." and a table with one row per accepted offer: creator, deliverable and due date; how they are contracted ("Through {manager}'s company, which invoices {APP_NAME}." or "Individual. Copyright-assignment contract."); fee; "Income tax withheld at source (6%)" (`withheldCents`, or "None"); "To the payee" (`netToPayeeCents` and "to {payee}"). Foot row: "Talent subtotal", the withheld total, the net to the payees. When any tax is withheld the page ends with "Withheld by {APP_NAME}, the payer of the fee. Social contributions not included. Calculated in lei at payment." |
| Booking pack | SHOULD | A panel in the side column, "Booking pack": "The invoice, its statement and {c} contracts. One page each." (singular "1 contract") and the button "Open the booking pack". It opens a `Dialog` titled "Booking pack" that holds the invoice, the statement and every contract as `Paper`s, with "Print the pack" in the footer |
| Print through the browser dialog | SHOULD, last | "Print". Only the `Paper`s of the open dialog print, each on its own page, on a white page whatever the screen's colour scheme |
| PDF generation, e-signature, payment, escrow, VAT, social contributions | CUT | |

States: partial ("1 offer still open. This summary covers accepted offers only." / "{o} offers still open. ..."); empty ("No accepted offers yet." with a link back to the tracker); loading; error.

Done when:
- For the stage example the screen shows exactly: lines 4 000 and 1 500, subtotal 5 500, fee 550, total 6 050 with the VAT note, withheld 90, Ada Solc receives 1 410, 2 creators, 1 invoice, 2 contracts, 6 050 of 12 000 used, 5 950 left.
- No VAT figure appears anywhere.
- Each contracting row opens its own preview with the right title.
- For the stage example the statement shows TAVO 4 000, nothing withheld, 4 000 to Velar Music; Ada Solc 1 500, 90 withheld, 1 410 to Ada Solc; foot row 5 500, 90, 5 410. The pack prints as four pages.
- For a campaign of 3 000 with 4 400 booked the budget reads "4 400 of 3 000 used, 1 400 over".

## 6. Do not build

Decided in `00-decisions.md` B13; repeated here with the sentence to say when the idea comes up. The cut order when time runs out, and what is never cut, are in `09-build-plan.md` section 11 only.

| Tempting | Say instead |
|---|---|
| Editing the parsed chips, or any filter on the shortlist | "The brief is the filter. To change the list, edit the brief." |
| AI-generated creative: campaign concepts, captions, storyboards, video | "We match and we book. The creative stays with the artist." |
| Accounts, login, roles, claim-your-profile, roster import | "Two URLs. The role is the URL." |
| Real paperwork and money: PDF generation, e-signature, a payment provider, escrow, VAT, social contributions | "Templates and arithmetic. The tag on the screen says so." |
| Conversation: chat, a second negotiation round, notifications, an agent that negotiates | "A counter is one number. The yes stays human." |
| Analytics and browsing: profile pages, charts, scores, predicted reach, dashboards | "Nothing is shown that the brief did not ask for." |
| More of the Field: sound, avatars on dots, an attract loop, a second visual for the inbox | "If a pixel does not mean a profile or a number from the server, it goes." |
| Language toggle, light mode, mobile app, embeddings, a second market | No discussion. |
