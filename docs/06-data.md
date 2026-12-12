# 06. Data

The dataset schema, the two lanes, the data files, seed content, the checks, and how more data is made or exported.
Read by the lead (who commits every data file) and DATA-QA (who authors and checks the content).

No data file exists in the repository before 10:00. The example roster and the managers file were
prepared before the event, are declared in the write-up, and are kept outside the repository until
10:00; they are the lead's first data commit. Seed offers are specified here and written as data
during the event. Sample briefs are written during the event. JSON below is example data inside a
document.

## 1. Two lanes

| Lane | File | What it is | In the product |
|---|---|---|---|
| `roster` | `data/roster.json` (required) | the example roster: fictional profiles written with an AI tool, `synthetic: true` | bookable: price anchor, Send offer, appears in inboxes |
| `index` | `data/index.json` (optional) | real public accounts from the open index, `synthetic: false` | shown with a reason and the status line "Public profile. Not on {APP_NAME} yet. Not contacted."; no price, no offer control |

- `lane` is not in the files. The loader assigns it from the file a row came from, and also derives
  `tier` from `followers`.
- With no `data/index.json` the app runs on the roster alone, `indexSize` is 0 and the index tab is
  not rendered. This is the default at 10:00.
- The crop test (no rectangle with a real handle and a euro amount) is enforced by data as well as
  by contracts: an index row has `rateFromCents: null` and `managerId: null`, and the loader fails
  if it does not.
- An id may exist in one lane only. If the same id is in both files the loader fails.

## 2. Row schema (both files)

File shape: `{ "version": "roster-2026-12-12", "rows": [ ...rows ] }`. The two `version` strings
joined are the `dataVersion` that keys the committed cache.

One real row of the roster (the committed file wins if this ever differs):

```json
{
  "id": "tiktok:ada.solc",
  "handle": "ada.solc",
  "platform": "tiktok",
  "name": "Ada Solc",
  "kind": "creator",
  "niches": ["fitness", "lifestyle"],
  "followers": 205300,
  "engagementPct": 4.1,
  "authority": 84,
  "city": "Cluj",
  "bio": "Antrenamente scurte înainte de cursuri. Studentă la Cluj, cafea și sală la 6 dimineața. Vara mă găsiți pe la festivaluri. Public 18-24.",
  "recentCaptions": ["6 dimineața, sala goală, cel mai bun antrenament", "Ce mănânc într-o zi de sesiune", "Ce pun în rucsac pentru trei zile de festival"],
  "managerId": null,
  "rateFromCents": 150000,
  "synthetic": true
}
```

| Field | Type | Rule |
|---|---|---|
| id | string | exactly `<platform>:<handle lowercased>` |
| handle | string | no `@`, no spaces |
| platform | `instagram` \| `tiktok` \| `youtube` | |
| name | string, 1 to 60 chars | display name |
| kind | `creator` \| `artist` | |
| niches | 1 to 3 slugs, primary first, no duplicates | from the taxonomy below |
| followers | integer, at least 1 000 | |
| engagementPct | number with one decimal, 0.1 to 30.0 | a percentage: `4.1` means 4.1% |
| authority | integer, 0 to 100 | the profile's Authority score. Supplied as data for the demo (see below); shown, never computed here |
| city | string or null | display form with diacritics, e.g. "București", "Cluj", "Iași" |
| bio | string, at most 220 chars | may be empty |
| recentCaptions | 0 to 3 strings, each at most 140 chars | |
| managerId | null \| `mgr_label` \| `mgr_agency` | index rows: always null |
| rateFromCents | integer or null | a multiple of 5 000, between 5 000 and 10 000 000. index rows: always null |
| synthetic | boolean | roster rows: true. index rows: false |

Not in any row: photo or avatar URL, region slug, post statistics, average views, audience data,
any contact detail, any score other than `authority`.

**Authority.** The values are supplied as data for the demo: one integer per profile, merged into
the file by hand. The scoring that produces Authority in Lyren is work that existed before the
event and is not in this repository: no formula, no weights and no script that derives the number.
The server reads the field and passes it to the screens. The matcher, the fit level, the price
check and the model prompts do not read it.

