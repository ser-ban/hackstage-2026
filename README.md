<p align="center">
  <img src="docs/readme/cover.jpg" alt="Lyren: enabling brands to connect with their real communities through creators" width="100%">
</p>

<h1 align="center">Lyren</h1>

<p align="center">
  <b>Enabling brands to connect with their real communities through creators.</b><br>
  Built at <a href="https://hackstage.ai">hackstage.ai</a>, Bucharest, 12 to 13 December 2026 · Brand Partnerships track
</p>

<p align="center">
  <a href="https://demo-production-38f367f6.up.railway.app"><b>Live demo</b></a>
  &nbsp;·&nbsp;
  <a href="https://demo-production-38f367f6.up.railway.app/film"><b>Product film (2 min)</b></a>
  &nbsp;·&nbsp;
  <a href="https://demo-production-38f367f6.up.railway.app/hero/lyren-pitch.pdf"><b>Pitch deck (PDF)</b></a>
</p>

---

## What it is

Lyren takes a brand's brief to a booked deal with a Romanian artist or creator. The brand sees who fits and why. The manager or creator gets a complete offer in one inbox and answers in one press. Before anyone films, both sides agree a content plan with an AI-generated preview. The booking gives one invoice for the whole campaign, with each creator's contract template and the income tax withheld worked out.

<p align="center">
  <img src="docs/readme/flow.jpg" alt="The flow in six screens: brief, match, offer, answer, content plan, booking" width="100%">
</p>

## Four things it does differently

| | |
|---|---|
| **Authority** | Followers are not reach. Every profile carries Authority, Lyren's own score for how much an audience acts on what a creator posts. A brand can sort its shortlist by it. |
| **Try before you buy** | The talent side approves one of three concepts and shares an AI-generated preview with the brand before anyone films. Every preview is labelled and none is published. |
| **50 for the price of one** | The shortlist shows what a budget books: one large creator, or several smaller ones with the same total audience. |
| **One invoice** | One invoice for the whole campaign, managed and independent creators together, with a second page that shows each creator's contract route and the income tax withheld. |

<table>
  <tr>
    <td width="50%"><img src="docs/readme/authority.jpg" alt="Authority: 2.4M followers at 45 against 14k followers at 92"></td>
    <td width="50%"><img src="docs/readme/invoice.jpg" alt="One invoice for the whole campaign, with its second page per creator"></td>
  </tr>
</table>

## Try it

Open the [live demo](https://demo-production-38f367f6.up.railway.app) and pick a door. No login: the address is the role.

| Door | Address | What you can do |
|---|---|---|
| I am a brand | `/brand` | Write a brief or press a template, see the shortlist, send offers, accept a counter, open the booking summary |
| I manage creators | `/inbox` | Receive the offer live, see the money broken down, accept or counter, plan the content, share a preview |
| I am a creator | `/creator` | See your offers, what you receive from each, when to post, and who may use your likeness |
| Studio | `/studio` | Turn a song or a deal into short clips, with each creator's consent on record |

For the two-screen path, open `/brand` and `/inbox` side by side: an offer sent from one arrives on the other in about a second.

## How it is built

| Layer | Tools |
|---|---|
| App | TypeScript, React 18, Vite, Tailwind CSS, React Router, Radix UI, Framer Motion |
| State and contracts | TanStack Query, Zustand, Zod (one set of shared contracts for server and browser) |
| Server | Fastify 5 on Node 22, one process for the API, the app and media |
| Text and images | OpenAI text and image models |
| Video | Wan 3.0 image-to-video and HeyGen Avatar, through fal |
| Voice and sound | ElevenLabs voices, a sound model on fal, ffmpeg |
| Quality | Vitest (908 tests), ESLint, Playwright walks of the whole flow |
| Hosting | Railway |

One preview clip chains five models from three providers: a text model writes the concept and the scene, an image model draws the still, a video model animates it, a voice model speaks the lines, and a sound model adds the room. Plain code sits around every step: guards on what a model may say, a fallback when a call fails, and a consent check before any face is used.

## Run it

Needs Node 22 or newer and pnpm.

```bash
pnpm install
pnpm dev        # the app and the server, with saved results; no API key needed
pnpm verify     # type check, lint, tests and build
```

Without keys the app answers from saved results and says so on screen. For live model calls set `AI_MODE=live` with `OPENAI_API_KEY`, `FAL_KEY` and `ELEVENLABS_API_KEY` in the environment; the model ids are environment settings too.

## What is real

- **Live:** the matching on a typed brief, offers, inbox updates, a counter, every amount, the content plan, the sharing of a preview, the consent record.
- **Saved results and example data:** the 302 profiles are fictional examples; the sample briefs and the clips on the studio wall are saved results. Authority is supplied as data and shown, not computed here.
- **Templates:** the invoice, its second page and the contracts. Nothing is paid, signed or filed.

The full account, with the AI disclosure and the datasets, is in [docs/13-submission.md](docs/13-submission.md).

## Where things are

| Path | What it holds |
|---|---|
| `web/` | The React app: brand, inbox, deal, content, creator and studio features |
| `server/` | The Fastify server: routes, the matcher, the content and preview pipeline |
| `shared/` | Contracts, money arithmetic and constants used by both sides |
| `data/` | The example roster, seed offers, saved results and media |
| `docs/` | Decisions, product spec, architecture, the demo script and the submission text |

## Team

| | |
|---|---|
| **Serban** | Team Captain, Development Lead |
| **Ioan** | Pitch & Go-to-Market Lead |
| **Miriam** | UI/UX Lead |
| **Alejandro** | Business Strategy & Industry Expert |
| **Octav** | AI/ML Pipeline Lead |

All source code was written during the event with AI coding agents, directed and reviewed by the team. The page the team started from on Saturday morning is kept in [docs/team-start.md](docs/team-start.md).

## Licence

All rights reserved. This repository is public so the jury of hackstage.ai can read it; it grants no licence to use, copy or deploy the code, prompts, data or media. See [LICENSE](LICENSE). Third-party material stays under its own terms.
