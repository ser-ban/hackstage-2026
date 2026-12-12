// The pause rule of the third voice study (docs/15-content-addon.md section 24): where the
// silences of a take are, and the pause the code writes at each sentence end. No provider is
// called: the takes are made here, from tones, with every silence where the test puts it, and
// one saved voice file (the take the lead approved) is read and rewritten in memory.
import { mkdtempSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContentPlanSchema, type ContentPlan, type ContentPreview } from "../../shared/contracts";
import { FAKE_ENV, fakeAdapter, type FakeStep } from "../ai/testing";
import { buildApp } from "../app";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { CHECK_LINES, checkPauses } from "./pause-check";
import type { ImageAdapter, TalkAdapter } from "./preview-adapters";
import { sentencesForVoice, sentencesOf, withoutBreakingCommas } from "./spoken-line";
import {
  agreedEnds,
  CLAUSE_WORDS,
  decodeTake,
  encodeTake,
  PAUSE_RATE,
  PAUSE_RULE,
  readPauses,
  rewritePauses,
  silencesIn,
  takePausesFromEnv,
  turnsToViewer,
  wordTimes,
  writtenTokens,
  type CharTimes,
  type WordTime,
} from "./take-pauses";
import { ffmpegAvailable } from "./transcode";
import { charTimesOf, createElevenLabsVoiceAdapter, loadPronunciation, talkSpokenText, VoiceRefusedError, type VoiceAdapter } from "./voice";

const RATE = PAUSE_RATE;
const QUESTION = "Știți ce ne ține treji la Hackstage după o noapte întreagă de cod?\n\nZmeu Energy, fără zahăr!\n\nSpuneți-mi ce vă ține pe voi în priză până dimineață!";
const APPROVED = "Mai trec o dată prin set înainte de repetiție.\n\nZmeu Energy, fără zahăr!\n\nÎmi iau doza asta când repet piesele.";

/**
 * A take made of tones: every word sounds for as long as its syllables take at `pace`, and a
 * silence of the given length follows the words named in `pauses` (by their place in the text).
 * Returns the samples, the time of every word, and the same times spread over its characters.
 */
export function madeTake(text: string, pauses: Record<number, number>, pace = 6.8, lead = 0.05): { pcm: Int16Array; times: WordTime[]; chars: CharTimes } {
  const tokens = writtenTokens(text);
  const samples: number[] = new Array<number>(Math.round(lead * RATE)).fill(0);
  const times: WordTime[] = [];
  let phase = 0;
  let through = 0;
  tokens.forEach((token, i) => {
    const length = Math.round(((token.through - through) / pace) * RATE);
    through = token.through;
    const start = samples.length / RATE;
    for (let n = 0; n < length; n += 1) {
      phase += (2 * Math.PI * 150) / RATE;
      samples.push(Math.round(9000 * (Math.sin(phase) + 0.4 * Math.sin(2 * phase))));
    }
    times.push({ start, end: samples.length / RATE });
    for (let n = 0; n < Math.round((pauses[i] ?? 0) * RATE); n += 1) samples.push(0);
  });
  for (let n = 0; n < Math.round(0.3 * RATE); n += 1) samples.push(0);
  // The characters as the provider would time them: each word's letters over its own span, the white space after it in the gap.
  const chars: CharTimes = { characters: [], starts: [], ends: [] };
  const words = text.split(/(\s+)/);
  let word = 0;
  for (const part of words) {
    if (part === "") continue;
    if (/^\s+$/.test(part)) {
      const from = times[word - 1].end;
      const to = times[word]?.start ?? from;
      [...part].forEach((char) => (chars.characters.push(char), chars.starts.push(from), chars.ends.push(to)));
      continue;
    }
    const span = times[word];
    const letters = [...part];
    letters.forEach((char, k) => (chars.characters.push(char), chars.starts.push(span.start + ((span.end - span.start) * k) / letters.length), chars.ends.push(span.start + ((span.end - span.start) * (k + 1)) / letters.length)));
    word += 1;
  }
  return { pcm: Int16Array.from(samples), times, chars };
}

const at = (text: string, word: string) => writtenTokens(text).findIndex((token) => token.text === word);