Text and diacritics: names, cities, bios and captions in the roster are Romanian with diacritics,
in all 302 rows. Every text comparison (keywords, cities, cache key) normalises both sides first:
Unicode NFD, strip combining marks, lowercase. Display always uses the original text.

Niche taxonomy (25 slugs; the order is the `nicheIndex` used by `/api/field`): `fitness`,
`nutrition`, `fashion`, `beauty`, `travel`, `tech`, `gaming`, `finance`, `food`, `parenting`,
`lifestyle`, `business`, `education`, `health`, `sports`, `music`, `art`, `photography`,
`automotive`, `pets`, `home`, `comedy`, `news`, `science`, `environment`.

## 3. The example roster

These statements were checked against the prepared file (`version` "roster-2026-12-12").

| Property | Value in the file |
|---|---|
| Size | 302 profiles: 12 per primary niche across the 25 niches, plus the two hero profiles (so `music` and `fitness` have 13) |
| Kinds | 289 creators, 13 artists |
| Label roster | 23 with `managerId: "mgr_label"`: 13 artists and 10 creators. The label signs influencers of all sizes as well as artists |
| Label artists | 13, all `kind: "artist"`, primary niche `music` (every music profile, TAVO included) |
| Label creators | 10, all `kind: "creator"`: 2 nano, 3 micro, 3 mid, 2 macro; primary niches lifestyle 2, beauty 2, fitness 2, comedy 1, fashion 1, gaming 1, food 1; 7 on TikTok, 3 on Instagram. Diana Albu, Dan Cârjă, Ștefan Zilnic, Ema Cojocaru, Vlad Gherasim, Andreea Lăcătuș, Alin Tăbăcaru, Miruna Dascălu, Teodor Marinescu, Ioana Brătescu |
| Agency talent | 8 with `managerId: "mgr_agency"`, all `kind: "creator"`, over 5 primary niches (beauty 2, lifestyle 2, comedy 2, gaming 1, food 1) |
| Independents | the other 271, `managerId: null` |
| Rate cards | 32: the 31 managed profiles and Ada Solc. A managed rate card is about 1.1 times the mid estimate, rounded to 100 EUR. The other 270 independents have `rateFromCents: null` and are anchored on their estimate |
| Platforms | 135 instagram, 108 tiktok, 59 youtube; every niche has at least 3 instagram, 3 tiktok and 2 youtube |
| Tiers | every niche has at least 2 nano, 3 micro, 2 mid and 1 macro, except `music`, which has no nano (5 micro, 4 mid, 4 macro: label artists start at micro) |
| Followers, engagement | 6 100 to 2 401 179 followers; 1.3% to 10.4% engagement |
| Cities | 25 distinct cities; 73 profiles in București (24%), 46 in Cluj, then Timișoara, Iași, Brașov, Oradea, Sibiu, Craiova, Constanța and smaller ones; 13 profiles have `city: null` |
| Text | every profile has a bio (longest 173 chars) and exactly 3 captions (longest 73 chars), in Romanian with diacritics |

Hero profiles (exact values; a check and the worked example depend on them):

| Field | `tiktok:tavo` | `tiktok:ada.solc` |
|---|---|---|
| name, kind | TAVO, artist | Ada Solc, creator |
| niches | `["music"]` | `["fitness", "lifestyle"]` |
| followers | 1 187 400 | 205 300 |
| engagementPct | 3.5 | 4.1 |
| city | București | Cluj |
| managerId | `mgr_label` | null |
| rateFromCents | 400000 | 150000 |
| mid estimate from the formula | 4 000 EUR | 1 500 EUR |

Rules for fictional people (DATA-QA checks each new batch; the status of the existing 302 is
recorded in `13-submission.md`):

- Every name and handle is invented. Before a batch is accepted, each handle is searched on its
  platform; a handle that belongs to a real account with more than a few hundred followers, or a
  name that matches a known Romanian public figure, is changed.
