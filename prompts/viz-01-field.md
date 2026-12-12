# VIZ: the Field (the match visual)

**Session:** lead, VIZ (the former L1 session). **Branch:** `lead/viz`. **Window:** about 11:00 to the 22:00 gate. The pipeline session always has priority over this one.

## Goal

Replace the level 0 DOM version of `MatchField` with the signature visual, one shippable level at
a time: a field of dots where every dot is a profile in the data, a thinking core, the real
candidates lighting up while the model compares them, the winners locking and flying into the
cards. Every level implements the full component contract, so whatever is merged last is what
ships.

## Read first

`docs/08-match-field.md` end to end (contract, phases, captions, budget, levels, the do-not list),
`docs/07-design.md` (tokens, easing, legibility). Then the published README and type declarations
of the third-party `thinking-orbs` package inside `node_modules`: the spec says which parts of its
API were confirmed from its published documentation and which you must confirm by reading the
installed package.

## Originality rule (event rule Art. 5.2)

Write this component from that package's published API and from the spec only. Do not open,
search or reproduce any other project's orb, sphere or canvas code, and write no wrapper modelled
on one. If the installed package does not offer what the spec lists as unconfirmed, draw the core
with your own Canvas 2D geometry and say so in your report. Level 0 uses no package at all.

## You may write

`web/src/viz/` and the lab page at `/lab/matchfield`. Nothing else. The component's props are
frozen (the table in `08-match-field.md` section 3, including the optional `coverage`): BRAND
already codes against them. If a prop seems wrong, tell the human; do not change it.

## Levels and gates

| Level | Content | Target | Gate to merge into `main` |
|---|---|---|---|
| 1 | Canvas field with niche clusters, candidates ignite, attention travels, focus callback feeds the ticker | 14:00 | 20 matches in a row on the lab page, frame time inside budget on the lead's laptop, `onResolved` never missed |
| 2 | Thinking core, links, winner lock, fly-out hand-off through `onResolved` origins | 17:30 | Same, on the demo laptop |
| 3 | Depth and parallax, tuned timing | 22:00 | Same, on the demo laptop with an external display attached |

Build the lab page first: fixture field and candidates, buttons to step through each status, a
frame-time readout, a quality selector, a soak button. You will use it all day.

Which canvas level `mode: 'canvas'` renders is the constant `STAGE_LEVEL` in `web/src/viz/`; you
raise it by a commit only after that level passes its gate. `/ops` switches `mode` (`canvas` /
`dom`), never the level.

At 22:00 work on higher levels stops, whatever the state. After 00:00 fixes only.

## Rules

- It never throws: any internal error switches to level 0 for the rest of the session.
- It fetches nothing and keeps no global state. Data arrives through props.
- Black, neutrals and violet only. Never gold. You render the count line, the funnel line and the
  phase captions, with exactly the strings of `08-match-field.md` section 2.2.
- Honest by construction: every lit dot is a candidate the server returned; no invented counts.
- Timer-driven hand-off: `onResolved` fires exactly once per result, also in a hidden tab.

## Report (at each gate)

Level reached; soak result and frame-time numbers; what the human should look at on the lab page;
what you would cut first if the budget fails.