describe("the words of a line and where a voice may pause", () => {
  it("each word carries its closing mark, the syllables so far, and whether a clause word follows", () => {
    const tokens = writtenTokens("Sunt la sală, după birou, și mai trag un set.\n\nCe ziceți?");
    expect(tokens.map((token) => token.text)).toEqual(["Sunt", "la", "sală,", "după", "birou,", "și", "mai", "trag", "un", "set.", "Ce", "ziceți?"]);
    expect(tokens.filter((token) => token.mark === ",").map((token) => token.text)).toEqual(["sală,", "birou,"]);
    expect(tokens.filter((token) => token.sentenceEnd).map((token) => token.text)).toEqual(["set.", "ziceți?"]);
    expect(tokens.filter((token) => token.clauseNext).map((token) => token.text)).toEqual(["birou,"]);
    expect(tokens[tokens.length - 1].through).toBeGreaterThan(tokens[0].through);
    expect([...CLAUSE_WORDS]).toEqual(expect.arrayContaining(["și", "dar", "iar", "însă", "sau", "că", "care", "când", "dacă", "pentru", "ca"]));
  });

  it("a last sentence turns to the viewer when it is a question or opens with a call to act", () => {
    expect(turnsToViewer(["Spuneți-mi", "dacă", "intră", "în", "set."])).toBe(true);
    expect(turnsToViewer(["Voi", "ce", "piesă", "ați", "păstra?"])).toBe(true);
    expect(turnsToViewer(["Încearcă", "și", "tu!"])).toBe(true);
    expect(turnsToViewer(["Încercați", "pașii", "acasă!"])).toBe(true);
    expect(turnsToViewer(["Pe", "mine", "mă", "ține", "în", "priză!"])).toBe(false);
    expect(turnsToViewer(["Toți", "au", "plecat", "deja."])).toBe(false);
    expect(turnsToViewer([])).toBe(false);
  });
});

describe("silences, found in the samples", () => {
  it("a stretch of at least the given length in which every sample is under the level, with its start and end", () => {
    const pcm = new Int16Array(RATE * 2);
    for (let i = 0; i < pcm.length; i += 1) pcm[i] = Math.round(8000 * Math.sin((2 * Math.PI * 150 * i) / RATE));
    pcm.fill(0, RATE * 0.5, RATE * 0.75); // 0.25 s
    pcm.fill(100, RATE * 1.0, RATE * 1.1); // 0.10 s at about -50 dB: under 0.12 s, so not a silence of the rule
    expect(silencesIn(pcm, RATE, PAUSE_RULE.noiseDb, PAUSE_RULE.minSilence).map((silence) => [Number(silence.start.toFixed(2)), Number(silence.end.toFixed(2))])).toEqual([[0.5, 0.75]]);
    expect(silencesIn(pcm, RATE, PAUSE_RULE.cutNoiseDb, PAUSE_RULE.cutMinSilence)).toHaveLength(2);
    expect(silencesIn(new Int16Array(RATE), RATE, -35, 0.12)).toEqual([{ start: 0, end: 1 }]);
  });
});

