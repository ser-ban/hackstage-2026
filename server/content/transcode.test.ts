// The transcode step of a live clip: real ffmpeg where this machine has it, and the runner's use of it.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentPlanSchema, type ContentPreview } from "../../shared/contracts";
import { FAKE_ENV, fakeAdapter, type FakeStep } from "../ai/testing";
import { buildApp } from "../app";
import { DEFAULT_DATA_DIR } from "../store/dataset";
import { driftFilter } from "./drift";
import type { ImageAdapter, TalkAdapter, VideoAdapter } from "./preview-adapters";
import { clipTranscoder, ffmpegAvailable, transcodeArgs, type ClipTranscoder } from "./transcode";
import type { VoiceAdapter } from "./voice";

const tmp = () => mkdtempSync(path.join(os.tmpdir(), "transcode-test-"));

/** The order of the top-level boxes of an mp4: "moov" before "mdat" means it plays from its first bytes. */
function boxes(file: Buffer): string[] {
  const order: string[] = [];
  for (let at = 0; at + 8 <= file.length; ) {
    const size = file.readUInt32BE(at);
    order.push(file.toString("latin1", at + 4, at + 8));
    if (size < 8) break;
    at += size;
  }
  return order;
}

describe("the arguments of the encode", () => {
  it("H.264 at CRF 26, the sound kept, the index at the front; the drift only when a size is given", () => {
    const plain = transcodeArgs("in.mp4", "out.mp4", null);
    expect(plain.join(" ")).toBe("-y -v error -i in.mp4 -c:v libx264 -preset veryfast -crf 26 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart out.mp4");
    const drifting = transcodeArgs("in.mp4", "out.mp4", { width: 1080, height: 1920 });
    expect(drifting[drifting.indexOf("-vf") + 1]).toBe(driftFilter(1080, 1920));
    expect(drifting).not.toContain("-an");
  });
});

describe("the saved clips in the repository", () => {
  it("every one plays from its first bytes (moov before mdat)", () => {
    const manifest = JSON.parse(readFileSync(path.join(DEFAULT_DATA_DIR, "media", "manifest.json"), "utf8")) as { clips: Array<{ file: string }>; consented?: { file: string } };
    const files = [...manifest.clips.map((clip) => clip.file), ...(manifest.consented ? [manifest.consented.file] : [])];
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const name of files) {
      const order = boxes(readFileSync(path.join(DEFAULT_DATA_DIR, "media", name)));
      expect(order.indexOf("moov"), name).toBeGreaterThanOrEqual(0);
      expect(order.indexOf("moov"), name).toBeLessThan(order.indexOf("mdat"));
    }
  });
});

describe.skipIf(!ffmpegAvailable())("with ffmpeg on this machine", () => {
  // A heavy two-second clip with sound, made here: noise does not compress, like a provider's high bitrate.
  const heavy = () => {
    const file = path.join(tmp(), "heavy.mp4");
    execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "testsrc2=size=360x640:rate=25:duration=2", "-f", "lavfi", "-i", "sine=frequency=440:duration=2", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "1", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", file]);
    return readFileSync(file);
  };
  const probe = (clip: Buffer) => {
    const file = path.join(tmp(), "probe.mp4");
    writeFileSync(file, clip);
    return spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_name,width,height", "-of", "csv=p=0", file], { encoding: "utf8" }).stdout.trim().split("\n");
  };

  const seconds = (bytes: Buffer, name: string) => {
    const file = path.join(tmp(), name);
    writeFileSync(file, bytes);
    return Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }).stdout.trim());
  };

  it("a picture shorter than its voice is held on its last frame to the length asked for; one that is long enough is left at its length", async () => {
    const clip = heavy();
    expect(seconds(clip, "in.mp4")).toBeCloseTo(2, 1);
    const held = await clipTranscoder()!.slim(clip, { drift: false, holdTo: 3.4 });
    expect(seconds(held, "held.mp4")).toBeCloseTo(3.4, 1);
    expect(boxes(held).indexOf("moov")).toBeLessThan(boxes(held).indexOf("mdat"));
    expect(seconds(await clipTranscoder()!.slim(clip, { drift: false, holdTo: 1.5 }), "same.mp4")).toBeCloseTo(2, 1);
    expect(seconds(await clipTranscoder()!.slim(clip, { drift: false, holdTo: null }), "none.mp4")).toBeCloseTo(2, 1);
  });

  it("a voice gets silence at its end, so a clip made from it does not stop on its last word; junk comes back as it was", async () => {
    const voice = readFileSync(path.join(DEFAULT_DATA_DIR, "media", "off_demo_tavo-k1.mp3"));
    // Its own trailing silence is cut first, so the tail is the silence that was asked for and no more.
    const once = await clipTranscoder()!.padVoice(voice, 0.5);
    const twice = await clipTranscoder()!.padVoice(once, 0.5);
    expect(seconds(once, "once.mp3")).toBeGreaterThan(seconds(voice, "voice.mp3") - 0.3);
    expect(Math.abs(seconds(twice, "twice.mp3") - seconds(once, "once.mp3"))).toBeLessThan(0.08);
    const junk = Buffer.from("not-a-voice");
    expect((await clipTranscoder()!.padVoice(junk, 0.5)).equals(junk)).toBe(true);
  });

  it("a clip comes back lighter, playable from its first bytes, the same size on screen, with its sound", async () => {
    const clip = heavy();
    const slim = await clipTranscoder()!.slim(clip, { drift: false });
    expect(slim.length).toBeLessThan(clip.length / 2);
    expect(boxes(slim).indexOf("moov")).toBeLessThan(boxes(slim).indexOf("mdat"));
    expect(probe(slim)).toEqual(["h264,360,640", "aac"]);
  });

  it("a talking clip also gets the drift and keeps its frame size and its sound", async () => {
    const clip = heavy();
    const drifting = await clipTranscoder()!.slim(clip, { drift: true });
    expect(drifting.equals(clip)).toBe(false);
    expect(probe(drifting)).toEqual(["h264,360,640", "aac"]);
    expect(boxes(drifting).indexOf("moov")).toBeLessThan(boxes(drifting).indexOf("mdat"));
  });

  it("bytes that are not a clip, or an encode that runs out of time, come back untouched", async () => {
    const junk = Buffer.from("not-a-clip");
    expect((await clipTranscoder()!.slim(junk, { drift: true })).equals(junk)).toBe(true);
    const clip = heavy();
    expect((await clipTranscoder(1)!.slim(clip, { drift: false })).equals(clip)).toBe(true);
  });
});

