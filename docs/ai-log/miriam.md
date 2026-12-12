Sat 10:44 | Claude Code (Fable 5.2) | generated
docs/plans/inbox.md, docs/board/inbox.md: the inbox build plan and the first board entry, written from docs/02-product.md B0, B1, A5, docs/04-contracts.md and docs/07-design.md
Human changes: none yet

Sat 10:46 | Claude Code (Fable 5.2) | generated
web/src/features/inbox/ (routes.tsx, copy.ts, view.ts, InboxLayout.tsx, InboxList.tsx, OfferRow.tsx, view.test.ts): the inbox list with its three views, groups, rows and the arrival, built from docs/02-product.md B0 and docs/07-design.md
Human changes: none yet

Sat 10:55 | Claude Code (Fable 5.2) | generated
web/src/features/inbox/ (OfferDetail.tsx, MoneyBreakdown.tsx, PriceCheck.tsx, OfferActions.tsx, breakdown.ts, fill.tsx, _local/format-date.ts and their tests; copy.ts extended): the offer detail with the money breakdown, price check, accept, counter and decline, built from docs/02-product.md B1 and docs/04-contracts.md. Copy checked against the no-ai-slop skill and docs/16-copy-rules.md
Human changes: none yet

Sat 11:00 | Claude Code (Fable 5.2) | generated
web/src/features/deal/ (routes.tsx, copy.ts, DealPage.tsx, InvoiceBlock.tsx, ContractingRows.tsx, CountersRow.tsx, ContractPreview.tsx, copy.test.ts): the booking summary with the contract preview, built from docs/02-product.md A5 and docs/04-contracts.md section 7. Copy checked against the no-ai-slop skill and docs/16-copy-rules.md
Human changes: none yet

Sat 11:31 | Claude Code (Fable 5.2) | generated
web/src/features/inbox/OfferDetail.tsx: an open offer that no longer exists shows the missing state; docs/board/inbox.md: the meet test with the brand flow, run in a browser by the agent, and the Stepper request
Human changes: none yet

Sat 11:43 | Claude Code (Fable 5.2) | generated
web/src/features/inbox/OfferActions.tsx, OfferDetail.tsx: keyboard focus for the counter field and the header at phone width; docs/board/inbox.md: the keyboard, 390 px, reduced-motion and staging read-only checks, run in a browser by the agent
Human changes: none yet

Sat 12:03 | Claude Code (Fable 5.2) | generated
web/src/features/inbox/ (view.ts, InboxLayout.tsx, InboxList.tsx, OfferDetail.tsx, OfferActions.tsx, copy.ts, copy.test.ts, view.test.ts): tab counts, the brand's message, the note on decline and counter, the manager header from rosterByKind (REQ-lead-07). Copy checked against the no-ai-slop skill and docs/16-copy-rules.md
Human changes: none yet

Sat 12:05 | Claude Code (Fable 5.2) | generated
web/src/features/deal/ (InvoicePreview.tsx, PrintButton.tsx, InvoiceBlock.tsx, ContractPreview.tsx, DealPage.tsx, copy.ts): the invoice preview on paper and the Print button, built from docs/02-product.md A5 and docs/07-design.md. Copy checked against the no-ai-slop skill and docs/16-copy-rules.md
Human changes: none yet

Sat 12:15 | Claude Code (Fable 5.2) | generated
docs/board/inbox.md: re-check of the inbox and summary screens after the shared primitive changes, a read-only pass on staging, and the top-bar request; no source change
Human changes: none yet

Sat 12:28 | Claude Code (Fable 5.2) | generated
web/src/features/deal/ (CountersRow.tsx, copy.ts, copy.test.ts), web/src/features/inbox/ (OfferRow.tsx, OfferDetail.tsx, view.ts, view.test.ts, _local/BriefQuote.tsx): the audit fixes REQ-lead-16 to 19 (28 px figures in the counters row, the whole brief, the reason from 1150 px, fixed columns, group order by creation time, two-line rows in the pane, status line out of the sticky bar, 16 px section labels)
Human changes: none yet

Sat 12:36 | Claude Code (Fable 5.2) | generated
web/src/features/inbox/OfferDetail.tsx: the brief through Quote clamp={false}, local block deleted; docs/board/inbox.md: the content plan pass as the manager (localhost in full, staging read only), run in a browser by the agent
Human changes: none yet

Sat 12:44 | Claude Code (Fable 5.2) | generated
docs/board/inbox.md: read-only confirmation of the audit fixes on staging and the note check against the brand tracker on localhost, run in a browser by the agent; no source change
Human changes: none yet

Sat 12:58 | Claude Code (Fable 5.2) | generated
web/src/features/inbox/ (breakdown.ts, breakdown.test.ts, OfferActions.tsx, OfferDetail.tsx, copy.ts): REQ-lead-23, the offer detail after the brand declines a counter; checked by unit tests, not in a browser
Human changes: none yet

