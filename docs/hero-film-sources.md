# Sources of the Lyren hero film (C5, 25.0 s)

This file covers the final film only. Paths are relative to the working folder `/tmp/claude-0/s/033233516142/scratchpad/`. The history of the earlier versions (v1 A and B, C, C2, C3, C4) is in `hero/out/SOURCES.md`.

## Picture: how it is made

- One HTML page, `hero/page/c5.html` (canvas, driven by `seek(t)`, no clock), captured frame by frame with Playwright as lossless PNG (`hero/render.mjs`), 750 frames at 30 fps, then encoded with ffmpeg/libx264 (`hero/gen/final_c5.sh`).
- Footage is drawn from JPEG frame sequences cut from the sources below (`hero/gen/extract.py`, `hero/gen/clips.json`). Grade on every clip: `eq=saturation=0.9,curves=r='0/0.028 1/0.972':g='0/0.028 1/0.972':b='0/0.042 1/0.978'`. Generated clips (720p) are upscaled with `scale=1920:1080:flags=lanczos,unsharp=5:5:0.55:5:5:0.0` before the grade.
- The aftermovie is 25 fps; its frames are shown one per film frame (1.2x speed) in the full-frame shots.

## Footage sources

| Source | File | Used for |
|---|---|---|
| The label's reel (22 s, 1080p, 30 fps) | `hero-ref/hero.mp4` | 2 creator shots |
| Concert aftermovie, an event sponsored by a drinks brand (155 s, 1080p, 25 fps) | `hero-src/src3.mp4` | 2 brand shots, 4 community shots, 3 creator shots |
| Official video, DJ and stage shows (190 s, 1080p, 30 fps) | `hero-src/src2.mp4` | 3 creator shots |
| Generated | still: OpenAI image API, model `gpt-image-2.5-flare`, 2048x1152, quality medium; motion: fal queue, `alibaba/wan-3.0/image-to-video`, 720p, 16:9, 5 s, no audio | 6 brand shots, 3 community shots |

Signage that was physically at the events is visible in the real footage (the sponsor's signage and bottles, a stage arch sign, an artist's name on a stage screen, an instrument brand). No burned-in titles or credits are in the used ranges; no used range crosses a cut.

## Connecting brands: 8 shots of 0.562 s from 1.40 s

| # | Clip | Origin | Source time (start of the extracted range) | Content |
|---|---|---|---|---|
| 1 | `b1-can-hd` | generated (`b1-can`), fal request `01a26aa0-8577-7112-8d93-4dc6ca65e97c`, seed 633415768 | 1.00 s to 3.00 s of the 5 s clip | prompt below |
| 2 | `r-glasses` | concert aftermovie, `hero-src/src3.mp4` | 9.44 s to 10.48 s (inside the shot 9.36-10.52 s) | spritz glasses in hands at the bar |
| 3 | `b2-sneaker-hd` | generated (`b2-sneaker`), fal request `01a26aa0-855d-7702-8d8d-b38f562d8272`, seed 157724248 | 0.35 s to 2.35 s of the 5 s clip | prompt below |
| 4 | `b3-serum-hd` | generated (`b3-serum`), fal request `01a26aa0-856d-75e3-8a78-9e017b81339e`, seed 1759868582 | 0.60 s to 2.60 s of the 5 s clip | prompt below |
| 5 | `b4-coffee-hd` | generated (`b4-coffee`), fal request `01a26aa0-855a-7a60-8f62-38675beb2136`, seed 790459811 | 0.20 s to 2.20 s of the 5 s clip | prompt below |
| 6 | `r-bottles` | concert aftermovie, `hero-src/src3.mp4` | 141.36 s to 142.36 s (inside the shot 141.28-142.40 s) | three bottles on the lit display |
| 7 | `b5-headphones2a-hd` | generated (`b5-headphones2a`), fal request `01a26ac3-7b14-7990-a7e9-bd04653bd645`, seed 439646527 | 0.50 s to 1.40 s of the 5 s clip | prompt below |
| 8 | `b6-phone-hd` | generated (`b6-phone`), fal request `01a26aa4-e145-7e00-9466-cae31d0c2b0a`, seed 807734567 | 0.30 s to 2.30 s of the 5 s clip | prompt below |

