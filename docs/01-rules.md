# Rules we build under

Source: hackstage.ai rules page (Romanian "Regulament oficial", as amended by Additional Act no. 1), read on 12 Dec 2026. The Romanian text is the binding one. Where this page says "summary only", the article was not read verbatim.

## The seven rules that shape the work

| # | Rule | What we do |
|---|---|---|
| 1 | **Code is written during the event** (Art. 5.2). Ideas, sketches, research and specs may be brought. The captain reports that the organisers told the team everything except code may be prepared in advance (who said it, when and on which channel: **[CHECK]**, to be logged in `OPEN-ITEMS.md` item 1 with the written answer from check-in). | This repo holds documents only until Sat 10:00 (decision A1). The example dataset is kept outside the repo until then. The first commit that contains code is made after 10:00. Git history is our proof. |
| 2 | **No code written before the event**, even our own, even if open source (Art. 5.2). | Nothing is copied or pasted from the Lyren repo. Agents never open, read from or import the Lyren codebase. Open-source libraries from npm are fine. |
| 3 | **The application project cannot be the event project** (Art. 4.5). | The team applied with Lyren, an intelligence and discovery tool. The event project is the booking marketplace (briefs, offers, a manager inbox, contracts, invoices). None of that was built before; the Lyren site says a marketplace is planned, and we say so when asked. See `OPEN-ITEMS.md` item 1. |
| 4 | **Write-up** must name libraries, open-source components, datasets and AI tools, and say which parts were AI-generated or AI-assisted (Art. 5.2). AI-generated content must be labelled (Art. 9.2). | Every agent keeps `docs/ai-log/<first-name>.md` up to date. `docs/13-submission.md` is assembled from those logs. |
| 5 | **Real people** (Art. 9.1-9.2). No AI-generated voice, face or likeness of a real person, except Global Records portfolio artists, inside the event only. Artists' music, images, names and marks need permission, except material on the official channels of Global Records portfolio artists, for the event only. | No AI-generated images, voices or video of any real person. No real profile photos. Avatars are generated monograms. See `06-data.md`. |
| 6 | **Licence option** (Art. 8.4). For 12 months the organiser may take a non-exclusive, internal-use licence over what is built here (tool, code, prompts, infrastructure) for EUR 1,000 gross per project. Pre-existing code, open source and third-party material are excluded. | The backend stays thin on purpose. See decision B13 in `00-decisions.md`. |
| 7 | **Promotion** (Art. 8.1). The organiser may use our team name, screenshots and demo recordings for promotion, for good. | Nothing goes on screen that we would not want published: no real person shown as having agreed to a deal, and every price sits next to a fictional example profile and is labelled as an estimate, a rate card or an offer (crop test, decision B4). |

## Schedule (Bucharest time)

| When | What |
|---|---|
| Sat 12 Dec 08:00-09:30 | Check-in |
| Sat 09:30-10:00 | Opening |
| **Sat 10:00** | Build starts. First line of code. |
| Sat afternoon to Sun morning | A selection team picks up to 11 finalists **gradually, during the build** |
| **Sun 13 Dec 10:00** | Submission deadline. Late projects are not judged. |
| Sun 10:00-11:00 | Finalists announced |
| Sun from 11:00 | Live demos: 4 minutes, then 3 minutes of jury questions |

## Submission

A link to the prototype, repository, presentation or demo video. A private repository must give the jury and the organiser read access. We submit all four: the deployed URL, the repo, the deck and a backup video.

## Judging

Each juror scores each criterion from 1 to 4. Ties go to Impact, then Functionality.

| Criterion | Weight | Rule text |
|---|---|---|
| Impact | 30% | Audience, engagement or views, or the service given to artists, talents or clients |
| Functionality | 25% | Shown in the live demo |
| Originality | 20% | |
| Applicability | 15% | How realistic it is to implement in the industry |
| Presentation | 10% | Clarity of the pitch and the demo |

No prize is awarded to a project scoring under 2.5 weighted (Art. 7.7). Prizes are overall, not per track: EUR 10,000, 3,000 and 2,000 gross.

## Not verified

- The text of Additional Act no. 1 itself was not found on the site; its effects are read from the amended rules page.
- Articles 12.6 onward, 13, 14 and the annexes were read as a summary only.
- The participation agreement PDF could not be read as text.