describe("a live job with and without a transcoder", () => {
  const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
  const RAW = Buffer.from("the-clip-as-the-provider-returned-it");
  const SLIM = Buffer.from("the-lighter-clip");
  const SCENE: FakeStep = { kind: "ok", data: { still: "A hand holds a plain matte can next to a set list on a rehearsal room table, one lamp on.", motion: "The hand opens the can and sets it down.", setting: "Black flight cases and coiled cables stand behind them, in front of a dark curtain with warm stage light." } };

  const run = async (transcode: ClipTranscoder | null | undefined, onCamera: boolean) => {
    const job = { requestId: "r", statusUrl: "https://example.invalid/s", responseUrl: "https://example.invalid/r" };
    const image: ImageAdapter = { generate: async () => JPEG };
    const video: VideoAdapter = { submit: async () => job, status: async () => "completed", download: async () => RAW };
    const talk: TalkAdapter = { audio: "inline", submit: async () => job, status: async () => "completed", download: async () => RAW };
    const voice: VoiceAdapter = { kind: "cloned", synthesize: async () => Buffer.from("ID3-fake-mp3-bytes") };
    const app = await buildApp({
      webDist: "/nonexistent",
      committedCache: false,
      adapters: [fakeAdapter([SCENE])],
      env: { ...FAKE_ENV, AI_MODE: "cache_only" },
      preview: { image, video, talk, voice, sound: null, transcode, pollMs: 5, capMs: 2_000, runtimeDir: tmp() },
    });
    const post = (url: string, payload?: unknown) => app.inject({ method: "POST", url, payload: payload as object | undefined });
    const url = "/api/offers/off_demo_tavo/content-plan";
    // The manager's view: the brand sees a preview only after it is released.
    const plan = async () => ContentPlanSchema.parse((await app.inject({ method: "GET", url: `${url}?viewer=manager` })).json());
    await post(`${url}/actions`, { actor: "manager", type: "set_media_policy", mediaPolicy: "preview_allowed" });
    const concept = (await plan()).concepts.find((item) => item.previewable !== onCamera)!;
    await post(`${url}/actions`, { actor: "manager", type: "approve", conceptId: concept.id });
    await post("/api/admin/ai-mode", { mode: "live" });
    await post(`${url}/preview`, { actor: "manager" });
    let preview: ContentPreview | undefined;
    for (let i = 0; i < 400 && preview?.status !== "ready" && preview?.status !== "failed"; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      preview = (await plan()).preview;
    }
    const served = preview?.url ? (await app.inject({ method: "GET", url: preview.url })).rawPayload : Buffer.alloc(0);
    await app.close();
    return { preview: preview!, served };
  };

  it("without one (a runtime with no ffmpeg) the clip is served exactly as it was downloaded", async () => {
    for (const onCamera of [false, true]) {
      const { preview, served } = await run(undefined, onCamera);
      expect(preview.status).toBe("ready");
      expect(served.equals(RAW)).toBe(true);
    }
  });

  it("with one, a faceless clip is made lighter and a talking clip also gets the drift", async () => {
    const calls: Array<{ drift: boolean; bytes: number }> = [];
    const transcode: ClipTranscoder = {
      async slim(clip, { drift }) {
        calls.push({ drift, bytes: clip.length });
        return SLIM;
      },
      async padVoice(mp3) {
        return mp3;
      },
    };
    const faceless = await run(transcode, false);
    expect(faceless.preview).toMatchObject({ status: "ready", clipKind: "faceless" });
    expect(faceless.served.equals(SLIM)).toBe(true);
    const talking = await run(transcode, true);
    expect(talking.preview).toMatchObject({ status: "ready", clipKind: "talking" });
    expect(talking.served.equals(SLIM)).toBe(true);
    expect(calls).toEqual([
      { drift: false, bytes: RAW.length },
      { drift: true, bytes: RAW.length },
    ]);
  });
});