describe("a take read against the pause rule", () => {
  const ends = { [at(QUESTION, "cod?")]: 0.15, [at(QUESTION, "zahăr!")]: 0.34 };

  it("pauses at the sentence ends and a short breath at the comma pass; each end gets its length: 0.55 s after a question, 0.50 s before a call to act", () => {
    const take = madeTake(QUESTION, { ...ends, [at(QUESTION, "Energy,")]: 0.18 });
    const read = readPauses(take.pcm, RATE, QUESTION)!;
    expect(read).toMatchObject({ passes: true, reasons: [], stops: [], breaths: [{ after: "Energy,", seconds: 0.18 }] });
    expect(read.rate).toBeCloseTo(6.8, 1);
    expect(read.ends.map((end) => [end.after, end.was, end.target])).toEqual([
      ["cod?", 0.15, 0.55],
      ["zahăr!", 0.34, 0.5],
    ]);
    // Without a turn to the viewer the last pause is the plain one; the numbers are the study's.
    const plain = QUESTION.replace("Spuneți-mi ce vă ține pe voi", "Pe mine mă ține");
    expect(readPauses(madeTake(plain, { [at(plain, "cod?")]: 0.3, [at(plain, "zahăr!")]: 0.3 }).pcm, RATE, plain)!.ends.map((end) => end.target)).toEqual([0.55, 0.35]);
    expect([PAUSE_RULE.sentence, PAUSE_RULE.question, PAUSE_RULE.turn, PAUSE_RULE.breathMax, PAUSE_RULE.rateMin, PAUSE_RULE.rateMax]).toEqual([0.35, 0.55, 0.5, 0.3, 6.2, 7.6]);
  });

  it("R1: a stop inside a phrase fails the take and names the word; before a clause word it is a breath", () => {
    const stopped = readPauses(madeTake(QUESTION, { ...ends, [at(QUESTION, "Hackstage")]: 0.2 }).pcm, RATE, QUESTION)!;
    expect(stopped.passes).toBe(false);
    expect(stopped.stops).toEqual([{ after: "Hackstage", seconds: 0.2 }]);
    expect(stopped.reasons).toEqual(['stop inside a phrase after "Hackstage" (0.20 s)']);
    const flowing = "Sunt la Hackstage în București și codăm de aseară fără oprire.\n\nNoroc cu Zmeu Energy fără zahăr, care mă ține treaz până dimineață!";
    const breath = readPauses(madeTake(flowing, { [at(flowing, "București")]: 0.17, [at(flowing, "oprire.")]: 0.3 }).pcm, RATE, flowing)!;
    expect(breath).toMatchObject({ passes: true, stops: [], breaths: [{ after: "București", seconds: 0.17 }] });
  });

  it("R2: a breath over 0.30 s fails; R4: the pace is counted while speaking, so long pauses do not make a take slow; R5: three short stretches in a row fail", () => {
    const long = readPauses(madeTake(QUESTION, { ...ends, [at(QUESTION, "Energy,")]: 0.4 }).pcm, RATE, QUESTION)!;
    expect(long.reasons).toEqual(['0.40 s at the comma after "Energy,"']);
    // Pauses of 0.7 s at both ends: the old rate check called this slow; the speaking rate is unchanged.
    const paused = readPauses(madeTake(QUESTION, { [at(QUESTION, "cod?")]: 0.7, [at(QUESTION, "zahăr!")]: 0.65 }).pcm, RATE, QUESTION)!;
    expect(paused.passes).toBe(true);
    expect(paused.rate).toBeCloseTo(6.8, 1);
    const slow = readPauses(madeTake(QUESTION, ends, 5.6).pcm, RATE, QUESTION)!.reasons;
    expect(slow).toHaveLength(1);
    expect(slow[0]).toMatch(/^5\.[56]\d syllables a second while speaking$/);
    expect(readPauses(madeTake(QUESTION, ends, 8.1).pcm, RATE, QUESTION)!.reasons[0]).toMatch(/^8\.\d\d syllables a second while speaking$/);
    const choppy = "Sunt la sală.\n\nZmeu Energy.\n\nFără zahăr.\n\nAsta mă ține treaz până dimineață!";
    const short = readPauses(madeTake(choppy, { [at(choppy, "sală.")]: 0.3, [at(choppy, "Energy.")]: 0.3, [at(choppy, "zahăr.")]: 0.3 }).pcm, RATE, choppy)!;
    expect(short.reasons).toContain("3 short stretches in a row");
  });

  it("a sentence end with no silence cannot be given one: the take fails and the end is not placed", () => {
    const read = readPauses(madeTake(QUESTION, { [at(QUESTION, "cod?")]: 0.3 }).pcm, RATE, QUESTION)!;
    expect(read.passes).toBe(false);
    expect(read.reasons).toEqual(['no silence to set at the end of the sentence after "zahăr!"']);
    expect(read.ends.map((end) => end.silence !== null)).toEqual([true, false]);
    expect(agreedEnds(read, null)).toBeNull();
  });

  it("the provider's word times and the audio alone place the same silences; when they do not, nothing is rewritten", () => {
    const take = madeTake(QUESTION, { ...ends, [at(QUESTION, "Energy,")]: 0.18 });
    const times = wordTimes(QUESTION, take.chars)!;
    expect(times).toHaveLength(writtenTokens(QUESTION).length);
    expect(times[0].start).toBeCloseTo(take.times[0].start, 3);
    expect(times[times.length - 1].end).toBeCloseTo(take.times[take.times.length - 1].end, 3);
    const byAudio = readPauses(take.pcm, RATE, QUESTION)!;
    const byTimes = readPauses(take.pcm, RATE, QUESTION, times)!;
    expect(byTimes).toEqual(byAudio);
    expect(agreedEnds(byAudio, byTimes)).toEqual(byTimes.ends);
    expect(agreedEnds(byAudio, null)).toEqual(byAudio.ends);
    // Times that are off by a sentence (a provider that timed another text): the two readings disagree.
    const shifted = times.map((time, i) => times[Math.min(times.length - 1, i + 6)] ?? time);
    const wrong = readPauses(take.pcm, RATE, QUESTION, shifted)!;
    expect(agreedEnds(byAudio, wrong)).toBeNull();
    // Character times that do not spell the text, or are not in order, are not used at all.
    expect(wordTimes(QUESTION.replace("Hackstage", "Hexstage"), take.chars)).toBeNull();
    expect(wordTimes(QUESTION, { ...take.chars, starts: take.chars.starts.slice(1) })).toBeNull();
    expect(wordTimes(QUESTION, { characters: [], starts: [], ends: [] })).toBeNull();
  });
});