Sat 13:03 | Claude Code (Fable 5.2) | generated
web/src/features/inbox/OfferDetail.test.tsx: a render test of the offer detail for closed offers (declined counter, plain decline, accepted)
Human changes: none yet

Sat 13:13 | Claude Code (Fable 5.2) | generated
web/src/features/inbox/OfferDetail.test.tsx: the render test no longer names a class; docs/board/inbox.md: acknowledgement of the design second pass
Human changes: none yet

Sat 14:36 | Claude Code (Fable 5.2) | generated
web/src/features/inbox/InboxList.tsx: overflow-x-hidden on the list scroller (a 1 px overflow drew a horizontal scrollbar); docs/board/inbox.md: read-only pass of the restyled screens on staging, run in a browser by the agent
Human changes: none yet

Sat 14:53 | Claude Code (Fable 5.2) | generated
docs/board/inbox.md: REQ-lead-23 and the list scroller fix checked in a browser on localhost by the agent; no source change
Human changes: none yet

Sat 15:13 | Claude Code (Fable 5.2) | generated
web/src/features/inbox/OfferRow.tsx, OfferRow.test.tsx: the time since the offer was sent as the row link's title (Q-inbox-07), with a render test
Human changes: none yet

Sat 15:41 | Claude Code (Fable 5.2) | generated
docs/board/inbox.md: the row title published to main after the content test got its timeout; no source change in this entry
Human changes: none yet

Sat 15:57 | Claude Code (Fable 5.2) | generated
Branch frontend-reference only: docs/19-frontend-reference.md, web/src/styles/tokens.css, tailwind.config.ts, web/src/ui/ (Button, Segmented, StatusPill, PageShell), web/src/app/RoleEntry.tsx, web/src/features/inbox/MoneyBreakdown.tsx: a preview restyle with the About page of globalrecords.com as the visual reference, at Miriam's request. The page was looked at in a browser; no code, font, image, logo or text was taken from it
Human changes: none yet

Sat 16:04 | Claude Code (Fable 5.2) | generated
docs/board/inbox.md: acknowledgement of the design authority line and where the restyle preview stands; no source change
Human changes: none yet

Sat 16:14 | Claude Code (Fable 5.2) | generated
Branch frontend-reference only: web/src/app/RoleEntry.tsx, docs/19-frontend-reference.md: the entry page as one laptop screen, a temporary video placeholder at the top and the headline, actions and the three ways in under it, as Miriam asked
Human changes: none yet

Sat 17:11 | Claude Code (Fable 5.2) | generated
Branch frontend-reference only, at Miriam's request: one gold accent in place of every purple (web/src/styles/tokens.css, tailwind.config.ts, web/index.html, web/src/ui/, web/src/viz/, colour lines in brand, content and inbox); the top navigation as a grid bar (web/src/ui/PageShell.tsx); Instrument Sans in place of Mona Sans (web/src/styles/fonts/, fetched from Google Fonts; web/src/main.tsx); rounded raised panels with shadows and the motion rules (tokens.css, Button, Surface, Segmented, StatusPill, Tabs, Money, toast, Switch, RosterCard, OfferRow); the entry page under the film as three role cards (web/src/app/EntryDoors.tsx, entry.css, RoleEntry.tsx); docs/07-design.md, docs/19-frontend-reference.md, one line each in docs/03 and docs/17. developer.apple.com/design and a picture Miriam supplied were looked at for the look only; nothing was copied
Human changes: none yet

Sat 17:16 | Claude Code (Fable 5.2) | generated
Branch preview/field-globe only (worktree hackstage2026-field-globe, from frontend-reference), at Miriam's request: web/src/viz/globe-layout.ts and globe-layout.test.ts (new), web/src/viz/field-renderer.ts, FieldCanvas.tsx, MatchField.tsx, docs/19-frontend-reference.md section 6: level 3 of the match visual, a globe of profile dots with a search lens. lyren.io and scoutnext.io were looked at in a browser for the look only; no code, text, image or data was taken, and the Lyren repository was not opened

Sat 17:20 | Claude Code (Fable 5.2) | generated
Branch frontend-reference only: web/src/app/EntryDoors.tsx, entry.css, RoleEntry.tsx, docs/19-frontend-reference.md: on the entry page, the match visual at rest beside the headline and a brief search that hands the text to the composer, as Miriam asked
Human changes: none yet

Sat 17:32 | Claude Code (Fable 5.2) | generated
Branch preview/field-globe only, at Miriam's request: web/src/viz/field-renderer.ts, globe-layout.ts, globe-layout.test.ts (the find: candidates light up under the lens and are brought to the ring as monogram circles); web/src/ui/PageShell.tsx, web/src/app/RoleEntry.tsx (the demo note under the pages removed); docs/19-frontend-reference.md sections 6 and 7. Faces from thispersondoesnotexist.com were asked for and not used (decision A5, rule 9); the studio's notice about the artist was left in place
Human changes: none yet