## To their real community: 7 shots of 0.643 s from 6.55 s

| # | Clip | Origin | Source time (start of the extracted range) | Content |
|---|---|---|---|---|
| 1 | `r-crowdwide` | concert aftermovie, `hero-src/src3.mp4` | 28.60 s to 29.68 s (inside the shot 28.52-29.72 s) | wide crowd at dusk from above |
| 2 | `c2-bed-hd` | generated (`c2-bed`), fal request `01a26aa5-e951-79a3-b8c4-14c15f114eca`, seed 998064622 | 0.50 s to 2.50 s of the 5 s clip | prompt below |
| 3 | `r-phonesup` | concert aftermovie, `hero-src/src3.mp4` | 133.60 s to 135.00 s (inside the shot 133.12-135.08 s) | crowd with phones up filming |
| 4 | `c4-tram-hd` | generated (`c4-tram`), fal request `01a26aa9-bd36-7431-a762-66baf67a475c`, seed 1936314555 | 0.90 s to 2.90 s of the 5 s clip | prompt below |
| 5 | `r-dance` | concert aftermovie, `hero-src/src3.mp4` | 31.12 s to 32.08 s (inside the shot 31.04-32.12 s) | friends dancing, arms up |
| 6 | `c6-face2a-hd` | generated (`c6-face2a`), fal request `01a26ac3-7a69-75d0-8032-fe5772c25908`, seed 1259250934 | 0.45 s to 2.85 s of the 5 s clip | prompt below |
| 7 | `r-stagecrowd` | concert aftermovie, `hero-src/src3.mp4` | 45.56 s to 48.04 s (inside the shot 45.48-48.08 s) | wide crowd from behind, the stage arch lit at dusk |

## Through creators (inside the ring): 8 shots of 0.562 s from 11.73 s

| # | Clip | Origin | Source time (start of the extracted range) | Content |
|---|---|---|---|---|
| 1 | `k1-rapper` | concert aftermovie, `hero-src/src3.mp4` | 51.85 s to 52.69 s (inside the shot 51.48-53.04 s) | artist with microphone, low angle, stage arch |
| 2 | `k2-dj-day` | official video (DJ, stage shows), `hero-src/src2.mp4` | 16.60 s to 17.34 s (inside the shot 15.00-19.37 s) | DJ, arm raised, daylight crowd below |
| 3 | `k3-reel-singer` | the label's reel, `hero-ref/hero.mp4` | 11.37 s to 12.03 s (inside the shot 11.20-12.10 s) | singer in a sequin jacket with fans |
| 4 | `k4-shades` | concert aftermovie, `hero-src/src3.mp4` | 129.70 s to 130.54 s (inside the shot 129.32-131.16 s) | artist in sunglasses with microphone |
| 5 | `k5-dj-pyro` | official video (DJ, stage shows), `hero-src/src2.mp4` | 120.20 s to 120.94 s (inside the shot 119.50-121.73 s) | DJ at night, pyrotechnics behind |
| 6 | `k6-reel-papers` | the label's reel, `hero-ref/hero.mp4` | 13.60 s to 14.32 s (inside the shot 13.43-14.43 s) | artist among flying sheets of paper |
| 7 | `k7-mic` | concert aftermovie, `hero-src/src3.mp4` | 97.75 s to 98.59 s (inside the shot 97.36-99.12 s) | artist close with microphone, hand raised |
| 8 | `k8-stage` | official video (DJ, stage shows), `hero-src/src2.mp4` | 127.30 s to 128.80 s (inside the shot 121.73-130.17 s) | stage with ring-shaped screens, singers and crowd |

## Creators beat: the two dimmed halves behind the ring

| Side | From (s) | Clip | Speed |
|---|---|---|---|
| left, brands | 10.95 | `b2-sneaker-hd` | 1x |
| left, brands | 12.75 | `r-glasses` | 0.55x |
| left, brands | 14.25 | `b4-coffee-hd` | 1x |
| left, brands | 15.75 | `r-bottles` | 0.6x |
| right, community | 10.41 | `r-stagecrowd` | 1x |
| right, community | 12.50 | `c6-face2a-hd` | 1x |
| right, community | 14.00 | `r-phonesup` | 0.75x |
| right, community | 15.50 | `r-crowdwide` | 0.6x |

