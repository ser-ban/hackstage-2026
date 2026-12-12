# 16. Copy rules

Applies to every string a person reads: UI copy, brief templates and sample briefs, seed texts,
the requirements and examples inside model prompts, the demo script, the write-up.

**The gate.** Before you commit copy, run it through the `no-ai-slop` skill if your tool has it
(in Claude Code: `/no-ai-slop`). The lead's decision is that all copy in this repository passes
it. If the skill is not installed in your session, apply the checklist below and write
"no-ai-slop not installed; checklist applied" in your report. The checklist is an interim
stand-in written by the lead's side, not the skill itself.

Checklist:

1. Say the thing in plain words a brand manager or a label manager would use. One idea per sentence.
2. No hype: not "seamless", "effortless", "powerful", "unlock", "elevate", "supercharge",
   "revolutionary", "game-changing", "cutting-edge", "next-level", "magic".
3. No filler openers or closers: not "In today's world", "Let's dive in", "It's worth noting",
   "At the end of the day", "Ready to get started?".
4. No rhetorical triples for rhythm, no "not just X, but Y", no questions answered by the next
   sentence.
5. No exclamation marks, no emoji, no dashes used for drama. Use a full stop or a comma.
6. Concrete over abstract: a number, a name, a date, a place. "3 concepts" beats "tailored ideas".
7. Buttons start with a verb and say what happens: "Send offer", not "Let's go".
8. Sentence case. No title case except names.
9. Romanian is written as a Romanian would write it, with diacritics, not as translated English.
10. Nothing claims more than the product does: no "trending", "guaranteed", "best", "official".
    The banned-word list for money and paperwork is decision B7.
11. If a sentence can be cut without losing information, cut it.

The same rules go into the model prompts as requirements for what the model writes (reasons,
concepts), and the guards drop output that contains a word from item 2 or item 10.