- No real brand, artist, song, festival or venue is named in a bio or caption.
- No statement about health conditions, politics, religion or minors.
- Followers are not round numbers; engagement generally falls as followers rise.

## 4. Managers

`data/managers.json` is an array of exactly two rows with the fields `id`, `name`, `type`, `contact`:

| id | name | type | contact |
|---|---|---|---|
| `mgr_label` | Velar Music | `label` | Mara Dinu, Brand Partnerships |
| `mgr_agency` | Vireo Talent | `agency` | Talent desk |

Both are fictional. The loader joins them onto `CreatorCard.manager` as `{ id, name, type }` and
adds `rosterCount` and `rosterByKind` (`{ artist, creator }`) to each `Manager` it serves in `/api/meta` (23 for the label: 13 artists and 10 creators; 8 for the agency, all creators). The third
inbox view, `independent`, has no manager row: it lists offers whose `managerId` is null and is
labelled in the UI as a demo convenience.

## 5. Seed files

### 5.1 `data/seed/offers.json`

Loaded at boot and by reset. L2 writes the file from the table below at about 10:15; DATA-QA
reviews the wording by 12:00. Every seed offer points at a roster profile and a fictional brand.
The file is an array of rows in script form; the loader builds the full `Offer` (creator card,
`managerId`, `payee`, anchor, events, timestamps). Row shape:

```json
{ "id": "off_demo_tavo", "campaignId": "cmp_demo", "demoCampaign": true, "creatorId": "tiktok:tavo",
  "brand": { "name": "ZMEU Energy", "contact": "Ilinca Pop, Brand Manager" },
  "brief": { "title": "Lansare băutură energizantă fără zahăr",
             "summary": "Lansare înainte de sezonul de festivaluri; public 18-24, TikTok întâi; București, Cluj și Constanța.",
             "text": "Lansăm o băutură energizantă fără zahăr înainte de sezonul de festivaluri. Public 18-24, TikTok întâi, București, Cluj și Constanța. Vrem creatori care chiar ar folosi produsul și un artist care urcă pe scenă vara asta. 12.000 EUR.",
             "lang": "ro" },
  "budgetCents": 1200000, "deliverable": { "type": "tiktok_video", "qty": 1 },
  "dueDate": "2027-01-20", "message": "Un clip de lansare în ianuarie.",
  "fit": { "level": "strong", "reason": "Artist trap cu public 18-24 și sezon de festivaluri în față.",
           "reasonSource": "template", "evidence": [], "caveat": null },
  "script": [ { "type": "sent", "priceCents": 350000, "ageMinutes": 190 },
              { "type": "viewed", "ageMinutes": 170 },
              { "type": "countered", "priceCents": 400000, "note": "Tariful pentru un clip dedicat.", "ageMinutes": 150 },
              { "type": "accepted", "ageMinutes": 120 } ] }
```

- `ageMinutes` is minutes before boot, so every inbox looks recent after any restart. The actor of
  each script step follows the state machine (`sent` by the brand; `viewed` by the manager;
  `accepted` or `declined` by whoever is awaited).
- Seed `fit` uses `reasonSource: "template"` (written by a person, no AI mark), `evidence: []` and
  `caveat: null`; `level` is `strong` unless the table says otherwise.
- `dueDate` is "2027-01-20" for the two `cmp_demo` offers and "2027-02-15" for the rest.
- The two `cmp_demo` rows carry `demoCampaign: true`; all others `false`. "Stage reset"
  (`POST /api/admin/reset` with `{ "includeDemoCampaign": false }`) leaves those two out, so the
  live demo sends the first TAVO offer into a label inbox that has none yet.

The first 9 seed offers (prices in EUR; the file stores cents; every deliverable has `qty: 1`).
Fourteen more follow them in the file since 12 Dec, 19:40: the accepted deals of the gallery
clips, listed in `15-content-addon.md` section 18. They are `accepted`, outside `cmp_demo`, and
two to six days old, so they sort under the nine everywhere.