Sat 18:20 | Claude Code (Fable 5.2) | generated
Branch preview/field-globe only, a trial Miriam asked for: web/src/viz/faces.ts, faces.test.ts, faces/faces.jpeg, faces/README.md, field-renderer.ts, FieldCanvas.tsx, globe-layout.ts (candidates of the example roster drawn with faces in the match visual); CLAUDE.md rule 9 (the trial is named there, at her request); docs/19-frontend-reference.md section 6. faces.jpeg is not AI-written code: 62 faces were fetched from thispersondoesnotexist.com (a third-party face generator, no licence stated) and two are the portraits already in data/media/people; they were chosen by looking at them and redrawn at 96 px
Human changes: none yet

Sat 18:44 | Claude Code (Fable 5.2) | generated
Branch preview/field-globe only, from a specification Miriam pasted: web/src/features/inbox/InboxIndex.tsx, inbox-list.css, InboxIndex.test.tsx (new), InboxLayout.tsx, view.ts, view.test.ts, copy.ts, EmptySelection.tsx (removed); web/src/styles/tokens.css (nine tokens); web/src/ui/Avatar.tsx (a size in px); docs/07-design.md section 9: the inbox while no offer is open, as one full-width list with a roster switcher and a status filter
Human changes: none yet

Sat 18:48 | Claude Code (Fable 5.2) | generated
Branch preview/field-globe only, a trial Miriam asked for ("every user everywhere a picture, not initials"): web/src/ui/Avatar.tsx, Avatar.test.ts, index.ts, web/src/ui/faces/ (index.ts, map.ts, faces.jpeg, README.md), web/src/viz/faces.ts, faces.test.ts, MatchField.tsx, web/src/features/brand/IndexCard.tsx, ProfileSheet.tsx, CLAUDE.md rule 9, docs/19-frontend-reference.md section 6. faces.jpeg is not AI-written code: 330 faces were fetched from thispersondoesnotexist.com (a third-party face generator, no licence stated) and two are the portraits already in data/media/people; each was looked at, children were left out, and each was matched by hand-read tags to a first name of the example roster (map.ts)
Human changes: none yet

Sat 18:51 | Claude Code (Fable 5.2) | generated
Branch preview/field-globe only, asked by Miriam: web/src/features/inbox/InboxIndex.tsx, inbox-list.css, InboxIndex.test.tsx, copy.ts, docs/07-design.md section 9: in the inbox list, a small "Who are you?" that sets the point of view, in place of the row of three roster buttons
Human changes: none yet

Sat 19:05 | Claude Code (Fable 5.2) | generated
Branch preview/field-globe only, asked by Miriam: web/src/app/EntryDoors.tsx, entry.css (the brief search removed from the first page); web/src/features/brand/ComposerPage.tsx, TemplateCards.tsx (was TemplateChips.tsx), copy.ts, SampleChips.tsx removed (a smaller heading, the templates as large tiles, no sample briefs); web/src/viz/field-renderer.ts, globe-layout.ts, matchfield.css (the globe out of its frame at rest and drawn as a lit ball with a shadow and an equatorial ring); web/src/features/inbox/InboxIndex.tsx, inbox-list.css, InboxIndex.test.tsx (no roster line under the title); docs/07-design.md section 9, docs/19-frontend-reference.md section 8. The tile sizes follow Apple guidance read from a local copy of the Human Interface Guidelines
Human changes: none yet

Sat 19:09 | Claude Code (Fable 5.2) | generated
Branch preview/field-globe only, asked by Miriam: web/src/features/brand/ComposerPage.tsx (the heading at about twice the size); web/src/features/inbox/OfferDetail.tsx, copy.ts (three strings of the opened offer); web/src/features/content/StudioPage.tsx, copy.ts, content.css, web/src/app/page-title.ts and its test (the page named AI studio, no empty concept columns, the strategy bar as a raised panel, the roster note removed); docs/19-frontend-reference.md section 8
Human changes: none yet

Sat 19:22 | Claude Code (Fable 5.2) | generated
Branch preview/field-globe only, asked by Miriam: web/src/features/content/ConceptCard.tsx, ConceptCard.test.tsx, StudioPage.tsx, content.css, copy.ts (concept cards that open, labels of the strategy bar); web/src/features/brand/ComposerPage.tsx (templates lower); web/src/ui/PageShell.tsx, web/index.html (the mark and the favicon, drawn from the logo file she supplied); web/src/app/entry.css (the part under the film one screen tall); web/src/viz/FieldCanvas.tsx, faces.ts (the slow-frame ladder ignores load-time hitches); docs/07-design.md, docs/19-frontend-reference.md section 8
Human changes: the logo file is hers
