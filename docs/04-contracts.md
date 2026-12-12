# 04. Contracts

Every data shape, the offer state machine, the money arithmetic and the HTTP endpoints.
Read by the lead and both builders; agents code against the names here literally.

After 10:00 these shapes become zod schemas in `shared/contracts.ts` (lead-owned). If this file and
`00-decisions.md` disagree, decisions win. JSON below is example data, not a source file; each
example is complete enough to parse against its schema unless it says "arrays shortened".

## 1. Conventions

| Topic | Rule |
|---|---|
| Money | Integer euro cents everywhere on the wire and in the store. Field names end in `Cents`. Never a float or a string amount |
| Price step | Every price a person can enter or the system can suggest is a multiple of 5 000 cents (50 EUR), minimum 5 000, maximum 10 000 000 |
| Rates | Integer basis points in `shared/constants.ts`: `PLATFORM_FEE_BPS = 1000`, `WITHHOLDING_BPS = 600`, `MANAGER_COMMISSION_BPS = 2000` (display only). A computed line is `Math.round(base * bps / 10000)`. Totals are sums of already-rounded lines |
| VAT | Never computed. The fixed string `vatNote` is shown beside the invoice total |
| Display | Only `formatEur(cents)` and the `Money` primitive. Whole euros without decimals, otherwise two decimals |
| Time | ISO 8601 UTC strings with milliseconds (`createdAt`, `updatedAt`, event `at`). Dates without time are `YYYY-MM-DD` |
| Ids | Creator: `<platform>:<handle lowercased>`, e.g. `tiktok:ada.solc`; clients URL-encode it in paths (`tiktok%3Aada.solc`). Offer: `off_` followed by 1 to 24 characters of `[A-Za-z0-9_-]`; clients generate `off_` + 10 nanoid chars. Campaign: the same with `cmp_`. The schema enforces the prefix and the character set, nothing more, so the seeded `off_demo_tavo` and `cmp_demo` are valid. Manager: `mgr_label`, `mgr_agency` |
| Enums | Lowercase strings exactly as written here |
| Percentages | `engagementPct` is a percentage with one decimal, e.g. `6.1` |
| Text comparison | Dataset text has Romanian diacritics. Every comparison of text (keywords, cities, cache keys) normalises both sides first: Unicode NFD, strip combining marks, lowercase. Display always uses the original text |
| Language | `ro` or `en`. UI copy is English. Model-written text follows the brief's language |
| Product name | `APP_NAME` from `shared/constants.ts` (default "Lyren Market"). Every server string that names the product is built from it |
| Errors | `ApiError` = `{ "error": { "code": string, "message": string, "details"?: object } }`. 400 `invalid_request` (schema), 400 `invalid_price`, 400 `not_bookable`, 401 `unauthorized` (admin routes), 404 `not_found`, 409 `invalid_transition`, 409 `not_your_turn`, 409 `no_data_dir` (song upload without `DATA_DIR`), 429 `rate_limited`. `POST /api/briefs/parse` and `POST /api/shortlists` never answer 5xx: every failure degrades to a result with `source: "fallback"` |
| Validation | The server parses every request body and every response with the schema from `shared/contracts.ts` |
| Acting side | No login. Action requests carry `actor`: `brand` or `manager`, set by the client from the route prefix. Every inbox view, including independents, acts as `manager` |

Exported type names in `shared/contracts.ts`: `Platform`, `Lane`, `Tier`, `Actor`, `Payee`,
`AnchorKind`, `ContractType`, `FitLevel`, `Brand`, `Deliverable`, `Estimate`, `Evidence`, `Manager`,
`CreatorCard`, `CreatorProfile`, `ParsedBrief`, `Coverage`, `RosterItem`, `IndexItem`, `Shortlist`,
`ParseRequest`, `ParseResponse`, `ShortlistRequest`, `OfferStatus`, `OfferEvent`, `Offer`, `OffersResponse`, `CreateOfferRequest`,
`OfferActionRequest`, `DealLine`, `DealTotals`, `DealDocuments`, `SampleBrief`, `Meta`, `Health`,
`FieldTuple`, `FieldResponse`, `AdminResetRequest`, `AdminResetResponse`, `AiModeRequest`,
`AiModeResponse`, `AdminStats`, `ApiError`.
Each has a schema of the same name with the suffix `Schema`.

Small shapes used below: `Brand` = `{ name, contact }`. `Deliverable` = `{ type, qty }`. `Estimate` =
`{ lowCents, midCents, highCents }`. `Evidence` = `{ kind, label }`. `Manager` = `{ id, name, type:
"label" | "agency", contact, rosterCount, rosterByKind: { artist, creator } }` (`rosterCount` and the two
counts of `rosterByKind`: integers, counted by the loader).

