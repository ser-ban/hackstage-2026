# 13. Submission

**The text below is the submission as handed in on Sunday 13 December 2026.** It replaces the working draft that stood here; that draft is kept under "Working notes (superseded)" at the end, and where the two disagree this text is the one that holds.


## 1. What it is

Lyren enables brands to connect with their real communities through creators. It takes a brand's brief to a booked deal with a Romanian artist or creator in minutes: the brand sees who fits and why, the manager gets a complete offer in one inbox, and the contract template, the invoice and the income tax withheld at source are worked out for both. Before anyone films, the two sides agree a content plan with a generated preview.

Track: Brand Partnerships. Project name: Lyren. Team: Lyren.

## 2. Try it

- Prototype: https://demo-production-38f367f6.up.railway.app. No login; the address is the role. Start at `/` and pick a door: "I am a brand" (`/brand`), "I manage creators" (`/inbox`), "I am a creator" (`/creator`). The song studio is at `/studio`.
- The two-window path:
  1. Brand window, `/brand`: click the template tile "Lansare produs" and press "Find who fits". Untouched, the tile returns a saved result and the screen says so. With the product phrase changed, the matching runs live.
  2. Tick TAVO and Ada Solc, press "Send offers", type 3 500 for TAVO, leave 1 500 for Ada Solc, press "Send 2 offers".
  3. Inbox window, `/inbox`, Velar Music: the TAVO offer arrives marked "Live". Open it, press "Counter" and send 4 000. In the Independents view open Ada Solc's offer and press "Accept".
  4. Brand window: press "Accept €4,000", then "See booking summary". One invoice of 6 050, its second page per creator, two contract templates and the booking pack.
  5. On any accepted offer: "Plan the content" in the inbox, approve one of three concepts, and share a preview with the brand. The seeded ZMEU Energy deals already hold a shared preview, in the panel "Try before you buy".
- Video: the film on the demo's first page (`web/public/hero/demo.mp4`). Deck: handed in as a PDF with this submission. Repository: https://github.com/ser-ban/hackstage-2026 (public).
- Every page carries the line "Demo. Example roster of fictional profiles. No offer reaches a real person."

## 3. Before the event and during the event

| Before Sat 12 Dec 10:00 (allowed by Art. 5.2; the organisers told the team captain before 10:00 that there is no restriction on the points we asked about) | From Sat 12 Dec 10:00 |
|---|---|
| Product idea, specifications, design direction, demo script, starting prompts for coding agents (all Markdown, tag `pre-event-docs`) | Every source file, stylesheet and config |
| The example roster and the managers file (fictional; kept outside the repository until 10:00) | The run-time model prompts: brief reading, ranking, content plan, posting times, preview scenes |
| The seed offers as a specification in the documents | The seed offers as data, the sample briefs, the consent records, the voice and persona file |
| The Authority values (pre-existing Lyren work, supplied as data; item 4) | Saved results, generated clips, portraits and product pictures, deployment, this write-up |
| | The two films on the first page, made outside the repository (item 11) |

## 4. Relation to the existing Lyren

Lyren (lyren.io) is the name of our existing creator index and research tool, which we showed in our application. The prototype submitted here carries the same name and is a separate project: it was built at the event in a new repository and uses no code from the existing Lyren. In this text "the existing Lyren" is the index at lyren.io and "the prototype" is what was built at the event. The two share the brand and the design direction. Our public site says a marketplace is planned; none of it was built before the event.

One thing shown in the prototype comes from the existing Lyren: the Authority score. Its values are supplied as data, one number from 0 to 100 per profile. The scoring that produces them is pre-existing work and is not in this repository. The prototype shows the score and does not compute it.

The prototype runs without the Lyren index; no real account is listed. The match visual uses the third-party package `thinking-orbs` (MIT), which lyren.io also uses; no wrapper or component from the existing Lyren was reused. The team applied as Lyren and keeps that name.

## 5. Datasets

