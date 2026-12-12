# 18. Lyren's DNA map

Given by Serban on Sat 12 Dec, about 16:50, as the core of the product. It is locked: the landing
page, the demo and the features say this and nothing that contradicts it. Sections 1 to 4 are his
words. Section 5 is the lead's reading of where the build stands against them.

## 1. The line

**Enabling brands to connect with their real communities through creators.**

The hero carries it as three beats: "Connecting brands" / "To their real community" / "Through creators".

## 2. What each side gets

**Brands**
- Access to real communities
- Try before you buy
- 50 for the price of one
- Based on data, not opinions

**Creators**
- Education
- Recurring revenue
- Speed
- Control
- Less revisions
- Access to trending ideas and templates

**Management**
- Value added for their talent
- Less input and effort
- Visibility of new brands in the market

## 3. Core functionality

| What | For whom | Contents |
|---|---|---|
| Real-time metrics and trends | Brands | Followers. Engagement. Scoring: **Authority**, the key value piece. Brands think followers equal reach. They do not. The algorithm tells the real story: how relevant is this creator, really? |
| Admin automation and distribution | Brands, management | Invoicing. Briefs. |
| Real-time, recommended templates, posting times and the like, trending in the space | Creators | |

## 4. Bolt-on extras

- AI UGC, for creators.
- AI influencers, for restricted brands (cigarettes, gambling, alcohol and the like).

## 5. Where the build stands (12 Dec 22:55, after a walk of the product and the creator-side work of `lead/creator-gaps`; Authority rows as decided by Serban)

| DNA item | In the product today | Gap |
|---|---|---|
| Access to real communities | A brief returns a shortlist with a fit level, a reason and quoted posts per creator; the profile adds city, bio and recent captions | Nothing shows the community itself (who follows, their ages, where) beyond what the profile says |
| Try before you buy | A generated preview of the approved concept, shared by the talent side before anyone films, in a panel titled "Try before you buy" | Present and named. A preview exists for a saved clip or with a live provider |
| 50 for the price of one | A strip above the shortlist with this title: the budget books one named creator, or k creators with their followers together | Present. The number is the budget's own k, shown as k |
| Based on data, not opinions | Followers, engagement, Authority, city, niches, quoted posts, a rate card check on every offer | The data is example data, marked as example. The Authority values are supplied, not computed here |
| Followers, engagement | Shown per profile | Static example data, not live; no trend over time |
| Authority | Shown per profile as a ring with the number: on shortlist cards, on the profile, in the inbox offer, on the studio's roster cards and on the creator's page with one line of explanation. The shortlist can be sorted by it. Supplied as data, not computed here | None on the demo path |
| Invoicing, briefs | Booking summary with one invoice for the campaign; its statement page shows per creator how they are contracted, the income tax withheld and what each payee receives; a contract template per creator; a booking pack that prints all of them, one page each; the manager opens the same contract from an accepted offer. Brief templates, sample briefs | Present as templates marked "(model)". No payment, filing, e-invoicing, VAT, social contributions or signatures. The model (decision B14): {APP_NAME} contracts and is the payer of the creators' fees and invoices the brand once; the withholding, declaration and remittance that role carries in real life are not built |
| Templates and ideas for creators | Three concepts per deal, song concepts in the studio. The creator's page lists the formats used most in the studio's example clips, by count, each with one clip to open, and says "Not market data" | "Trending" is still backed by no data: the page does not use the word. The landing page keeps the DNA's phrase |
| Posting times | "When to post" on a deal's content plan and on the creator's page: up to three windows of a week, each with a reason. Written by the model from the profile and the brief, with the AI mark and the line "Not measured: this demo has no audience data."; a fixed rule of thumb, with no AI mark, when the model does not answer | A suggestion, not a measurement: there is no audience activity data |
| Creators: control, less revisions | The creator's page names both: "Control" on the likeness and consent record (level, what is on file, excluded categories, end date), "Less revisions" on each deal's ideas (one concept is approved before anyone films). The talent side releases a preview before the brand sees it | An independent creator's consent record cannot be read back from the server before their first change |
| Creators: education | One line where a number stands on the creator's page: why 6% is withheld (or why there is no tax line), and what Authority is | Explanations only. No course |
| Creators: recurring revenue | "What you have earned" on the creator's page: the total a creator receives from accepted deals, per brand, and how many brands came back | Single deals only. No series deal or retainer exists in the contract; nothing is projected |
| Creators: speed | Each offer on the creator's page says how long it took to answer, read from the offer's own events | In the seed those times are example data |
| Management: less effort, visibility of new brands | One inbox, money broken down, one-click accept or counter | Present. No view of brands as such |
| AI UGC | Faceless and talking previews, captions, sound, song studio, a wall of clips | Present |
| AI influencers for restricted brands | Not built. The consent record lets a real creator exclude alcohol, gambling and tobacco, which is the other half of the same idea | Pitch only. Check the law on tobacco and gambling advertising before naming them on a slide |

**The Authority decision.** Serban decided: Authority is shown, supplied as data, not computed here.
The score is Lyren's own, built before the event. Writing its formula in this repository would put
it inside what the organiser may license under Art. 8.4, so the repository holds the values and
nothing that produces them: no formula, no weights, no script. Each profile in `data/roster.json`
carries an integer from 0 to 100; the server reads it and passes it to the screens; the matcher, the
fit level, the price check and the prompts do not read it. The score carries no "example" tag of its
own, because the profiles already say "Example. Fictional profile.", and no screen says it is being
calculated live.