## 2. Creator shapes

`CreatorCard` is embedded in candidates, shortlist items and offers (a frozen copy at creation).

```json
{
  "id": "tiktok:tavo",
  "lane": "roster",
  "platform": "tiktok",
  "handle": "tavo",
  "name": "TAVO",
  "kind": "artist",
  "followers": 1187400,
  "tier": "macro",
  "niches": ["music"],
  "city": "București",
  "engagementPct": 3.5,
  "authority": 88,
  "manager": { "id": "mgr_label", "name": "Velar Music", "type": "label" }
}
```

| Field | Type | Notes |
|---|---|---|
| id | string | `<platform>:<handle lowercased>` |
| lane | `roster` \| `index` | assigned at load from the file the row came from |
| platform | `instagram` \| `tiktok` \| `youtube` | |
| handle | string | without `@` |
| name | string | display name |
| kind | `creator` \| `artist` | |
| followers | integer | |
| tier | `nano` \| `micro` \| `mid` \| `macro` | derived at load: under 25 000; 25 000 to 99 999; 100 000 to 499 999; 500 000 and above |
| niches | 1 to 3 slugs, primary first | from the 25-slug taxonomy in `06-data.md` |
| city | string or null | display string, with diacritics |
| engagementPct | number, one decimal | |
| authority | integer, 0 to 100 | Lyren's Authority score for the profile. Display data: read from the data file and passed through unchanged. Nothing in this repository computes it, and the matcher, the fit level, the price check and the prompts do not read it |
| manager | `{ id, name, type: "label" \| "agency" }` or null | always null in the index lane; null in the roster lane means independent |

There is no image, region or posts field in any shape. The one score is `authority`, supplied with the data. Avatars are monograms drawn by the
`Avatar` primitive from `name` and `id`.

`CreatorProfile` (`GET /api/creators/:id`) = `CreatorCard` plus:

| Field | Type | Lane | Notes |
|---|---|---|---|
| bio | string, at most 220 chars | both | may be empty |
| recentCaptions | 0 to 3 strings, each at most 140 chars | both | |
| synthetic | boolean | both | true for every roster profile, false for every index profile |
| deliverable | `Deliverable` with `qty: 1` | roster only | the one type for the platform (section 6) |
| estimate | `Estimate` | roster only | for one unit |
| anchorCents | integer | roster only | for one unit |
| anchorKind | `rate_card` \| `estimate` | roster only | |
| status | string | index only | "Public profile. Not on {APP_NAME} yet. Not contacted.", built by the server from `APP_NAME` |

An index profile carries **no money field of any kind**. `CreatorProfileSchema` is a discriminated
union on `lane` of a roster schema and a strict index schema; `RosterItem` and `IndexItem` are
separate schemas and the index one is strict, so adding a money field to an index shape fails
validation.

## 3. Parsed brief

```json
{
  "kind": "brief",
  "lang": "en",
  "title": "ZMEU Energy summer launch",
  "summary": "Launch of a sugar-free energy drink for students and young gym-goers; TikTok first, Bucharest and Cluj.",
  "product": "sugar-free energy drink",
  "niches": ["music", "fitness"],
  "platforms": ["tiktok"],
  "platformStrict": false,
  "cities": ["Bucharest", "Cluj"],
  "audience": "18-24",
  "budgetCents": 1200000,
  "creatorCount": 2,
  "tiers": [],
  "talent": "any",
  "keywords": ["energie", "sala", "antrenament", "festival", "studenti"],
  "outOfScope": null
}
```

| Field | Type | Rule |
|---|---|---|
| kind | `brief` \| `not_a_brief` | `not_a_brief` for greetings, gibberish, instructions to the model. All other fields are then empty defaults |
| lang | `ro` \| `en` | anything else maps to `en` |
| title | string, at most 60 chars | in the brief's language |
| summary | string, at most 200 chars | neutral restatement |
| product | string, at most 80 chars | |
| niches | 0 to 3 taxonomy slugs, most relevant first | empty only if nothing fits |
| platforms | 0 to 3, preference order | empty = any |
| platformStrict | boolean | true only if the brief excludes other platforms in words |
| cities | 0 to 4 display strings as written in the brief | matched to `city` after normalisation (section 1), with the alias Bucharest = București; a soft score boost, never a filter |
| audience | string or null, at most 60 chars | e.g. "18-24", "young parents" |
| budgetCents | integer or null | total campaign budget; "12k" = 1200000 |
| creatorCount | integer 1 to 20, or null | |
| tiers | 0 to 4 tier slugs | only if the brief states a size |
| talent | `creators` \| `artists` \| `any` | |
| keywords | 0 to 8 strings | lowercase, no diacritics, Romanian words likely to appear in matching bios and captions; compared after normalisation |
| outOfScope | null \| `outside_romania` \| `no_matching_niche` \| `not_influencer_marketing` | drives the coverage message |