These are the same clips as in the tables above; the face (`c6-face2a-hd`) is drawn at 0.46 scale over a blurred fill of itself.

## Generated shots: prompts

Fictional people only; no real person's name or likeness was asked for. Style suffix added to every still prompt:

> Candid documentary photograph that looks like a frame from real phone footage: natural available light, shallow depth of field, slight sensor grain, true-to-life colour, realistic skin texture and anatomically correct hands. Wide 16:9 framing with the subject slightly right of centre. Any people are fictional, ordinary and unrecognisable as anyone real. Absolutely no text, no letters, no numbers, no logos, no brand marks, no labels, no watermark, no user interface.

### `b1-can`
- fal request id `01a26aa0-8577-7112-8d93-4dc6ca65e97c`, seed 633415768
- Still prompt: Extreme close-up of a hand holding a plain brushed-aluminium drinks can with no label, beaded with cold condensation droplets, the index finger hooked under the pull tab just before opening it. Dark kitchen counter behind, late-afternoon window light raking across the droplets.
- Motion prompt: Immediately the finger pulls the tab and the can cracks open with a small burst of fine mist and fizz; droplets run down the aluminium. Handheld phone footage, real time, the camera barely moves. No text or logos appear.

### `b2-sneaker`
- fal request id `01a26aa0-855d-7702-8d8d-b38f562d8272`, seed 157724248
- Still prompt: Ground-level shot on wet city pavement at golden hour: a plain white sneaker with no branding, caught in mid-air a few centimetres above a shallow puddle, about to land; the wearer's ankle and jeans hem visible, backlit street blurred behind.
- Motion prompt: Immediately the sneaker lands hard on the pavement, water splashes outward in droplets, the foot rolls forward and pushes off out of frame. Low handheld camera, real time. No text or logos appear.

### `b3-serum`
- fal request id `01a26aa0-856d-75e3-8a78-9e017b81339e`, seed 1759868582
- Still prompt: Macro close-up of the back of a hand resting on a pale linen surface, a glossy amber drop of serum sitting on the skin, and a fingertip of the other hand touching the edge of the drop, about to spread it. Soft daylight from a window, visible natural skin texture.
- Motion prompt: Immediately the fingertip drags the serum drop slowly across the skin, leaving a glossy, light-catching smear. Steady macro shot, real time. No text appears.

### `b4-coffee`
- fal request id `01a26aa0-855a-7a60-8f62-38675beb2136`, seed 790459811
- Still prompt: Close-up of a small steel pitcher tilted above a plain white ceramic cup on a worn wooden table, the first thin stream of dark coffee just reaching the cup, steam rising, soft morning window light from the left, blurred kitchen behind.
- Motion prompt: Immediately the coffee pours in a steady dark stream into the cup, the level rises, crema swirls and steam curls upward. Handheld, real time. No text appears.

### `b5-headphones2a`
- fal request id `01a26ac3-7b14-7990-a7e9-bd04653bd645`, seed 439646527
- Still prompt: Matte black over-ear headphones with no branding lying on a wooden desk beside the edge of a closed laptop and a notebook, warm evening desk-lamp light; a hand reaching in from the right, fingers just closing around the headband. (the still of the first pass, reused)
- Motion prompt: In the first half second the hand snatches the headphones up off the desk in one quick, decisive motion and lifts them out of the top of the frame; the camera tilts up a little to follow. Fast, real time, handheld. No text or logos appear.

### `b6-phone`
- fal request id `01a26aa4-e145-7e00-9466-cae31d0c2b0a`, seed 807734567
- Still prompt: Close-up in a dim room of a hand holding a slim black smartphone seen from a steep side angle, the screen dark and switched off, only faint blue dusk light from a window on the fingers and the phone's edge.
- Motion prompt: Immediately the phone screen lights up, a soft plain white-violet glow with no interface and no text, washing over the fingers and palm; the thumb moves slightly. Handheld, real time.

### `c2-bed`
- fal request id `01a26aa5-e951-79a3-b8c4-14c15f114eca`, seed 998064622
- Still prompt: A young woman in her twenties with dark curly hair lying on her side in bed under a duvet at night, lit by a warm bedside lamp, holding a phone in front of her (we see the back of the phone), smiling at it, on the verge of laughing.
- Motion prompt: Immediately she bursts out laughing at her phone, eyes crinkling, shoulders shaking, and presses her face briefly into the pillow. Static close shot, real time, natural expression.