| # | id | campaignId | Inbox | creatorId | Brand | Deliverable | Anchor | Script: type (price) | Final status (awaiting) |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `off_demo_tavo` | `cmp_demo` | `mgr_label` | `tiktok:tavo` | ZMEU Energy | `tiktok_video` | 4 000 rate card | sent (3 500), viewed, countered (4 000), accepted | `accepted` |
| 2 | `off_demo_ada` | `cmp_demo` | `independent` | `tiktok:ada.solc` | ZMEU Energy | `tiktok_video` | 1 500 rate card | sent (1 500), viewed, accepted | `accepted` |
| 3 | `off_seed_diana` | `cmp_seed_brumela` | `mgr_label` | `instagram:kosmetika.diana.blu` (a creator signed to the label) | Brumela | `ig_reel` | 3 100 rate card | sent (2 800) | `sent` (manager); verdict `below` |
| 4 | `off_seed_blocul7` | `cmp_seed_corvitta` | `mgr_label` | `youtube:blocul.7` | Corvitta | `yt_integration` | 1 700 rate card | sent (1 700), viewed | `viewed` (manager); verdict `meets` |
| 5 | `off_seed_irina` | `cmp_seed_brumela` | `mgr_label` | `instagram:irina.vertej` | Brumela | `ig_reel` | 1 800 rate card | sent (1 500), viewed, declined | `declined` |
| 6 | `off_seed_dani` | `cmp_seed_corvitta` | `mgr_agency` | `tiktok:dulcele.lui.dani` | Corvitta | `tiktok_video` | 1 000 rate card | sent (1 000) | `sent` (manager); verdict `meets` |
| 7 | `off_seed_cosmin` | `cmp_seed_corvitta` | `mgr_agency` | `tiktok:umor.de.zi.cu.zi` | Corvitta | `tiktok_video` | 2 200 rate card | sent (1 800), viewed, countered (2 200) | `countered` (brand) |
| 8 | `off_seed_radu` | `cmp_seed_corvitta` | `independent` | `tiktok:radu.pe.bara` | Corvitta | `tiktok_video` | 750 estimate | sent (700) | `sent` (manager); verdict `below` |
| 9 | `off_seed_oana` | `cmp_seed_zalmo` | `independent` | `instagram:calator.solitar.ro` | Zalmo | `ig_reel` | 550 estimate | sent (550), viewed, accepted | `accepted` |

Per campaign (the same on every offer of the campaign):

| campaignId | Brand, contact | Budget | `brief.lang`, `brief.title` | `brief.text` |
|---|---|---|---|---|
| `cmp_demo` | ZMEU Energy, "Ilinca Pop, Brand Manager" | 12 000 | `ro`, "Lansare băutură energizantă fără zahăr" | the `s01` text (the example row above) |
| `cmp_seed_brumela` | Brumela, "Brand team" | 4 000 | `ro`, "Lansare ser de noapte" | "Lansăm un ser de noapte pentru ten sensibil. Căutăm artiste și creatoare cu public feminin 20-30, Instagram, estetică curată. Buget 4.000 EUR." |
| `cmp_seed_corvitta` | Corvitta, "Brand team" | 8 000 | `ro`, "Snackuri pentru seri cu prietenii" | "Corvitta lansează o gamă de snackuri pentru seri cu prietenii. Vrem umor, muzică și mâncare, TikTok și YouTube, public 18-30. Buget 8.000 EUR." |
| `cmp_seed_zalmo` | Zalmo, "Brand team" | 2 000 | `en`, "Weekend trips app" | "Zalmo is an app for planning weekend trips in Romania. We want travel creators with a loyal audience, Instagram first. Budget 2,000 EUR." |

Step ages in minutes before boot, in script order: #1 190, 170, 150, 120; #2 185, 160, 140; #3 12;
#4 95, 40; #5 300, 280, 260; #6 25; #7 210, 180, 75; #8 8; #9 400, 380, 350. Notes: #5 declined
with "Calendar plin în februarie."; #7 countered with "Tariful pentru un clip dedicat."; #1 as in
the example row. `summary` is one neutral sentence per campaign, written by L2; `message` is null
except on #1.