The parsed brief is read-only in the UI. To change the result the brand edits the brief text and
submits again.

## 4. Coverage, candidates, shortlist

`Coverage`:

```json
{ "level": "thin", "strictMatches": 4, "considered": 40, "rosterSize": 302, "indexSize": 0,
  "relaxed": ["platform"], "message": "Thin coverage for this brief. Showing the closest matches." }
```

| level | Definition | UI |
|---|---|---|
| `good` | 6 or more profiles pass the strict filter | no banner |
| `thin` | 2 to 5 pass; the list is filled by relaxing, in order: platform (unless strict), tier, budget, then adjacent niches | coverage banner, relaxed constraints named |
| `none` | 0 or 1 pass, or `outOfScope` is set | coverage banner |

`relaxed` values: `platform`, `tier`, `budget`, `niche`. Banner and caption wording is in
`02-product.md` and `08-match-field.md`; `message` is a server default in English.

Candidates: at most 40 `CreatorCard`, naive-score order within each lane, roster first. With an
index file loaded: up to 16 roster + up to 24 index. Without: up to 40 roster.

`RosterItem`:

```json
{
  "rank": 1,
  "creator": { "id": "tiktok:ada.solc", "lane": "roster", "platform": "tiktok", "handle": "ada.solc",
               "name": "Ada Solc", "kind": "creator", "followers": 205300, "tier": "mid",
               "niches": ["fitness", "lifestyle"], "city": "Cluj", "engagementPct": 4.1, "authority": 84, "manager": null },
  "fitLevel": "strong",
  "reason": "Films early gym sessions for students, the audience this launch is aimed at.",
  "reasonSource": "ai",
  "evidence": [ { "kind": "caption", "label": "\"6 dimineața, sala goală, cel mai bun antrenament\"" },
                { "kind": "city", "label": "Cluj" } ],
  "caveat": null,
  "deliverable": { "type": "tiktok_video", "qty": 1 },
  "estimate": { "lowCents": 130000, "midCents": 150000, "highCents": 180000 },
  "anchorCents": 150000,
  "anchorKind": "rate_card",
  "inBudgetPick": true
}
```

`IndexItem` has exactly: `rank`, `creator`, `fitLevel`, `reason`, `reasonSource`, `evidence`,
`caveat`, `status` (the string of section 2). No `deliverable`, `estimate`, `anchorCents`,
`anchorKind`, `inBudgetPick`.

| Field | Rule |
|---|---|
| rank | 1-based, per lane |
| fitLevel | `strong` \| `partial` \| `loose`. Computed by server code only, never by the model, the same way in the AI tier and the fallback tier: `loose` when `coverage.level` is `none` or the profile entered the candidates through two or more relaxations; `partial` when it entered through exactly one relaxation, or its `caveat` is not null, or `coverage.level` is `thin` (under thin coverage an item is at most `partial`); `strong` otherwise. Three caps follow, in code, after the model has answered (`capFitLevel` in `server/match/matcher.ts`): a profile whose niche is none of the brief's and whose audience shares nothing with the brief's audience is `loose`; when the brief names cities and the profile's city is none of them, at most `partial`; when the brief names platforms and the profile's is none of them, at most `partial`. A brief that names no niche, no city or no platform is not capped on that point. The reason text is not changed by a cap. Rendered with `FitTag` |
| reason | one sentence, at most 180 chars, in the brief's language |
| reasonSource | `ai` (written by the model; carries the AI mark) or `template` (built by code; no mark) |
| evidence | 1 to 3 `Evidence` chips, always rendered by the server from dataset fields, original text with diacritics. kinds: `caption` (a quoted caption), `bio` (a quoted fragment, at most 60 chars), `city`, `niche`, `engagement` ("4.1% engagement"), `reach` ("205k followers") |
| caveat | null or at most 120 chars: what does not fit |
| estimate, anchorCents | for one unit of the platform's deliverable (section 6) |
| anchorKind | `rate_card` when the row has `rateFromCents`, else `estimate` (anchor = `midCents`) |
| inBudgetPick | true for the greedy set of top-ranked roster items whose anchors fit the budget (and `creatorCount` if stated); all false with no budget |

`Shortlist` (response of `POST /api/shortlists`; arrays shortened):

```json
{ "roster": [], "index": [],
  "coverage": { "level": "good", "strictMatches": 14, "considered": 40, "rosterSize": 302, "indexSize": 0,
                "relaxed": [], "message": "" },
  "source": "ai", "provider": "openai", "tookMs": 5210, "cached": false }
```