| Dataset | Declaration |
|---|---|
| Example roster (always used) | 302 fictional profiles (12 per niche across 25 niches, plus two hero profiles), with two fictional managers: a label with 23 profiles, an agency with 8, and 271 independents. Written with Claude (Anthropic) in Claude Code sessions directed by the team lead, before the build on 12 Dec 2026. Prepared before the event and declared here, together with the managers file. No real person, brand or account is intended. No systematic search of the names and handles against real accounts is on record. Committed by the lead as the first data commit after 10:00. Each profile also carries an Authority value from 0 to 100: supplied as data, see item 4 |
| Seed offers | Fictional. Specified in the pre-event documents; written as data during the event with Claude Code in the lead's sessions. Fourteen accepted deals were added on Saturday evening so the saved clips each belong to a deal. The offer times in the seed are example data |
| Sample briefs and saved results | Six fictional sample briefs with saved shortlists; 18 saved content plans; 17 saved posting-time suggestions. All are the product's own model output, saved during the event. Eight faceless concepts were edited by hand to describe what their clip shows; each file's note says so |
| Consent records, voices and persona notes | Fictional. One consent record per roster profile; one stock voice of the voice provider and one model-written persona line per profile |
| Saved media | 19 generated clips, 5 generated product pictures and the generated portraits of fictional profiles. One clip shows a real person with consent (item 10) |
| Profile faces | 2 portraits generated for this project and 330 faces of people who do not exist, fetched on 12 Dec from thispersondoesnotexist.com. That site states no licence for its pictures. No real account is given one of these faces |
| Market figure quoted in the pitch | About 121 million euro a year for influencer marketing in Romania: the MOCAPP and HypeAuditor study covering 1 June 2025 to 1 June 2026, as reported by Revista Biz on 17 Sep 2026. We read the press report, not the study |

The public index export was not used: the index lane stayed off.

## 6. AI at run time

Text calls go to OpenAI, model ids from the environment: the ids are shown on `/ops`. Media calls: stills and portraits from an OpenAI image model, clips and background sound from models on fal, voices from ElevenLabs.

| Call | In | Out | What plain code does around it |
|---|---|---|---|
| Brief reading | The brief text | Product, audience, platforms, cities, budget, niches | Filters the roster to at most 40 candidates. A heuristic parser takes over on a timeout |
| Ranking | The brief and those 40 candidates | An order, one reason and a caveat per profile | The model cannot name anyone outside the 40. Guards drop banned words. The fit level and the quoted posts come from code and data. A plain matcher takes over on failure, and a banner says so |
| Content plan and song strategy | The brief, the profile, or a song title and mood | Three concepts with lines to say | Guards on names, words and format mix; templates take over on failure |
| When to post | Platform, profile, brief | Up to three windows of a week, each with a reason | Guards drop a reason that reads as a measurement; a fixed rule of thumb takes over on failure |
| Preview clip | The approved concept, a product picture, and for a talking clip a face reference and the concept's lines | A scene description, a still, a 5 to 10 s clip, a voice track, a sound bed, caption timings | Off until the talent side switches it on. Refused for a talking clip when the creator's consent level is "No AI use". A ceiling of 12 live jobs per process and a kill switch |

Every model-written sentence carries the "AI" mark on screen. A sample brief may be served from a saved run, and the screen says "Saved result for this sample brief." Posting times carry "Suggested by AI from the profile and the brief. Not measured: this demo has no audience data." Every generated clip carries "AI-generated preview. Fictional example. Not published." beside the player, then one line for the face ("Fictional person. Generated face."), one for the voice ("AI voice placeholder. The creator records the real one." or "Voice cloned from a sample given with consent.") and "Background sound generated by AI." Prices marked "Estimate" come from a formula, not from a model.

## 7. AI in the build

By the logs in `docs/ai-log/`, all source code was generated by coding agents during the event, under the direction and review of the people named. The specifications and the example roster were written before the event with Claude in sessions the lead directed.

| Area | Tool and model | Generated or assisted | Directed and reviewed by |
|---|---|---|---|
| Server and shared contracts | Claude Code (model not named in the log) | generated | Serban |
| Brand flow | Claude Code (Opus 5.5 reviewing, Sonnet 5.5 writing); later passes Claude Code | generated | Octav, Serban |
| Inbox and deal documents | Claude Code (Fable 5.2); later passes Claude Code | generated | Miriam, Serban |
| Match visual | Claude Code | generated | Serban |
| Content plan, previews, studio, consent, creator page | Claude Code | generated | Serban |
| Run-time prompts | Claude Code | generated | Serban |
| Example roster dataset | Claude (Anthropic) in Claude Code | generated, before the event | Serban |
| Specifications and plans (before the event) | Claude (Anthropic) in Claude Code | generated, then reviewed | Serban |
| Seed offers, sample briefs, UI copy | Claude Code | generated | Serban, Octav, Miriam |
| First page, films | Claude Code; OpenAI image model and a fal video model for the generated shots | generated | Serban, Miriam |
| Write-up, pitch, Q&A | Claude Code (Fable 5.2) | generated, then reviewed | Serban, Ioan |