describe("writing the pauses in", () => {
  it("each sentence-end silence becomes digital silence of its set length; the speech around it is the same samples; the join does not click", () => {
    const take = madeTake(QUESTION, { [at(QUESTION, "cod?")]: 0.15, [at(QUESTION, "Energy,")]: 0.18, [at(QUESTION, "zahăr!")]: 0.34 });
    const read = readPauses(take.pcm, RATE, QUESTION)!;
    const edits = agreedEnds(read, null)!.map((end) => ({ ...end.silence!, target: end.target }));
    const out = rewritePauses(take.pcm, RATE, edits);
    // Lengths before and after: every edit swaps its own silence for the target.
    const removed = edits.reduce((sum, edit) => sum + (Math.floor(edit.end * RATE) - Math.floor(edit.start * RATE)), 0);
    const added = edits.reduce((sum, edit) => sum + Math.round(edit.target * RATE), 0);
    expect(out.length).toBe(take.pcm.length - removed + added);
    expect((out.length - take.pcm.length) / RATE).toBeCloseTo(0.55 - 0.15 + (0.5 - 0.34), 2);
    // Read again: the pauses are the targets, the comma's breath is as spoken, and nothing else moved.
    const again = readPauses(out, RATE, QUESTION)!;
    expect(again.ends.map((end) => end.was)).toEqual([0.55, 0.5]);
    expect(again.breaths).toEqual(read.breaths);
    expect(again.rate).toBeCloseTo(read.rate, 1);
    // The opening is untouched up to the fade; what follows the first pause is the original, later.
    const cut = Math.floor(edits[0].start * RATE);
    const fade = Math.round(PAUSE_RULE.fade * RATE);
    expect(Array.from(out.subarray(0, cut - fade))).toEqual(Array.from(take.pcm.subarray(0, cut - fade)));
    const resume = cut + Math.round(edits[0].target * RATE);
    const resumed = Math.floor(edits[0].end * RATE);
    expect(Array.from(out.subarray(resume, resume + 2000))).toEqual(Array.from(take.pcm.subarray(resumed, resumed + 2000)));
    // No click: the written stretch is all zeros, the sample before it has faded to nothing, and the step back into speech is the take's own.
    expect(out.subarray(cut, resume).every((sample) => sample === 0)).toBe(true);
    expect(Math.abs(out[cut - 1])).toBeLessThanOrEqual(1);
    expect(Math.abs(out[resume] - out[resume - 1])).toBe(Math.abs(take.pcm[resumed]));
    expect(Math.abs(take.pcm[resumed] - take.pcm[resumed - 1])).toBeGreaterThanOrEqual(Math.abs(out[resume] - out[resume - 1]) - 32768 * 10 ** (PAUSE_RULE.cutNoiseDb / 20));
  });

  it("with no edits the samples come back as they were", () => {
    const take = madeTake(APPROVED, {});
    expect(Array.from(rewritePauses(take.pcm, RATE, []))).toEqual(Array.from(take.pcm));
  });

  it.skipIf(!ffmpegAvailable())("the take the lead approved: read as the study read it, rewritten to 0.35 s at both sentence ends, as long as it should be, with clean joins, and still so after it is an mp3 again", () => {
    const mp3 = readFileSync(path.join(DEFAULT_DATA_DIR, "media", "consented-serban.mp3"));
    const pcm = decodeTake(mp3)!;
    const read = readPauses(pcm, RATE, APPROVED)!;
    // The study's numbers for this file: 0.26 s and 0.21 s at the sentence ends, 0.18 s at the comma.
    expect(read.passes).toBe(true);
    expect(read.ends.map((end) => [end.after, end.target])).toEqual([
      ["repetiție.", 0.35],
      ["zahăr!", 0.35],
    ]);
    expect(read.ends[0].was).toBeGreaterThanOrEqual(0.24);
    expect(read.ends[0].was).toBeLessThanOrEqual(0.28);
    expect(read.ends[1].was).toBeGreaterThanOrEqual(0.19);
    expect(read.ends[1].was).toBeLessThanOrEqual(0.23);
    expect(read.breaths).toHaveLength(1);
    expect(read.breaths[0].after).toBe("Energy,");
    expect(read.breaths[0].seconds).toBeGreaterThanOrEqual(0.16);
    expect(read.breaths[0].seconds).toBeLessThanOrEqual(0.2);
    expect(read.rate).toBeGreaterThan(6.2);
    expect(read.rate).toBeLessThan(7.6);

    const edits = agreedEnds(read, null)!.map((end) => ({ ...end.silence!, target: end.target }));
    const out = rewritePauses(pcm, RATE, edits);
    const own = edits.reduce((sum, edit) => sum + (edit.end - edit.start), 0);
    expect(out.length / RATE).toBeCloseTo(pcm.length / RATE - own + 0.7, 2);
    expect(out.length).toBeGreaterThan(pcm.length);
    // Read again: both pauses are 0.35 s plus the quiet edge of the voice on either side (a few hundredths), the comma as it was.
    const again = readPauses(out, RATE, APPROVED)!;
    expect(again.passes).toBe(true);
    for (const end of again.ends) {
      expect(end.was).toBeGreaterThanOrEqual(0.35);
      expect(end.was).toBeLessThanOrEqual(0.42);
    }
    expect(again.breaths[0].seconds).toBeCloseTo(read.breaths[0].seconds, 2);
    // The joins: digital silence, a faded sample before it, and a step back into the voice no larger than the cut level (-40 dB, 1% of full scale).
    const level = 32768 * 10 ** (PAUSE_RULE.cutNoiseDb / 20);
    let shift = 0;
    for (const edit of [...edits].sort((a, b) => a.start - b.start)) {
      const cut = Math.floor(edit.start * RATE) + shift;
      const resume = cut + Math.round(edit.target * RATE);
      expect(out.subarray(cut, resume).every((sample) => sample === 0)).toBe(true);
      expect(Math.abs(out[cut - 1])).toBeLessThanOrEqual(1);
      expect(Math.abs(out[resume])).toBeLessThanOrEqual(level * 4);
      shift += Math.round(edit.target * RATE) - (Math.floor(edit.end * RATE) - Math.floor(edit.start * RATE));
    }
    // As an mp3 again, the way it is sent on: the same length within an encoder's padding, the same pauses.
    const encoded = encodeTake(out)!;
    const back = decodeTake(encoded)!;
    expect(Math.abs(back.length - out.length) / RATE).toBeLessThan(0.08);
    const sent = readPauses(back, RATE, APPROVED)!;
    expect(sent.passes).toBe(true);
    for (const end of sent.ends) {
      expect(end.was).toBeGreaterThanOrEqual(0.33);
      expect(end.was).toBeLessThanOrEqual(0.42);
    }
    expect(decodeTake(Buffer.from("not-a-take"))).toBeNull();
  });
});