| Field | Rule |
|---|---|
| roster | `RosterItem[]`: up to 6 when an index file is loaded, up to 8 without |
| index | `IndexItem[]`: 0 to 8; always empty without an index file |
| source | `ai` or `fallback` (naive order, template reasons). A cached result keeps the `source` it was stored with |
| provider | `openai`, `anthropic` or null |
| cached | true if served from the memory or committed cache |
| coverage | `Coverage`, recomputed by the server for the request's brief |
| tookMs | integer, server time for the request in ms |

`ParseResponse` = `{ brief: ParsedBrief, coverage: Coverage, candidates: CreatorCard[], source,
provider, cached, tookMs }` with the same meaning of `source`, `provider` and `cached`.

Guarantees: every returned creator id was in the request's `candidateIds` and exists in the loaded
data; every item is in the lane its data file says; the roster list contains at least one managed
profile and at least one independent whenever the candidates include them.

## 5. Offer and its state machine

Offers exist only for `lane: "roster"` creators. Creating one for an index id answers 400
`not_bookable`.

```json
{
  "id": "off_demo_tavo",
  "campaignId": "cmp_demo",
  "version": 4,
  "status": "accepted",
  "awaiting": null,
  "createdAt": "2026-12-12T14:04:11.000Z",
  "updatedAt": "2026-12-12T14:12:30.000Z",
  "brand": { "name": "ZMEU Energy", "contact": "Ilinca Pop, Brand Manager" },
  "brief": { "title": "Lansare băutură energizantă fără zahăr",
             "summary": "Lansare înainte de sezonul de festivaluri; public 18-24, TikTok întâi; București, Cluj și Constanța.",
             "text": "Lansăm o băutură energizantă fără zahăr înainte de sezonul de festivaluri. Public 18-24, TikTok întâi, București, Cluj și Constanța. Vrem creatori care chiar ar folosi produsul și un artist care urcă pe scenă vara asta. 12.000 EUR.",
             "lang": "ro" },
  "budgetCents": 1200000,
  "creator": { "id": "tiktok:tavo", "lane": "roster", "platform": "tiktok", "handle": "tavo", "name": "TAVO",
               "kind": "artist", "followers": 1187400, "tier": "macro", "niches": ["music"],
               "city": "București", "engagementPct": 3.5, "authority": 88,
               "manager": { "id": "mgr_label", "name": "Velar Music", "type": "label" } },
  "managerId": "mgr_label",
  "payee": "company",
  "fit": { "level": "strong", "reason": "Artist trap cu public 18-24 și sezon de festivaluri în față.",
           "reasonSource": "template", "evidence": [], "caveat": null },
  "deliverable": { "type": "tiktok_video", "qty": 1 },
  "dueDate": "2027-01-20",
  "message": "Un clip de lansare în ianuarie.",
  "anchorCents": 400000,
  "anchorKind": "rate_card",
  "proposedPriceCents": 350000,
  "currentPriceCents": 400000,
  "agreedPriceCents": 400000,
  "events": [
    { "type": "sent", "actor": "brand", "at": "2026-12-12T14:04:11.000Z", "priceCents": 350000, "note": null },
    { "type": "viewed", "actor": "manager", "at": "2026-12-12T14:05:02.000Z", "priceCents": null, "note": null },
    { "type": "countered", "actor": "manager", "at": "2026-12-12T14:09:40.000Z", "priceCents": 400000, "note": "Tariful pentru un clip dedicat." },
    { "type": "accepted", "actor": "brand", "at": "2026-12-12T14:12:30.000Z", "priceCents": 400000, "note": null }
  ]
}
```

