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

## 5. Where the build stands (lead's reading, 12 Dec 16:50; Authority rows updated after Serban's decision)

| DNA item | In the product today | Gap |
|---|---|---|
| Access to real communities | A brief returns a shortlist with a reason and quoted evidence per creator; fit levels now separate candidates | Nothing shows the community itself (who follows, where) beyond the bio line |
| Try before you buy | A generated preview of the approved concept, shared by the manager before anyone films | Present, not named this way anywhere |
| 50 for the price of one | A budget, rate cards from nano to macro, "in budget" labels | No screen makes the comparison: one large creator against many small ones for the same money |
| Based on data, not opinions | Followers, engagement, Authority, city, niches, quoted posts, a rate card check | The Authority values are supplied as data, not computed here |
| Followers, engagement | Shown per profile | Static example data, not live |
| Authority | Shown per profile as a ring with the number: on shortlist cards beside the follower count, on the profile with one line of explanation, in the inbox offer and on the studio's roster cards. Supplied as data, not computed here | No screen sorts or filters by it; the order stays the matcher's |
| Invoicing, briefs | Booking summary, invoice and contract previews, brief templates, sample briefs | Present |
| Templates and ideas for creators | Three concepts per deal, song concepts in the studio | "Trending" is not backed by any data; posting times are not built |
| Creators: control, less revisions | Consent level per creator, release before the brand sees a preview, concept approved before filming | Present. There is no creator-side screen: the manager acts for them |
| Creators: education, recurring revenue, speed | | Not built |
| Management: less effort, visibility of new brands | One inbox, money broken down, one-click accept or counter | Present |
| AI UGC | Faceless and talking previews, captions, sound, song studio | Present |
| AI influencers for restricted brands | Not built. The consent record lets a real creator exclude alcohol, gambling and tobacco, which is the other half of the same idea | Pitch only. Check the law on tobacco and gambling advertising before naming them on a slide |

**The Authority decision.** Serban decided: Authority is shown, supplied as data, not computed here.
The score is Lyren's own, built before the event. Writing its formula in this repository would put
it inside what the organiser may license under Art. 8.4, so the repository holds the values and
nothing that produces them: no formula, no weights, no script. Each profile in `data/roster.json`
carries an integer from 0 to 100; the server reads it and passes it to the screens; the matcher, the
fit level, the price check and the prompts do not read it. The score carries no "example" tag of its
own, because the profiles already say "Example. Fictional profile.", and no screen says it is being
calculated live.