describe("the comma repair under the pause rule", () => {
  const LONG = "Sunt de aseară la Hackstage în București, cu toată echipa lângă mine.";
  const SHORT = "Sunt la Hackstage, în București.";

  it("a short opening still loses its comma; a long one keeps one between two full halves, since a breath there is now allowed", () => {
    expect(withoutBreakingCommas(SHORT, true, "", true)).toBe("Sunt la Hackstage în București.");
    expect(withoutBreakingCommas(LONG, true, "", true)).toBe(LONG);
    // A fragment at either side still goes, and so does a second comma.
    expect(withoutBreakingCommas("Recunosc, am emoții de fiecare dată când urc pe scenă cu trupa.", true, "", true)).toBe("Recunosc am emoții de fiecare dată când urc pe scenă cu trupa.");
    expect(sentencesForVoice([LONG, "Zmeu Energy, fără zahăr!"], "ro", "Zmeu Energy", true)).toEqual([LONG, "Zmeu Energy, fără zahăr!"]);
  });

  it("with the rule off, the text sent is what it was: every comma of the opening goes", () => {
    expect(withoutBreakingCommas(LONG, true)).toBe("Sunt de aseară la Hackstage în București cu toată echipa lângă mine.");
    expect(sentencesForVoice(sentencesOf([LONG]), "ro")).toEqual(["Sunt de aseară la Hackstage în București cu toată echipa lângă mine."]);
    const table = loadPronunciation(DEFAULT_DATA_DIR);
    expect(talkSpokenText([LONG], table, { lang: "ro" })).toBe("Sunt de aseară la Hackstage în București cu toată echipa lângă mine.");
    expect(talkSpokenText([LONG], table, { lang: "ro", breaths: false })).toBe(talkSpokenText([LONG], table, { lang: "ro" }));
    expect(talkSpokenText([LONG], table, { lang: "ro", breaths: true })).toBe(LONG);
  });
});