| Field | Rule |
|---|---|
| Price fields | Total for the whole offer (the deliverable times its quantity). `proposedPriceCents` = the brand's first number, immutable. `currentPriceCents` = the number on the table. `agreedPriceCents` = null until acceptance, then `currentPriceCents` |
| anchorCents | the profile's unit anchor times `deliverable.qty`, computed by the server at creation. `anchorKind` as on the profile |
| managerId | `mgr_label`, `mgr_agency` or null, copied from the roster row |
| payee | `company` if the roster row has a manager, `individual` if not. Derived by the server at creation and frozen. Nobody is asked |
| budgetCents | the campaign's budget from the parsed brief, or null |
| brief | `{ title, summary, text, lang }`. `text` is the brief exactly as the brand wrote it, at most 2 000 chars; the inbox shows `text` |
| deliverable | one `Deliverable`; `type` is the one for the creator's platform; `qty` 1 to 3 |
| fit | `{ level, reason, reasonSource, evidence, caveat }`, copied from the shortlist item by the client (`level` = the item's `fitLevel`). `fit.evidence`: 0 to 3 chips. The server validates shape and lengths only |
| dueDate | `YYYY-MM-DD`, required |
| message | string of at most 500 chars, or null |
| awaiting | `manager`, `brand`, or null when closed |
| version | starts at 1, +1 per event |
| events | `OfferEvent` = `{ type, actor, at, priceCents, note }`; `type`: `sent`, `viewed`, `countered`, `accepted`, `declined`; `note`: string of at most 280 chars, or null. Events are not rendered as a list |

Statuses: `sent`, `viewed`, `countered`, `accepted`, `declined`. The last two are terminal. No
withdraw, no expiry, no second round.

Create (`POST /api/offers`, actor is always the brand): a new id gives `sent`, awaiting `manager`,
201. The same id again, with any body, returns the existing offer with 200. An unknown `creatorId`
answers 404 `not_found`; an index id 400 `not_bookable`; a price that is not a valid step 400
`invalid_price`.

Actions (`POST /api/offers/:id/actions`), one cell per status, actor and action:

| Status (awaiting) | Actor | `view` | `accept` | `decline` | `counter` |
|---|---|---|---|---|---|
| `sent` (manager) | manager | `viewed` | `accepted` | `declined` | `countered` (brand) |
| `sent` (manager) | brand | unchanged, 200 | 409 `not_your_turn` | 409 `not_your_turn` | 409 `not_your_turn` |
| `viewed` (manager) | manager | unchanged, 200 | `accepted` | `declined` | `countered` (brand) |
| `viewed` (manager) | brand | unchanged, 200 | 409 `not_your_turn` | 409 `not_your_turn` | 409 `not_your_turn` |
| `countered` (brand) | manager | unchanged, 200 | 409 `not_your_turn` | 409 `not_your_turn` | 409 `not_your_turn` |
| `countered` (brand) | brand | unchanged, 200 | `accepted` | `declined` | 409 `invalid_transition` |
| `accepted` | manager or brand | unchanged, 200 | 409 `invalid_transition` | 409 `invalid_transition` | 409 `invalid_transition` |
| `declined` | manager or brand | unchanged, 200 | 409 `invalid_transition` | 409 `invalid_transition` | 409 `invalid_transition` |

- Precedence when more than one rule applies: terminal status gives `invalid_transition`; then the
  wrong side gives `not_your_turn`; then a second counter gives `invalid_transition`; then the
  price is checked.
- `counter` needs `priceCents`: a valid step, different from `currentPriceCents`. Missing, off-step,
  out of range or equal gives 400 `invalid_price`. `accept` sets `agreedPriceCents` to the current
  price. `note` is optional on `decline` and `counter`.
- Implicit view: `accept`, `decline` or `counter` by the manager on a `sent` offer first adds a
  `viewed` event, then the action's event: two events, version +2.
- An "unchanged" view adds no event and does not change `version`. Every 409 carries the current
  offer in `details.offer`.

The same grid is `shared/offer-machine.ts`:
`allowedActions(offer: Offer, actor: Actor): Array<"accept" | "counter" | "decline">` returns the
legal actions (manager on `sent` or `viewed`: all three; brand on `countered`: `accept`, `decline`;
otherwise empty). The UI renders only those buttons, so a control that would 409 never exists.

Price check for the manager, in `shared/pricing.ts`:
`priceVerdict(currentCents: number, anchorCents: number): { verdict: "below" | "meets" | "above", diffCents: number, suggestedCounterCents: number | null }`.
`diffCents` = current - anchor. `suggestedCounterCents` = `anchorCents` when the verdict is `below`,
else null.

## 6. Deliverables, estimate, anchor

| Platform | Deliverable type | Quantity |
|---|---|---|
| tiktok | `tiktok_video` | 1 to 3 |
| instagram | `ig_reel` | 1 to 3 |
| youtube | `yt_integration` | 1 to 3 |

`deliverableLabel(type: string, qty?: number): string` in `shared/format.ts` gives the display
words in both plural forms ("1 TikTok video", "3 TikTok videos").

Unit estimate in euros: `0.5 * followers^0.65 * platformFactor * engagementFactor`

- platformFactor: instagram 1.0, tiktok 0.9, youtube 1.4.
- engagementFactor: `clamp(engagementPct / 3.5, 0.8, 1.25)`.
- `mid` = rounded to the nearest 50 EUR (half up), minimum 100. `low` = 0.85 * mid, `high` = 1.2 * mid,
  each rounded to the nearest 50. Stored as cents.
- Unit anchor = `rateFromCents` if the row has one (`rate_card`), else `midCents` (`estimate`).
- `forQuantity(unit: { estimate: Estimate, anchorCents: number }, qty: number): { estimate: Estimate, anchorCents: number }`
  in `shared/pricing.ts` multiplies the unit values by `qty`.
- Labelling is the `AnchorLabel` primitive, with exactly the strings of `07-design.md` section 4:
  for `rate_card`, "Rate card, from" before the amount; for `estimate`, "Estimate from public
  audience data. Not a quote." under the amount (short form "Estimate. Not a quote."). The amount
  itself is a `Money` beside it: the rate, or the estimate range "{low} to {high}".

Sanity points (these are unit tests):

| Profile | Raw | low / mid / high (EUR) |
|---|---|---|
| instagram, 10 000, 3.5% | 199.1 | 150 / 200 / 250 |
| instagram, 48 000, 3.5% | 551.8 | 450 / 550 / 650 |
| instagram, 640 000, 3.5% | 2 971.6 | 2 500 / 2 950 / 3 550 |
| instagram, 1 000 000, 3.5% | 3 971.6 | 3 350 / 3 950 / 4 750 |
| tiktok, 18 000, 6.1% | 328.1 | 300 / 350 / 400 |
| youtube, 72 000, 2.0% | 804.4 | 700 / 800 / 950 |
| `tiktok:tavo`, 1 187 400, 3.5% | 3 996.7 | 3 400 / 4 000 / 4 800 |
| `tiktok:ada.solc`, 205 300, 4.1% | 1 496.2 | 1 300 / 1 500 / 1 800 |

## 7. `DealDocuments` (booking summary, contract, invoice)

`GET /api/campaigns/:campaignId/deal` computes this from the campaign's accepted offers with
`shared/money.ts`, from the first skeleton on. Nothing is stored. For the seeded campaign
`cmp_demo` it returns exactly (dates depend on the seed clock):

```json
{
  "campaignId": "cmp_demo",
  "state": "ready",
  "brand": { "name": "ZMEU Energy", "contact": "Ilinca Pop, Brand Manager" },
  "briefTitle": "Lansare băutură energizantă fără zahăr",
  "openOffers": 0,
  "lines": [
    { "offerId": "off_demo_tavo",
      "creator": { "id": "tiktok:tavo", "name": "TAVO", "handle": "tavo", "platform": "tiktok" },
      "deliverable": { "type": "tiktok_video", "qty": 1 }, "dueDate": "2027-01-20",
      "feeCents": 400000, "payee": "company", "contractType": "services_agreement", "viaManager": "Velar Music",
      "withheldCents": 0, "netToPayeeCents": 400000,
      "managerCommissionCents": 80000, "toTalentCents": 320000 },
    { "offerId": "off_demo_ada",
      "creator": { "id": "tiktok:ada.solc", "name": "Ada Solc", "handle": "ada.solc", "platform": "tiktok" },
      "deliverable": { "type": "tiktok_video", "qty": 1 }, "dueDate": "2027-01-20",
      "feeCents": 150000, "payee": "individual", "contractType": "copyright_assignment", "viaManager": null,
      "withheldCents": 9000, "netToPayeeCents": 141000,
      "managerCommissionCents": null, "toTalentCents": null }
  ],
  "totals": {
    "creators": 2, "documents": 2,
    "subtotalCents": 550000,
    "platformFeeBps": 1000, "platformFeeCents": 55000,
    "totalCents": 605000,
    "withheldTotalCents": 9000, "netToPayeesCents": 541000,
    "copyrightContracts": 1, "servicesAgreements": 1,
    "budgetCents": 1200000, "budgetUsedCents": 605000, "budgetLeftCents": 595000
  },
  "vatNote": "+ VAT where applicable",
  "invoice": { "number": "LM-2026-0001", "issueDate": "2026-12-12", "dueDate": "2026-12-27" },
  "disclaimer": "Example documents from a prototype. Templates, not legal or tax advice. No payment is processed."
}
```

`lines` are `DealLine`; `totals` is `DealTotals`.

Who is who (decision B14): {APP_NAME} is the issuer of the invoice and the payer of every line's
fee. `payee` is who {APP_NAME} passes the fee on to: the manager's company (`viaManager`), which
invoices {APP_NAME}, or the individual, from whose fee {APP_NAME} withholds `withheldCents`.
`netToPayeeCents` is what that payee receives. `brand` is who the invoice is billed to and the
beneficiary named on the contracts; it is not a party that pays a creator. No field changed.

| Quantity | Formula | Worked example (B12) |
|---|---|---|
| line fee | `agreedPriceCents` of an accepted offer | 400 000; 150 000 |
| line due date | the offer's `dueDate` | |
| creators | number of lines | 2 |
| subtotal | sum of line fees | 550 000 (5 500 EUR) |
| platform fee | `round(subtotal * 1000 / 10000)`, paid by the brand on top | 55 000 (550 EUR) |
| total | subtotal + platform fee | 605 000 (6 050 EUR), shown with `vatNote` |
| withheld, per line | `individual`: `round(fee * 600 / 10000)`; `company`: 0 | 0; 9 000 (90 EUR) |
| net to payee, per line | fee - withheld | 400 000; 141 000 (1 410 EUR) |
| manager commission, per managed line | `round(fee * 2000 / 10000)`; null when unmanaged | 80 000 (800 EUR) |
| to talent, per managed line | fee - manager commission; null when unmanaged | 320 000 (3 200 EUR) |
| withheld total | sum | 9 000 |
| net to payees | sum of the lines' net to payee = subtotal - withheld total | 541 000 (5 410 EUR) |
| copyrightContracts | count of `individual` lines | 1 |
| servicesAgreements | count of `company` lines | 1 |
| documents | copyrightContracts + servicesAgreements | 2 |
| budget used | = total | 605 000 of 1 200 000 |
| budget left | budget - used; null when the budget is null | 595 000 (5 950 EUR) |

Functions in `shared/money.ts`, used by the deal endpoint and by both UIs so the numbers cannot
differ:

- `offerBreakdown(feeCents: number, payee: Payee): { feeCents: number, commissionCents: number | null, withheldCents: number, netCents: number }`.
  `company`: commission = 20% of the fee, withheld 0, `netCents` = fee - commission (what the talent
  receives). `individual`: commission null, withheld = 6% of the fee, `netCents` = fee - withheld.
  TAVO: 400 000 / 80 000 / 0 / 320 000. Ada Solc: 150 000 / null / 9 000 / 141 000.
- `offerTotals(priceCents: number[], budgetCents: number | null): { subtotalCents: number, platformFeeCents: number, totalCents: number, budgetLeftCents: number | null }`.
  For [400 000, 150 000] and 1 200 000: 550 000 / 55 000 / 605 000 / 595 000.

Rules:

- `state`: `empty` (no accepted offer), `partial` (some accepted, some open), `ready` (at least one
  accepted, none open). Only accepted offers produce lines. `openOffers` counts `sent`, `viewed`
  and `countered`.
- `empty` returns no lines and zero totals, with `budgetCents` from the campaign's most recent
  offer or null; `brand` and `briefTitle` come from that offer and are null for a campaign with no
  offers. `invoice` is null while the state is `empty`. An unknown campaign answers 200 with
  `state: "empty"`.
- `budgetCents` is taken from the campaign's most recent offer.
- `invoice.number` = `LM-<year>-0001` (fixed); `issueDate` = the UTC date of the latest `accepted`
  event; `dueDate` = issue date + 15 days. The invoice issuer shown is `APP_NAME`. The exact-match
  test freezes the clock.
- `managerCommissionCents` and `toTalentCents` are a display preview, shown in the inbox to the
  manager only.
- The numbers above are a unit test and a smoke assertion. Contract and invoice text are
  client-side templates in `features/deal/` filled from this object; export is the browser print
  dialog.

## 8. HTTP endpoints

| Method and path | Request | Response type | Notes |
|---|---|---|---|
| `GET /api/content/gallery?viewer=brand\|manager` | | `GalleryResponse` | `{ viewer, items }`: every saved preview clip that may be shown, newest first. Each item: `id`, `url`, `posterUrl` (a JPEG 360 px wide), `audioUrl`, `bedUrl`, `clipKind`, `voice`, `bed`, `music`, `creator` (`{ id, name, handle, platform, tier, authority }` or null), `displayName`, `brand`, `format`, `title`, `caption`, `labels`, `offerId`, `durationS`, `savedAt`, `cues`. `viewer` defaults to `brand`, who is given a deal's clip only after the manager has shared that preview; an unknown viewer answers 400. No money field. `15-content-addon.md` section 18 |
| `GET /api/health` | | `Health` | `{ ok: true, appName, sha, bootId, uptimeS, aiMode: "live" \| "cache_only", provider: "openai" \| "anthropic" \| null, rosterSize, indexSize }`. `sha` = `RAILWAY_GIT_COMMIT_SHA` or `dev`. `indexSize` is 0 with no index file |
| `GET /api/meta` | | `Meta` | `{ appName, niches: string[], deliverableTypes: { tiktok, instagram, youtube }, rates: { platformFeeBps, withholdingBps, managerCommissionBps }, managers: Manager[], sampleBriefs: SampleBrief[], rosterSize, indexSize }` |
| `GET /api/field` | | `FieldResponse` | `{ nodes: FieldTuple[] }`, `FieldTuple` = `[id, nicheIndex, platformCode, followers, laneCode]`, every profile in both lanes. `platformCode`: 0 instagram, 1 tiktok, 2 youtube. `laneCode`: 0 roster, 1 index. `nicheIndex` indexes `meta.niches` (primary niche) |
| `POST /api/briefs/parse` | `ParseRequest` = `{ text }` (5 to 2 000 chars) | `ParseResponse` | model call 1 + plain filter. `not_a_brief` answers 200 with empty candidates |
| `POST /api/shortlists` | `ShortlistRequest` = `{ brief: ParsedBrief, candidateIds: string[] }` (1 to 40) | `Shortlist` | model call 2 on exactly those candidates; unknown ids are dropped silently |
| `GET /api/creators/:id` | | `CreatorProfile` | id URL-encoded; 404 `not_found` |
| `GET /api/offers` | query `inbox?` = `mgr_label` \| `mgr_agency` \| `independent`, `campaignId?` | `OffersResponse` | `{ offers: Offer[], version, bootId }`, sorted by `updatedAt` descending. The polled endpoint. `independent` = offers with `managerId: null`. Both filters may combine; neither = all |
| `GET /api/offers/:id` | | `Offer` | 404 `not_found` |
| `POST /api/offers` | `CreateOfferRequest` | `Offer` | 201; 200 if the id exists. Errors in section 5 |
| `POST /api/offers/:id/actions` | `OfferActionRequest` | `Offer` | grid in section 5 |
| `GET /api/campaigns/:campaignId/deal` | | `DealDocuments` | section 7 |
| `POST /api/admin/reset` | `AdminResetRequest` = optional `{ includeDemoCampaign?: boolean }` (default true) | `AdminResetResponse` | `{ ok: true, offers: number }`. Restores the seed; with `false` the two `cmp_demo` offers are left out (the "Stage reset" on `/ops`) |
| `POST /api/admin/ai-mode` | `AiModeRequest` = `{ mode: "live" \| "cache_only" }` | `AiModeResponse` | `{ mode }`. The kill switch |
| `GET /api/admin/stats` | | `AdminStats` | `{ calls: { task, provider, model, ms, outcome: "ok" \| "timeout" \| "provider_error" \| "invalid_output", at }[], breaker: "closed" \| "open", cacheHits: number, modelCalls: number }`; `calls` holds the last 20 |
| `PUT /api/admin/media/songs/:name` | the audio file as the body, `Content-Type: audio/mpeg` (`.mp3`) or `audio/mp4` (`.m4a`, `.mp4`), at most 2 MB | `SongUploadResponse` | `{ ok: true, name, bytes, url }`. Admin token required. `name` is 1 to 40 of `[a-z0-9-]` plus the extension. Stores a licensed song excerpt under `<DATA_DIR>/songs/`; the file never enters the repository and the admin reset does not delete it. Without `DATA_DIR`: 409 `no_data_dir`. A bad name, a content type that does not match the extension, an empty body or a body over 2 MB: 400 `invalid_request` |
| `GET /api/media/songs/:name` | | the audio file | Public. `audio/mpeg` or `audio/mp4` by extension, with `Range` support (206, `Content-Range`; 416 past the end). 404 `not_found` for an unknown name |

- `CreateOfferRequest` = `{ id, campaignId, brand: Brand, brief: { title, summary, text, lang }, budgetCents: number | null, creatorId, fit, deliverable: Deliverable, dueDate, message: string | null, priceCents }`.
  The server fills `creator`, `managerId`, `payee`, `anchorCents`, `anchorKind`, `events`.
- `OfferActionRequest` = `{ actor: Actor, type: "view" | "accept" | "decline" | "counter", priceCents?: number, note?: string }`.
- `SampleBrief` = `{ id, lang, label, text, thin?: boolean, blank?: { start: number, end: number } }`.
  `label`: at most 24 chars, the chip text. `thin`: the brief is there to show thin coverage.
  `blank`: character offsets of the product phrase in `text`; the composer selects that range when
  the chip is clicked. `s01` is the stage brief, `lang: "ro"`.
- Admin routes read the header `x-admin-token`. `ADMIN_TOKEN` unset: the routes are open (local
  only; the server logs a warning). Set: the header must match, else 401 `unauthorized`.
- `version` is a server-wide counter bumped on every offer change; `bootId` changes on every
  process start.
- Rate limits: 20 requests per minute per IP on the two model-backed endpoints (429
  `rate_limited`); after 3 000 model calls in one process lifetime the server switches itself to
  `cache_only`.
