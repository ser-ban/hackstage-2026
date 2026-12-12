# Plan: BRAND (Octavian)

Branch `build/brand`. Writes only `web/src/features/brand/`. Spec: `02-product.md` A0 to A4,
captions `08-match-field.md` 2.2, shapes `04-contracts.md`, primitives `07-design.md` section 4.

## 1. Routes

| Route | Renders |
|---|---|
| `/brand` | `ComposerPage`: A0 composer + Field at rest; A1 wait in place (Field + brief quote + candidate panel) |
| `/brand/c/:campaignId` | `CampaignPage`: if `id === store.campaignId`, A2 shortlist + A4 tracker + A3 drawer; else tracker-only (rows, budget line, summary link; empty: "This campaign was started in another browser." + link to `/brand`). `cmp_demo` is tracker-only |
| link only | "See booking summary" goes to `/brand/c/:id/summary` (owned by INBOX in `features/deal`) |

## 2. Component tree (`web/src/features/brand/`)

```
routes.tsx            both routes
copy.ts               every string, verbatim from 02 / 08
ComposerPage.tsx      A0 + A1; owns the request state machine
  SampleChips.tsx     useMeta().sampleBriefs, fills + selects `blank`
  BriefQuote.tsx      Quote + six read-only Chip size="lg" slots (shared with A2)
  CandidatePanel.tsx  "Candidate {i} of {c}: @{handle}, {Platform}, {followers}, {niche}"
CampaignPage.tsx      decides full vs tracker-only; four states
  ShortlistBanners.tsx  thin / none / fallback (+Retry) / cached
  RosterCard.tsx      one RosterItem, FlyIn origin from router state
  OfferTray.tsx       sticky "{k} selected" + "Send offers"
  OfferDrawer.tsx     Sheet; one OfferBlock per ticked item; totals line; sequential send
    OfferBlock.tsx    qty Stepper, due date, "Your offer" Stepper, anchor + AnchorLabel
  Tracker.tsx         rows from useOffers({campaignId}); budget line from useDeal
    TrackerRow.tsx    StatusPill, countered row with Accept/Decline from allowedActions,
                      ContentEntry viewer="brand" when accepted (REQ-lead-01)
  IndexTab.tsx        only when shortlist.index has items (no money anywhere while open)
```

## 3. State, hooks, primitives

- `ComposerPage`: local `text`, `phase` (`idle|parsing|ranking|resolved|error`), `message`
  (not-a-brief / no candidates / network), `focusId`. Hooks `useMeta`, `useField`, `useParseBrief`,
  `useShortlist`, `useCampaignStore`. Primitives `TextArea`, `Button`, `Chip`, `Quote`, `Skeleton`,
  `ErrorState`, `Banner`, `PageShell`, `MatchField` (from `@/viz`). States: meta loading = Skeleton in
  the Field's box; meta error = ErrorState; empty = button disabled under 5 chars + hint.
- `CampaignPage`: reads store (`brief`, `shortlist`, `briefText`, `sentOfferIds`), `useOffers`,
  `useDeal`, `useShortlist` (retry). Local `selected: Set<id>`, `drawerOpen`, `tab`.
  Loading = card skeletons; error = ErrorState + Retry; empty = EmptyState (rule 2); populated.
  A refetch failure keeps previous data (hooks already do).
- `OfferDrawer`: per block `{ id: newId('off'), qty, dueDate, amountCents, typed, state }`; ids
  created when the block is created and kept until close-after-success; `useCreateOffer` in
  sequence; `offerTotals` for the totals line; `forQuantity` for the anchor at qty.
- `Tracker`: `useOffers({campaignId})`, `useOfferAction`, `useDeal(campaignId).totals`,
  `allowedActions(offer,'brand')`, `StatusPill viewer="brand"`, `Money`.

## 4. MatchField mapping

`status`: no request = `idle`; parse pending = `parsing`; parse ok with candidates, shortlist
pending = `ranking`; shortlist ok = `resolved`; network failure = `error`. not_a_brief / zero
candidates = back to `idle` with the message under the text area. Props: `field` from `useField`,
`coverage` and `candidates` from the parse response unchanged, `winnerIds` = roster ids then index
ids. `onFocus(id)` sets `focusId` -> CandidatePanel. `onResolved(origins)` navigates once to
`/brand/c/:id` with `state: { origins }`; cards wrap their Avatar in `FlyIn origin`.

## 5. Build order (each ends visible)

1. Composer submits; parsed brief renders as read-only chips from the real endpoint (A0 core,
   BriefQuote). Done-when: samples fill and select `blank`; submit disabled under 5, cut at 2 000.
2. Field mounted, full A1 sequence, navigate on `onResolved`; not-a-brief / none / network messages.
   Done-when: A1 all three.
3. Shortlist A2: receipt line, budget line, roster cards, banners, disclosure, FlyIn. Done-when: A2 1-4.
4. Tray + drawer A3, sequential idempotent send. Done-when: A3 all three.
5. Tracker A4 + summary link + budget line + tracker-only route + ContentEntry. Done-when: A4 all.
6. Index tab (only if data has it), Cancel link, "In budget" mark, message field (SHOULDs).

## 6. Not built (CUT)

Form fields, file upload, saved briefs, history; editing parsed chips, filters, sort, search,
pagination, charts, scores out of 100, export, compare; AI-written outreach, attachments, usage or
exclusivity terms, several deliverable types; chat, second counter, reminders, email.

## 7. Open questions (lead)

- Q-brand-01: Is `/brand/c/:id/summary` routed by INBOX's `dealRoutes`, so BRAND only links to it?
- Q-brand-02: Offer `brief.title/summary/lang`: copy from the stored ParsedBrief, `text` from `briefText`. OK?