### `c4-tram`
- fal request id `01a26aa9-bd36-7431-a762-66baf67a475c`, seed 1936314555
- Still prompt: A man in his late twenties with white wireless earphones sitting by the window of a tram in the evening, looking out, city lights blurred outside the glass, cool interior light on his face, a plain dark jacket.
- Motion prompt: Immediately the tram is moving: city lights streak past the window, reflections slide across the glass, he nods gently to the music and glances down. Handheld, real time. No text appears.

### `c6-face2a`
- fal request id `01a26ac3-7a69-75d0-8032-fe5772c25908`, seed 1259250934
- Still prompt: Close-up of the face of a young man in his twenties with short dark hair in a dim bedroom at night, lit brightly and clearly by the cool white glow of a phone screen just below the frame; his face is well exposed and fully visible, eyes on the screen, the corners of his mouth just starting to lift into a smile. A soft warm lamp glows far behind him, out of focus. The face is centred in the frame.
- Motion prompt: Within the first second he breaks into a wide smile and laughs out loud at what he sees on the screen, eyes crinkling, head tipping back slightly; the screen light flickers on his face. Static close-up, real time, natural expression.

Generated but not in the film: `c1-festival`, `c3-dance`, `b5-headphones` (first take), `c6-face` (first take), `c5-cafe`, `c6-face2b`, `b5-headphones2b`. In total 15 stills and 16 video jobs were run, about 8.6 USD.

## Brand marks (logo chips)

Eight single-colour ink marks, each scaled to the same area; nothing traced or redrawn. They ride on the brand nodes of the field (intro, outro, loop seam) and travel as chips along three threads in the creators beat.

| Mark | Source |
|---|---|
| NIBIRU | https://hackstage.ai/assets/logos/nibiru-white.png |
| Beach, Please! | https://beachpleaseapp.b-cdn.net/site/bplogo.svg (linked from https://beach-please.ro/) |
| Coca-Cola | https://www.npmjs.com/package/simple-icons (v16.40.0, icon data CC0) |
| Aperol | https://www.aperol.com/app/uploads/2025/02/New-Logo-scaled.webp (https://www.aperol.com/) |
| Lidl | https://www.npmjs.com/package/simple-icons (v16.40.0, icon data CC0) |
| Red Bull | https://www.npmjs.com/package/simple-icons (v16.40.0, icon data CC0) |
| Kaufland | https://www.npmjs.com/package/simple-icons (v16.40.0, icon data CC0) |
| Samsung | https://www.npmjs.com/package/simple-icons (v16.40.0, icon data CC0) |

The marks are trademarks of their owners. Pepsi, Sephora, Nike, adidas and Spotify are not used.

## Portraits on the right-side nodes

Thirty real people from the owner's list: twelve artists of the label and eighteen creators. Each portrait is cropped to a square on the face and given the footage grade. Ten nodes show three people each in turn, every node mixing artists and creators. No picture of Selly and no `stresu.jpg`.

