# 13. Submission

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