Human changes the logs record: the logo file (Miriam), the Authority values and one line of wording (Serban).

## 8. Libraries and open-source components

Direct dependencies, as installed on `main` on Saturday night (the `demo` branch is at the same commit):

| Package | Version | Licence | Used for |
|---|---|---|---|
| fastify, @fastify/static, @fastify/rate-limit | 5.12.9, 8.3.0, 10.3.0 | MIT | Server, static files, rate limits |
| react, react-dom | 18.3.1 | MIT | User interface |
| react-router-dom | 7.18.7 | MIT | Routes |
| @tanstack/react-query | 5.108.7 | MIT | Data fetching and polling |
| zustand | 5.1.0 | MIT | Campaign state in the browser |
| zod | 3.25.76 | MIT | Shared data contracts |
| @radix-ui/react-dialog, @radix-ui/react-slot | 1.3.4, 1.5.3 | MIT | Dialogs and sheets |
| framer-motion | 12.43.0 | MIT | Motion |
| lucide-react | 1.91.0 | ISC | Icons |
| tailwindcss, tailwind-merge, clsx, postcss, autoprefixer | 3.4.17, 2.6.2, 2.1.1, 8.5.35, 10.7.1 | MIT | Styling |
| class-variance-authority | 0.7.1 | Apache-2.0 | Style variants |
| @fontsource-variable/mona-sans | 5.3.1 | OFL-1.1 | Typeface |
| thinking-orbs | 0.3.2 | MIT | Match visual (item 4) |
| openai | 6.49.0 | Apache-2.0 | Text model calls |
| @anthropic-ai/sdk | 1.20.0 | Apache-2.0 | Installed, not imported |
| nanoid | 5.1.16 | MIT | Ids |
| vite, @vitejs/plugin-react | 6.4.6, 4.7.0 | MIT | Build |
| typescript, tsx | 5.7.3, 4.23.15 | Apache-2.0, MIT | Language, server runner |
| vitest, eslint, typescript-eslint, concurrently, @types/node, @types/react, @types/react-dom | 3.2.7, 9.39.5, 8.75.0, 9.2.5, 22.20.8, 18.3.32, 18.3.7 | MIT | Tests, lint, development |

And their transitive dependencies, see the lockfile. Not in the manifest: ffmpeg in the hosting image; hosting on Railway; the providers OpenAI, fal and ElevenLabs; the `no-ai-slop` skill (third-party, MIT) used as a checklist for copy; thispersondoesnotexist.com for profile faces; for the first film, Montserrat, Mona Sans and icon data from `simple-icons` (CC0).

## 9. What is real and what is not

- Live: brief reading and matching on a typed brief, offers, inbox updates, one counter, the arithmetic, the content plan, the sharing of a preview, the consent record.
- Saved results: the sample briefs, the clips on the studio wall and on the seeded deals, the posting-time suggestions of the seeded deals. Each says so on screen or is marked as an example.
- Example data: the 302 profiles, their followers and engagement, the seed offers. Authority is supplied as data and shown, not computed here.
- Template: the invoice, its second page, the contracts and the booking pack. Lyren contracts the creators, is the payer of their fees and issues one invoice to the brand; that is the model the templates show. The 6% is income tax only, withheld at source on copyright income for an individual. Nothing is paid, signed or filed.
- Estimate: the price formula. Suggestion: posting times, written by a model from the profile and the brief, not measured.
- Not built: accounts, payments, signatures, messaging, filing, e-invoicing, VAT, social contributions, the payer's monthly declaration and remittance, trend data, audience data, live metrics, clips for publication from a licensed likeness, generated personas for restricted categories.
- The clips are previews. Their pictures were reviewed frame by frame. The voice of the talking clips is flat and is labelled a placeholder.

## 10. People and likeness

The organisers confirmed to the team captain that what follows is within the event's rules.

