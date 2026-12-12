# Open items for Serban

Everything that could be decided without you has been decided and written down
(`docs/00-decisions.md`). What is left needs you: an account only you hold, a fact only you can
check, or a call that is yours as captain. Each item has a default that the documents already
assume, so nothing blocks at 10:00 if an item is still open. Change a default by editing
`docs/00-decisions.md` and telling the team.

## Before 10:00

| # | Item | Why it needs you | Default if you do nothing |
|---|---|---|---|
| 1 | **Get the organiser's answers in writing.** You send the message in `docs/12-venue-plan.md` at check-in (before 09:30); Ioan pastes the answer, the organiser's name and the time under this table. Five questions: may the project carry the name Lyren Market given Art. 4.5; may we use a fictional example roster written with an AI tool this morning, and our own dataset of public Romanian accounts (Art. 5.2); are fictional names enough for Art. 9; are written specifications and starting prompts for coding agents, prepared before 10:00 as Markdown, fine under Art. 5.2; may the match visual use the third-party package `thinking-orbs`, which lyren.io also uses. Also write here who told the team that "everything except code may be prepared", when and on which channel | A disqualification risk cannot be accepted by anyone else | Name stays "Lyren Market" (one constant). Roster only, no real accounts. The package stays and is disclosed. If the organiser objects to the name, switch to the fallback name in item 2; to the package, the core is drawn with our own geometry (decision C11) |
| 2 | **Fallback project name.** The red-team pass suggested "Afiș". Not checked against existing products or trademarks | Your brand | "Afiș", unchecked |
| 3 | **Who builds what.** Octav = BRAND (brand flow), Miriam = INBOX (inbox, then booking summary). The inbox is the smaller, more self-contained piece. I do not know their relative speed | You know the two of them | As stated. To swap, they swap branches and prompts; nothing else changes |
| 4 | **Ioan and Alejandro.** Ioan = PITCH (script, questions, organiser, write-up, submission), Alejandro = DATA-QA (sample briefs, name check, test rounds, competition watch). The two sparring passes split them in opposite ways, so this is a coin toss | You know who presents better and who is more careful | As stated. To swap, they swap prompts |
| 5 | **Who speaks on stage, and in which language.** The script is in English with a Romanian brief and casts Ioan as the only voice, Octav on laptop A, Alejandro on laptop B, Miriam on the pre-demo ritual and `/ops`, you leading the answers (decision E, "Stage cast"). That casting is a guess. I could not confirm the language the jury expects | Captain's call; ask the organiser | As cast. Confirm the language by Sat 13:00 and the voice by Sat 14:00 so the rehearsals are with the real presenter |
| 6 | **Repository access.** Add the four teammates as collaborators on `ser-ban/hackstage-2026` | Only the owner can | Nobody else can push until you do |
| 7 | **The example roster files.** `roster.json` (302 fictional profiles) and `managers.json` are outside the repository on purpose (decisions A1, A4). At 10:00 place them in `data/` of the L2 checkout; L2 commits them first. Or tell the cloud session that prepared this repository to commit them at 10:00 | Rule timing | L2 falls back to a 40-row fixture until the files arrive |
| 8 | **Two checkouts for your two sessions.** L1 and L2 must not share a folder. Either clone the repository twice, or run `git worktree add ../hackstage-server lead/server` from your clone, or let a cloud session be L2 (item 12) | Your machine | Two clones |
| 9 | **Model keys.** Confirm the OpenAI key you will use and whether you have an Anthropic key (it becomes the retry target). Create a spending limit. I do not know which model ids your key can call today; the probe in `prompts/lead-02-model-calls.md` lists them and you choose | Your accounts, your money | OpenAI only; small fast model for both calls, chosen from the probe |
| 10 | **Railway.** A new project (not Lyren's), EU region, two services from this repository (`staging` on `main`, `demo` on `demo`), one replica, sleeping off. Done right after the skeleton is on `main`. Whether to attach a volume is your call on the day; the plan works without one | Your account | Builders work on localhost until it exists |
| 11 | **Machines.** Everyone has Node 22 and pnpm 10 and a fresh clone by 09:45. Two laptops for the stage, one phone as the team hotspot, one external display to test the visual on | Physical | Found out at 10:05 instead |
| 12 | **Should the cloud session that prepared this repository build with you at 10:00?** It has push access and can run the L2 prompt (shared and server, on `lead/server`) while your laptop runs L1, or just commit the roster at 10:00. It cannot reach Railway or your keys | Your call | It does nothing until you say so |
| 13 | **Tell the team what changed since the brief you shared.** A message you can paste is at the end of this file | Your voice | The team reads it in the documents |
| 14 | **The participation agreement PDF and Additional Act no. 1** could not be read as text by the session that wrote `docs/01-rules.md`. Read them once | Legal document you signed | Rules as summarised in `docs/01-rules.md` |

Organiser's answers (Ioan fills in: who, when, what they said):

- Sat 12 Dec, before 10:00: Serban asked the organisers; they said there is no restriction on any of the five points. Item 1 is closed; nobody needs to send or log anything further.

## During the build

| # | Item | Why it needs you | Default |
|---|---|---|---|
| 15 | **Real accounts on screen (the index lane).** Needs the organiser's yes (item 1) and an export that only you can run; the fields to produce are in `docs/06-data.md`. No authority score, no photos | Your data, your risk appetite | Off. The app is complete without it. It is first on the cut list |
| 16 | **Tax facts.** The 6% (10% of 60%) withholding for individuals on copyright-assignment contracts comes from the team's prior knowledge. It is not verified for 2026, nor how social contributions apply above the thresholds, nor that every sponsored post qualifies as copyright assignment. A juror may ask | A fact I cannot verify | Shown as "worked out" with the template disclaimer; the rate is one constant; the stage script makes no claim beyond the example |
| 17 | **Claims in the pitch and the answers.** `docs/10-demo-script.md` and `docs/11-qa-answers.md` mark every statement that must be true before it is said: the market size figure and its source; the index size and freshness; who has used Lyren; the fee model against what lyren.io says about fees (the site mentions a creator-side fee); the data-protection facts (removal requests, the public address, the legitimate-interest assessment); any statement about what global platforms do | Only you know | A flagged line is not said until you tick it; each has a safe replacement beside it |
| 18 | **Fictional names.** ZMEU Energy, Velar Music, Vireo Talent, TAVO, Ada Solc, the seed-offer brands Brumela, Corvitta and Zalmo (`docs/06-data.md` section 5) and the 302 roster names were invented and **not** checked against real people, artists, brands or trademarks. Alejandro searches the main names first, then as many handles as time allows (`docs/data/name-check.md`); you decide what to rename. The write-up states how many were checked | Reputational | As is |
| 19 | **Price realism.** The estimate formula is a placeholder with plausible outputs (about 200 EUR at 10 000 followers, 550 at 48 000, 4 000 at 1 000 000 on Instagram). People in the room know real rates. Sanity-check five profiles with someone who books talent, then adjust the two constants | Market knowledge | As is, always labelled as an estimate |
| 20 | **Stage logistics.** Ask the stage manager: one projector input or two; can both laptops be seen; is there wired network. If one input only, we show the two windows side by side on one laptop | On-site fact | Two windows side by side on one laptop |
| 21 | **Model choice at about 13:30.** Read the reasons from the probe side by side and pick the model for call 2. Latency decides unless quality is clearly different | Taste and money | Same small model for both calls |
| 22 | **21:00: is the counter on the stage path?** If accept works but counter is not solid on the demo URL, the demo shows accept only | Captain | Counter stays if QA round 2 passed it |
| 23 | **22:00: which level of the match visual ships,** and every promotion to the demo URL | Captain | Level 0 ships; `demo` does not move while you sleep |

## Before submitting (Sunday)

| # | Item | Default |
|---|---|---|
| 24 | Give the jury and the organiser read access to the private repository, or make it public (your decision: the Art. 8.4 option covers what is in it either way) | Invite the accounts the organiser names |
| 25 | Read the write-up's AI disclosure and dataset declaration before Ioan submits. Facts for it: the documents and prompts in this repository before the tag `pre-event-docs`, and the example roster, were written with Claude (Anthropic) in Claude Code sessions that you directed, before Sat 12 Dec 10:00 | Ioan submits at 09:30 |
| 26 | Art. 8.1 gives the organiser a permanent promotional licence over the team name, screenshots and demo recordings. Nothing on screen should be something you would not want published under the Lyren name | The crop test and the fictional roster already serve this |

## Things I could not verify (do not repeat them as fact)

- Who is on the jury and what each cares about. Notes on that are kept outside this repository.
- The number of teams and participants.
- Whether the organiser treats prepared specifications, prompts for coding agents or a prepared
  example roster as "code". The repository is prose only to stay on the safe side, and item 1 asks.
- That the pinned stack installs cleanly. On 12 Dec every pinned package was looked up in the npm
  registry and its peer ranges compared; nothing was installed. The L1 prompt says to take the
  nearest patch inside the same major.
- The exact props and exports of the `thinking-orbs` package beyond its published README. VIZ
  confirms them from the installed package.
- Railway behaviour (volume on redeploy, edge timeouts). The plan works without a volume.
- None of the documents has been executed: there is no code yet, so no build or test has run.

## What changed from the brief the team already has

The brief said both "real handles never next to a price" and "price = follower formula" on a live
shortlist of real creators. Those two cannot both hold. The resolution is the two lanes in
decision B3, and it is the one material change to what the team was told. The shared brief page
carries an update section that says so.

## Message you can paste to the team

> Foundation is in the repo: github.com/ser-ban/hackstage-2026. Clone it, or pull `main` if you
> cloned earlier today (the documents changed a lot this morning). Read README.md first: it tells
> you your branch and the one line to give your agent at 10:00. Until 10:00 the repo is documents only, on
> purpose. Do not write code before 10:00 and never copy anything from the Lyren repo.
>
> Four things changed since the brief:
> 1. Everyone bookable on screen is a fictional example roster (302 profiles, a label called
>    Velar Music, an agency, independents). Prices only ever sit next to fictional profiles.
> 2. If we show real accounts at all, they are on their own tab with a reason but no price and no
>    offer button. Off by default.
> 3. We do not compute VAT. The invoice says "+ VAT where applicable".
> 4. Working name: Lyren Market.
>
> At 10:00 Octav and Miriam's agents write a plan, not code, while I put the skeleton on main by
> 10:30. One agent session per folder, never two in the same checkout. Ioan: I send the organiser
> our questions at check-in; you log the answers in OPEN-ITEMS.md item 1. Your list is in
> prompts/pitch-ioan.md. Alejandro: your list is in prompts/data-qa-alejandro.md.