describe("the switch, and a take with its character times", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("off unless ELEVENLABS_TALK_PAUSES says on or audio", () => {
    expect(takePausesFromEnv({})).toBeNull();
    expect(takePausesFromEnv({ ELEVENLABS_TALK_PAUSES: "off" })).toBeNull();
    if (!ffmpegAvailable()) return;
    expect(takePausesFromEnv({ ELEVENLABS_TALK_PAUSES: "on" })).toEqual({ timed: true });
    expect(takePausesFromEnv({ ELEVENLABS_TALK_PAUSES: "audio" })).toEqual({ timed: false });
  });

  it("the timed request goes to the endpoint with timestamps and reads the documented shape; anything else gives the audio with no times", async () => {
    const audio = Buffer.alloc(800, 7);
    const sent: Array<{ url: string; accept: string | null; body: Record<string, unknown> }> = [];
    let answer: () => Response = () =>
      new Response(JSON.stringify({ audio_base64: audio.toString("base64"), alignment: { characters: ["A", "b", " ", "c"], character_start_times_seconds: [0, 0.1, 0.2, 0.3], character_end_times_seconds: [0.1, 0.2, 0.3, 0.4] } }), { status: 200 });
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => (sent.push({ url, accept: new Headers(init.headers).get("accept"), body: JSON.parse(init.body as string) as Record<string, unknown> }), answer()));
    const voice = createElevenLabsVoiceAdapter({ apiKey: "k", voiceId: "v", model: "m", kind: "cloned", retryWaitMs: { busy: 1, other: 1 } });
    const input = { text: "Ab c", lang: "ro" as const, signal: new AbortController().signal, seed: 47 };
    const timed = await voice.synthesizeTimed!(input);
    expect(sent[0].url).toBe("https://api.elevenlabs.io/v1/text-to-speech/v/with-timestamps?output_format=mp3_44100_128");
    expect(sent[0].accept).toBe("application/json");
    expect(sent[0].body).toMatchObject({ text: "Ab c", model_id: "m", language_code: "ro", seed: 47 });
    expect(timed.audio.equals(audio)).toBe(true);
    expect(timed.characters).toEqual({ characters: ["A", "b", " ", "c"], starts: [0, 0.1, 0.2, 0.3], ends: [0.1, 0.2, 0.3, 0.4] });
    expect(wordTimes("Ab c", timed.characters!)).toEqual([
      { start: 0, end: 0.2 },
      { start: 0.3, end: 0.4 },
    ]);
    // Times in another form: the audio is still the take.
    answer = () => new Response(JSON.stringify({ audio_base64: audio.toString("base64"), alignment: { chars: "Ab c" } }), { status: 200 });
    expect(await voice.synthesizeTimed!(input)).toEqual({ audio, characters: null });
    expect(charTimesOf({ characters: ["A"], character_start_times_seconds: [0], character_end_times_seconds: [] })).toBeNull();
    expect(charTimesOf(null)).toBeNull();
    // No audio is an error; a refusal of the account is a refusal here too.
    answer = () => new Response(JSON.stringify({ alignment: null }), { status: 200 });
    await expect(voice.synthesizeTimed!(input)).rejects.toThrow("no audio");
    answer = () => new Response('{"detail":{"code":"quota_exceeded","status":"quota_exceeded"}}', { status: 401 });
    await expect(voice.synthesizeTimed!(input)).rejects.toBeInstanceOf(VoiceRefusedError);
    // The plain request is what it was.
    answer = () => new Response(audio, { status: 200 });
    expect((await voice.synthesize(input)).equals(audio)).toBe(true);
    expect(sent[sent.length - 1].url).toBe("https://api.elevenlabs.io/v1/text-to-speech/v?output_format=mp3_44100_128");
    expect(sent[sent.length - 1].accept).toBe("audio/mpeg");
  });
});

