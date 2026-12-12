# AI log: Serban, design second pass, brand and deal pages

Sat 14:15 | Claude Code | generated
web/src/features/brand/** (ComposerPage, BriefQuote, CandidatePanel, TemplateChips, SampleChips, CampaignPage, RosterCard, IndexCard, OfferTray, ProfileSheet, OfferBlock, OfferDrawer, Tracker, TrackerRow; six label strings in copy.ts: "Template language", "Fit", "Why this fits", "Offer", "Status", "Amount"), web/src/features/deal/** (DealPage, InvoiceBlock, ContractingRows, CountersRow, ContractPreview, InvoicePreview, PrintButton; "Budget" in copy.ts), web/src/viz/matchfield.css (the `.mf-frame` class and its variables), web/src/viz/MatchField.tsx (one line: `Sheen` on the phase caption): restyled to docs/17-design-v2.md sections 5, 6 and 9; REQ-lead-21 and the layout parts of REQ-lead-22 (b, e, f). Checked in a browser at 1440 x 900, 1150 x 720 and 860 x 720, with reduced motion, and with frame sequences of the entrances, the count-up, a status change and an acceptance
Human changes: none yet

Sat 16:05 | Claude Code | generated
web/src/features/brand/** (ComposerPage, CampaignPage, RosterCard, IndexCard, ProfileSheet, OfferTray, BriefQuote, Tracker, TrackerRow), web/src/features/deal/** (DealPage, InvoiceBlock, ContractingRows, CountersRow, InvoicePreview), web/src/ui/StatusPill.tsx (optional `counterpart`, wording "Waiting for the creator"): QA round 3 fix pass for a 1024 x 576 window (the stage at 125% zoom) and the keyboard findings. Checked in a browser at 1024 x 576 with a device scale of 1.25, 1152 x 720 and 1440 x 900
Human changes: none yet

Sun 00:10 | Claude Code | generated
Authority shown as supplied data: `authority` on the creator card (shared/contracts.ts), read by server/store/dataset.ts and passed through (offers, likeness list, studio fits), a form check in scripts/data-check.ts, server/store/authority.test.ts, web/src/ui/AuthorityRing.tsx and its use in web/src/features/brand (RosterCard, IndexCard, ProfileSheet, two strings in copy.ts), web/src/features/inbox/OfferDetail.tsx and web/src/features/content/StudioPage.tsx; docs/04, 06, 13, 15 and 18. The values in data/roster.json and data/cache/s0*.json were supplied by Serban and merged in place; no code here computes them
Human changes: the values; the wording of the line on the profile

Sat 22:55 | Claude Code | generated
Admin automation, brief to booked deal: `netToPayeesCents` on the deal totals (shared/contracts.ts, shared/money.ts, additive, with tests for a five-creator campaign); web/src/features/deal (papers.tsx with the invoice, its statement page and the contract as papers; PackPreview.tsx; the pack panel on DealPage; wording of the contracting row, the counters and the contract template in copy.ts; over-budget wording); web/src/features/inbox (OfferContract.tsx, one note line); web/src/features/brand (Tracker budget line, TrackerRow counter line after a decline); three print rules in web/src/styles/tokens.css; docs/00 (B7), 02, 04 and 11 (answers 9 and 10). The tax wording follows the lead's decisions on a desk-research report of 12 Dec; no rate or figure changed. Checked in a browser at 1280 x 720, 1024 x 576, 1152 x 720 and 1440 x 900, and as printed PDFs for six campaigns
Human changes: none yet

Sat 23:15 | Claude Code | generated
Decision B14 on the screens (Serban, 23:07: "we invoice the brand and we pay the creator"): the contract template's parties are the product and the creator or the manager's company, the brand is the beneficiary (web/src/features/deal/papers.tsx); the withholding lines name the product as payer, the manager's company invoices the product (web/src/features/deal/copy.ts, web/src/features/inbox/copy.ts, two strings in web/src/features/creator/copy.ts); docs/00 (B7, B14), 02, 04, 10, 11 and 18. No figure changed. Checked on six campaigns in a browser and as printed packs
Human changes: the decision is Serban's

Sat 23:23 | Claude Code | generated
QA round 4, Q4-40, Q4-41, Q4-39: the contract template shows the parties and the money first and the terms after (web/src/features/deal/papers.tsx), so fee, tax and net are in view when the preview opens at 1024 x 576, 1280 x 720 and 1512 x 860 from the summary and from the inbox; the invoice paper's total row spans both columns, so a description keeps its room at 390 px; the summary marks the invoice number "(model)". docs/02 follows
Human changes: none yet
