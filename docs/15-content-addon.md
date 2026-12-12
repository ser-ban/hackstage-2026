# 15. Content plan (the add-on for the jackpot challenge)

The jackpot challenge asks for "UGC-style videos for artists and their songs, made automatically
for TikTok and Instagram". This add-on extends the deal we already demo by one step: when an offer
is accepted, the product proposes how the creator can deliver it, the manager approves one concept,
and (second layer, only if it works on the day) a short preview clip is generated for it.

Decided by the lead on 12 Dec during the build. `00-decisions.md` still wins on everything it
covers; this file adds, it does not change the brief-to-booking flow or its numbers.

## 1. Scope, in two layers

| Layer | What | Status |
|---|---|---|
| 1. Content plan | Three concept cards per accepted offer, written by one model call (with a template fallback), shown to both sides; the manager approves one | MUST for this add-on |
| 2. Preview clip | One vertical clip (9:16, about 6 to 10 s) for the approved concept: an async job against a video provider, or a saved clip for the stage example. **Opt-in per deal**: the default is strategy only, because some labels do not use AI-generated media | Only after the provider test passes (section 7). First on the cut list |
| 3. Song studio | A separate screen for labels, `/studio`: a Global Records artist and one of their songs in, three UGC concepts for creators out. Strategy only by default. No deal, no price (section 10) | MUST for the pitch (lead's decision: option C) |

Not built: editing a concept, comments, scheduling or posting, performance tracking, a library
of templates, pricing of the add-on on screen, anything that claims a trend.

## 2. Rules that keep it honest

1. **No trend claims.** The example roster has no trend data. Concepts are grounded in the brief
   and in that profile's own niche and captions. The words "trending", "viral" and "top
   performing" never appear on screen. Live trend data from an index is a spoken roadmap line.
2. **No real person, brand, song or sound.** The prompt forbids them and a guard drops any concept
   that names something outside the brief and the profile. `sound` is a direction ("upbeat trap
   instrumental, 140 bpm feel"), never a title.
3. **Likeness.** The restriction is on what we *generate*, not on what a creator films. A concept
   may put the creator on camera (it is their own content: a dance, a transition, getting ready,
   talking to the phone). A generated preview is faceless for concepts whose format is faceless
   (`pov`, `product_in_hand`, `before_after`, `text_overlay`), which the server marks
   `previewable: true`. A concept that puts the creator on camera has a generated preview, a
   talking clip, only for a creator with a face reference: a generated portrait of a fictional
   profile, or a photo the person gave with consent (section 12). A fictional profile of the
   example roster that has no portrait yet is given one when the preview is first asked for
   (section 19); a real account never is. The lead chose option C for the pitch: a real Global Records
   artist appears only on the Song studio screen (section 10), which has no deal, no offer and no
   price, and carries a fixed notice that the artist has not taken part. No concept there shows,
   quotes or imitates the artist; Art. 9 allows the artist's name and official material inside
   the event only.
3b. **Voice.** UGC is a person talking about the product, so every concept carries the lines
   the creator says (`voiceover`), written for them to record in their own voice. We never
   generate the voice of a real person. A generated preview may carry an AI voice-over reading
   those lines only as a clearly labelled placeholder ("AI voice placeholder. The creator records
   the real one."), only for fictional profiles, under the same opt-in switch as the clip, and
   only if the lead has listened to a Romanian sample and approved it. The Song studio generates
   no voice at all: its saved clip carries a sound bed, and the song itself when it is supplied
   (section 13).
3a. **Generation is opt-in.** A plan is strategy only until the manager (on a deal) or the label
   (in the studio) switches the preview on. With the switch off, no generation control is
   rendered and the preview endpoint refuses.
4. **Every generated sentence carries the AI mark; every generated clip carries the label**
   "AI-generated preview. Fictional example. Not published." burned next to the player, not only
   in a tooltip.
5. **No money on the content screen.** No price, fee or budget. The deal's amounts stay on the
   tracker, the inbox and the booking summary. The add-on's price is said in the pitch, not shown.
6. **Thin on purpose.** One prompt, one endpoint, one screen section, one call to a third-party
   generator. Nothing from any index, no fine-tuning, no asset pipeline.

## 3. Contract additions (`shared/contracts.ts`, lead-owned)

```json
{
  "offerId": "off_demo_tavo",
  "source": "ai",
  "lang": "ro",
  "concepts": [
    { "id": "k1", "format": "pov", "title": "Înainte de scenă",
      "hook": "POV: mai sunt 10 minute până urci pe scenă.",
      "beats": ["Culise, lumină slabă, mâna ia doza din frigider", "Deschide doza, sunetul în prim-plan", "Text pe ecran: fără zahăr, cu tot cu energie", "Tăietură pe luminile scenei"],
      "onScreenText": ["10 minute până la show", "fără zahăr"],
      "caption": "Ritualul dinainte de scenă. #ad",
      "sound": "instrumental trap, ritm rar, bas apăsat",
      "whyItFits": "Publicul lui vine pentru culise și concerte; produsul apare ca parte din ritual." }
  ],
  "approvedConceptId": null,
  "approvedAt": null,
  "preview": { "status": "none", "kind": null, "url": null, "posterUrl": null, "saved": false },
  "createdAt": "2026-12-12T12:00:00.000Z"
}
```

| Field | Type | Notes |
|---|---|---|
| `ContentPlan.source` | `"ai"` \| `"fallback"` | fallback = templates by format, no AI mark |
| `ContentPlan.lang` | `"ro"` \| `"en"` | the brief's language |
| `concepts` | exactly 3 `Concept` | three different `format` values |
| `Concept.id` | `"k1"` \| `"k2"` \| `"k3"` | |
| `Concept.format` | `"pov"` \| `"product_in_hand"` \| `"day_in_life"` \| `"before_after"` \| `"text_overlay"` \| `"dance"` \| `"transition"` \| `"get_ready"` \| `"talk_to_camera"` | the last four and `day_in_life` put the creator on camera |
| `Concept.previewable` | boolean | set by code: true only for `pov`, `product_in_hand`, `before_after`, `text_overlay` |
| `title` | string, at most 60 chars | |
| `hook` | string, at most 120 | the first two seconds |
| `beats` | 3 to 5 strings, at most 110 each | shots in order |
| `onScreenText` | 1 to 3 strings, at most 40 each | what the creator overlays on the clip (section 16): a hook, a "pov:" line, the title of a list; never a label of the scene |
| `voiceover` | 1 to 3 strings, at most 110 chars each | what the creator says, in their own voice and words (section 16): 2 or 3 lines, at most 12 words each and 30 together, the brand said once, no claim the brief does not make. For a song concept: why this song for them, never a lyric |
| `caption` | string, at most 150 | the creator's own words (section 16), then the tag of the brand or the song, then "#ad" last: "... #ZMEUEnergy #ad" |
| `sound` | string, at most 80 | a direction, never a title or an artist |
| `whyItFits` | string, at most 180 | must rest on the brief or the profile's niche or captions |
| `approvedConceptId` | concept id or null | set once, by the manager |
| `mediaPolicy` | `"strategy_only"` \| `"preview_allowed"` | default `strategy_only`; changed only by the manager with the action `set_media_policy` |
| `preview.status` | `"none"` \| `"queued"` \| `"rendering"` \| `"ready"` \| `"failed"` | layer 2 |
| `preview.kind` | `"video"` \| null | |
| `preview.saved` | boolean | true when the clip is a saved run from `data/media/` |
| `preview.clipKind` | `"faceless"` \| `"talking"` \| null | section 12. The existing `preview.kind` stays `"video"`, so the new field has its own name |
| `preview.face` | `"fictional"` \| `"consented"` \| null | what the person in a talking clip was made from |
| `faceReference` | `{ url, kind }` or null | the creator's face reference, when there is one |
| `preview.released` | boolean, optional | section 15. True once the manager has shared the finished preview with the brand. Absent reads as false. Until then the brand's plan has `status` and `kind` of the preview and nothing else of it, and `faceReference` is null |
| `likenessConsent` | `"none"` \| `"preview"` \| `"licensed"` | section 15. The creator's consent level that holds today, worked out on every read. Absent on an older server |

Endpoints:

| Endpoint | Request | Response | Behaviour |
|---|---|---|---|
| `GET /api/offers/:id/content-plan?viewer=brand` | | `ContentPlan` | `viewer` is `brand` (the default) or `manager`: the two sides are given different plans while a preview has not been shared (section 15). 409 `not_accepted` unless the offer is `accepted`. Creates the plan on first call (model call 3, timeout 8 000 ms, then the template fallback) and stores it with the offer in memory; later calls return the stored plan. Never 5xx. Cached for the seeded and rehearsed offers like the brief results |
| `POST /api/offers/:id/content-plan/actions` | `{ actor: "manager", type: "approve", conceptId }`, `{ actor: "manager", type: "set_media_policy", mediaPolicy }` or `{ actor: "manager", type: "release_preview" }` | `ContentPlan` | approve sets `approvedConceptId` once; a second approve answers 409 `invalid_transition`; `release_preview` shares a finished preview with the brand (section 15); `actor: "brand"` answers 409 `not_your_turn` for all three |
| `POST /api/offers/:id/content-plan/preview` | `{ actor: "manager" }` | `ContentPlan` | layer 2. Only the manager starts a preview (it is their creator's likeness): `actor: "brand"` answers 409 `not_your_turn`, and the brand view shows the state and the player, never the button. Needs an approved concept. With a saved clip for this plan: `ready` at once, `saved: true`. With a provider configured: `queued`, then the job updates the plan. With neither: 409 `preview_unavailable` (and the web renders no button) |

Reset (`/api/admin/reset`) clears plans with the offers. Hooks (in `web/src/lib`):
`useContentPlan(offerId, { viewer })` (polls every 2 000 ms while the page is open; `viewer` is
`brand` by default) and `useContentPlanAction()`.

## 4. Model call 3 (requirements; the prompt text is written by the agent that builds it)

Input: the brief text, title and language; the brand name; the deliverable type and quantity; the
profile's name, kind, niches, city, bio and three captions. Output: the schema above, strict.
Rules for the prompt: three concepts with three different formats, at least one of them faceless (so a preview is possible) and at least one with the creator on camera; formats native to TikTok and Reels that this creator would plausibly film; nothing
that needs a location or prop the brief does not imply; no real brand other than the offer's
brand, no real person, no song or sound title; the language of the brief; `whyItFits` quotes or
paraphrases something from the input. Guards after the call, in code: schema and lengths; exactly
three distinct formats; the banned words of rule 1; any concept that fails is replaced by the
template for a format not yet used, and if two fail the whole plan is the fallback
(`source: "fallback"`). Uses the provider-neutral function of `05-ai-pipeline.md`; with no key
the fallback answers.

## 5. Screen: Content plan. `/deal/:offerId/content`. Owner: CONTENT

One page for both sides; `?as=manager` or `?as=brand` sets the viewer (default `brand`).
Entry points: a link "Content plan" on an accepted offer in the brand tracker, in the inbox
detail and on the booking summary line, rendered through the shared component
`ContentEntry({ offerId, viewer })` from `@/app`, which renders nothing unless the offer is
accepted.

| Element | Level | Copy and behaviour |
|---|---|---|
| Header | MUST | "Content plan for {creator name} x {brand}". Under it: `deliverableLabel`, quantity, due date. The brief in a `Quote` (collapsed to two lines) |
| Add-on note | MUST | "Content add-on. Concepts written by AI from the brief and this profile. Nothing is published." |
| Three concept cards | MUST | Title; format as a `Chip`; "Hook" line; "What you say" with the `voiceover` lines in a `Quote`; numbered beats; "On screen" chips; caption; "Sound" line; "Why it fits" with `AiMark` when `source` is `ai` |
| Loading | MUST | Three `Skeleton` cards with the caption "Writing three concepts for this deal." |
| Fallback banner | MUST | `Banner`: "Showing standard concepts from the plain templates." when `source` is `fallback` |
| Approve (manager view only) | MUST | Button "Approve this concept" on each card until one is approved; then the approved card gets the violet ring and "Approved by {manager name or creator name}", the other two dim |
| Brand view after approval | MUST | The same ring and line, arriving without a reload (poll) |
| Media switch (manager view only) | MUST | A switch, off by default: "Allow an AI-generated preview for this deal". Under it, while it is off: "Off by default. Some labels do not use AI-generated media; the strategy works without it." The brand view shows the line "Strategy only. The manager has not allowed generated media." or "The manager allows a generated preview." |
| Preview (layer 2) | SHOULD | Only when `mediaPolicy` is `preview_allowed`. On the approved card, manager view only: button "Generate preview" (only when available); then "Rendering preview." with a `Skeleton` in a 9:16 frame; then the player with the fixed label of rule 4. A saved clip also shows "Saved run." |
| Talking preview | SHOULD | Section 12. On an approved concept that puts the creator on camera, when the creator has a face reference: the same button and states; the player shows the talking clip, "Sound on" plays its own voice; under the fixed label "Fictional person. Generated face." or "Face and voice from samples given with consent."; the "Inputs" row adds the face reference thumbnail with the same wording |
| Stage layout | MUST | While a preview renders or plays it is the main thing on the page: the approved concept moves to the top in two columns, the player on the left at 300 x 534 and the concept's header, labels and text on the right; fully visible without scrolling at 1280 x 720. The deal's details and the other two concepts follow under it |
| One primary action | MUST | One ink button per state: "Approve this concept" on the card under the pointer or the focus, then the switch, then "Generate preview". Every other button is ghost |
| Top bar | MUST | The viewer's identity as on their own side: the brand and its contact, or the manager and its contact as the inbox shows them |
| Not accepted yet | MUST | `EmptyState`: "The content plan opens when the offer is accepted." |

Done when:
- For the seeded `off_demo_tavo` and `off_demo_ada` three concepts with three formats render in Romanian, each sentence marked AI (or the fallback banner shows with no AI mark).
- With the model off, the page still renders three template concepts within 1 s.
- Approving on the manager view shows on the brand view within about 2 s; a second approve is not offered.
- No euro amount, no real name other than the fictional ones in the deal, and none of the banned words appear.
- With no provider and no saved clip there is no preview button at all.

## 6. Ownership and files

Role CONTENT (a session of the lead, branch `lead/content`). It writes
`web/src/features/content/`, `web/src/app/ContentEntry.tsx`, `server/content/`,
`server/routes/content.ts` (plus its registration), `data/media/`, the contract and hook
additions above, and this file. BRAND and INBOX add one line each when the lead board asks:
render `<ContentEntry offerId={offer.id} viewer="brand" />` (tracker row) and
`viewer="manager"` (inbox detail, accepted state).

## 7. Layer 2 gate: the provider test

Run by DATA-QA with the lead, 30 minutes, before any code for layer 2:

1. With a real key, request one 9:16 clip of 6 to 10 s from a text description of concept beats
   (faceless: hands, product, text). Measure time to result, cost, and whether the API is open to
   us today. Write the three numbers in `docs/data/provider-test.md`.
2. Pass = a usable clip in under 3 minutes, through an API (not only a web app), twice in a row.
3. If it passes: the lead wires one job runner (submit, poll, store the URL), behind the same
   kill switch as the other model calls.
4. If it fails or only a web app exists: generate the clip for the stage example by hand in the
   provider's app during the event, commit it under `data/media/` with a manifest row, and ship
   it as a saved run. The write-up names the tool either way.

**Result of the test (12 Dec, 11:14 to 11:20) and the decision.** It passed. The chain that is
built: one vertical still from the OpenAI image API (1152 x 2048, medium quality), then
image-to-video on fal's queue REST API (`queue.fal.run`) with the still as the first frame, 9:16,
720p, 5 s, no sound. A text-to-video model was slower (215 s) and drew fake markings, so it is not
used.

| Measured | Value |
|---|---|
| Provider test, submit to downloaded clip | 97 s and 116 s |
| Jobs through our endpoint, start to `ready` (11:28 to 11:37) | 178 s, 127 s, 128 s |
| Of which scene description and still, before submitting | 55 s once, then 13.5 s and 14 s |
| Second round, with the product photo as reference (11:50 to 12:00), start to `ready` | 107 s, 137 s, 125 s, 115 s; two more jobs hit the 180 s cap and were marked `failed` |
| Scene description and still from the reference photo, before submitting | 12 s to 14 s |
| Spoken lines, three short lines | 5.6 s of audio; 5.3 s after the 6% speed-up of a saved clip |
| Cost of one clip | about 0.51 US dollars (0.50 for 5 s at 720p, 0.011 for the still) |
| Raw clip size | 6 MB to 25 MB; a saved clip is re-encoded to under 5 MB |

Two of nine real jobs did not finish inside the cap, so a live job can fail on a slow moment at
the provider; the page then offers one retry.

Variables, all four needed for a live job: `OPENAI_API_KEY`, `AI_IMAGE_MODEL`, `FAL_KEY`,
`FAL_VIDEO_ENDPOINT`. With any of them missing a live preview is unavailable and only saved clips
play. The scene description uses the text model of the content plan (`AI_CONTENT_MODEL`, else
`AI_RERANK_MODEL`). No key and no model id is in the repository.

**Review rule for a saved clip (12 Dec, after two clips were rejected).** A clip is kept only if
all four hold. The reviewer extracts six frames across the clip, not three, and compares them:

- (a) the place fits the creator and the concept (a musician in a rehearsal room, backstage or a
  studio, never a living room);
- (b) the product matches the brand's reference photo: shape, colour, lettering, ring;
- (c) hands, ground and objects keep their shape from frame to frame;
- (d) no face, no readable wrong text, no other brand.

Up to three attempts per clip. If none passes, no saved clip is shipped for that concept.

Applied on 12 Dec, six frames each:

| Clip | Kept | Rejected before it |
|---|---|---|
| `off_demo_tavo` k1 (rehearsal room, the can, the set list) | attempt 3 | 1: the violet ring disappears after the second frame and the room behind the stand changes. 2: no clip inside the cap |
| `off_demo_ada` k1 (packing the backpack) | attempt 2 | 1: no clip inside the cap |
| `studio_en_morenito` k3 (steps on a city pavement, evening sun) | attempt 1 | |

Known limits of the kept clips: in the TAVO clip the can is turned once and its back shows small
print that cannot be read; in the Ada clip a phone appears on the folded clothes near the end.

On stage the preview is always the saved run for the rehearsed example; a live job is offered to
a juror only after the lead has seen it succeed three times on the demo URL.

## 8. What the pitch may say

"When the deal is accepted, the same brief becomes three ready concepts for that creator, and the
manager approves one. Nothing is posted without the manager." If layer 2 is live: "and here is a
generated preview: faceless, labelled, a fictional example." Never: that concepts come from trend
data, that a real artist took part, or that the clip is final content.

## 9. Decisions recorded while building layer 1 (12 Dec)

1. **The JSON example in section 3 is shortened.** It shows one concept; the schema requires
   exactly three with three different formats and the ids `k1`, `k2`, `k3`. The contract test
   parses the example concept as written and the plan once it holds three.
2. **The brand never approves.** `actor: "brand"` answers 409 `not_your_turn` before and after
   the manager has approved; a second approve by the manager answers 409 `invalid_transition`.
   Every 409 of the actions endpoint carries the current plan in `details.plan`. An unknown offer
   answers 404 `not_found` on all three endpoints.
3. **The quoted brief leaves out the sentences that name money.** Briefs usually end with the
   budget ("12.000 EUR."), and rule 5 allows no amount on this screen. Code:
   `web/src/features/content/brief.ts`. If nothing is left, the brief title is quoted.
4. **Reset.** The plans live in the content routes' own store; the content routes watch for a
   successful `POST /api/admin/reset` and clear them, so the admin route and the offers store are
   unchanged.
5. **Model call 3** is `generateConcepts(input, { ai, saved })` in `server/content/generate.ts`:
   a saved run, else one call through the shared `callModel` (8 000 ms, no retry), then the
   guards, else the templates. Details in item 13.
6. **Templates.** Five formats in Romanian and English in `server/content/templates.ts`; the three
   of a plan are chosen from a hash of the offer id (the same offer always gets the same three).
   Captions are quoted in `whyItFits` as the profile wrote them. A brand name, creator name or
   caption that carries a banned word is not inserted.
7. **Screen.** The approve button sits under the card title so it is visible without scrolling at
   1280 x 720. A quiet link leads back ("Open the campaign" for the brand, "Open the offer"
   for the manager). `useContentPlan(offerId, { enabled })` takes an optional second argument so
   the page does not poll before the offer is accepted. `ContentEntry` reads the shared offers
   poll (`useOffers()`), so many entries on one screen cost one request.
8. **Layer 2 is not built.** `preview.status` stays `none` and the web renders no preview
   button. The preview endpoint answers, in this order: 409 `preview_not_allowed` while
   `mediaPolicy` is `strategy_only`; 409 `not_approved` with no approved concept; 409
   `preview_unavailable`.
9. **Media policy.** The manager may switch it on and off again; the brand answers 409
   `not_your_turn`. A plan stored without the field reads as `strategy_only`. `@/ui` has no
   switch, so the page uses `web/src/features/content/_local/Switch.tsx` (request to the lead:
   a `Switch` primitive).
10. **Brief templates.** Ten texts under the key `templates` of `data/seed/briefs.json`, served as
    `Meta.briefTemplates` (an older server reads as an empty list). Every template holds the
    placeholders for platform, audience and budget: `[platformă]`, `[vârstă]`, `[sumă]` in
    Romanian, `[platform]`, `[age range]`, `[amount]` in English.
11. **Banned words.** The concept guards drop the words of rule 1 and of `16-copy-rules.md` items
    2 and 10 (`server/content/banned.ts`). A profile caption that carries one is not quoted.
12. **Song studio.**
    - The preset is `STUDIO_PRESET` in `shared/contracts.ts` (the page shows it before any
      request); `server/content/studio.ts` re-exports it. The request cannot change the artist.
    - The second input type of `generateConcepts` is `SongInput` (`kind: "song"`); its templates
      are in `server/content/song-templates.ts`. No concept text names the artist or the label;
      `sound` says which part of the song, never its title.
    - The route lives in `server/routes/content.ts`, so `server/app.ts` is unchanged.
    - The page has a choice "Concept language" (RO or EN, default EN, since the preset mood line
      is English). The output choice shows only "Strategy only".
    - "Find creators for this song" opens `/brand?brief=<text>`: the song template of the chosen
      language with `[artist]` and the song placeholder filled in, the other brackets left for
      the brand. The composer reads it with `readBriefPrefill(useSearchParams()[0])` from `@/app`.
13. **Model call 3, wired.**
    - Tasks `content_plan` and `studio_plan` (added to `ModelTask`); the model id is
      `AI_CONTENT_MODEL`, else `AI_RERANK_MODEL`. Prompt, strict JSON schema and
      `CONTENT_PROMPT_VERSION` are in `server/content/prompt.ts`. The model returns no ids; code
      numbers the concepts `k1` to `k3`.
    - Before judging, code trims whitespace, cuts beats past five and on-screen texts past three,
      and sets the caption ending to a full stop and one "#ad". Nothing else is rewritten.
    - Guards (`server/content/guards.ts`), each failing one concept: the schema and its lengths; a
      repeated format; a banned word (rule 1, `16-copy-rules.md` items 2 and 10, the "Banned
      outright" list of the no-ai-slop skill); an exclamation mark, question mark, emoji, em or en
      dash, or a "not just X" contrast; an amount of money; a hashtag other than "#ad"; a `sound`
      shaped like a title or an artist (quotation marks, "by" or "de la" before a name, two
      capitalised words in a row); a capitalised word in mid-sentence that is not in the input
      (Romanian endings of input names are accepted); in the studio, the artist or the label
      anywhere, and the song title in `sound`. One failure: that slot gets the template of an
      unused format and the plan stays `ai`. Two, or not three concepts: the template plan.
    - The name guard cannot see a name that opens a sentence or follows a colon.
    - Failure of the call (timeout, provider error, kill switch, open breaker, no key): the
      template plan. The call reports to the shared breaker and counts toward the call ceiling.
    - Saved runs: `data/cache/content/<key>.json`, one per stage example (`off_demo_tavo`,
      `off_demo_ada`, `studio_en_morenito`, `studio_ro_morenito`), written by
      `tsx server/content/warm.ts` and read at boot. A saved run answers in every mode, keeps
      `source: "ai"`, and is ignored when the prompt version or the input it was made from has
      changed. The folder is a subfolder so the brief cache does not read it. Re-run the script
      after any change to `prompt.ts`, the seed offers or those two roster rows.

## 10. Song studio (option C, for the pitch). `/studio`. Owner: CONTENT

The jackpot challenge is about artists and their songs, so this screen takes the label's side:
a song goes in, a UGC strategy for creators comes out. It reuses the concept generator of
section 4 with a different input.

- **Artist and song:** one preset, a constant in `server/content/`: artist "INNA", label "Global
  Records", song "Morenito", mood "Latin pop, summer". INNA is listed among Global Records'
  artists and "Morenito" as a 2026 single in press read on 12 Dec; the lead confirms both on the
  official channels before the pitch. The song title and the mood line are editable fields, so
  another song of the same artist can be typed. The artist is not editable.
- **Fixed notice, always visible:** "Demo with a Global Records artist, within the event's rules.
  INNA has not taken part. Nothing is published."
- **No deal, no offer, no price, no fictional brand** on this screen. No roster profile is shown
  as booked. A link "Find creators for this song" opens `/brand` with the song-release brief
  template filled in (the roster there is fictional and priced as always; the artist's name is
  only text in the brief).
- **Output choice:** two options, "Strategy only" (default) and "Strategy and an AI-generated
  preview". The second is rendered only when a preview is available (layer 2); otherwise only
  the first exists and no dead control is shown.
- **Result:** three concept cards as in section 5: things a creator films with the song (the
  creator may be on camera; no concept shows, quotes or imitates the artist). For a song the
  three must be native song formats: one movement format (`dance` or `transition`), one
  `get_ready` or `day_in_life`, one faceless (`pov` or `text_overlay`). Each names the moment of
  the song it is cut to in plain words ("the first beat of the chorus"), never a lyric.
  `whyItFits` rests on the mood line. AI mark and fallback
  banner as in section 5.
- Endpoint: `POST /api/studio/plan` with `{ song, mood, lang }` (song 1 to 80 chars, mood 1 to
  120) answers `{ artist, label, song, mood, source, lang, concepts }`. Model call with the
  template fallback; cached for the preset; never 5xx.
- Entry: a third link on the role entry page, "For labels: song studio".

Done when: `/studio` renders the preset, the notice is visible without scrolling at 1280 x 720,
"Write the strategy" returns three concepts within the same budget as a content plan, the page
shows no euro amount, and with the model off three template concepts still render.
14. **On-camera formats and `previewable` (correction of 12 Dec, 11:10).**
    - `ConceptSchema` works `previewable` out from the format on every parse; a value sent by a
      model or a client is overwritten.
    - Format mix, enforced by the guards like any other failure (one slot replaced, two give the
      template plan). A deal: at least one faceless format and one with the creator on camera;
      when all three are of one kind, the third is replaced. A song: one of `dance` or
      `transition`, one of `get_ready` or `day_in_life`, one of `pov` or `text_overlay`; any
      other format, or a second one of a kind, is replaced. A song concept must also say in its
      hook or beats where in the song a shot lands (chorus, verse, beat).
    - Templates: a deal has seven (the four faceless ones, `day_in_life`, `get_ready`,
      `talk_to_camera`), a song has five (`transition`, `get_ready`, `day_in_life`, `pov`,
      `text_overlay`). Every fallback plan mixes the kinds as above. There is no template for
      `dance`; a replaced movement slot gets `transition`.
    - Preview: the endpoint answers 409 `not_previewable` when the approved concept puts the
      creator on camera (after `preview_not_allowed` and `not_approved`). On the page the future
      control is governed by `previewOffered()` in `web/src/features/content/preview.ts`.
    - Name guard: a word after a colon is now judged, and a word that opens a sentence is judged
      when it is all capitals or has a capital inside ("ZARA", "CapCut"). An ordinary capitalised
      name that opens a sentence is still not seen.
    - Prompt voice: deal hooks and beats are in the third person and name the profile; studio
      hooks and beats are directions in the second person. `CONTENT_PROMPT_VERSION` is
      `2026-12-12.c2`; the four saved runs were made with it.
15. **Voice (rule 3b).** `Concept.voiceover` holds one to three lines the creator says, at most
    110 characters each; the prompt asks for one or two. The guards treat them like every other
    text (lengths, banned words, names, no question or exclamation mark). The card shows them
    under "What you say". No voice is generated anywhere in the product.
16. **Layer 2, as built.**
    - `POST /api/offers/:id/content-plan/preview` answers, in this order: 409
      `preview_not_allowed`, 409 `not_approved`, 409 `not_previewable` (and, since section 15,
      409 `consent_required` for a talking clip of a creator whose level is `none`); then a saved clip
      (`ready`, `saved: true`), else a live job (`queued`), else 409 `preview_unavailable` (no
      provider, the kill switch, or the ceiling of 12 live jobs per process). A second request
      while a job runs, or after it is `ready`, returns the plan as it is.
    - The endpoint answers `queued` at once; the scene description, the still and the submission
      happen in the background. `rendering` is the provider's "in progress". The cap of 300 s
      (180 s until two of six jobs ran past it) counts from the submission (the still before it has 60 s of its own): one of three real jobs
      needed 55 s before it could submit, and a cap from the start would have failed it.
    - `preview.available` tells the page whether the control may exist right now. Switching the
      media policy off sets the preview back to `none`.
    - Scene description: one call to the text model under the task `preview` (so each job is in
      the stats) turns the beats into an English first frame and a five-second motion; code
      removes the brand, the profile, the artist and the song from both and adds the fixed rules
      (no face, no text, no logos, plain unmarked products). The video model has no negative
      prompt, so the rules are part of the prompt. `server/content/preview-scene.ts`.
    - Studio: the request takes `output` (`strategy_only` by default), the answer carries
      `planId`, `mediaPolicy`, `preview`, `previewConceptId` and `previewAvailableFor`.
      `GET /api/studio/preview` says whether the second output choice is offered,
      `POST /api/studio/plans/:planId/preview` with `{ conceptId }` starts or serves the preview,
      `GET /api/studio/plans/:planId` is polled while it renders. The newest 50 plans are kept;
      with `DATA_DIR` set they are written to `<DATA_DIR>/studio-plans.json` on every change and
      read back at boot, so a strategy written before a redeploy is still there with its
      finished clip. A plan whose clip file is gone, or whose job was running when the process
      stopped, comes back with `preview.status: "none"` and can be asked for again. The admin
      reset clears the file with the plans.
    - Clips are served from `GET /api/media/preview/:file` with range support. Live clips are
      written to `<DATA_DIR>/preview-media`, else to the OS temp folder.
    - Saved clips: `data/media/` with `manifest.json`. A clip answers only for the concept it was
      made from (a hash of format, hook and beats) and the prompt versions in the manifest.
      `tsx server/content/save-clip.ts <key> <conceptId> <clip.mp4> <still.jpg>` files one. Two
      are committed: `off_demo_tavo` k1 and `studio_en_morenito` k3. After any re-warm of the saved
      runs the clips must be made again, because the concepts change.
    - The page: the player is muted, loops and has no controls (as first built; it now has its own
      controls, see section 12, "Labels"); the concept's on-screen texts are
      HTML over it and never part of the clip; the fixed label is beside it. After a failure one
      "Try again" is offered.

## 11. Voice-over: what the listening tests showed (12 Dec, judged by the lead)

Kept so the tuning can be picked up later without repeating it. Fourteen samples of one Romanian
line were compared by ear.

**What ships**

- ElevenLabs, model `eleven_v3`, an instant clone of a consenting person's voice,
  `voice_settings` `{"stability": 0.0}`, style tag `casual, upbeat, talking to a phone camera`
  in square brackets before the text (it is not read aloud).
- Spoken lines of at most 12 words each, about 6 seconds in all. The line that tested best:
  "Zece minute până urc pe scenă! Zmeu Energy, fără zahăr. E cu mine la fiecare repetiție."
- Saved clips: the audio is sped up 6% after synthesis (`atempo=1.06`). 12% was a little too fast.

**What we learned**

| Finding | Detail |
|---|---|
| Provider | OpenAI `gpt-4o-mini-tts` in Romanian was judged much worse than any ElevenLabs sample |
| Capitals | A word in capitals is read letter by letter: "ZMEU" came out as "zemeu". Title case ("Zmeu") is pronounced correctly. Send capitals as title case; show the original on the card |
| English loanwords | On `eleven_v3` they are right as written ("challenge", "TikTok", "outfit", "bio", "Energy"). Phonetic respelling ("celăngi", "TicToc") made them worse and bent a neighbouring Romanian word ("filmat" to "firmat"). Do not respell |
| Script length | A shorter, more spoken script improved delivery more than any setting |
| Speed | `eleven_v3` ignores the `speed` setting (a request for 1.1 came back longer). Pace comes from the tag or from speeding the audio up afterwards. `eleven_multilingual_v2` honours `speed` and `style` and answers in about 0.5 s against about 2 s |
| Tags | "[excited]" sounded artificial and almost sarcastic. A descriptive casual tag was the most natural |
| v2 with style | Faster but judged "not it"; at mild style it sounded sad |
| Ceiling | The clone carries the tone of the recording it was made from. This one came from a calm explainer read, so every take leans monotone |
| Plan | Using an instant clone through the API needs the Starter plan or above; on pay-as-you-go the call is refused with `ivc_not_permitted` |

**Second round, with a face on screen (12 Dec, afternoon)**

Once the speaker's face was visible, the lead judged the shipped `eleven_v3` settings "nothing
like me": the most expressive setting, the style tag and the speed-up all trade likeness for
liveliness. Five more takes were compared:

| Take | Verdict |
|---|---|
| `eleven_multilingual_v2`, stability 0.5, similarity 0.9, style 0.0, speaker boost | best: very close to the real voice, brand name perfect. One word ("îmi") sounds slightly read |
| same model, stability 0.35, style 0.35, speed 1.05 | close to the voice; a faint "zemeu" returns |
| same model, stability 0.3, style 0.55, speed 1.08 | close to the voice |
| `eleven_v3`, stability 0.5 or 1.0, no tag | no likeness |

So there are two voice profiles. **Talking clips** (a face is on screen): `eleven_multilingual_v2`
with the first row's settings, no tag, no speed-up. **Voice-over on faceless clips**: the
`eleven_v3` recipe above, where liveliness matters more than identity. Raising `style` on v2
costs pronunciation of the brand name before it buys energy.

**Third round: the recipe for talking clips (12 Dec, the take the lead chose, "pause-4")**

The second round's settings sounded like him and a little flat once a face was moving. This is
what ships for talking clips:

- `eleven_multilingual_v2`, `language_code` of the brief's language, voice settings
  `{"stability":0.35,"similarity_boost":0.9,"style":0.0,"use_speaker_boost":true,"speed":1.08}`,
  no style tag, no speed-up afterwards.
- `previous_text`, which is never spoken and sets the energy of the take: "Salut, ce faceți?! Azi
  am ceva foarte tare pentru voi, nu vă vine să credeți!" for Romanian, and an equally short,
  plain greeting for English (`TALK_PREVIOUS_TEXT` in `voice.ts`).
- The text is shaped before the call (`talkSpokenText`): each sentence in its own paragraph, a
  blank line between them. The first sentence ends with a full stop, never "!"; later sentences
  keep their "!". Brand names in title case, loanwords as written, as before.
- A `seed` is sent and stored with the run. Takes differ a lot between seeds: with the chosen
  text seed 47 was lively and seed 11 was flat. `speak.ts --talk --seed <n>` makes a take and the
  manifest row of the clip records `voiceSeed`.
- Nothing automatic can judge energy or catch a slip; a person listens before a run is saved.
  What a tool can measure is the gap after the first line (`talk-clip.ts pauses`): 0.25 to
  0.45 s is one breath, and a take outside it is not rendered.

| Tried and rejected | Why |
|---|---|
| A forced `<break time="0.4s" />` after the first line (2 takes) | it gives a gap of 0.7 s and kills the energy |
| "!" at the end of the first line (3 takes) | the pitch rises at the end of the line and the hand-off to the next line sounds rushed |
| `style` above 0 | "zemeu" comes back |
| `eleven_v3` | the likeness is lost |

A calm voice makes the video model raise the eyebrows to find some expression, so the energy
has to come from the voice; the motion prompt only allows it.

**If we come back to it**

1. Record a livelier one-minute sample (talking to a phone, not reading) and clone that: the most
   likely single improvement.
2. Try a stock creator-style voice for profiles with no sample, labelled as a placeholder.
3. For live previews on the server, pace cannot be fixed afterwards without an audio tool there;
   either accept the slower read or add one.
4. A per-brand pronunciation entry is only needed for names in capitals or unusual spellings.
5. Likeness comes from a creator's public content, with their consent; nobody is asked to record
   a matching base video.
17. **Real scenarios (12 Dec, 11:45 onward).**
    - Product photo: `data/media/products/` with a manifest (brand, file, a description in
      English). The example brand's photo is generated once and committed; in the product the
      brand uploads it. A deal of a brand with a photo makes its still from it (the edit call of
      the image API with the photo as reference) and the page shows an "Inputs" row: the photo
      and "Product photo from {brand}." A brand with no photo gets a plain unlabelled product.
      The plan carries `productPhotoUrl`; the photo is served from `/api/media/product/:file`.
    - The creator's world: `server/content/world.ts` works out the place from the profile's kind,
      niches, bio and captions and from the concept's hook and beats, in code, so it can be
      tested. The scene request names the place, the final prompt opens with it, and sentences
      the model wrote about a home are cut unless the place is a home (packing a bag is). A song
      concept gets the place and light its mood line implies.
    - With a product in frame the motion prompt holds the phone still and asks for the lettering
      and the ring in every frame.
18. **Voice (12 Dec, after the lead's listening tests).**
    - Off unless `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` and `ELEVENLABS_MODEL` are all set.
      Optional: `ELEVENLABS_VOICE_SETTINGS` (a JSON object passed through as `voice_settings`),
      `ELEVENLABS_STYLE_TAG` (sent in square brackets before the text, not read aloud),
      `ELEVENLABS_VOICE_CLONED` (`true` when the voice id is a clone of the creator's sample).
    - The audio is the approved concept's `voiceover` lines, made once per preview while the clip
      renders and stored beside it as mp3. A failed voice costs the audio, never the clip. It
      follows the deal's media switch and is never made in the studio.
    - Labels: "Voice cloned from a sample given with consent." only when
      `ELEVENLABS_VOICE_CLONED` says so, and then the Inputs row adds "Voice sample, given with consent."
      (it does not say whose: the creators of the example roster are fictional) Otherwise "AI voice placeholder. The creator records
      the real one." The page never claims consent for a stock voice.
    - The page: the video stays muted and loops; "Sound on" starts the lines and the clip
      together after a click; nothing with sound plays on its own.
    - Pronunciation: `data/pronunciation.json`, applied only to the text sent to the voice model.
      One rule: a word of three or more capitals that is not a listed acronym is sent in title
      case ("ZMEU Energy" is sent as "Zmeu Energy"). Loanwords are sent as written.
    - Spoken lines: at most 12 words each and 30 together (guarded); the prompt asks for three
      beats: the moment, the brand with one fact from the brief, how the creator uses it. An
      exclamation mark is allowed in a spoken line and nowhere else.
    - A saved clip's mp3 is sped up by 6% with ffmpeg when it is filed (`save-clip.ts`); a live
      preview plays the voice file as returned (section 17 changes the clip, not the voice).
19. **After the clips were accepted (12 Dec, 12:05).**
    - The voice id in use is a clone of a consenting team member's voice, so the saved TAVO mp3
      is filed as `cloned`.
    - No two concepts of a plan share a spoken line (guarded like any other failure); the prompt
      asks for three differently worded brand lines. The saved runs were made again with prompt
      `2026-12-12.c5`. The three clips were kept and filed against the new concepts, whose scenes
      they still fit; the TAVO mp3 was made again from the new lines. `tsx server/content/speak.ts
      <key> <conceptId> <out.mp3>` makes the audio of one concept.
    - The waiting line reads "This takes two to four minutes."
    - `/studio` shows, under the concepts, "Creators on your roster who fit this song" from
      `useStudioRosterFits(mood)` with the mood of the written strategy: one row per creator
      with avatar, name, handle, platform, followers, tier and the reason, and the line "{label}'s
      example roster stands in for your signed creators. No prices on this screen." The link "Find creators for this
      song" sits under it once a strategy is written.
    - Stage legibility: card labels, chips, the tier and the controls of the preview are 16 px.
      The field labels and counters of `TextArea` and the attribution of `Quote` stay 14 px;
      they belong to `@/ui`.
20. **Frozen (12 Dec, 12:15).** The saved runs of `off_demo_tavo`, `off_demo_ada` and the two
    studio presets are final. `warm.ts` keeps a saved run that exists and says so; only
    `--force` replaces it, because a new run detaches the text from its saved clip and voice. A
    change to `CONTENT_PROMPT_VERSION` or `SCENE_PROMPT_VERSION` still switches the saved runs
    and clips off (they are ignored with a warning at boot), so after such a change run
    `warm.ts --force`, then make and file the clips again.
    - The TAVO run was edited by hand after the run, and its file says so in `note`: the hook
      and beats of k1 (one continuous action in the rehearsal room: he takes the can from beside
      the amp, opens it, drinks, sets it down by the setlist) and the spoken lines of k2 and k3
      (the product is mentioned in a different sentence shape in each concept).
    - The TAVO clip is 7 s so the spoken lines (6.1 s) end before it does. `FAL_VIDEO_SECONDS`
      (5 to 10, default 5) sets the length of a clip.
    - When someone drinks, the scene keeps the phone at chest height or behind the shoulder and
      the can leaves the top of the frame: the face never enters it. Withdrawn on 12 Dec, 22:00
      (section 20): a can that leaves the frame for a sip nobody sees reads as a mistake. Nobody
      drinks in a faceless clip, and the product stays in frame.
21. **Voices of the saved clips (12 Dec, 12:20).**
    - TAVO: the cloned voice of the environment, label "Voice cloned from a sample given with
      consent." Ada Solc and the studio clip: a stock voice each, named in the manifest
      (`voiceId`), label "AI voice placeholder. The creator records the real one." A stock voice
      is a parameter of the tools (`speak.ts --voice <id>`), never a constant in code; a live
      preview uses `ELEVENLABS_VOICE_ID`.
    - The audio of a saved clip ends at least 0.3 s before the video does. `save-clip.ts` speeds
      the audio up by 6%, cuts its trailing silence, measures both and refuses the clip
      otherwise; the remedy is a longer clip (`FAL_VIDEO_SECONDS`, up to 8), not a faster voice.
    - In a clip with paper in frame the hands only take, open, lift and set down the product; no
      tapping on the paper.

## Which generator for which format (routing, 12 Dec)

One model does not suit every clip. The concept's `format` selects the set-up. Rows marked
"tested" were run by the team today and judged by the lead; the others come from the providers'
own model pages and are options, not promises. Prices are from fal's pages on 12 Dec; times are
the team's own measurements where given.

| Format | Set-up | Cost and time per clip | Inputs | Status |
|---|---|---|---|---|
| `pov`, `product_in_hand`, `text_overlay` | product photo, then a scene still, then image-to-video (Wan 3.0), plus the voice track | about 0.50 USD per 5 s, about 100 to 130 s | brand: product photo | tested, saved clips accepted |
| `talk_to_camera` | face reference and product photo, then a talking still, then an audio-driven model (OmniHuman 1.5) with the voice track; optional lip-sync pass | about 1 USD per 6 s, about 150 s (+0.30 USD and 90 s for the pass) | brand: product photo; creator: one photo and a voice sample, with consent | tested; lip sync judged just acceptable |
| `before_after` | two stills, two short image-to-video clips, a hard cut | about 0.60 USD | brand: before and after images | documented, untested |
| `get_ready` | two or three stills of the same person, short clips, hard cuts (real "get ready" videos are jump cuts; interpolation can morph the face) | 0.60 to 0.90 USD | creator: photo; brand: product or outfit images | documented, untested |
| `transition` | image-to-video with a first and a last frame | about 0.50 USD per 5 s | two stills | documented, untested |
| `day_in_life` | reference-to-video with separate references for the person and the product | about 0.40 USD per 5 s | creator: several photos; brand: product photos | documented, untested |
| `dance` | motion transfer: the person's photo plus a driving video of the movement | about 1.30 USD per 8 s | creator: full-body photo; a rights-cleared driving video | documented, untested. Dance from a text prompt alone: weak, not offered |

Rules that hold for every row:

- On-screen text is drawn by the player over the clip. Video models do not render exact text
  reliably.
- The voice is always the separate track described in section 11.
- A product's label is protected by keeping motion small and, where the model allows, pinning the
  first and last frame to the same still.
- Music is never generated or added: generated music carries unresolved licensing risk, and a
  real song needs the label's licence.
- Only tested rows are wired into the product. A format on an untested row shows the strategy
  without a preview.

## Captions on preview clips (decided 12 Dec)

Most short video is watched with the sound off, and a clip with nothing written on it looks
unfinished. So preview clips carry captions, drawn by the player over the video (never burned
into the file, never generated by the video model).

**When captions are on**

| Clip | Default | What is shown |
|---|---|---|
| Talking clip (the creator speaks on camera) | on | subtitles of the spoken lines, a few words at a time, timed to the voice |
| Faceless clip with a voice-over | on | the same subtitles |
| Clip with music and no speech (the song clip) | on | one title line from the concept's on-screen text; never lyrics |
| Clip with neither voice nor music | on | the title line |

A "Captions" toggle on the player turns them off and on. The choice is the viewer's and is not
stored. The concept's `onScreenText` chips stay on the card; on the player they are replaced by
the captions so the frame is not crowded.

**Style presets.** Four, defined once: `clean` (white sentence case, soft shadow, lower third),
`bold` (heavy capitals with a dark outline, one word emphasised at a time), `minimal` (small
lowercase, bottom edge), `label` (a rounded dark label behind each line). Captions are content
inside the clip, so they use white, black and grey only; the product's violet and gold are not
used in them.

**Style matched to the creator.** The server derives a small style profile from the creator's own
bio and captions with plain code: emoji use (none, some, often), casing (sentence, lowercase,
capitals), average line length, exclamation marks, hashtags. From it, code picks the preset and
decides whether the post caption and the subtitles may carry emoji and which kind. A creator who
writes without emoji gets none. The page says what was matched: "Caption style matched to
{name}'s posts: {summary}." It is a heuristic, not a trained model, and says so in the tooltip.
This applies to every format; for a song clip only the title line is styled.

**Timing.** For saved runs the voice provider's word timestamps place each caption chunk. Without
timestamps, chunks are spread over the audio in proportion to their length.

**As built (12 Dec).**

*Style profile and preset rules* (`server/content/style.ts`, plain code, one test per branch).
The profile is `{ emoji, casing, avgWords, exclamations, hashtags }`:

| Field | How it is read |
|---|---|
| `emoji` | from the bio and the captions together: `none` when no line has one, `often` when at least half of the lines have one, else `some` |
| `casing` | from the captions (from the bio when there are none): a line is `capitals` when at least 70% of its letters are capitals, `lowercase` when it has no capital at all; the profile takes the kind that more than half of the lines have, else `sentence`. Hashtags are left out |
| `avgWords` | words per caption on average, one decimal; hashtags and emoji are not words |
| `exclamations` | an exclamation mark in at least a third of the lines |
| `hashtags` | a hashtag in any line |

The preset, first match wins:

1. captions in capitals, or exclamation marks: `bold`;
2. lowercase captions of at most 8 words on average: `minimal`;
3. emoji `some` or `often`: `label`;
4. anything else: `clean`.

The summary names the emoji use, the casing and the length (short up to 8 words, long above 14),
then exclamation marks and hashtags when present: "no emoji, sentence case, short lines". The
plan carries `captionStyle: { preset, emoji, summary }`, worked out on every read from the
roster row, so saved runs need no re-warm. All 302 creators of the example roster write sentence
case without emoji or exclamation marks, so every deal on stage gets `clean`; the other three
presets and the emoji path are covered by tests and were checked in the browser with a forced
style. The studio has no creator: `clean`, no emoji, and the line "Caption style: clean."

*Emoji.* Only when the profile says `some` or `often`: one emoji from a fixed list by niche
(music, fitness, sports, food, nutrition, travel, fashion, beauty, gaming, pets, tech, else a
default), drawn in grey. `some`: after the last chunk of the clip. `often`: after every chunk
that ends a sentence. A title line never carries one.

*Chunks* (`server/content/captions.ts`). Each spoken line is cut into chunks of two to four
words: first at commas and full stops, a single word joins its neighbour, and a phrase of more
than four words is cut into even groups (five words are 3 + 2, nine are 3 + 3 + 3). A chunk
never crosses from one line into the next. On the player a trailing full stop or comma is not
drawn; an exclamation or question mark is.

*Where the cues come from.* `preview.captions` is `{ text, startMs, endMs }[]`, attached when
the plan is read:

| Clip | Timing |
|---|---|
| Saved clip with a voice | the `captions` section of `data/media/manifest.json`, keyed by the audio file. `tsx server/content/align.ts` fills it: the saved mp3 and its text go to the voice provider's forced-alignment endpoint (`POST /v1/forced-alignment`), which returns a start and an end per word. The mp3 is read and never changed. A cue starts with its first word and ends when the next starts, or 300 ms after its last word |
| Saved clip whose spoken lines changed since | the proportional timing below, because the saved cues no longer match the text |
| Live preview with a voice | proportional: the chunks one after another over the length of the mp3 beside the clip, each for a share in proportion to its characters. The length is read from the mp3's frame headers; the deployed server has no audio tool |
| No voice (the song clip made live), or no audio | one cue for the whole clip: the concept's first `onScreenText` line |

`align.ts` also prints the proportional timing (over the speech found with ffmpeg's
`silencedetect`) beside the aligned one. On the four saved mp3s the proportional chunk starts are
off by 130 to 220 ms on average and by up to 480 ms, mostly after the pause between two
sentences. A talking clip has the voice inside the mp4; its cues are filed under the mp3 the clip
was made from (the word starts in the two differ by at most 20 ms). After a saved mp3 is replaced,
run `align.ts <file.mp3>` again: cues answer only while their text matches the spoken lines, but
they cannot tell that the audio changed.

*The player* (`web/src/features/content/captions/`). `CaptionOverlay` takes the cues, the
preset, the emoji policy and the clip's current time and draws the active chunk; the four presets
are in `captions.css`, sized in shares of the player's width (16 to 21 px in the 200 px player).
`bold` emphasises one word at a time, the words sharing the chunk's time by length. The clip's
own clock times the captions, because "Sound on" starts the voice and the clip together. The
"Captions" switch is on by default and not stored; with captions on, the on-screen chips leave
the frame.

**Not built now.** Edit effects (zooms, cuts, whoosh sounds) and caption animation beyond a fade.
The sound bed under faceless clips is the one added effect.

## 12. Talking preview (12 Dec, 12:25 onward)

A person on camera says the concept's lines. It is the preview of a concept that puts the creator
on camera, and it exists only for a creator who has a face reference.

**Inputs**

| Input | Where it comes from |
|---|---|
| Face reference | `data/media/people/manifest.json`, one row per creator: `{ creatorId, file, kind, note }`. `kind` is `fictional` (a generated portrait of a profile of the example roster) or `consented` (a real person's photo, given with consent; the note says so, such as "Team member, consent given"). A consented photo is one more row and one file (jpg, png or webp); no code changes. When a creator has two rows the last one wins. Served from `/api/media/person/:file` |
| Product reference | the brand's product photo (item 17) |
| Voice | the concept's `voiceover` lines from the voice of the environment (item 18) |
| Place | the creator's world (`world.ts`), from the concept's hook and beats |

Two portraits are committed: TAVO (a man in his twenties, the look of the first test) and Ada
Solc (a woman of about twenty, sporty). Both are generated and both rows say "Fictional person."

**Rules**

1. The concept's format selects the pipeline: `PREVIEW_PIPELINE_BY_FORMAT` in
   `shared/contracts.ts`. `pov`, `product_in_hand`, `before_after` and `text_overlay` go to
   `faceless`; `talk_to_camera`, `get_ready`, `day_in_life`, `dance` and `transition` go to
   `talking`, which needs a face reference. A third pipeline is a new value, its rows in that
   table and one entry in the runner's table (`preview-runner.ts`).
2. With no face reference the endpoint answers 409 `not_previewable` for such a concept, as
   before. The Song studio has no creator, so it gets no talking clip.
3. The media switch covers both kinds. Off: no control, the endpoint refuses, a preview that
   exists is removed.
4. The still: the person of the face reference, chest up, looking into the camera as if filming
   themselves, in the creator's world, holding the product at chest height with the label to the
   camera. One call to the text model (task `preview_talk`, so each job is in the stats) writes
   two short descriptions, what is around the person and how they speak; code writes the person,
   the framing, the hand and the product (`talk-scene.ts`, `TALK_PROMPT_VERSION`). The model
   never describes the face or the product: the two reference images decide them.
5. The clip: the still and the voice through a talking-video model on fal (`FAL_TALK_ENDPOINT`).
   The clip is as long as the audio. Same queue, poll every 3 s, cap of 300 s from the
   submission, ceiling of 12 live jobs and kill switch as the faceless job. The motion prompt is
   written by code, in the wording the lead approved after watching the takes: "He talks to the
   camera with energy and a natural, friendly smile, small natural head movement, lively eyes.
   The hand holding the can stays still." The subject word is the creator's (`subject` in the
   face manifest, "He" or "She"; without one, "The person") and the noun comes from the
   product's description. An earlier calm wording gave a flat face.
6. Which model runs is a setting; how to ask it is one table, `TALK_REQUEST_SHAPES` in
   `preview-adapters.ts`, with two shapes. `motion_prompt`: the motion text in `motion_prompt`,
   1080p, the voice inline as a data URI, so no public address is needed. `prompt`: the text in
   `prompt`, 720p, and the model fetches the voice itself, so the mp3 is served from this app's
   media route at `PUBLIC_BASE_URL`, else `RAILWAY_PUBLIC_DOMAIN`; with neither set a job of that
   shape is unavailable. The shape is chosen by the family in the endpoint's path, or by
   `FAL_TALK_SHAPE`; an endpoint of an unknown family with no shape set gives no talking preview.
   Saved runs play in every case. A failed voice fails the job: there is no talking clip without
   the lines.
7. The voice of a talking clip has its own recipe (section 11, third round):
   `ELEVENLABS_MODEL_TALK` and `ELEVENLABS_VOICE_SETTINGS_TALK` (each falls back to the variable
   without the suffix), no style tag, the greeting as `previous_text`, one paragraph per
   sentence, and a seed when `ELEVENLABS_SEED_TALK` names one. The voice of the faceless clips is
   unchanged. A lip-sync pass over a finished clip was considered and dropped with the first
   model.
7a. **Camera drift.** A frame that never moves reads as generated. A saved talking clip gets a
   light drift that comes and goes, baked in with ffmpeg after generation: 2.5% overscan, then a
   crop back to the clip's own size whose window sways slowly and trembles now and then
   (`driftFilter` in `server/content/drift.ts`; `talk-clip.ts save` applies it and the manifest
   row says `drift: true`). A stronger, constant shake was rejected as too much and too
   deterministic. A live talking clip gets the same drift when the runtime has ffmpeg (section
   17); without it the clip is served as the model returned it, with a static frame.
8. Review of a talking still and of a saved talking clip, on six frames: rules (a), (b) and (c)
   of section 7, no other brand and no readable wrong text, and three more: the face matches the
   reference in every frame, the hand has five intact fingers, the lettering is correct.

**Labels**

Under the fixed label of rule 4 of section 2, one line by the kind of the face reference:
"Fictional person. Generated face." for `fictional`; "Face and voice from samples given with
consent." for `consented` with a cloned voice; "Face from a photo given with consent." for
`consented` with a placeholder voice, so the page never claims consent for a stock voice. Then the
voice label of item 18. The "Inputs" row shows the face reference as a thumbnail with the same
wording, only while the preview is a talking clip. The player has no separate audio element for
this kind: the clip starts muted and loops; the sound control unmutes the clip itself from its
start, and it keeps looping with its sound until the viewer mutes it (the owner asked for standard
controls: play and pause, sound, a seek line, full screen).

**Measured**

The lead compared the models on 12 Dec on a clip of his own face and chose the one of the
`motion_prompt` shape: lips that close in a pause, clean teeth, the steadiest can and hand. The
model of the first test (`prompt` shape) stays in the table as a setting and is not used.

| Measured (12 Dec, 12:15 to 13:00) | Value |
|---|---|
| Model in use, `motion_prompt` shape: a 720 x 1280 still and about 7 s of voice, submit to clip | 103 s (the lead's test), 52 s and 50 s, then 41 s three times (this concept, voice inline) |
| Its clip as returned | 1080 x 1920, 25 frames a second, 11 MB to 14 MB, sound inside, 0.14 s shorter than the audio |
| Its cost | 0.10 US dollars a second at 1080p: about 0.70 for this clip, plus about 0.02 for the still |
| Model of the first test, `prompt` shape: a 720 x 1280 still | 146 s and 227 s; 704 x 1248; 0.16 US dollars a second |
| The same model from a 1152 x 2048 still | 421 s, past the cap |
| Scene description (task `preview_talk`) | 1.9 s |
| Still from two reference images, 720 x 1280, asked for at that size | 10.3 s (12.4 s at 1152 x 2048) |
| Voice, three lines | 0.4 s to 0.6 s with the talking settings, 2.0 s to 2.8 s with the faceless ones, for about 7 s of audio |

A live job asks the image model for the still at 720 x 1280 (`TALK_STILL_SIZE`), the size of
every still that was tested. A live clip is served as returned (11 MB or more at 1080p); a saved
clip is re-encoded to 720 x 1280 under 5 MB.

**What is saved**

- `off_demo_tavo` k2 ("Pauză în culise", `day_in_life`): a saved talking clip, 8.0 s, 720 x
  1280, 1.2 MB, made again on 12 Dec at 15:20 with new spoken lines (section 16) and a new still.
  The earlier clip had a flat face: no frame of six smiled and the eyes were half closed in two.
  The cause was the still, which asked for a neutral expression; the still now asks for a
  relaxed, friendly resting face with a slight smile and open eyes (`TALK_PROMPT_VERSION` t4).
  Voice take of seed 47 (first-line gap 0.38 s), the motion prompt of rule 5, the camera drift
  of rule 7a. The voice ends 0.49 s before the clip does.
- The saved runs stay frozen in their plans: k1 keeps its faceless clip and k2 has the talking
  clip; the manager approves one concept and that concept's own saved preview plays. A talking
  clip answers only while the creator's face reference is the file it was made from and
  `TALK_PROMPT_VERSION` is the one in its manifest row; it does not depend on
  `SCENE_PROMPT_VERSION`.
- One still and one render were made and kept, on six frames and on sixteen faces sampled twice
  a second. Backstage: flight cases, coiled cables, a dark curtain, warm stage light, a
  microphone stand. The face is the reference's throughout. The hand and the can are steady and
  sharp from the first frame; five fingers; "ZMEU" and the violet ring are correct in every
  frame; a towel lies on the shoulder. Of the six frames five show open eyes and an animated
  face, one shows the eyes half closed (a blink); a slight smile shows in the first and the last.
  Of the sixteen samples thirteen have the eyes open.
- Its caption cues are timed to the new voice track by forced alignment.
- Eight clips were made for this concept during the day, about 6.40 US dollars.
- Not judged here: the sound of the voice, its energy, and how well the lips follow it. Nobody
  has listened to this clip; the lead does before the stage. The files to listen to are
  `data/media/off_demo_tavo-k2.mp4` and `data/media/off_demo_tavo-k2.mp3`.

Variables of a live talking job: `OPENAI_API_KEY`, `AI_IMAGE_MODEL`, `FAL_KEY`,
`FAL_TALK_ENDPOINT` (optionally `FAL_TALK_SHAPE`), the three voice variables of item 18 with
`ELEVENLABS_MODEL_TALK` and `ELEVENLABS_VOICE_SETTINGS_TALK` (optionally `ELEVENLABS_SEED_TALK`:
one seed for every live take; leave it unset unless a take has to repeat), and, only for the
`prompt` shape,
`PUBLIC_BASE_URL` or `RAILWAY_PUBLIC_DOMAIN`. No key and no model id is in the repository.

The tool: `tsx server/content/talk-clip.ts voice | still | clip | save`, after
`speak.ts --talk` for the raw voice. For a model that fetches the voice itself the track is
listed under `staged` in `data/media/manifest.json`, so a deployed app serves it before its clip
exists.

## 13. Sound of the faceless clips (12 Dec, 13:00 onward)

A faceless clip had only the voice. It now gets a sound bed, and the song clip gets a slot for
the song.

1. **The bed.** The ambience of the place and the one or two sounds the action makes: a can that
   opens, steps on a pavement. No music and no speech. A video-to-audio model on fal
   (`FAL_SOUND_ENDPOINT`) makes it for the finished clip, which it fetches from this app's media
   route. `soundPrompt()` in `server/content/sound.ts` writes the request from the place of
   `world.ts` and from the scene's own description of the action, which comes from the concept's
   beats. An optional step: with no endpoint or no public address there is no bed.
2. **Live preview.** The clip is shown as soon as it is ready; the bed follows (up to 90 s) and
   arrives as `preview.bedUrl`. The page plays it as a second audio track at low volume (0.13,
   about 18 dB down) with the voice, after "Sound on". A bed that fails costs nothing. The
   server mixes nothing for a live clip.
3. **Saved clips.** `tsx server/content/add-bed.ts <key> <conceptId> "<sounds of the action>"
   [--from <bed.mp4>] [--no-voice]` sets the bed 18 dB under the voice's mean level, holds its
   peaks under a limiter and mixes both into one mp3 as long as the clip (`<key>-<id>-mix.mp3`).
   The manifest row keeps `bed` (the bed alone) and `audio` (what plays); the voice as it was
   filed stays on disk. The voice-over itself is unchanged.
4. **The three saved clips** have a bed: `off_demo_tavo` k1 (the bed the lead approved: room
   ambience, the can opening and set down), `off_demo_ada` k1 (clothes packed into a backpack,
   the can, a zip), `studio_en_morenito` k3 (street ambience, steps). Measured: 21 s, 45 s and
   11 s to make, at 0.001 US dollars a second of audio. Nobody has listened to the two new mixes
   and the studio bed; the lead does before the stage.
5. **The song clip has no voice any more.** Its placeholder voice is removed; it plays with its
   bed alone until the song is supplied. The manifest row has a slot, `music`: the name of a file
   under `<DATA_DIR>/songs/`, where the upload of `/ops` puts a licensed excerpt (it is not in the
   repository). The studio clip's row names `morenito.mp3`. When the file is there it is the
   clip's sound, served from `/api/media/songs/` (`preview.music`), and the bed is not played;
   when it is not, nothing changes. Rule 3b follows: the studio generates no voice at all.
5a. **Any studio clip plays the uploaded song.** A live studio clip came out silent on staging:
   the slot above belonged to the saved clip only. Now every finished studio preview, saved or
   live, answers `music: true` with `audioUrl` on `/api/media/songs/` when a file named after the
   song's slug exists under `<DATA_DIR>/songs/`, as `.mp3` or `.m4a`. The slug is the title in
   lower case, diacritics stripped, everything else turned into hyphens (`songSlug` in
   `studio.ts`: "Morenito" gives `morenito`). The player needs no change: these are the saved
   clip's fields. With no file for the title the preview is sent as before. `music` answers
   `true` from the moment the plan exists when the file is there; `audioUrl` comes with the
   finished clip. A studio clip never
   gets a spoken track.
6. **Labels.** Under the sound control, each only when it applies: the voice label of item 18,
   "Background sound generated by AI.", "Song excerpt, supplied separately."
7. **Contract, additive:** `preview.bed`, `preview.bedUrl`, `preview.music`.

Not built: the captions of the section "Captions on preview clips". The talking pipeline serves
all five on-camera formats, as the task for section 12 asked; the routing section above lists
four of them as untested set-ups of their own, and `PREVIEW_PIPELINE_BY_FORMAT` is where a format
is moved or switched off.

## 14. A consented clip (12 Dec, 13:25)

One saved talking clip shows a real person who agreed to it: the team captain, with his own face
and his own cloned voice, made with the recipe of section 12. It belongs to no deal and to no
roster profile, so no content plan uses his face. He approved committing it.

- **Files.** `data/media/consented-serban.mp4` (720 x 1280, 5.9 s, the voice and the camera
  drift inside; filed as he approved it, not processed again), `consented-serban.mp3` (the voice
  take, seed 47; the caption cues are timed against it), `data/media/people/serban.jpg` (the
  still the clip was made from) with a face row of `kind: "consented"` and the note "Serban
  Stirosu, team captain. Face and voice from samples he gave, with his consent." His own photos
  are not in the repository.
- **Manifest.** The section `consented` of `data/media/manifest.json`: `{ file, audio, face,
  displayName, voiceover, note, voiceSeed, savedAt, madeWith }`. Without the section, or with
  its file missing, there is no clip and nothing else changes.
- **Endpoint.** `GET /api/content/consented-clip` answers
  `{ available, url, displayName, voiceover, note, cues }`. With a clip: `url` is the mp4 on the
  media route (range requests as for every clip), `displayName` the person's name, `voiceover`
  the lines one sentence each, `note` the line to show with the clip ("Face and voice from
  samples given with consent."), `cues` the caption chunks as on a preview (`{ text, startMs,
  endMs }`, from forced alignment; empty means no captions). With none:
  `{ available: false, url: null, displayName: null, voiceover: [], note: null, cues: [] }`.
- **Hook.** `useConsentedClip()` from `@/lib` returns that object (read once, never polled). It
  is data only. No page shows it yet: the design pass places it. A page that does needs a muted
  looping `<video>` with a sound control as on the talking preview, `note` beside it, and the
  fixed label of rule 4 does not apply as written ("Fictional example" is wrong for a real
  person); the label for this clip is the note.
- `server/content/align.ts consented-serban.mp3` times the cues again.

## 15. Who may generate what (12 Dec, 14:30 onward)

Labels are wary of AI-generated content. The answer here is consent held per artist, by the
label, with a veto on every output. The model has three levels. The product builds the first two
and the record that says which one a creator agreed to.

| Level | What it is | Who approves | Price |
|---|---|---|---|
| 1. Strategy only (the default) | Three concepts for a deal. The creator films the one that is approved. Nothing is generated from the creator | The manager approves one concept | No likeness fee: no face or voice is used |
| 2. AI preview (built) | A generated mock-up of an approved concept. Never published | The manager allows generated media for the deal and starts the preview. A talking preview also needs the creator's level at `preview` or `licensed`. The manager sees the finished preview first and shares it with the brand | No likeness fee: a preview is not published. The price of the content add-on is said in the pitch, not shown (section 2, rule 5) |
| 3. AI-made deliverable (not built, pitch only) | A clip a brand may publish, made from a licensed face and voice | The talent side approves every output before the brand sees it | A licence fee on the manager's rate card. No amount is set anywhere |

**Rules**

1. The talent side sees every output first. The brand gets an output only after the manager has
   approved that output. Built for previews as the release step below.
2. The brand buys usage of approved outputs for named deliverables, named platforms and a term.
   It never receives the likeness: no face reference, no voice sample, no model made from them.
3. A label holds consent per artist. It does not have AI rights by default. Whether a label may
   grant them depends on each artist's contract. This has not been checked against Romanian law
   or against any label's terms.

**What is built**

- **The record**, one per creator: `{ consent, faceOnFile, faceKind, voiceOnFile, excluded, until,
  updatedAt }`. `consent` is `none`, `preview` or `licensed`. `excluded` holds categories from a
  fixed list: `alcohol`, `gambling`, `politics`, `tobacco`, `crypto`. `until` is the last day the
  consent holds (`YYYY-MM-DD`), or null for no end date. The level that holds on a day is the
  recorded one through `until` and `none` after it (`consentInForce` in `shared/contracts.ts`).
  `updatedAt` is null for a creator with no record.
- **What is on file** is read from `data/media/` and cannot be set by a request. `faceOnFile` and
  `faceKind` come from the face references (`data/media/people/manifest.json`). `voiceOnFile`
  is true where a saved clip of one of the creator's deals is filed with a voice cloned from a
  sample (`voice: "cloned"` in `data/media/manifest.json`). In the committed data that is one
  creator, TAVO. The stock voice each other creator has in `data/voices.json` (section 19) is a
  placeholder, not their voice, and does not count.
- **Whose record it is.** A creator on a manager's roster has the record the manager keeps. A
  creator with no manager holds their own: independents set their own level. The setting screen
  for them is not built; the endpoint takes `managerId=independent` on the PATCH.
- **The seed**, `data/likeness.json`, in two lists that are kept apart. `roster`: one row for
  each creator a manager signed, the label's 23 first, then the agency's 8. `independent`: one
  row for each of the 271 creators with no manager. Since 12 Dec, 19:40 every profile of the
  example roster starts at `preview`, so the gate does not stand in the way of a demonstration:
  all of them are fictional. Diana Albu (until 2027-06-30, not for gambling) and Dan Cârjă (until
  2027-12-31, not for alcohol) stay at `licensed`. Exactly three start at `none`, one per kind of
  manager, so the gate can be shown on purpose: Veda Lorin (`instagram:veda.lorin`, the label),
  `instagram:controller.si.cafea` (the agency) and `instagram:anamaria.yoga.sibiu` (independent).
  None of the three is in a saved sample shortlist; a test holds that. A stored file written
  before a creator joined the seed keeps what it holds, and that creator starts from the seed:
  a deployed volume that already holds the label's 23 rows keeps their old levels until
  `POST /api/admin/reset`.
- **The store**, `server/store/likeness.ts`: in memory, written to `<DATA_DIR>/likeness.json`
  when `DATA_DIR` is set and read back at boot, like the offers. `POST /api/admin/reset` puts
  every record back to the seed.
- **Endpoints.** The manager is named in the query, as in the inbox; this demo has no sign-in.

  | Endpoint | Request | Response | Behaviour |
  |---|---|---|---|
  | `GET /api/likeness?managerId=mgr_label` | | `{ managerId, creators }`, each creator the record with `creatorId`, `name`, `handle`, `tier`, `platform`, `authority` | the whole roster of that manager, in roster order. `managerId` defaults to `mgr_label`; an unknown one answers 400 `invalid_request`. No money field |
  | `GET /api/likeness/:creatorId` (optional `?managerId=`, `independent` included) | | the creator's item, as in the list | one creator of the example roster: a managed creator's record as their manager holds it, an independent creator's own (the seeded one until they change it). With `managerId` named the record has to be that manager's, or the creator's own for `independent`: otherwise 404 `not_found`, as for an unknown id or a profile outside the roster. An unknown `managerId` answers 400 `invalid_request`. No money field |
  | `PATCH /api/likeness/:creatorId?managerId=mgr_label` | `{ consent?, excluded?, until? }`, at least one | the creator's item, as in the list | sets the named fields and stamps `updatedAt`. Any other field, an unknown level or category, a repeated category or a day that does not exist: 400 `invalid_request`. An unknown creator, or a creator who is not on that manager's roster: 404 `not_found`. `managerId=independent` is the creator with no manager setting their own record; a signed creator under it answers 404. The list has no such value: it answers for a manager's roster only |

- **The gate.** `POST /api/offers/:id/content-plan/preview` answers 409 `consent_required` when
  the approved concept gets a talking clip and the creator's level in force is `none`. It comes
  after `preview_not_allowed`, `not_approved` and `not_previewable`, and before a saved clip is
  served, so the saved talking clip of the stage example does not start either. A faceless
  preview uses no face and is not asked. The check runs when a preview is started: a preview
  that already plays keeps playing after the level goes back to `none`.
- **The plan** carries `likenessConsent`, the level in force, beside `faceReference`. With a
  talking concept approved and the level at `none`, `preview.available` is false.
- **The release step** (rule 1, for previews). A finished preview is the manager's until the
  manager shares it. `preview.released` is false for every new render, saved runs included, and
  the action `release_preview` sets it: 409 `preview_not_ready` unless the preview is `ready`,
  409 `not_your_turn` for the brand, and sharing twice changes nothing. Starting the preview
  again (after a failure, or after generated media was switched off and on) starts unshared.
  Only the action shares: the job runner cannot, and a sound bed that arrives after the clip
  keeps what the manager said.
- **What the brand is given before the release.** The plan is read with `?viewer=brand` (the
  default) or `?viewer=manager`. Until `released` is true the brand's plan has the preview's
  `status` and `kind` and nothing else of it: `url`, `posterUrl`, `audioUrl`, `bedUrl` and the
  caption cues are withheld by the server, and so are the labels of the clip. `faceReference` is
  null for the brand until a preview is shared. The refusals the brand gets carry the same plan.
  After the release both sides are given the same plan.
- **The release on the page.** The manager's page shows the clip, the line "Only you can see
  this preview." and the button "Share with {brand}"; then "Shared with {brand}." The brand's
  page shows an empty phone frame and "Waiting for {manager} to share the preview." until its
  poll brings the clip. The song studio has no brand side and no such step.
- **The studio roster** (`/studio`). A row above the cards counts the levels of the whole
  roster. Each card shows the creator's level and opens the sheet "Likeness and consent": the
  level with one sentence on what it allows, what is on file, the categories under "Not for",
  and "Valid until". A change is saved at once. The cards are the creators that fit the song;
  "Show all 23" lists the whole roster, because the fits leave out the label's artists.
  `/studio?likeness=<creatorId>` opens one creator's record.
- **The content plan** (`/deal/:offerId/content`). Where the manager could start a talking
  preview and the level is `none`, one line says so in place of the control. For a creator of
  the label's roster it links to the record. Beside a clip that plays, one more line names the
  level on record.

**What is not built (pitch only)**

- Level 3. No publishable clip is made. `licensed` is a recorded level; in the product it
  allows what `preview` allows, and the sheet says "Not available in this demo."
- Pricing: no licence fee, no rate card entry, no amount on any screen.
- Licence terms: deliverables, platforms and a term per output are not recorded.
- Uploading a face reference or a voice sample. What is on file is what the repository holds.
- Protection of the files. There is no sign-in in this demo, so the viewer of a plan is the one
  the request names, as the actor of an action is. The media routes (`/api/media/preview/`,
  `/api/media/person/`) are open: someone who has the address of a clip can fetch it before it
  is shared. The release step keeps the address out of the brand's plan and off the brand's
  page; it does not guard the file.
- A release step for level 3. Only previews have one, because only previews exist.
- Checking "Not for". The categories are recorded and shown. Nothing compares them with a brand
  or a brief, and the data has no category per brand.
- A screen where an independent creator sets their own level, and one for the other manager's
  roster. Both can be set through the endpoint only.
- A sign-in. Anyone who can reach the endpoint can change a record, as with the other manager
  actions of this demo.

## 16. Creator voice (12 Dec, 14:40)

The lead read the studio on staging and called the spoken lines and captions robot text: "Nobody's
gonna post some cute UGC with the caption 'Dansez pe Morenito pe terasa mea. #ad'. That's literally
the video description." The cause was in the prompt. The rules of `16-copy-rules.md` were written
for interface copy (plain words a manager would use, state the thing directly, no question, no
emoji, one full sentence) and were applied to every field, the creator's own words included.
Interface rules applied to a post give a description of the video.

**The split.** A concept has two kinds of fields and each kind has its own rules.

| Kind | Fields | Read by | Rules |
|---|---|---|---|
| The plan | `title`, `hook`, `beats`, `sound`, `whyItFits` | the manager | the interface rules of `16-copy-rules.md`, unchanged |
| The creator's own words | `voiceover`, `onScreenText`, `caption` | the creator's followers | the rules below |

**Rules for the creator's own words** (in `server/content/prompt.ts` as `CREATOR_VOICE`, for both
languages):

1. They never describe the video. A line that only says what is on screen fails. Each concept
   gives a follower a reason to care, through one angle: a feeling or a mood, an opinion, a small
   confession or a joke at the creator's own expense, a use ("for the days when"), or an
   invitation. The three concepts of a plan use three different angles.
2. The angle serves what the brief or the song is for and shows the product or the song in a
   good and useful light, through the creator's own moment. No fact or effect of a product that
   the brief does not state. The brand is said once in the spoken lines.
3. Register: spoken Romanian or English as people in their twenties post. Contractions, a
   question, a lower-case start in the caption and the on-screen texts, loanwords people use
   (pov, vibe, outfit). It must not sound translated.
4. `voiceover`: 2 or 3 lines inside the old limits (12 words a line, 30 together). It starts in
   the middle of the moment; the first line is a hook; the product or the song arrives as part of
   the story; the last line lands. On a format with the creator on camera the first line ends
   with a full stop, later lines may end with "!" (the delivery rule of section 11).
5. `caption`: first person, at most 150 characters with its tags, and it ends with the tag of
   the brand or the song and then "#ad": "... #ZMEUEnergy #ad", "... #Morenito #ad". Code writes
   the two tags (`finishCaption`), so whatever tags a model writes are dropped. Emoji: at most
   one, in the caption only; in a deal only when the creator's own bio or recent captions carry
   emoji (the style profile of `style.ts`), in the studio always allowed.
6. `onScreenText`: what a person would overlay, a hook, a "pov:" line, the title of a list.
   Never a label of the scene.
7. Still banned: the hype and claim words of rule 1 and of `16-copy-rules.md`, superlatives,
   fake urgency, "link in bio", a discount code, a promise about results; in the studio a lyric,
   a quoted line, the artist and the label.
8. The prompt shows four pairs of a description and a post and forbids reusing them.

**In code.**

- `server/content/creator-voice.ts`: the tag, the emoji rule, and `isPlainDescription`, a cheap
  test: a text whose content words are mostly the words of the hook and the beats, with no
  question, no address to the viewer, no wish, opinion, confession or invitation. It catches
  "Dansez pe Morenito pe terasa mea." and "După concert, beau ZMEU Energy fără zahăr în culise."
  and lets their rewritten forms through. It misses a clever description and is no judge of
  quality.
- `guards.ts`: the plan keeps its checks (no "!", "?" or emoji, no binary contrast). The
  creator's own words may ask, exclaim and start in lower case; they are held to rule 7, to one
  allowed emoji, to no hashtag outside the caption's two tags, and, for what a model has just
  written (`voiceProblem`), to at least two spoken lines, the brand at most once, no line of the
  prompt's examples and no plain description in the caption or the spoken lines. Money, the
  em dash, names from outside the input, the artist and the label are checked everywhere as
  before. The money check no longer trips on a Romanian word that starts with "ron".
- Saved runs are not judged by `voiceProblem`: a person has read them, and a recorded voice
  cannot change.
- `templates.ts` and `song-templates.ts`: the spoken lines, on-screen texts and captions of all
  twelve fallback concepts are rewritten in both languages by the same rules. A template knows
  no fact about the product, so it states none.
- The caption limit in `shared/contracts.ts` is 150.

**Saved runs, written again** with prompt `2026-12-12.c6` (`warm.ts --force`, text calls only).
This is the one exception to the freeze of item 20, on the lead's order.

- A concept with a saved clip keeps its format, hook and beats (the clip shows them), and where
  a voice is recorded its spoken lines word for word: `off_demo_tavo` k1 and k2, `off_demo_ada`
  k1. Only their caption and on-screen texts are new, written by a second, smaller call
  (`voiceCopyRequest`). Their spoken lines are still the old flat ones; changing them means
  recording the voice and making the clip again.
- `studio_en_morenito` k3 has a clip and no recorded voice since section 13, so its spoken lines
  are new as well.
- Every other concept is new: `off_demo_tavo` k3, `off_demo_ada` k2 and k3, `studio_en_morenito`
  k1 and k2, all of `studio_ro_morenito`.
- The sample briefs `s01` to `s06` have no content plans in the cache (their files hold the brief
  results only), so nothing was written for them. A content plan is made when an offer is
  accepted; only the two demo offers and the two studio presets are saved.
- A saved run is held to one more rule than a live plan: no idea of the prompt's examples in
  other words. On the Romanian studio preset the model handed the dance example back three
  times of three ("Am zis că azi stau cuminte.", "Morenito mi-a schimbat planul."). The warm
  script asks again; a live plan keeps such a line, since a template in its place is no better.
- `warm.ts <key> --words k1,k3` takes the own words of single concepts again after a person has
  read them.

**What a person still has to judge.** Whether the Romanian reads as a Romanian in their twenties
would post it: the examples and the template strings were checked by the people who wrote them,
none of them a native speaker, and the lead is the judge. Whether the three concepts of a plan
take three different angles: no check exists for it. A guard cannot tell a good line from a dull
one that happens not to be a description.

**Later the same day (15:20): the three recorded concepts.** The lead's complaint still held
for `off_demo_tavo` k1 and k2 and `off_demo_ada` k1, whose spoken lines were kept above because
their voice was recorded. They are done again.

- New spoken lines, captions and on-screen texts, written by hand by the rules above. The model
  was asked first (`warm.ts --words ... --new-voice --max-words`) and did not keep to a budget
  short enough for clips that are already filmed; in its shorter answers it dropped the brand.
  The saved runs say so in their `note`.
- The two faceless clips keep their video. `server/content/revoice.ts` files a new voice take
  for an existing clip and refuses one that does not end 0.3 s before the video; `add-bed.ts`
  mixes the existing bed under it; `align.ts` times the cues again (it now also aligns the
  voice track of a clip that plays a mix).
  - TAVO k1: the cloned voice with the recipe of section 11's third round, seed 7, 5.56 s for a
    clip of 7.0 s. Seed 47 gave a pause of 0.62 s after the first line and seed 7 one of 0.50 s;
    both are longer than the 0.25 to 0.45 s of the talking clips.
  - Ada Solc k1: her stock voice as before (the faceless recipe, sped up 6%), seed 47, 7.68 s
    for a clip of 8.0 s. The first take ran past the clip; the commas of two lines were removed
    and the second take fits with 0.32 s to spare.
- TAVO k2: section 12, "What is saved".
- A caption no longer ends with a stray name. On staging a live caption read "Uneori îmi
  trebuie doar o piesă bună ca să mă urnesc. Morenito #Morenito #ad": the model had written the
  title as a tag without its "#", and code then added the real tag. Nothing in the code appends
  a name. `finishCaption` now drops the song or the brand when it stands alone at the end of a
  caption; a name inside a sentence stays, and a caption without the name is left as it is.

## 17. Lighter live clips, and ffmpeg in the runtime (12 Dec, 15:50)

QA round 3: a live clip weighed 8 to 19 MB and a live talking clip had a static frame. Both came
from one cause: the deployed image had no ffmpeg.

1. **The build.** `railpack.json` at the repository root asks Railpack (the builder of both
   Railway services) for one system package in the runtime image: `deploy.aptPackages:
   ["ffmpeg"]`. Nothing else about the build or the start command changes. The same can be set
   without a file, as the service variable `RAILPACK_DEPLOY_APT_PACKAGES=ffmpeg`.
2. **The step.** After a live clip is downloaded, `clipTranscoder()` in
   `server/content/transcode.ts` writes it again: H.264, CRF 26, `yuv420p`, AAC 128 kb/s for a
   sound track that is there, `-movflags +faststart`. A talking clip also gets the camera drift
   of section 12 rule 7a (`driftFilter`, the same expression as the saved clip). Measured here on
   four cores: a talking clip of 19.0 MB became 1.8 MB in 4.8 s with drift; a faceless clip of
   7.8 MB became 0.5 MB in 1.8 s.
3. **Behind a check.** `ffmpegAvailable()` runs `ffmpeg -version` and `ffprobe -version` once.
   Without both, `clipTranscoder()` is null and the runner serves the clip exactly as before.
   With them, any failure, a run over 90 s, or a result that is not lighter (and has no drift)
   serves the clip as downloaded. The step never fails a preview.
4. **Saved clips.** All five mp4 files under `data/media/` start with their index (`moov` before
   `mdat`), so a phone plays them before the download ends; a test reads the atom order of every
   saved clip. The consented clip was the one that did not: it was remuxed (`-c copy -movflags
   +faststart`), not encoded again; the MD5 of its video and audio streams is the same before
   and after.
5. **Range requests** were already answered by the media route (206, and 416 past the end);
   nothing changed there.

## 18. The gallery, and the clips of 12 Dec evening

The owner asked for a demo with many more clips than the three of the stage. Fourteen were made
and filed, each attached to an accepted deal of the seed, and one endpoint lists every saved clip.

**The deals.** Fourteen rows at the end of `data/seed/offers.json`: `accepted`, outside
`cmp_demo`, two to six days old. Creator, fit level, reason and price come from the saved sample
shortlists (`data/cache/s01.json` and the others), so the stories connect; brand and brief are
each sample's own. Five brands, fourteen creators, nano to macro, TikTok, Instagram and YouTube.
Three are on the label's roster (Ștefan Zilnic, Kaiser Nord, Vlad Gherasim), two on the agency's
(Matei Costache, Maria Vlădoiu), nine independent. An offers file on a deployed volume gains the
new deals at the next boot (`OfferStore`); the stage offers a stage reset left out stay out.

**The inbox.** The label's view gains three rows in its "Accepted" group, under TAVO, because
they are older. "New" and "Waiting on brand" are as before. "Declined" now starts three rows
lower. The agency's view gains two accepted rows, the independents' nine.

**The plans.** `data/seed/content-plans.json` names each deal's concept. At boot and after every
reset `seededPlan()` (`server/content/seed-plans.ts`) puts the plan in place: the saved run's
three concepts, that concept approved, generated media allowed, the saved clip as the preview and
`released: true`, so both sides see it without a click. A plan the offer already has is kept. The
two stage deals are not in the file: their preview still starts unshared, which the stage shows.
The saved runs were written by the text model (`warm.ts off_seed_...`). For eight faceless
concepts the hook and beats were then edited by hand to describe what the clip shows, and for
two of them the format as well (a concept the model wrote for the creator on camera, shown as
hands only); one title was edited too. Each file's `note` says so. The spoken lines, on-screen
texts and captions are the model's; three sets were written again after a read (`--words`), one
of them because a line ended with "Count: 20 words.", which the guard now refuses.

**The clips.** Faceless: a still from the product photo, then image-to-video, six seconds, 720 x
1280, with a generated sound bed and no voice. Talking: a portrait from the profile's avatar
(section 19), a still, a stock voice, the talking model, the camera drift. Every clip was looked
at on six frames. Two faceless clips were made again: a wristband that changed its clasp while it
was put on, and one that changed wrists. The place of a saved faceless clip was set by hand where
the niche's own place did not fit the scene (a park, a doorway, a car), and the fixed sentences
of the scene prompt that speak of "lettering and ring" were replaced for products that are not a
can. Both are steps of the making, not of the product: a live preview still takes the place from
`world.ts` and the sentences as they are.

| Creator | Brand | Format | Kind | Voice (seed) | Video seed | Length | File |
|---|---|---|---|---|---|---|---|
| Ștefan Zilnic | ZMEU Energy | `product_in_hand` | faceless | none | 1322041257 | 6.0 s | `off_seed_zmeu_stefan-k3.mp4` |
| Kaiser Nord | ZMEU Energy | `get_ready` | talking | Brian (47) | not returned | 6.6 s | `off_seed_zmeu_kaiser-k2.mp4` |
| Matei Costache | ZMEU Energy | `get_ready` | talking | Will (7) | not returned | 9.3 s | `off_seed_zmeu_matei-k1.mp4` |
| Radu Pe Bară | ZMEU Energy | `pov` | faceless | none | 177802727 | 6.0 s | `off_seed_zmeu_radu-k1.mp4` |
| Maria Vlădoiu | Brumela | `pov` | faceless | none | 1671913884 | 6.0 s | `off_seed_brumela_maria-k2.mp4` |
| Ștefania Runa | Brumela | `pov` | faceless | none | 1583863642 | 6.0 s | `off_seed_brumela_stefania-k2.mp4` |
| Lucian Zamfirescu | Brumela | `product_in_hand` | faceless | none | 1642742077 | 6.0 s | `off_seed_brumela_lucian-k2.mp4` |
| Radu Feraru | Fuguța | `pov` | faceless | none | 93598195 | 6.0 s | `off_seed_fuguta_radu-k1.mp4` |
| Maria Spiridon | Fuguța | `get_ready` | talking | Sarah (11) | not returned | 8.3 s | `off_seed_fuguta_maria-k3.mp4` |
| Cristina Mocanu | Fuguța | `talk_to_camera` | talking | Jessica (7) | not returned | 7.4 s | `off_seed_fuguta_cristina-k3.mp4` |
| Mirabela Chirilă | Fuguța | `pov` | faceless | none | 381311757 | 6.0 s | `off_seed_fuguta_mirabela-k1.mp4` |
| Vlad Gherasim | Larma Fest | `pov` | faceless | none | 1264726020 | 6.0 s | `off_seed_larma_vlad-k1.mp4` |
| Rareș Zotescu | Larma Fest | `pov` | faceless | none | 351133257 | 6.0 s | `off_seed_larma_rares-k1.mp4` |
| Gabriel Hanganu | Miau Bun | `product_in_hand` | faceless | none | 2137785455 | 6.0 s | `off_seed_miau_gabriel-k2.mp4` |

Cost, by the prices of the routing table: a faceless clip about 0.60 USD of video (six seconds)
and under one cent of sound; a talking clip 0.10 USD a second, so 0.66 to 0.93 USD. The whole
batch: 12 image-to-video jobs (7.20 USD), 4 talking jobs (3.16 USD), 15 sound beds, 23 images,
10 voice takes. Within the caps of the task (18 video jobs, 30 images, 16 voice takes).

**Product photos.** `data/media/products/` gained one generated reference per new brand: a serum
bottle (Brumela), a paper delivery bag with a round sticker (Fuguța), a pouch with the word MIAU
(Miau Bun), a woven wristband (Larma Fest). Only the pouch carries lettering.

**The files.** Every new clip is under 2 MB and plays from its first bytes. Each clip of the
manifest, the older ones included, has a `thumb` (a JPEG 360 x 640, about 27 KB) and `durationS`.

**The endpoint.** `GET /api/content/gallery?viewer=brand|manager` (`04-contracts.md`). Items come
from the manifest; whose deal a clip belongs to is read from the seed, and what plays from the
same code that answers a plan with a saved clip. The rules:

- The manager is given every saved clip. The brand is given a deal's clip only when that deal's
  plan holds exactly this preview, ready and shared. On a fresh seed that is the fourteen new
  clips; the three clips of the stage deals appear for the brand as each is shared.
- The studio clip and the consented clip belong to no deal and are in both lists.
- `offerId` is null when the offer does not exist right now (the stage offers after a stage
  reset): the clip is still described, without a link.
- `labels` are the lines a page shows with the clip, in order, in the words of the content plan
  page (a test compares them with `web/src/features/content/copy.ts`): "AI-generated preview.
  Fictional example. Not published.", then "Fictional person. Generated face." for a talking
  clip of a fictional profile, the line about the voice, "Background sound generated by AI." The
  consented clip has "AI-generated preview. Not published." and its consent note.
- Not guarded: as for every clip, the media route is open (section 15).

`useGallery(viewer)` in `web/src/lib/gallery-hooks.ts` reads it. No page shows it yet.

## 19. A likeness, a voice and a persona for every fictional creator (12 Dec, 19:40)

Until now a talking preview worked for the creators with a committed portrait. Anyone else picked
on stage got nothing. All 302 profiles of the example roster are fictional, so each can have a
face and a voice of their own; none is made before it is needed.

**Likeness on demand.** When a talking preview is started for a roster profile that has no face
reference, the job makes one first (`server/content/portrait.ts`): one call to the image model,
1024 x 1536, written from the profile: how the first name usually presents and the age band the
bio implies (data, below), the niche, the place where their content happens as the background, a
friendly resting expression. Nothing of the bio's text, the name or the handle reaches the image
model. The plan stays `queued` while the portrait is made; no new status word was added. The
portrait is then the creator's face reference like any other: the plan shows it, the still is
made from it, and the next preview uses it again.

- **Who.** Only a profile of the roster lane whose row is `synthetic` (`isFictionalRosterProfile`).
  Never the index lane, never an id outside the roster, never the consented team member, never a
  creator who already has a face reference. The consent gate comes first: a creator at `none`
  gets 409 `consent_required` and no image call.
- **Where it is kept.** `<DATA_DIR>/people/<creator id>.jpg` with a `manifest.json` of the same
  shape as the repository's, `kind: "fictional"`, note "Fictional person. Generated face. Made
  when a preview was first asked for, from the profile and its avatar as a loose reference."
  Read at boot, so it survives a restart. Without `DATA_DIR` it lives in memory until the process
  ends. Only `fictional` rows are read from that folder, and a row of the repository wins.
  `POST /api/admin/reset` does not remove a made portrait: no runtime media is removed by a
  reset, and a face that was shown once should not change at the next click.
- **Consistency with the avatars.** The designer's branch shows a small face for every roster
  profile (`web/src/ui/faces/`, an atlas of 96 px cells and a map). When that folder is in the
  checkout and ffmpeg is in the runtime, `AvatarAtlas` cuts the creator's cell, draws it at 384
  px and gives it to the image model as a loose reference ("the same person: the same hair, the
  same age, the same complexion and the same face shape"). Tested on 12 Dec on seven creators by
  looking at avatar and portrait side by side: the likeness held in all seven, a hat and
  glasses included. So that is the method. Without the folder, or without ffmpeg, the portrait is
  made from the profile alone (tests cover both). `AVATAR_ATLAS_DIR` names another folder with
  the two files. Two things to know: the age in a portrait is the avatar's, which for some
  profiles is not the age the bio implies (a student account with a face of forty), and the
  avatars come from a face generator whose licence is not stated (that folder's README).
- **Failure.** A portrait that fails fails the preview, which can be asked again; nothing is kept
  from the failed try.
- **What the plan says before the portrait exists.** The page offers a talking preview only for
  a plan with a `faceReference`. So for a creator who can be given a face the manager's plan
  carries `faceReference: { url, kind: "fictional", onDemand: true }`: the address the portrait
  will have. Until it exists that address answers with the profile's avatar when the server has
  the atlas, else 404; afterwards the same address is the portrait and `onDemand` is gone. The
  brand's plan has no face reference before a preview is shared, as before. The likeness record
  says `faceOnFile: false` until the portrait is made.

**A voice for everyone.** `data/voices.json`, one row per roster profile: `{ voice, delivery,
persona, subject, age }`. `voice` is a stock voice id, or `cloned` for the voice of the
environment, which is TAVO's alone. No code picks a voice at run time: `Personas.stockVoice()`
reads the file, and both pipelines send that id for the creator's deal. A stock voice is labelled
a placeholder ("AI voice placeholder. The creator records the real one."), whatever the
environment's voice is. `delivery` (two or three words) replaces the general style tag for the
voice model that reads tags (the faceless voice-over); the talking voice reads no tags, so it is
not sent there.

- **Which voices.** One Romanian line was made with ten stock voices of the account, with the
  talking settings and seed 47, and measured: length, pauses, and the loss of the provider's
  forced alignment against the text (lower is closer to the words). Nobody listened.

  | Voice | Length | Alignment loss | Kept |
  |---|---|---|---|
  | Will | 5.62 s | 0.378 | men, younger |
  | Brian | 6.16 s | 0.397 | men, older |
  | Chris | 5.80 s | 0.413 | men, younger |
  | Jessica | 5.88 s | 0.419 | women, younger |
  | Sarah | 6.53 s | 0.431 | women, younger |
  | Matilda | 6.30 s | 0.431 | women, older |
  | Liam | 6.87 s | 0.436 | no |
  | Bill | 7.18 s | 0.444 | no |
  | Ivy | 6.50 s | 0.493 | no |
  | Alice | 6.69 s | 0.504 | no |

- **Who gets which.** By presentation and age band (20s and 30s, or older), in turn through the
  voices of the group, in roster order; then two neighbours of a saved sample shortlist that
  would share a voice are moved apart. In the six saved shortlists no more than 4 of 42
  neighbouring pairs share one. Fixed rows: TAVO (`cloned`), Ada Solc (the voice of her saved
  clip, hers alone), and the four creators of the new talking clips.
- **Presentation.** The designer's map records a cell per profile and nothing else, so `subject`
  and `age` were read from the name and the bio by the text model, in the same call as the notes.

**A persona note.** `persona` is one short line per creator on how they talk and what about
("deadpan office sketches, slow banter, polite regional misunderstandings"). Written once by the
cheap text model, 25 profiles a call (`server/content/warm-personas.ts`); 34 were read across the
niches. A note with characters outside plain English is refused and asked for again (four rows
came back with stray characters); one row, `instagram:slow.living.iasi`, was written by hand
after four tries. The note goes into the user message of the plan prompt ("how they talk (write
their spoken lines, on-screen texts and caption in this manner): ..."). The system prompt and the
prompt version are unchanged, and a saved run does not depend on the note: the saved runs were
written before it existed.

**Retries.** The still, the voice and the submit of a video job are tried once more after 408,
429 or 5xx, or when the connection failed before an answer (`fetchWithRetry`): 2.5 s later after
a 429, 1.2 s otherwise. A job the provider accepted has answered 2xx and is never sent twice; a
call that failed while it was being sent could in theory have been accepted, which the second
try would double. A 403 (an account out of balance, seen twice on 12 Dec) is not tried again.
The voice provider allows three calls at the same moment: that 429 is the one the retry is for.

**Measured live** (a local server, real providers, three new deals, each plan written on the
spot, the avatar atlas given through `AVATAR_ATLAS_DIR`):

| Creator | Portrait | Scene | Still | Voice | Clip | Lighter file | Whole job | Voice: length, gap after the first line |
|---|---|---|---|---|---|---|---|---|
| Bunica Ioana (older, Matilda) | 13.1 s | 1.1 s | 17.1 s | 1.1 s | 53.2 s | 2.6 s | 90 s | 7.7 s, 0.36 s |
| Andreea Lăcătuș (Sarah) | 11.3 s | 1.0 s | 10.7 s | 0.7 s | 74.2 s | 1.9 s | 102 s | 5.1 s, 0.33 s |
| Vasile Filip (Will) | 10.9 s | 1.7 s | 13.2 s | 0.9 s | 49.6 s | 2.3 s | 81 s | 8.3 s, 0.94 s |

All three finished at the first try, the portrait matched the avatar, and the six frames showed
no warped face or product. The long gap in the third take is inside a first line of two
sentences ("Eu comand repede. În teorie."), each of which is its own paragraph for the voice.

## 20. One timeline per clip, and a script that fits its format (12 Dec, 22:00)

The lead's report from the demo, on a live point-of-view preview for TAVO: the picture started
again while the voice was still speaking, the position line went back to zero with it, and the
shot list said "TAVO deschide doza și ia o gură" while the can drifted out of the frame.

**Why.** Three causes, each in one place.

1. The picture and the voice of a live faceless preview were made independently
   (`preview-runner.ts`, `run()`): the video at the configured length (5 s unless
   `FAL_VIDEO_SECONDS` says more), the voice as long as its words. The prompt promised "about six
   seconds" for 26 words; measured, three spoken lines take 6.5 to 7.3 s (17, 24 and 23 words,
   the silence at both ends included). So every live voice was longer than its clip.
2. The player (`ClipPlayer.tsx`) used the video element's own loop and clock. A sound more than
   one second longer than the picture was treated like a song excerpt and left running while the
   picture looped; the position line and the captions followed the picture.
3. The plan prompt let a faceless concept use the product in any way ("opened, drunk, worn"),
   no guard looked at it, and the scene prompt had a rule for drinking in a faceless clip: lift
   the can out of the top of the frame.

**The timeline rule** (`server/content/clip-timing.ts`):

- The voice is made first and measured (`mp3DurationMs`), then the video is asked for
  `clipSecondsFor(voice)`: the voice plus 0.4 s, in whole seconds, never under the configured
  length and never over 10 s (`FAL_VIDEO_MAX_SECONDS` lowers that). The sound bed is made as long.
- The spoken lines of a faceless concept are held to 26 words by the guard (under nine seconds
  by the measurements) and the prompt asks for 20 there ("about seven seconds"), so the clip
  stays inside what the model offers. A concept with the creator on camera keeps its budget (26
  asked for, 30 allowed): its clip is as long as its voice.
- A voice that even the longest clip does not cover: with ffmpeg the last frame is held to the
  end of the voice (`tpad`, in `transcode.ts`); without ffmpeg the player does the same.
- A live talking clip is as long as its audio. With ffmpeg the voice gets 0.4 s of silence at
  its end before the talking model is called, as the saved clips do, so the loop does not cut
  the last word. Measured: the voice ended 0.53 s before the cut.
- The player (`web/src/features/content/timeline.ts`, `ClipPlayer.tsx`): one timeline, as long
  as the longer of the picture and the sound that belongs to it. When the sound is the longer
  one the picture rests on its last frame until the sound has ended, then both start again
  together. The position line, the clock and the captions follow that timeline. Two lengths
  within 0.15 s are one length (an mp3 pads its end). A song excerpt is not part of the clip
  and runs on while the clip loops, as before (`soundRunsOn`).
- Not muxed. Putting the voice inside a faceless clip's file was considered: it would make the
  player trivial, but a live bed arrives after the clip is shown, the song slot is a file from
  outside the clip, the runtime may have no ffmpeg, and the page takes its sound control and
  its voice label from the separate track. One clock in the player covers every case.
- A live faceless preview with a voice now costs 0.70 to 0.80 USD of video in place of 0.50:
  the clip is seven or eight seconds long.

**The format rule** (`server/content/format-fit.ts`):

- A faceless concept (`pov`, `product_in_hand`, `before_after`, `text_overlay`) asks only for
  what hands and a product can show. In its hook and shots: no sip, taste, bite, drinking or
  eating, no smile, laugh or wink, no look or word to the camera. In its spoken lines: no telling
  of a sip, a smile or a look ("iau o gură"); saying that one drinks the thing is allowed.
- The prompt says so (`FORMATS` in `prompt.ts`), and the guard repairs: a hook or a shot loses
  the part a face would have to do when something filmable is left ("TAVO deschide doza și ia o
  gură" becomes "TAVO deschide doza"). A shot that is nothing but the action, or a spoken line
  that tells of one, fails the concept, and a template takes its place.
- The scene prompt (`preview-scene.ts`, version `p4`): nobody drinks; the product stays inside
  the frame from the first frame to the last and is never brought towards a mouth. The fixed
  sentences no longer speak of "lettering and ring", which was true of the can only.

**The video model's own prompt rewriting** is switched off (`promptExpansionFor` in
`preview-adapters.ts`; `FAL_VIDEO_PROMPT_EXPANSION=on` brings it back). The provider rewrites a
prompt before it renders, by default. Ours is already written out in full and carries rules that
must hold. Two comparisons on 12 Dec, same still and same prompt, one clip each way: with the
rewriting the camera moved from a wide view to a close one and the brand's name appeared on a
bag, and a wristband moved to the other wrist; without it the camera stayed in place and the
markings held. It does not stop every invention: in the second comparison a phone appeared on
the table without it. Two pairs are a small sample.

**The audit of what is saved** (12 Dec, 22:00; lengths by ffprobe, the end of the voice by
silence detection):

- All 19 saved clips: no sound file is longer than its picture by more than an mp3's padding
  (0.03 to 0.05 s), every voice ends 0.4 s or more before the cut, every caption ends inside its
  clip. One exception: the consented clip's voice runs to its last frame and its last caption
  ended 0.19 s after the clip. The caption was shortened; the clip is not processed again.
- The 54 concepts of the 18 saved runs against the format rule: six faceless concepts asked for
  a sip, a taste or a bite. Their shots were reworded by hand (each file's `note` says so). Two
  faceless concepts were over the word budget (27 words) and had their own words written again.
- The stage clip `off_demo_tavo` k1 had the flaw of the report: the can was lifted out of the
  frame. Its picture was made again (the can is held and opened in frame); the voice is the
  accepted take, mixed with a new sound bed. The earlier files are in the scratch folder of the
  pass.
- The saved runs and clips are filed against the new prompt versions (`c7`, `p4`): their text
  passes the new guards, and their pictures were looked at again.
- The stage clip's picture was made a third time at 23:20 (QA finding Q4-37). In the second one
  the can stayed in frame but turned shorter and wider in the third second, its label and ring
  moved down, and its tab was open before a finger pulled it. So the scene prompt (`p5`) now
  says, for every faceless clip, that nothing changes size or proportions, and for a product:
  "The product keeps its shape and proportions for the whole clip: it is as tall, as wide and as
  far from the lens in the last frame as in the first, and its label and markings stay at the
  same height on it. What closes it (a tab, a cap, a lid, a seal) is closed in the first frame
  and stays closed until a finger opens it." The scene writer is told to keep a held product in
  place while the other hand acts on it. Measured on the can itself, at four frames a second (the
  lettering as the unit: how far it sits under the rim, and how far the ring sits under it):
  second picture 1.82 to 2.58 and 1.02 to 1.12 between the first and the last second; third
  picture 1.85 to 1.81 and 1.04 to 1.03. One generation was enough. The voice is the accepted
  take; the bed was made again for the new picture.
- `data/cache/s01.json` to `s06.json` are shortlists: they hold no clip and no shot list.

## 21. A talking clip that sounds and moves like one person talking (12 Dec, 22:50)

The lead's verdict on the test clips: the voice has "hard stops, robotic cadence", and the body is
stiff with one hand beating in time with the speech. A separate study measured both against the
take he had approved by ear and wrote a recipe
(`/tmp/claude-0/s/033233516142/scratchpad/natural/SPEC.md` on the day); this section is what of
it is built. Nobody has listened to or watched the results yet.

**What was wrong.** The voice read short pieces as sentences: four fragments of four syllables,
each ending on a full fall of the voice. The cause was the text (a comma inside a short opening
sentence, sentences of a few syllables) and chance (one request gives very different phrasing from
seed to seed). The settings of the voice did not matter and are unchanged. The stiffness came
from our own motion prompt ("small natural head movement ... The hand holding the can stays
still"): the talking model does what the prompt says.

**The spoken line** (`server/content/spoken-line.ts`, `syllables.ts`; Romanian only, nothing was
measured for English):

1. The opening sentence is one clause with no comma, 8 to 16 syllables.
2. No sentence under 8 syllables, none of one or two words. "Brand, one fact!" is the shortest
   allowed and keeps its comma.
3. At most one comma in a sentence, never one that leaves under 5 syllables at either end.
4. Two or three sentences; the brand carried inside a flowing sentence in preference to three
   short statements.
5. No sentence much past 20 syllables (the guard allows 22).

- The plan prompt asks for this in words a model can count (4 to 8 words, no stray two or three
  words after a comma). Measured on 16 on-camera concepts of 8 fresh plans: 8 followed every
  rule as written, 15 after the comma repair below.
- The repair (`withoutBreakingCommas`, applied in `talkSpokenText` when the line is sent to the
  voice): every comma of the opening sentence is taken out, and so is any comma that leaves a
  fragment or is one too many. The card keeps the line as it was written. The study proved the
  repair for the opening sentence; using it for the other commas is our extension of the same idea.
- The guard (`talkingLineProblems`, in `inspectConcepts`, so for what a model has just written
  and not for saved runs): a concept with the creator on camera whose lines no comma repair can
  save (an opening outside 8 to 16 syllables, widened to 22 in section 23; a sentence that is a
  fragment; one too long) is
  replaced by a template. Four Romanian template lines were rewritten as full sentences so the
  templates pass too.

**The voice** (`server/content/take-pick.ts`, `preview-runner.ts`): the request is unchanged. It
is sent 8 times with seeds 47, 11, 12, 7, 3, 21, 33 and 58, three at a time (the provider allows
three calls at once), and each take is measured with ffmpeg's `silencedetect` at -35 dB and 0.12
s. A take passes when the longest pause is at most 0.45 s, the pauses are at most 14% of the
voiced span, no more than two stretches under 0.9 s follow each other, there are no more
stretches than sentences plus commas, and the rate is 5.5 to 6.8 syllables a second. The lowest
score among the passing takes is used; with none, eight more are made once, then the lowest
score of all, and the log says so. The log names the seed and the numbers of every clip.

- `ELEVENLABS_TALK_TAKES` sets the number of takes in a round (default 8; 1 switches the picking
  off). Eight takes cost eight times the characters of the line.
- A runtime without ffmpeg, a measure that fails, or a picker that gives nothing: one plain take,
  as before. The picker never fails a preview.
- The picked take has its trailing silence cut and 0.5 s added before the talking model gets it.
- Left out: the pitch at the end of a stretch (the study's own script, with a pitch tracker; the
  five checks do not need it). The check that the brand word is recognised by a speech-to-text
  service was left out here and came with section 23.

**The picture** (`server/content/talk-scene.ts`, version `t5`):

- The still shows what should move: the person stands at middle distance, seen from the knees
  up, the head about a tenth of the frame's height, the product in one hand at the lower chest
  and the other arm hanging, both hands in frame. It is made at 1152 x 2048. A chest-up selfie
  left the model no free hand and no stance, and it invented a hand in a third of the study's
  takes.
- The motion prompt asks for a body mostly at rest with one or two real gestures: the product
  raised once when it is named, one open-palm gesture of the free hand, the weight shifted two
  or three times, small head movements, nothing repeated, no turning away. A voice under six
  seconds gets the shorter wording (one raise, one shift). It is written for the length of the
  voice, after the voice is made.
- `DEFAULT_TALK_MOTION` in `talk-scene.ts` is the one line that chooses the style, and
  `FAL_TALK_MOTION` overrides it: `gestures` (the default above), `raise` and `palm` (the exact
  wordings of the two candidates the lead was shown), `still` (the wording before the study).
- Never ask for a head turn: "his head turns a little to one side" gave a full turn away.

**Not built from the study:** putting the creator into a real scene video (its section 7: a
matte, a composite that follows the camera), the Kling route with a lip-sync pass, the cheaper
tier of the talking model, the automatic check of hand movement against loudness (the study does
not propose it as a gate), and cutting a scene video to the voice's length. The product makes
its talking clip from a generated still, so none of these has a place in it yet.

**The saved talking clips** (five, and the consented one) were made with the earlier recipe:
chest-up, the old motion prompt, one take. They are filed against `t5` so the stage still has
them; they are not what a live preview looks like now.

**Proof, live** (a local server, real providers, a new deal for TAVO, the plan written on the
spot): lines "Azi am emoții înainte să urc. / Mi-am luat ZMEU Energy pentru drumul spre scenă. /
După concert vă spun ce piesă a prins!". Eight takes, two passed, seed 33 picked: stretches of
1.50, 2.38 and 1.68 s, pauses of 0.29 and 0.29 s (10% of the line), 5.54 syllables a second.
The voice step took 2.3 s. Clip 6.57 s at 1080 x 1920, the voice ends 0.43 s before the cut,
the whole job 57 s. In six frames: seen from the thighs up, both hands in frame, the can raised
once, one open-palm gesture, the face the same throughout. The can came out shorter than the
product photo's.

## 22. When to post, formats used most, and the creator's side of the DNA (12 Dec, 22:55)

Section 21 is the content branch's (the talking clip). This section is the work of
`lead/creator-gaps`, set against `docs/18-dna.md`.

**When to post.** `GET /api/offers/:id/posting-times` answers for an accepted offer with
`PostingTimes` (`shared/contracts.ts`): `{ offerId, source, lang, platform, windows }`, one to
three windows of a week, each `{ day, from, to, why }` in Romanian time. 404 for an unknown offer,
409 `not_accepted` before the offer is accepted. Web: `usePostingTimes` (`web/src/lib/posting-hooks.ts`)
and the panel `PostingTimes` (`web/src/features/content/PostingTimes.tsx`), shown under the
concepts of a deal's content plan for both viewers and under the concepts of each deal in the
creator's view.

It is a suggestion, never a measurement: the build has no audience data. The order of sources
(`server/posting/generate.ts`):

1. A saved sample for this offer (`data/cache/posting/<offerId>.json`), used only when its prompt
   version and its input hash match. `source: "ai"`.
2. One small text call (`posting_times`, the content model, 8 s). The model is given the platform,
   the deliverable, the profile's niches, city, bio and recent captions, and the brief, and is told
   it has no audience data. `source: "ai"`.
3. A fixed rule of thumb per platform (`server/posting/fallback.ts`), the same for every creator.
   `source: "fallback"`.

The guards (`server/posting/guards.ts`) judge each window on its own: two hours give or take one,
a reason of 12 to 140 characters, no banned word, no `!`, `?`, `#` or emoji, nothing that reads
as a measurement (data, statistics, studies, an algorithm, peak hours, percentages, "most
active", engagement), nothing that speaks as the creator or to the reader outside quotation
marks, and nothing that states what an audience does as a fact: a reason that names an audience
(the public, followers, students, people, an age range) has to carry a word of likelihood ("can",
"may", "usually"; "poate", "pot", "de obicei"). The prompt asks for the same. A bad or repeated
window is dropped; fewer than two good ones and the rule of thumb answers.

What the screen says. Under a model answer each reason carries the AI mark and the note reads
"Suggested by AI from the profile and the brief. Not measured: this demo has no audience data."
Under the rule of thumb there is no AI mark and the note reads "A general rule of thumb for
{platform}, the same for every creator. Not measured: this demo has no audience data."

The samples. 17 files, one per accepted offer of the seed, written by `server/posting/warm.ts`
from the app's own model call. A sample is written only when the answer passed the guards whole;
nothing in a sample is hand-written or repaired. Every result was read before it was kept. All
17 were made again on 13 Dec with the rule about audience habits (QA round 4, Q4-38: some saved
reasons stated a habit of the audience as a fact); one offer needed a second try. An offer accepted on the stage has no sample: with the model live it gets a
call, in cache mode it gets the rule of thumb.

**Formats used most.** The DNA promises "trending ideas and templates". The build has no trend
data, so the word is not used. The creator's view lists the formats of the studio's shared clips
by how many clips use each (`formatCounts`, `web/src/features/content/gallery.ts`), and each row
opens one clip of that format. The note reads "Counted from the {n} example clips made in the
studio. Not market data."

**The creator's view (`/creator`).** Each section names what a creator gets in the DNA's words,
as a chip on its heading: Speed, Education, Recurring revenue, Control, Ideas and templates, and
Less revisions on each deal's ideas.

- Speed: each offer row says "Answered in {time}" or "Not answered yet". The time runs from the
  offer being sent to the first counter, acceptance or decline by the creator or the manager, read
  from the offer's own events. In the seed those times are example data.
- Education: one line under the receipt says why the deduction is what it is (6% is 10% of 60%,
  decision B7; or why a managed creator has no tax line), and one line under the numbers says what
  Authority is. No course, no article.
- Recurring revenue: "What you have earned" sums what the creator receives from accepted deals, in
  total and per brand, and counts the brands with more than one deal. Nothing is projected. The
  note reads "Recurring revenue is the same brand booking you again. This demo has single deals
  only, no series deal."
- Less revisions: "One concept is approved before anyone films."

Not built, on purpose: live audience data, a trend feed, a series deal or retainer, a course.

## 23. The excitement of the voice (12 Dec, 23:55)

> 13 Dec: the lead heard the study's five "energy levels" as the same, so this measure is
> rejected. The switch stays off; the code is left in place. Section 24 has what replaced it.

An addendum of the same study (`SPEC-2.md` beside the first, read on 12 Dec at 23:39): two takes
that both pass the cadence checks of section 21 can still differ in how lively they sound, and
the cadence score does not see it. On the line the lead liked, eight takes and the lowest score
reach the level he calls right about one time in four. This section builds the addendum's
measure and its step in the picker **behind a switch that is off by default**, because the
measure has been set against his ear on five takes only.

**The measure** (`server/content/take-energy.ts`, ported as it is, constants included): the take
is decoded with ffmpeg to mono at 16 kHz; in frames of 40 ms every 10 ms the loudness and, by
autocorrelation between 75 and 400 Hz, the pitch are found; frames an octave off the median are
dropped. Over the frames with a pitch, `lift` is the 90th centile of the pitch minus its median
in semitones, `punch` the same for the loudness in dB, and `energy = lift + punch / 2`. A lively
take keeps returning to a low resting pitch and jumps up and gets louder on the stressed words;
a flat one sits high and even. The port gives the study's numbers on its five test files
(5.61, 5.62, 3.60, 6.97, 3.97); the one that is in the repository,
`data/media/consented-serban.mp3`, is a test (lift 2.42, punch 6.37, energy 5.61), and so is a
made signal whose expected numbers come from the study's own script.

**The pick** (`pickTakeByEnergy` in `take-pick.ts`, `pickedTake` in `preview-runner.ts`): with
the switch on, all 16 seeds are made up front, three at a time. The five cadence checks decide
which takes may be used, unchanged. Among those that pass, the takes with energy at most 7.0
are kept; the liveliest of them is the top, and among the takes within 0.3 of the top the one
with the lowest cadence score is used. With every passing take above 7.0, the least lively of
them; with no passing take, the lowest cadence score of all, as before. The log lists every
take (passes or why not, score, energy) and the seed, energy, lift and punch of the one used,
and warns when that energy is under 5.0. Nothing is rejected for being flat.

**Only the voice of the environment.** Every number of the study comes from one cloned voice.
Eight takes each of two stock voices of the roster, measured on 12 Dec with the same request,
gave 3.4 to 10.4 and 5.9 to 9.7: another scale, on which a bound of 7.0 would pick the flattest
take that passes. So a creator who speaks with a stock voice (`data/voices.json`) keeps the pick
by cadence, eight takes, exactly as in section 21, whatever the switch says.

**The name, heard** (`server/content/take-heard.ts`): energy does not catch a slip of the
tongue, and a transcriber wrote the event's name wrongly in 3 of the study's 20 takes. Where a
speech-to-text model is named in the environment, the take about to be used is transcribed
(0.6 s here) and the brand's name has to be in what comes back, letter for letter, capitals,
diacritics and spaces aside: the slip heard earlier that day, "zemeu", is one letter away. When
it is not, the take is set aside and the next pick is tried, three takes at most; after three,
or when the transcriber gives no answer, the first pick is used, since the transcriber may be
the one that is wrong. Only the brand's name is listened for, and only when the written lines
contain it: a deal has no other name on record, so the event of the study's slips is not covered.
It works with either picker and is off without the variable.

**Settings.** None of them is needed; without them the picker is the one of section 21.

| Variable | What it does | Default |
|---|---|---|
| `ELEVENLABS_TALK_ENERGY` | `on` switches the energy step on | off |
| `ELEVENLABS_TALK_ENERGY_MAX` | the bound above which a take is too much; when the lead names a level on the five-take ladder, that level plus 0.5 | 7.0 |
| `ELEVENLABS_TALK_ENERGY_LOW` | under it the log warns | 5.0 |
| `ELEVENLABS_TALK_TAKES` | takes in a round | 8, or 16 with the energy step; 8 with the step is the faster fallback (eight more are made only when none passes) |
| `ELEVENLABS_HEAR_MODEL` | the name of the provider's speech-to-text model; with it the brand's name is listened for | none: no take is transcribed |

**The line** (`server/content/prompt.ts`, version `c9`; `spoken-line.ts`; `guards.ts`). The
prompt for lines spoken on camera now names three shapes and prefers the first two, which
measured about half a point more energy and pass the cadence checks at least as often: (a) a
question to the viewer as the hook, then one sentence that opens with the brand and runs on
after one comma; (b) a long opening statement, the brand with one fact as its own exclaimed
sentence, a short close; (c) two flowing statements with the brand carried inside the second,
which stays because the lead called it the better hook. The brand may stand alone only after a
long opening, three short statements in a row are still out, and the opening never ends with an
exclamation mark; it may end with a question mark. Every cadence rule of section 21 stands,
with two bounds moved so that the study's own lines pass the guard: the opening sentence may
have up to 22 syllables (was 16; the three example openings have 19, 20 and 20, and the guard as
shipped rejected the line the lead called best overall), and a sentence up to 30 (the first
study's own number; the guard had 22). A line of a creator on camera may have 14 words (12 off
camera; the question hook as measured has 13); the total stays 30. Saved runs were filed
against `c9` with their text unchanged.

**The energy beside the seed.** A saved talking clip records `voiceEnergy` next to `voiceSeed`
in `data/media/manifest.json`: the consented clip 5.61, TAVO's talking clip 5.79, and the four
stock-voice clips 5.08 to 8.5, which are on that other scale.

**Proof** (12 Dec, 23:50, a local server with the switch on and the transcriber named; a new
deal, the plan written by the text model with the new prompt, a talking preview): the model
opened the talking concept with a question ("V-ați prins vreodată de o piesă din primele
secunde?") but did not open the answer with the brand, and wrote three sentences; the other
concept with the creator on camera is three statements. One plan is not a measure of how often
the model follows the shapes. 16 takes, 6 passed the cadence checks, with energies 5.13, 5.27, 4.45, 4.73, 3.36
and 4.14. The top is 5.27 (seed 33); seed 7 is within 0.3 of it at 5.13 (lift 2.44, punch 5.37)
and has the better cadence score (1.43 against 1.53), so seed 7 was used: stretches of 2.48,
2.94 and 1.26 s, pauses of 0.15 and 0.35 s, 7% of the line, 6.28 syllables a second. The
transcriber heard the brand in it. The lowest cadence score of the sixteen was seed 5 at 4.73,
which is what the step changed; the first eight alone would also have given seed 7. The voice
step took 6.2 s; the same line timed on its own took 2.2 to 2.5 s for eight takes with the
cadence checks and 5.2 to 5.6 s for sixteen with their energy, so the step adds 3 to 4 s. The
preview was ready 72 s after the request (still 12.9 s, the talking model 49.5 s for a 7.6 s
clip), under the 100 s that would call for the eight-take fallback.

**Not proven.** The measure against his ear beyond five judgements; both bounds; any voice but
the cloned one and any language but Romanian; whether what the transcriber mishears is audible.
If his order of the five-take ladder is not the order of the numbers, the switch stays off.
The study's insertion route (a video model first, lip-sync after) is another pipeline and is
not built.

## 24. A refused voice, and pauses where a person breathes (13 Dec, 01:11)

Written with the voice provider's account out of credits (since 13 Dec, 00:30): nothing in this
section has been run against the provider. Everything is tested with scripted adapters, made
signals and saved files.

### When the voice provider refuses the account

Before: a talking preview started without credits made its still (an image call) and then
failed with "Preview failed."; a faceless one went on without a voice.

- `server/content/voice.ts` reads the refusal. The quota answer, as it was saved that night, is
  `{"detail":{"type":"invalid_request","code":"quota_exceeded","message":"This request exceeds
  your quota of ...","status":"quota_exceeded","request_id":"..."}}`. Its HTTP status was not
  recorded, so the body decides: `code` or `status` of `quota_exceeded` under any refusing
  status is `quota`; a 401 or a 403 with another body is `authorisation`. Both are thrown as
  `VoiceRefusedError`. A wrong voice id, a busy moment and a server error are not refusals.
- A talking preview (`runTalk` in `preview-runner.ts`) now makes its voice first: before the
  portrait, the scene and the still. A refusal fails the job there, and the preview carries
  `failure: "voice_unavailable"` (additive in `ContentPreview`). The page then reads **"The
  voice cannot be made right now, so a talking preview cannot be made either."** in the place
  of "Preview failed.", with the same one retry. A refusal stops the take picker after its first
  batch (three requests at most).
- The refusal is remembered for five minutes (`VOICE_REFUSAL_MEMORY_MS`). In that time a talking
  preview fails at once in `start()`, with the same reason and no call to any provider, and a
  faceless preview is made without asking for its voice. The next voice that arrives clears it.
- A faceless preview without a voice is as before: the clip has the configured length
  (`clipSecondsFor(null)`), `audioUrl` and `voice` are null, the player has no audio element and
  the captions are the title line over the whole clip.
- `AiRuntime.releaseCall()` gives back a model call that `start()` promised and that was never
  made because the voice failed first: the trial slot of an open breaker would otherwise stay
  taken.

### The pause rule (`server/content/take-pauses.ts`), behind `ELEVENLABS_TALK_PAUSES`

The lead on the talking proof of section 23: "after the question theres no pause, doesnt feel
like a question. Also after the word 'preview' same thing". The third round of the study found
why: the checks of section 21 count how much silence a take has, so the picker chose the take
with the least (0.15 s after the question) and failed takes for a pause of 0.45 s. Its rule
asks where the silences are. **Off by default; with the variable unset the takes are picked as
in section 21, and the text sent to the voice is the same.**

| Rule | What it asks | Status |
|---|---|---|
| R1 | no silence (0.12 s or more under -35 dB) after a word with no punctuation that is not followed by a clause word ("și", "dar", "iar", "însă", "sau", "ori", "că", "care", "când", "dacă", "deși", "fiindcă", "pentru", "ca") | his words on the first clips |
| R2 | a silence at a comma or before a clause word is a breath of 0.30 s at most | not confirmed by ear |
| R3 | the pause at every sentence end is written by the code: 0.35 s; 0.55 s after a question; 0.50 s before a last sentence that turns to the viewer (a question, or a call to act) | not confirmed by ear |
| R4 | 6.2 to 7.6 syllables a second while speaking, pauses left out | upper bound not confirmed |
| R5 | no more than two stretches under 0.9 s in a row | kept from section 21 |

The numbers are the study's and sit in `PAUSE_RULE`, marked as unconfirmed.

- **Takes.** Made one at a time with the seeds of section 21 (47, 11, 12, 7); the first that
  passes R1, R2, R4 and R5 is used and no more are made, since nothing chooses between passing
  takes. When none of four passes, four more are made once, then the take with the fewest
  findings is used. The study asked for four takes made together; one at a time gives the same
  take for fewer characters. `ELEVENLABS_TALK_TAKES` sets the takes of a round, as before.
- **Which word a silence follows.** Two ways, used together. (a) The provider's request with
  character times (`synthesizeTimed` in `voice.ts`, `POST .../with-timestamps`): the answer is
  read as the provider's reference documents it (`audio_base64`; `alignment` with `characters`,
  `character_start_times_seconds`, `character_end_times_seconds`). **That shape is written from
  memory of the reference and has never been called from here.** So an answer in another form
  gives the audio with no times, an endpoint that fails is asked once and never again in that
  process, and times are used only when their characters spell the text word for word. (b) The
  audio alone: the stretches of speech between the silences are matched to the words by their
  syllables at the take's own pace, all silences placed together, a sentence end or a comma
  preferred to the middle of a phrase. On 272 takes of the study that a transcriber had timed,
  (b) names the same stops inside a phrase as the study's own rule on 255 and measures the same
  pause at 438 of 442 sentence ends; the two takes it gets wrong fail R2 and are not rewritten.
- **Writing the pauses** (`rewritePauses`): at each sentence end the silence found there at -40
  dB (0.06 s or more) is replaced by digital silence of the set length, and the last 8 ms before
  it fade out. Commas, the head and the tail are left as spoken. The pauses are written only
  when the sentence ends are placed with confidence: every end has a silence; where both (a) and
  (b) exist they name the same silence for every end (otherwise the audio alone judges the take
  and its pauses are kept); and with (b) alone the take has no stop and no overlong breath,
  either of which can be a misplaced silence.
- **The comma repair of section 21** took every comma out of the opening sentence. Under this
  rule a breath at a comma is allowed and what must not happen is a comma in a short opening, so
  with the switch on only an opening of up to 16 syllables loses its commas; a longer one is
  treated like any other sentence (one comma at most, 5 syllables or more on both sides). With
  the switch off the repair is unchanged.
- Romanian lines only: the clause words, the syllable count and every measurement are Romanian.
  An English line keeps the picker of section 21. The transcriber check of section 23 still
  applies to the take that passes. The energy step is not used while this rule is on.

| Variable | What it does | Default |
|---|---|---|
| `ELEVENLABS_TALK_PAUSES` | `on`: the pause rule, with the provider's character times and the audio read together. `audio`: the same, never asking for the times | off |
| `ELEVENLABS_TALK_TAKES` | takes in a round | 8, or 4 under the pause rule |

**What the pause writing does to saved takes** (measured offline; `server/content/take-pauses.test.ts`
holds the first as a test):

| Take | Sentence ends as made | After writing | Length | Joins |
|---|---|---|---|---|
| The approved take (`data/media/consented-serban.mp3`) | 0.26 s, 0.21 s; comma 0.18 s | 0.36 s, 0.36 s; comma 0.18 s | 6.061 s to 6.315 s, as computed | sample before 0, after 333 and 343 of 32768 |
| The talking proof of section 23 | 0.15 s after the question, 0.33 s before "Spuneți-mi ..." | 0.57 s, 0.52 s | 7.786 s to 8.371 s | 0, then 359 and 354 |
| The study's morning take 1 | 0.33 s, 0.28 s | 0.57 s, 0.37 s (the study's own rewrite of this take measures 0.57 s for its 0.55) | 7.263 s to 7.592 s | 0, then 462 and 394 |

A written pause measures about 0.02 s over its set length because the voice's own quiet edges
on both sides count as silence at -35 dB. The step back into the voice is the take's own first
sample above -40 dB (328 of 32768), so nothing is added at the join. As an mp3 again each take
reads the same.

**To run when the account has credits** (no picture is made, four takes at most):

```
ELEVENLABS_TALK_PAUSES=on npx tsx server/content/pause-check.ts
```

with the voice variables of a talking clip set. It says the study's question line. Expected,
from the study's eight takes of that line with today's recipe: seven pass this reading (seed 21
is at 6.15 syllables a second, just under the bound), and seed 47, the first one made, measured
6.71 syllables a second with 0.39 s after the question, 0.39 s before the last sentence and a
breath of 0.16 s at the comma. So: the first take is used; "which spell the text word for
word" and "times and audio place every sentence end at the same silence" if the endpoint is
what the reference says; "Pauses set: after "cod?" 0.33 to 0.45 s to 0.55 s, after "zahăr!" 0.28
to 0.40 s to 0.35 s"; as sent on, "passes", 6.2 to 7.6 syllables a second, sentence ends 0.55 to
0.59 s and 0.35 to 0.39 s; last line `OK`. A seed does not give the same take every time, so the
numbers move inside those ranges. If the line about the endpoint says it failed or gave no
times, the rule still works from the audio, and `=audio` saves the failed request.
