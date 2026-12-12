# AI log, Serban, inbox polish (design second pass)

Sat 14:20 | Claude Code | generated
web/src/features/inbox/ (InboxLayout, InboxList, OfferRow, OfferDetail, OfferActions, MoneyBreakdown, PriceCheck, EmptySelection, status-changes and its test, one line in copy.ts): the inbox restyled to docs/17-design-v2.md as a mail-client frame, with the arrival, status-change and accept motion. web/src/ui/Tabs.tsx: optional `popCounts`.
Human changes: none yet

Sat 15:55 | Claude Code | generated
web/src/features/inbox/ (InboxLayout, InboxList, OfferRow, OfferDetail, OfferActions, MoneyBreakdown, PriceCheck, EmptySelection, PopCount): the QA round 3 fix pass for the 1024 x 576 stage viewport (money column beside the brief, one-row counter, counts that change together, an arriving row with no fade, focus after an answer, the time in the row when it fits). web/src/lib/hooks.ts: one offer is not polled again after a 404, with a test in admin-policy.test.ts.
Human changes: none yet
