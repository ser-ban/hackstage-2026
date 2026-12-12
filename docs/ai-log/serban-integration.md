# AI log: integration of the designer's overhaul with main (lead agent, for Serban)

Sat 20:05 | Claude Code | generated
Branch integration/demo: origin/preview/field-globe merged with origin/main. Eleven conflicted files resolved by one rule, her look and main's behaviour (the merge commit lists each): web/src/app/RoleEntry.tsx, web/src/features/brand/{CampaignPage,ComposerPage}.tsx, web/src/features/content/{StudioPage.tsx,content.css}, web/src/features/inbox/{InboxLayout,MoneyBreakdown,OfferDetail,OfferRow}.tsx, EmptySelection.tsx (stays removed), docs/ai-log/miriam.md; one line at the top of docs/17-design-v2.md
Human changes: none yet

Sat 20:20 | Claude Code | generated
After the merge, as separate commits: web/src/ui/AuthorityRing.tsx (arc in neutral ink, 480 ms), web/src/lib/nav-height.ts and the scroll offsets in brand and studio (64 px bar), web/src/features/content/ContentPlanPage.tsx and content.css (the player bar above the fold at 1024 x 576), web/src/features/inbox/InboxLayout.tsx (panes to the foot of the window), web/src/app/EntryStory.tsx removed (unused). Checked in Chromium at 1024 x 576, 1152 x 720 and 1440 x 900 with a two-screen walk script; no test was changed
Human changes: none yet

Sat 21:30 | Claude Code | generated
Branch lead/flow, three increments: web/src/features/brand/ (template-samples.ts and its test, TemplateCards.tsx, ComposerPage.tsx: a tile fills its saved sample, the disabled reason beside the button), docs/10-demo-script.md; web/src/app/HeroFilm.tsx, RoleEntry.tsx, entry.css, server/app.ts and static.test.ts (the film in its slot, a week of cache for /hero/), docs/13-submission.md item 11, docs/19 section 5; web/src/features/brand/ (PlanStep.tsx and its test, Tracker.tsx, TrackerRow.tsx, copy.ts), web/src/app/ContentEntry.tsx, web/src/features/inbox/ (OfferActions.tsx, copy.ts), six lines of web/src/features/content/ContentPlanPage.tsx (the next step at the end of each step). The film itself (web/public/hero/) and docs/hero-film-sources.md were made outside this repository and are copied in as they are
Human changes: none yet

Sat 22:47 | Claude Code | generated
Branch lead/polish, the fixes of QA round 4 (qa4/FIXES.md lists each with its commit): shared/constants.ts (the name), web/src/lib/content-hooks.ts (polling stops after a 404; a slower pace for tracker rows), web/src/features/inbox/ (the list's Live mark and its row heights in short windows, the Independents note, error wording), web/src/features/brand/ (five tiles in a row at 1024, a third shortlist column from 1480, the wait panel's height, narrow-window collisions), web/src/features/content/ContentPlanPage.tsx, preview.ts and copy.ts (not-found state, the unavailable line, the fallback note; not ClipPlayer or the server), web/src/features/deal/ and web/src/ui/Paper.tsx, Dialog.tsx, PageShell.tsx (documents at 720 and 390), web/src/features/creator/ (390 px, the receipt's last line, the bar's picture), web/src/app/ (View demo, the creator door, the clip strip, chapter focus), docs/07 section 9, docs/19, docs/00 A7
Human changes: none yet

Sun 00:41 | Claude Code | generated
Branch lead/polish, polish round two (qa4/FIXES.md, "Round two", lists each with its commit): web/src/features/creator/CreatorPage.tsx (the offer row's answer time is never cut; a managed creator's page no longer asks for an independent's consent record), web/src/features/deal/copy.ts and papers.test.tsx with docs/02-product.md (the beneficiary note and the invoice line), web/src/app/ViewDemo.tsx and entry.css (the fixed button keeps clear ground and steps away over a control), server/posting/guards.ts, prompt.ts, fallback.ts and posting.test.ts with docs/15-content-addon.md (a reason never states an audience habit as a fact). data/cache/posting/: the 17 samples are the model's own answers, written by server/posting/warm.ts after the guards and read before they were kept; none was edited by hand
Human changes: none yet