| # | Person (as captioned at the source) | Kind | Page | Image URL |
|---|---|---|---|---|
| 1 | INNA | artist | https://globalrecords.com/our-artists/ | https://globalrecords.com/wp-content/uploads/2023/08/Via0006-scaled.jpg |
| 2 | BRomania | creator | https://globaltalentunited.com/talents/ | https://globaltalentunited.com/wp-content/uploads/2023/09/Screenshot-2024-09-25-at-15.37.09-min-406x499.png |
| 3 | Irina Rimes | artist | https://globalrecords.com/our-artists/ | https://globalrecords.com/wp-content/uploads/2021/10/irina-rimes-main-image.jpg |
| 4 | Irina Deaconescu | creator | https://globaltalentunited.com/talents/ | https://globaltalentunited.com/wp-content/uploads/2019/10/Irina-Deaconescu-1-406x499.jpg |
| 5 | Antonia | artist | https://globalrecords.com/our-artists/ | https://globalrecords.com/wp-content/uploads/2023/08/3-2.jpg |
| 6 | Micutzu | creator | https://globaltalentunited.com/talents/ | https://globaltalentunited.com/wp-content/uploads/2019/05/Micutzu-1-406x499.jpg |
| 7 | The Motans | artist | https://globalrecords.com/our-artists/ | https://globalrecords.com/wp-content/uploads/2023/08/3-1.jpg |
| 8 | Smaranda Stirbu | creator | https://globaltalentunited.com/talents/ | https://globaltalentunited.com/wp-content/uploads/2020/09/smaranda-406x499.jpg |
| 9 | Minelli | artist | https://globalrecords.com/our-artists/ | https://globalrecords.com/wp-content/uploads/2023/08/minelli-1.jpg |
| 10 | George Tanase | creator | https://globaltalentunited.com/talents/ | https://globaltalentunited.com/wp-content/uploads/2021/03/WhatsApp-Image-2023-01-31-at-17.55.45-1-406x499.jpeg |
| 11 | Sickotoy | artist | https://globalrecords.com/our-artists/ | https://globalrecords.com/wp-content/uploads/2021/10/sickotoy-main-image.jpg |
| 12 | Alina Ceusan | creator | https://globaltalentunited.com/talents/ | https://globaltalentunited.com/wp-content/uploads/2019/09/Alina-Ceusan-1-406x499.jpg |
| 13 | Erika Isac | artist | https://globalrecords.com/our-artists/ | https://globalrecords.com/wp-content/uploads/2023/08/Erika-1.jpg |
| 14 | Alexandru Ion | creator | https://globaltalentunited.com/talents/ | https://globaltalentunited.com/wp-content/uploads/2023/06/Alexandru-Ion-foto-Adi-Bulboaca-small-406x499.jpeg |
| 15 | EMAA | artist | https://globalrecords.com/our-artists/ | https://globalrecords.com/wp-content/uploads/2021/10/emaa-main-image.jpg |
| 16 | Iuliana Beregoi | creator | https://globaltalentunited.com/talents/ | https://globaltalentunited.com/wp-content/uploads/2020/03/89030160_199086434694364_8234589326009171968_n-406x499.jpg |
| 17 | Andrei Banuta | artist | https://globalrecords.com/our-artists/ | https://globalrecords.com/wp-content/uploads/2024/04/resize-andrei-banuta.jpg |
| 18 | Adrian Pov | creator | https://globaltalentunited.com/talents/ | https://globaltalentunited.com/wp-content/uploads/2019/09/Adrian-Pov-1-406x499.jpg |
| 19 | Ami | artist | https://globalrecords.com/our-artists/ | https://globalrecords.com/wp-content/uploads/2020/06/Ami-1.jpg |
| 20 | Ionut Rusu | creator | https://globaltalentunited.com/talents/ | https://globaltalentunited.com/wp-content/uploads/2019/05/Ionut-4-406x499.jpg |
| 21 | Randi | artist | https://globalrecords.com/our-artists/ | https://globalrecords.com/wp-content/uploads/2022/07/main-image1-1.jpg |
| 22 | Costi Max | creator | https://globaltalentunited.com/talents/ | https://globaltalentunited.com/wp-content/uploads/2020/02/Costi-Max-Poza-Varianta-4-406x499.jpeg |
| 23 | Yuka | artist | https://globalrecords.com/our-artists/ | https://globalrecords.com/wp-content/uploads/2023/07/SEB_5890a-copy.png |
| 24 | Alex Bogdan | creator | https://globaltalentunited.com/talents/ | https://globaltalentunited.com/wp-content/uploads/2024/01/WhatsApp-Image-2024-01-12-at-16.50.47-406x499.jpeg |
| 25 | xSlayder | creator | https://www.youtube.com/watch?v=lizxNzsMU3U (thumbnail of a video on his own official YouTube channel) | https://i.ytimg.com/vi/lizxNzsMU3U/maxresdefault.jpg |
| 26 | Beto | creator | https://www.youtube.com/@AlbertNbn (avatar of his own official YouTube channel) | https://yt3.googleusercontent.com/TuAbwabSE6M769i7m-wWuXd1U5CUseNdg_t5xyQ2kV0BL4WLSWAVkxP4_esWQLR_q_euIbqSGg=s0 |
| 27 | Pain (Luca Bogdan) | creator | https://www.youtube.com/@LucaHic (avatar of his own YouTube channel (the former 'PAIN' channel, now named 'Luca Hic')) | https://yt3.googleusercontent.com/2Byv3QrRKKjhRVIVGepGiZZTa1llJ20ses7uZ0xcl2o3iDO8wdO_Cu756j4t5JZggtUD-oe5Mqo=s0 |
| 28 | Dia (Diana Condurache) | creator | https://www.youtube.com/@DianaC (avatar of her own official YouTube channel) | https://yt3.googleusercontent.com/z2YcioeY4ral-xHzI4yR9VDIeL31pCC6LcB1mSuMsDawuvwSCjbty_TPjcWa7dniV6Iovmgw=s0 |
| 29 | Gami (Andrei Gavril) | creator | https://www.youtube.com/@gami (avatar of his own official YouTube channel) | https://yt3.googleusercontent.com/i2gjF3AwnsplQYHaZGKsQgbaVo1iVtKL7e6AFMPzVTqQkW60eIdmW9a0ktdk_2y4Rb96LSOY=s0 |
| 30 | Mădălin Șerban | creator | https://www.youtube.com/@MadalinSerbann (avatar of his own official YouTube channel) | https://yt3.googleusercontent.com/-wjUUkX1kUJfc-jBKlgDT8aDNb1JURIs8HhVkmkElf1z89hIr7WlhYpF5xXbvlVfdd15prD_vg=s0 |