Every bookable profile is fictional and labelled "Example. Fictional profile." No real account is listed and no offer reaches a real person.

Fictional profiles show a generated face (item 5). Their preview clips use a generated face and a stock AI voice labelled as a placeholder. A generated preview is internal to the deal, marked as AI-generated and not published. The talent side sees it first and decides whether the brand sees it.

Real people appear in four places:

1. One saved clip shows the team captain. Its face and voice were generated from a photo and a voice sample he gave, with his consent on file. It belongs to no deal and is labelled "Face and voice from samples given with consent."
2. The voice on the saved clips of the fictional artist TAVO is cloned from a sample a team member gave with consent, and is labelled so. The sample is the team captain's.
3. The song studio names one Global Records artist and one of her songs, as text, under the fixed notice "Demo with a Global Records artist, within the event's rules. INNA has not taken part. Nothing is published." No concept shows, quotes or imitates the artist, and no voice is generated on that screen. Where an excerpt of the song plays, it is a file uploaded to the server at run time; it is not in the repository.
4. The film on the first page: item 11.

Each creator has a consent record: "No AI use", "Previews only" or "Licensed clips", with excluded categories and an end date. Clips a brand could publish, and generated personas for restricted categories, are not built.

## 11. The films on the first page

A 25 s film opens `/` (`web/public/hero/`, placed by `web/src/app/HeroFilm.tsx`). It is not product code and was made outside this repository; `docs/hero-film-sources.md` lists every source, shot by shot. Third-party material in it:

- Footage: shots cut from the label's reel, a concert aftermovie of an event sponsored by a drinks brand, and an official video of a DJ's stage shows, taken from the organisers' artists' official channels. Signage that stood at those events is visible in them.
- Portraits of thirty real people on the right-hand nodes: twelve artists of the label and twelve creators from the two roster pages (globalrecords.com, globaltalentunited.com), and six creators from their own YouTube channels.
- Eight brand marks as single-colour chips: NIBIRU and Beach, Please! from the event's and the festival's own sites, Aperol from its site, and Coca-Cola, Lidl, Red Bull, Kaufland and Samsung from the `simple-icons` package (icon data CC0). The marks are trademarks of their owners.
- Type: "HACKSTAGE" in the end lockup is set in the display face of hackstage.ai (Montserrat 900); the other words are Mona Sans (SIL Open Font License).
- Generated: nine shots (stills from an image model, motion from an image-to-video model), fictional people only, prompts in the sources file. The soundtrack is synthesised in code: no samples, no recordings, no voice.

Permission: the organisers' material (their artists' footage, their marks, the portraits from their roster pages, their display typeface) is used for the event with their permission, as told to the team captain on 12 Dec. The other companies' marks and the six portraits from YouTube channels are also used for the event with permission, as told to the team captain. They are shown as examples of brands and creators; they are not partners.

A second film, "See it work" (124 s), is a recording of the prototype's own screens. It was recorded again on the final build.

---

# Working notes (superseded)

Kept for the record of how the submission was prepared. Statements here about what the build does not contain (images, generated voice or likeness, monogram avatars) are out of date.

## 13. Submission

The write-up skeleton, the AI disclosure, the library and dataset declarations and the checklist for Sunday morning.
Read by PITCH (Ioan), who assembles it; the lead reviews it before it is sent.

## 1. What is submitted

One form entry with four links: the deployed prototype (`demo` URL), the repository, a short deck (for the submission only; it is not shown on stage) and the backup video. The write-up (this structure) goes in the form's text field and as `SUBMISSION.md` at the repository root. Hard deadline Sun 13 Dec 10:00; we send by 09:30.

## 2. Write-up skeleton

Fill the brackets; keep each section short.

1. **What it is.** The positioning sentence from `00-decisions.md` B1. Track: Brand Partnerships. Project name: [APP_NAME].
2. **Try it.** Prototype URL; start at `/` and pick Brand or Inbox; the two-laptop path in five lines; video link; repository link and how access was given.
3. **Before the event and during the event.**

   | Before Sat 10:00 (allowed by Art. 5.2; confirmed by [name], [time]) | From Sat 10:00 |
   |---|---|
   | Product idea, specifications, design direction, demo script, starting prompts for coding agents (all Markdown, tag `pre-event-docs`) | Every source file, stylesheet and config |
   | The example roster and the managers file (fictional; kept outside the repository until 10:00) | The two run-time model prompts |
   | The seed offers as a specification in the documents | The seed offers as data, the sample briefs |
   | | Deployment, saved sample results, this write-up |