What the table guarantees: each status appears in at least one view; the label view shows one
offer below the rate card and one that meets it, and offers for artists next to an offer for a
creator the label has signed (#3); `GET /api/campaigns/cmp_demo/deal` returns exactly
5 500 / 550 / 6 050 / 90 withheld / 1 copyright contract + 1 services agreement / 5 950 left of
12 000. No seed offer other than #1 and #2 uses TAVO or Ada Solc. The brand names Brumela, Corvitta
and Zalmo are invented and have not yet been searched; DATA-QA checks them like handles and the
lead renames any that collide. The same holds for Fuguța, Larma Fest and Miau Bun, the brands of
the sample briefs that the fourteen later deals use.

`data/seed/content-plans.json` names, for each of those fourteen deals, the concept its saved clip
shows: the deal starts with that concept approved and its preview shared. `data/voices.json` holds
a stock voice, a delivery note and a persona note for each of the 302 roster profiles
(`15-content-addon.md` section 19).

### 5.2 `data/seed/briefs.json`

```json
{ "samples": [ { "id": "s01", "lang": "ro", "label": "Energy drink launch",
                 "text": "Lansăm o băutură energizantă fără zahăr înainte de sezonul de festivaluri. Public 18-24, TikTok întâi, București, Cluj și Constanța. Vrem creatori care chiar ar folosi produsul și un artist care urcă pe scenă vara asta. 12.000 EUR.",
                 "blank": { "start": 7, "end": 39 } } ],
  "testSet": [ { "id": "t01", "lang": "ro", "text": "Căutăm creatori de food din Iași pentru un restaurant nou.", "expect": { "niches": ["food"], "coverage": "good" } } ] }
```

- A sample is a `SampleBrief`: `id`, `lang`, `label` (at most 24 chars, the chip text), `text`,
  optional `thin: true` (the brief is there to show thin coverage), optional
  `blank: { start, end }` (character offsets of the product phrase in `text`; the composer selects
  that range when the chip is clicked, so typing replaces the phrase and submitting untouched sends
  the cached text).
- `s01` is the stage brief: `lang: "ro"`, its text exactly the frame in `10-demo-script.md` with the
  default product phrase "o băutură energizantă fără zahăr" (offsets 7 to 39), and it has `blank`.
  Run through the pipeline it must put `tiktok:tavo` and `tiktok:ada.solc` in the roster list.
- At 10:15 the file holds only `s01`. The other 11 rehearsed briefs (12 in all) come from
  `docs/data/briefs.md`, written by DATA-QA by 11:30; the lead adds them and warms the cache.
- `testSet`: the freestyle briefs a juror might type (Romanian and English, slang, no budget, a
  very small budget, two out of coverage, one `not_a_brief`), written by DATA-QA by 12:30.
  `expect` is what a person judges right; the probe prints mismatches, it does not fail on them.

### 5.3 `data/cache/`

Written only by `pnpm cache:warm` (see `05-ai-pipeline.md` section 9). Never edited by hand.

## 6. `pnpm data:check`

Run before every commit that touches `data/`. It exits non-zero on any error.

| # | Error rule |
|---|---|
| 1 | every row parses against the row schema, which includes an integer `authority` from 0 to 100; ids are unique across both files; `id` equals `<platform>:<handle lowercased>` |
| 2 | every niche slug is in the taxonomy; no duplicates within a row |
| 3 | roster: `synthetic` true on every row. index: `synthetic` false, `managerId` null, `rateFromCents` null on every row |
| 4 | roster: at least 12 profiles per primary niche; exactly 23 `mgr_label` rows: 13 artists, all with primary niche `music`, and 10 creators; every artist is a `mgr_label` row; exactly 8 `mgr_agency` rows, all creators; every managed row has `rateFromCents` |
| 5 | the two hero rows exist with exactly the values in section 3, and the formula gives mid 400 000 and 150 000 cents |
| 6 | `rateFromCents`, where present, is a valid price step and lies between 0.5x and 2.5x the row's mid estimate |
| 7 | text limits (bio 220, caption 140, name 60); no `http`, no `@`, no e-mail address or phone number in any text field |
| 8 | `managers.json` has exactly the two ids, and every `managerId` in the roster is one of them |
| 9 | every seed offer: id and campaign id match their patterns; the creator exists in the roster; the deliverable type matches the platform; qty 1 to 3; prices are valid steps; `brief.text` is 5 to 2 000 chars; the script is a legal path through the state machine |
| 10 | `cmp_demo` totals equal the worked example to the cent |
| 11 | `briefs.json`: ids unique; `s01` present with `lang: "ro"` and a `blank` inside its text; every text 5 to 2 000 chars; every `label` at most 24 chars |

Warnings (printed, not fatal): a niche below 3 instagram, 3 tiktok, 2 youtube or below 2 nano, 3
micro, 2 mid, 1 macro (the prepared roster gives one: `music` has no nano); fewer than 8 cities; an
index niche with fewer than 12 rows; a caption repeated across rows. It ends by printing the
coverage matrix (niche x platform, per lane) and the roster and index sizes. The prepared roster
passes every error rule.

## 7. Making more fictional profiles (DATA-QA)

When: a profile must be replaced, or the lead asks for more depth in a niche.

1. Open `prompts/data-more-profiles.md` and follow it. It holds the one generation prompt and its
   inputs (niche, count, platform mix, tier mix); this document holds none.
2. Search every handle on its platform (rules in section 3); change any that collides.
3. Hand the rows to the lead (team channel or a file outside the repository). The lead appends
   them to `data/roster.json`, bumps `version`, runs `pnpm data:check`, then `pnpm cache:warm`.
4. Add a line to `docs/ai-log/<first-name>.md`: tool, date and time, niche, number of rows.

New rows may be written with or without diacritics; comparisons normalise both. For label artists
or agency talent the lead sets `kind`, `managerId` and `rateFromCents` by hand after generation. A
rate card is set near the mid estimate, as a multiple of 50 EUR. Rule 4 of `data:check` fixes the
managed counts at 23 (13 artists, 10 creators) and 8, so adding a managed profile means changing that rule and section 3 in
the same commit.

## 8. Preparing the optional index file (Serban only)

`data/index.json` is added only after the organiser's answer allows it (`OPEN-ITEMS.md`) and the
lead decides to. The app is complete without it.

- Serban exports from the Lyren database with his own ad hoc query, on his machine, outside this
  repository. The query, the connection string and any intermediate file never enter the repository;
  only the final JSON file does, after 10:00.
- One row per public account, in the row schema of section 2:

| Field | Source and rule |
|---|---|
| handle, platform, name | as public on the platform |
| id | built as `<platform>:<handle lowercased>` |
| kind | `creator`; `artist` only for artists cleared under `01-rules.md` |
| niches | the account's niche labels mapped onto the 25 slugs, primary first, at most 3 |
| followers | public count at export time |
| engagementPct | public engagement as a percentage with one decimal (a stored fraction is multiplied by 100) |
| city | display string derived from the account's region label, or null |
| bio | the public description, cut to 220 chars, with links, `@` mentions, e-mail addresses and phone numbers removed |
| recentCaptions | up to 3 recent public captions or titles, each cut to 140 chars, cleaned the same way |
| managerId, rateFromCents | null |
| synthetic | false |

- `authority`: an integer from 0 to 100, supplied as data for the demo like the roster's. The
  scoring that produces it in Lyren is pre-existing work and is not in this repository.
- Never exported: any other derived score, audience data, photos or avatar URLs, contact details,
  anything not visible on the public profile.
- Selection: public accounts in Romania with at least 10 000 followers, a non-empty bio and at
  least two captions; aim for 12 to 24 per niche, mixed platforms; leave out any account that
  appears to belong to a minor. A few hundred rows is enough; the pipeline sends at most 24 index
  candidates to the model per brief.
- No id may equal a roster id. `pnpm data:check` must pass with the file in place, then
  `pnpm cache:warm` is re-run because `dataVersion` changed.
- The write-up declares it: source, export date, row count, fields.

Removing the index lane is deleting the file and restarting; nothing else changes.