For the first twenty-four, name and image were read from the same card of the roster page. The last six come from `hero/ext/selly-faces/manifest.json`, prepared outside this task and confirmed by the owner; identity there rests on the official channel that carries each picture.

Running order per node: 1: INNA, BRomania, Irina Rimes; 2: Irina Deaconescu, Antonia, Micutzu; 3: xSlayder, The Motans, Smaranda Stirbu; 4: George Tanase, Minelli, Beto; 5: Sickotoy, Alina Ceusan, Erika Isac; 6: Alexandru Ion, Pain (Luca Bogdan), EMAA; 7: Iuliana Beregoi, Andrei Banuta, Adrian Pov; 8: Dia (Diana Condurache), Ami, Ionut Rusu; 9: Costi Max, Randi, Gami (Andrei Gavril); 10: Alex Bogdan, Mădălin Șerban, Yuka.

## Type

| Use | Family | File | Origin |
|---|---|---|---|
| Copy lines, "Creator Intelligence", the four attributes, "Lyren" | Mona Sans Variable (weights 600 to 640, width 108 to 118%) | `hero/page/mona-sans-latin-standard-normal.woff2` | npm package `@fontsource-variable/mona-sans`, copied from the product's `node_modules` (SIL Open Font License) |
| "HACKSTAGE" in the end lockup | Montserrat, weight 900, upper case, letter-spacing -0.045em | `hero/ext/hackstage/Montserrat-display.woff2` | `https://hackstage.ai/fonts/Montserrat-display.woff2`, the face hackstage.ai sets its own name in (the site has no wordmark image) |

Use permitted by the event's organisers, as told to the team captain on 12 Dec. The Montserrat file is kept only in the scratch folder; it is in no repository.

## Soundtrack A

- `audio/soundtrack-A.wav` with its stems `audio/music-A.wav` and `audio/sfx-A.wav` (48 kHz, stereo, 24-bit, 1,200,000 samples, 25.000 s; the two stems add up to the soundtrack).
- How it was made: synthesised. Every sound is computed in `hero/audio/src/build_a.py` with numpy and scipy; no samples, no recordings, no generated audio, no voice. It was built to the picture's cue sheet (`hero/audio/cues.json`, 160 cues), by a separate task; its notes and measurements are in `hero/audio/out/README.md` and `report-A.json`.
- Character (from those notes): D major with the tonic held back until "Lyren" lands; a pad, a soft bass and FM plucks; a click, a tuned knock and a soft thump on each of the 23 shot cuts; whooshes on the transitions; small bells for the gold fan-outs; four notes (A4, B4, C#5, D5) for the four attributes; the last 100 ms is digital silence so the loop joins cleanly.
- Mastered to -14.0 LUFS integrated (ffmpeg `ebur128`), true peak -1.3 dBTP, sample peak -1.33 dBFS. In the final files it is not processed: encoded to AAC, or copied as PCM, at 48 kHz.