4. **Relation to Lyren.** "Lyren (lyren.io) is our existing creator index and research tool, shown in our application. [APP_NAME] is a separate project built at the event in a new repository. It shares the brand and the design direction. Our public site says a marketplace is planned; none of it was built before the event. It uses no code from Lyren. One thing shown in the demo comes from Lyren: the Authority score. Its values are supplied as data; the scoring that produces them is pre-existing Lyren work and is not in this repository. The project runs without the Lyren index [unless the index lane was on: then say what section 4 says]. The match visual uses the third-party package `thinking-orbs` (MIT), which lyren.io also uses; no wrapper or component from Lyren was reused." Add the organiser's answer on Art. 4.5 with name and time, if given.
5. **Datasets.** Section 4 below.
6. **AI at run time.** Two model calls: provider and model ids from the environment on the day; what goes in and what comes out of each; what plain code does between and after them (filter, guards, fallback); that every model-written sentence is marked "AI" on screen; that sample-brief results may be served from a saved run and the screen says so.
7. **AI in the build.** Section 3 below.
8. **Libraries and open-source components.** Section 5 below.
9. **What is real and what is not.** Live: brief reading, matching, offers, inbox updates, one counter, the arithmetic. Template: contract and invoice. Estimate: the price formula. Not built: accounts, payments, signatures, messaging, filing.
10. **People and likeness.** No photo, voice or likeness of any real person; monogram avatars; every bookable profile is fictional and labelled; [if the index lane was on: real accounts appear as public handle and figures only, with no price and no contact, per the organiser's answer on Art. 9]. The one place real people appear is the film on the first page: item 11.
11. **The film on the first page.** A 25 s film opens `/` (`web/public/hero/`, placed by `web/src/app/HeroFilm.tsx`). It is not product code and was made outside this repository; `docs/hero-film-sources.md` lists every source, shot by shot. Third-party material in it:
    - Footage: shots cut from the label's reel, a concert aftermovie of an event sponsored by a drinks brand, and an official video of a DJ's stage shows, taken from the organisers' artists' official channels. Signage that stood at those events is visible in them.
    - Portraits of thirty real people on the right-hand nodes: twelve artists of the label and twelve creators from the two roster pages (globalrecords.com, globaltalentunited.com), and six creators from their own official YouTube channels.
    - Eight brand marks as single-colour chips: NIBIRU and Beach, Please! from the event's and the festival's own sites, Aperol from its site, and Coca-Cola, Lidl, Red Bull, Kaufland and Samsung from the `simple-icons` package (icon data CC0). The marks are trademarks of their owners.
    - Type: "HACKSTAGE" in the end lockup is set in the display face of hackstage.ai (Montserrat 900); the other words are Mona Sans (SIL Open Font License).
    - Generated: nine shots (stills from an image model, motion from an image-to-video model), fictional people only, prompts in the sources file. The soundtrack is synthesised in code: no samples, no recordings, no voice.

    Permission: the organisers' material (their artists' footage, their marks, the portraits from their roster pages, their display typeface) is used for the event with their permission, as told to the team captain on 12 Dec. **[CHECK]** the sources file records no permission for the marks of the other companies or for the six portraits taken from YouTube channels: confirm what was said about them before this is submitted, or say here that they are shown as examples of brands and creators and are not partners.

## 3. AI disclosure

Source: the per-person logs in `docs/ai-log/<first-name>.md`. Each person appends as they work; a line has time, tool and model, what it produced, the paths touched, and "generated" or "assisted".

How Ioan assembles the section:
1. At 15:00, 21:00 and Sun 08:00, read every log and ask for missing entries.
2. Fill this table from the logs. One row per area, not per commit.

   | Area (paths) | Tool and model | Generated or assisted | Directed and reviewed by |
   |---|---|---|---|
   | Server and shared contracts | [ ] | [ ] | [ ] |
   | Brand flow | [ ] | [ ] | [ ] |
   | Inbox and deal documents | [ ] | [ ] | [ ] |
   | Match visual | [ ] | [ ] | [ ] |
   | Run-time prompts | [ ] | [ ] | [ ] |
   | Example roster dataset | [ ] | generated, before the event | [ ] |
   | Specifications and plans (before the event) | [ ] | assisted | [ ] |
   | Seed offers, sample briefs, UI copy | [ ] | [ ] | [ ] |
   | Write-up, pitch, Q&A | [ ] | [ ] | [ ] |

