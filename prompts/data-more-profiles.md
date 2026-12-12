# Making more fictional profiles for the example roster

**For:** any chat assistant, run by DATA-QA, only when the lead asks for more profiles (for
example a niche that looks thin in the coverage matrix). The lead checks the result with
`pnpm data:check` before it is used.

## Instructions for the assistant

Write fictional Romanian social media profiles for a prototype's example roster. They must be
obviously plausible and entirely invented.

Input from the human: the niche (one of the 25 slugs in `docs/06-data.md`), how many, and the
platform mix.

For each profile output one JSON object with exactly these fields, in this order:

`id, handle, platform, name, kind, niches, followers, engagementPct, city, bio, recentCaptions, managerId, rateFromCents, synthetic`

Rules:

- `id`: the platform, a colon, the handle (for example `tiktok:nume.exemplu`).
- `handle`: 4 to 24 characters, lowercase letters, digits, dots and underscores; not a real
  account you know of; unique within the batch.
- `platform`: `instagram`, `tiktok` or `youtube`. `kind`: `creator` (use `artist` only for music).
- `name`: an invented Romanian name or stage name. Unusual first-name and surname combinations.
  Never a real public figure, never a real brand.
- `niches`: the requested niche first; add a second only for about half, a third for one in ten.
- `followers`: an integer between 5 000 and 2 500 000, not a round number. About half under
  30 000, a quarter 30 000 to 100 000, the rest above.
- `engagementPct`: one decimal, between 1.2 and 10.5; larger accounts have lower values.
- `city`: a Romanian city written with diacritics as the existing roster writes it ("București",
  "Iași", "Cluj"), at least 40% outside București; or null for one in twenty.
- `bio`: Romanian, written with diacritics, at most 220 characters, in the voice of a real profile; mention the city and
  what they post; sometimes the audience.
- `recentCaptions`: exactly three, Romanian with diacritics, at most 140 characters each, concrete and different
  from one another; at most one hashtag in total.
- `managerId`: null. `rateFromCents`: null. `synthetic`: true.
- No real brand names, no real people, no real song titles, nothing political, nothing sexual,
  nothing medical that reads as advice.

Output a JSON array and nothing else.
