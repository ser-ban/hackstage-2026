# AI log

Event rule (Art. 5.2): the submission must name the AI tools used and say which parts were
AI-generated or AI-assisted. Each person keeps one file here, `docs/ai-log/<first-name>.md`, and
appends to it after every working session. PITCH collates them into the write-up on Sunday morning.

One entry is three lines:

```
Sat 14:10 | Claude Code (model as shown by the tool) | generated
web/src/features/brand/Shortlist.tsx, ShortlistCard.tsx: built from docs/02-product.md section A2
Human changes: reordered the card, rewrote two labels
```

Use `generated` when the tool wrote it and you reviewed it, `assisted` when you wrote it with
suggestions. Also log non-code output: copy, the example roster, seed data, the pitch text.

Already to be declared (prepared before the build): the documents and prompts in this repository
up to the tag `pre-event-docs`, and the fictional example roster, were written with Claude
(Anthropic) in Claude Code sessions directed by the lead, before Sat 12 Dec 2026 10:00. Whether
the organiser accepts prepared specifications, prompts and an example roster is asked at check-in
(`OPEN-ITEMS.md` item 1).