3. State the proportion plainly, from what the logs show. Expected wording, to be corrected against the logs: "Almost all source code was generated by coding agents during the event, under the direction and review of the people named. Specifications were written before the event with AI assistance."
4. State the on-screen labelling: the "AI" mark on model-written sentences; the "Estimate" label on formula prices (not AI); the backup video caption. No AI voice, face or image of a person was produced.

## 4. Datasets declaration

| Dataset | Declaration |
|---|---|
| Example roster (always used) | 302 fictional profiles (12 per niche across 25 niches, plus two hero profiles), with two fictional managers. Written with an AI tool on 12 Dec 2026 before the build, by [who], with [tool]. Prepared before the event and declared here, together with the managers file. No real person, brand or account is intended. The brand, label, agency and hero names and [n] of the 302 handles were searched on 12 Dec ([result]); the rest are unchecked. Committed by the lead as the first data commit after 10:00. Each profile also carries an Authority value from 0 to 100: these values are supplied as data for the demo, and the scoring that produces Authority in Lyren is pre-existing work that is not in this repository |
| Seed offers | Fictional. Specified in the pre-event documents; written as data during the event by [who] |
| Sample briefs | Fictional. Written during the event by [who] |
| Public index export (only if the index lane was on) | Source: the team's own index of public creator profiles. Export date [date]; [n] rows; fields: handle, platform, follower count, niche, city, engagement, up to three public captions. Left out: contact details, images, anything private. Pre-existing, owned by the team, not part of what was built at the event. Organiser's agreement: [name, time]. Removal contact: [address] |
| Market figure quoted in the pitch | [source name and year, as the lead cites it] |

If the index lane stayed off, say so in one sentence and delete its row.

## 5. Libraries and open-source components

Procedure, Sun 08:35, after the last promotion (08:30):
1. Read the dependency and dev-dependency lists from the package manifest on the `demo` branch.
2. For each direct dependency write: name, version, licence (from the package's own metadata), what we use it for in five words.
3. Add what the manifest does not show: fonts, icon sets, the hosting platform, the model providers.
4. Name `thinking-orbs` explicitly, with the sentence from section 2 item 4, if a level that uses it shipped. If level 0 shipped, say the visual uses no package.
5. Do not list transitive dependencies; say "and their transitive dependencies, see the lockfile".

## 6. Checklist, Sunday

| By | Item | Owner |
|---|---|---|
| Sat 17:30 | Asked the organiser: form link, whether it can be edited, which accounts need repository access | Ioan |
| Sat 22:00 | Jury and organiser accounts have read access to the private repository (if the list exists) | lead |
| Sat 23:00 | Write-up full draft | Ioan |
| Sun 07:00 to 08:00 | Backup video recorded from the `demo` URL and uploaded; link opens without login | Ioan |
| Sun 08:00 | AI logs complete for all five people; tables in sections 3 and 4 filled | Ioan |
| Sun 08:30 | Last promotion to `demo`; `pre-event-docs` tag still present; history not rewritten | lead |
| Sun 08:35 | Libraries list (section 5) from the `demo` branch | Ioan |
| Sun 08:45 | Repository searched for anything that must not be there: secrets, any file identical to one in another project, real photos | lead |
| Sun 09:00 | Every link opened in a private window, logged out: prototype, video, deck. Repository access tested with an invited account or confirmed by an organiser. Alejandro re-checks from a second device | Ioan, Alejandro |
| **Sun 09:30** | **Submitted.** Screenshot of the confirmation saved | Ioan |
| Sun 09:45 | Last moment for a correction, only for a broken link | Ioan |
| **Sun 10:00** | Hard deadline. Nothing after this | |

If no access list for the jury exists by Sun 08:00: ask the organiser in writing which is preferred, a public repository or invitations by email, and do what they answer. With the index lane on, the repository must not become public: the export is in its history and history is never rewritten, so access is by invitation only.
