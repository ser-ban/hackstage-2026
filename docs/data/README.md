# Test and seed content (DATA-QA)

Tables written by DATA-QA during the event, after Sat 10:00:

| File | Content |
|---|---|
| `briefs.md` | The 12 rehearsed briefs (`s01` to `s12`: id, chip label, language, exact text, thin-coverage flag, what a good answer looks like) and the 20 freestyle test briefs |
| `seed-offers.md` | Only the seed offer rows DATA-QA would reword (offer id, field, new text). The seed table itself is in `docs/06-data.md` section 5 |
| `name-check.md` | Which fictional names and handles were searched, and what collided |
| `qa-log.md` | One block per QA round: time, build, what failed, issue links |

The lead's agent converts the briefs to `data/seed/briefs.json`. See `prompts/data-qa-alejandro.md`.