describe.skipIf(!ffmpegAvailable())("a live talking preview under the pause rule", () => {
  const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
  const TALK: FakeStep = { kind: "ok", data: { setting: "Black flight cases stand behind them, in front of a dark curtain with warm stage light." } };
  type Shape = "good" | "stop" | "slow";

  /** A take of this text as an mp3: 0.2 s at every sentence end, and for "stop" a silence after a word in the middle of the opening phrase. */
  function take(text: string, shape: Shape) {
    const tokens = writtenTokens(text);
    const pauses: Record<number, number> = {};
    tokens.forEach((token, i) => {
      if (token.sentenceEnd && i < tokens.length - 1) pauses[i] = 0.2;
    });
    if (shape === "stop") pauses[tokens.findIndex((token, i) => i > 0 && token.mark === null && !token.clauseNext)] = 0.25;
    const made = madeTake(text, pauses, shape === "slow" ? 5.2 : 6.8);
    return { mp3: encodeTake(made.pcm)!, chars: made.chars, ends: tokens.filter((token, i) => token.sentenceEnd && i < tokens.length - 1).length };
  }

  async function run(shapes: (seed: number) => Shape, pauses: { timed: boolean }, timed: "none" | "right" | "shifted" | "broken" | "refused" = "none", env: Record<string, string> = {}) {
    const calls = { plain: [] as Array<number | undefined>, timed: [] as Array<number | undefined>, running: 0, most: 0, texts: [] as string[], talk: [] as Buffer[], stills: 0, made: new Map<number, Buffer>() };
    const during = async <T>(work: () => T): Promise<T> => {
      calls.running += 1;
      calls.most = Math.max(calls.most, calls.running);
      await new Promise((resolve) => setTimeout(resolve, 5));
      calls.running -= 1;
      return work();
    };
    const voice: VoiceAdapter = {
      kind: "cloned",
      synthesize: ({ text, seed }) =>
        during(() => {
          calls.plain.push(seed);
          calls.texts.push(text);
          const made = take(text, shapes(seed ?? 0)).mp3;
          calls.made.set(seed ?? 0, made);
          return made;
        }),
      ...(timed === "none"
        ? {}
        : {
            synthesizeTimed: ({ text, seed }: { text: string; seed?: number }) =>
              during(() => {
                calls.timed.push(seed);
                calls.texts.push(text);
                if (timed === "broken") throw new Error("The voice provider answered 404.");
                if (timed === "refused") throw new VoiceRefusedError("quota", "The voice provider refused the request (401, quota).");
                const made = take(text, shapes(seed ?? 0));
                calls.made.set(seed ?? 0, made.mp3);
                // "shifted": times that belong to a text one sentence further on.
                const characters = timed === "shifted" ? { ...made.chars, starts: made.chars.starts.map((time) => time + 2.5), ends: made.chars.ends.map((time) => time + 2.5) } : made.chars;
                return { audio: made.mp3, characters };
              }),
          }),
    };
    const image: ImageAdapter = { generate: async () => ((calls.stills += 1), JPEG) };
    const job = { requestId: "r", statusUrl: "https://example.invalid/s", responseUrl: "https://example.invalid/r" };
    const talk: TalkAdapter = { audio: "inline", submit: async ({ audio }) => (calls.talk.push(audio), job), status: async () => "completed", download: async () => Buffer.from("clip") };
    const app = await buildApp({
      webDist: "/nonexistent",
      committedCache: false,
      adapters: [fakeAdapter([TALK])],
      env: { ...FAKE_ENV, AI_MODE: "cache_only", ...env },
      // `takes` is set, as in production: the pause rule takes its place.
      preview: { image, video: null, voice, talk, sound: null, takes: () => null, takePauses: pauses, publicBaseUrl: "https://app.example", pollMs: 5, capMs: 4_000, runtimeDir: mkdtempSync(path.join(os.tmpdir(), "pauses-test-")) },
    });
    try {
      const url = "/api/offers/off_demo_tavo/content-plan";
      const post = (to: string, payload?: unknown) => app.inject({ method: "POST", url: to, payload: payload as object | undefined });
      const plan = async (): Promise<ContentPlan> => ContentPlanSchema.parse((await app.inject({ method: "GET", url: `${url}?viewer=manager` })).json());
      await post(`${url}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
      const concept = (await plan()).concepts.find((item) => !item.previewable)!;
      await post(`${url}/actions`, { actor: "manager", type: "approve", conceptId: concept.id });
      await post("/api/admin/ai-mode", { mode: "live" });
      await post(`${url}/preview`, { actor: "manager" });
      let preview: ContentPreview | undefined;
      for (let i = 0; i < 800 && preview?.status !== "ready" && preview?.status !== "failed"; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        preview = (await plan()).preview;
      }
      return { calls, preview: preview as ContentPreview, concept };
    } finally {
      await app.close();
    }
  }

  /** The pauses at the sentence ends of what was sent to the talking model, read from its audio. */
  const sentEnds = (audio: Buffer, text: string) => readPauses(decodeTake(audio)!, RATE, text)!.ends;

  it("takes are made one at a time and the first without a stop inside a phrase is used, with its sentence-end pauses written in", async () => {
    const { calls, preview } = await run((seed) => (seed === 47 ? "stop" : "good"), { timed: false });
    expect(preview.status).toBe("ready");
    // Seed 47 stops inside the opening phrase; seed 11 passes, and no third take is asked for.
    expect(calls.plain).toEqual([47, 11]);
    expect(calls.most).toBe(1);
    const text = calls.texts[0];
    const ends = sentEnds(calls.talk[0], text);
    expect(ends.length).toBeGreaterThanOrEqual(1);
    // As made every end had 0.2 s; as sent each has the length the rule sets (the study measured 0.56 to 0.57 for 0.55).
    for (const end of ends) {
      expect(end.was).toBeGreaterThanOrEqual(end.target - 0.01);
      expect(end.was).toBeLessThanOrEqual(end.target + 0.04);
    }
    expect(sentEnds(calls.made.get(11)!, text).every((end) => Math.abs(end.was - 0.2) <= 0.03)).toBe(true);
    expect(calls.talk[0].equals(calls.made.get(11)!)).toBe(false);
  });

  it("with the provider's character times the takes come from that endpoint, and the pauses are set where times and audio agree", async () => {
    const { calls, preview } = await run(() => "good", { timed: true }, "right");
    expect(preview.status).toBe("ready");
    expect(calls.timed).toEqual([47]);
    expect(calls.plain).toEqual([]);
    for (const end of sentEnds(calls.talk[0], calls.texts[0])) expect(Math.abs(end.was - end.target)).toBeLessThanOrEqual(0.04);
  });

  it("when the times and the audio place the sentence ends differently, the take is sent with its own pauses", async () => {
    const { calls, preview } = await run(() => "good", { timed: true }, "shifted");
    expect(preview.status).toBe("ready");
    // The audio alone judges the take, so the first one passes and no more are made; its pauses are not rewritten.
    expect(calls.timed).toEqual([47]);
    expect(calls.talk[0].equals(calls.made.get(47)!)).toBe(true);
  });

  it("an endpoint that fails is asked once; the takes are then made plainly and read from the audio alone", async () => {
    const { calls, preview } = await run((seed) => (seed === 47 ? "stop" : "good"), { timed: true }, "broken");
    expect(preview.status).toBe("ready");
    expect(calls.timed).toEqual([47]);
    expect(calls.plain).toEqual([47, 11]);
    for (const end of sentEnds(calls.talk[0], calls.texts[0])) expect(Math.abs(end.was - end.target)).toBeLessThanOrEqual(0.04);
  });

  it("when no take passes, four more are made once; the one used keeps its own pauses if it has a stop the audio alone cannot place for sure", async () => {
    const { calls, preview } = await run(() => "stop", { timed: false });
    expect(preview.status).toBe("ready");
    expect(calls.plain).toEqual([47, 11, 12, 7, 3, 21, 33, 58]);
    expect(calls.talk[0].equals(calls.made.get(47)!)).toBe(true);
    // The number of takes in a round is the same setting as before.
    const two = await run(() => "slow", { timed: false }, "none", { ELEVENLABS_TALK_TAKES: "2" });
    expect(two.calls.plain).toEqual([47, 11, 12, 7]);
  });

  it("a refusal of the account stops at the first take and the preview says why", async () => {
    const { calls, preview } = await run(() => "good", { timed: true }, "refused");
    expect(preview).toMatchObject({ status: "failed", failure: "voice_unavailable" });
    expect(calls.timed).toEqual([47]);
    expect(calls.plain).toEqual([]);
    expect(calls.stills).toBe(0);
  });
});

describe.skipIf(!ffmpegAvailable())("the check to run when the provider has credits again (pause-check.ts)", () => {
  // A scripted voice that says the study's line the way its own takes did: 0.33 s after the question, 0.28 s before the close.
  const scripted = (timed: boolean, calls: string[]): VoiceAdapter => {
    const make = (text: string) => madeTake(text, { [at(text, "cod?")]: 0.33, [at(text, "zahăr!")]: 0.28 }, 6.5);
    return {
      kind: "cloned",
      synthesize: async ({ text }) => (calls.push("plain"), encodeTake(make(text).pcm)!),
      ...(timed ? { synthesizeTimed: async ({ text }: { text: string }) => (calls.push("timed"), { audio: encodeTake(make(text).pcm)!, characters: make(text).chars }) } : {}),
    };
  };

  it("one take, its two pauses set to 0.55 s and 0.35 s, and the numbers printed", async () => {
    const calls: string[] = [];
    const files: string[] = [];
    const result = await checkPauses(scripted(true, calls), CHECK_LINES, { timed: true, brand: "Zmeu Energy", write: (name) => files.push(name) });
    expect(result.ok).toBe(true);
    expect(calls).toEqual(["timed"]);
    expect(files).toEqual(["seed-47-as-made.mp3", "seed-47-pauses-set.mp3"]);
    const printed = result.lines.join("\n");
    expect(printed).toContain("text as sent: Știți ce ne ține treji la Hackstage după o noapte întreagă de cod? / Zmeu Energy, fără zahăr! / Pe mine mă ține în priză până dimineață!");
    expect(printed).toContain("which spell the text word for word");
    expect(printed).toContain("times and audio place every sentence end at the same silence");
    expect(printed).toMatch(/seed 47 is used\. Pauses set: after "cod\?" 0\.3[2-4] s to 0\.55 s, after "zahăr!" 0\.2[7-9] s to 0\.35 s/);
    expect(printed).toMatch(/as sent on, \d\.\d\d s: passes; 6\.[45]\d? syllables a second while speaking; sentence ends "cod\?" 0\.5[5-9] s, "zahăr!" 0\.3[5-9] s/);
    const sent = readPauses(decodeTake(result.audio!)!, RATE, CHECK_LINES.join("\n\n"))!;
    expect(sent.ends.map((end) => end.target)).toEqual([0.55, 0.35]);
  });

  it("with =audio, or a voice that has no timed request, the audio alone is read and the result is the same", async () => {
    const calls: string[] = [];
    const result = await checkPauses(scripted(false, calls), CHECK_LINES, { timed: true });
    expect(result.ok).toBe(true);
    expect(calls).toEqual(["plain"]);
    expect(result.lines.join("\n")).toContain("this voice adapter has no request with character times");
    expect((await checkPauses(scripted(true, calls), CHECK_LINES, { timed: false })).ok).toBe(true);
    expect(calls).toEqual(["plain", "plain"]);
  });
});
