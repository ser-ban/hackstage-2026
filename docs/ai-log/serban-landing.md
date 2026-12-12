# AI log: the landing sections under the doors (lead agent, for Serban)

Sat 20:40 | Claude Code | generated
web/src/app/landing/ (new folder): LandingSections.tsx, WhatItIs.tsx, Bridge.tsx, bridge-layout.ts, Sides.tsx, AuthoritySection.tsx, pictures.tsx, Reveal.tsx, use-reveal.ts, data.ts, logic.ts, logic.test.ts, copy.ts, landing.css; two lines in web/src/app/RoleEntry.tsx (the import and the element after the doors). First part on the page: what it is (the DNA line and the bridge diagram), what each side gets (three panels, the lists of docs/18-dna.md word for word), Authority (two example profiles chosen from the data by a rule in logic.ts). The demo film, how it works, the clip strip and the closing are written in the same folder and not on the page yet. Looked at in Chromium at 1440 x 900, 1152 x 720, 1024 x 576 and 390 wide
Human changes: none yet

Sat 20:50 | Claude Code | generated
web/src/app/landing/DemoFilm.tsx on the page (LandingSections.tsx): "See it work", a 16:9 player with the clip player's control language (play and pause, sound, clock, full screen, a position line with chapter notches) and a chapter list; it reads /hero/demo.json and shows a "Recording in progress" still with the working chapter titles while that file is absent. Driven in Chromium with a generated test film (not committed): chapter click, pause, keys on the position line, sound, a click on the line, at 1440, 1024 and 390 wide
Human changes: none yet
