// Layer 2: the two outside calls of a preview, behind two small interfaces so tests can script
// them. The still comes from the OpenAI image API; the motion from an image-to-video model on
// fal's queue REST API (queue.fal.run): submit, poll the status, read the result, download the
// mp4. Written from the provider test of docs/15-content-addon.md section 7.
//
// A talking preview uses a second fal model (FAL_TALK_ENDPOINT): the still of a person and the
// spoken lines in, a clip with lip movement out.
//
// No model id and no key is written here. The image model is AI_IMAGE_MODEL, the fal model is
// FAL_VIDEO_ENDPOINT, the keys are OPENAI_API_KEY and FAL_KEY. With any of them missing the
// adapter does not exist and a live preview is unavailable.

export interface ImageAdapter {
  /**
   * One vertical still for the prompt, as JPEG bytes. With `reference` (the brand's product
   * photo, JPEG) the still is made from it, so the product in the frame is that product.
   */
  generate(input: { prompt: string; reference?: Buffer | null; references?: ImageReference[]; size?: string; signal: AbortSignal }): Promise<Buffer>;
}

/** One reference image of a still, in the order the prompt names them ("the first reference image"). */
export interface ImageReference {
  image: Buffer;
  /** The media type: image/jpeg, image/png or image/webp. */
  type: string;
  name: string;
}

export interface VideoJob {
  requestId: string;
  statusUrl: string;
  responseUrl: string;
}

export type VideoState = "queued" | "rendering" | "completed" | "failed";

export interface VideoAdapter {
  /** Submits one job: 9:16, from the still, `seconds` long (the adapter's own length when absent). */
  submit(input: { prompt: string; still: Buffer; seconds?: number; signal: AbortSignal }): Promise<VideoJob>;
  status(job: VideoJob, signal: AbortSignal): Promise<VideoState>;
  /** The finished clip, as MP4 bytes. */
  download(job: VideoJob, signal: AbortSignal): Promise<Buffer>;
}

/**
 * A talking clip: one still of a person and the spoken lines as audio in, a clip with lip
 * movement and that audio out. `audio` says how the model takes the voice: `inline` (a data URI
 * in the request) or `url` (it fetches a public https address itself).
 */
export interface TalkAdapter {
  readonly audio: "inline" | "url";
  /** `audioUrl` is the public address of the same mp3, when this app has one. */
  submit(input: { prompt: string; still: Buffer; audio: Buffer; audioUrl: string | null; signal: AbortSignal }): Promise<VideoJob>;
  status(job: VideoJob, signal: AbortSignal): Promise<VideoState>;
  download(job: VideoJob, signal: AbortSignal): Promise<Buffer>;
}

/**
 * One more try for a call that failed in a way that usually passes: the provider answered 408,
 * 429 or 5xx, or the connection failed before an answer came. The second try waits first (longer
 * after a 429, which is mostly a limit on calls at the same moment). A request the caller gave up
 * on (its signal) is never tried again. Used for the still, the voice and the submit of a video
 * job; a job the provider accepted has answered 2xx and is not sent twice.
 */
export const RETRY_WAIT_MS = { busy: 2_500, other: 1_200 };
export async function fetchWithRetry(send: () => Promise<Response>, signal: AbortSignal, wait: { busy: number; other: number } = RETRY_WAIT_MS): Promise<Response> {
  const pause = (ms: number) =>
    new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, ms);
      signal.addEventListener("abort", () => (clearTimeout(timer), reject(new Error("The call was given up on."))), { once: true });
    });
  let first: Response;
  try {
    first = await send();
  } catch (error) {
    if (signal.aborted) throw error;
    await pause(wait.other);
    return send();
  }
  if (first.status !== 408 && first.status !== 429 && first.status < 500) return first;
  await pause(first.status === 429 ? wait.busy : wait.other);
  return send();
}

const STILL_SIZE = "1152x2048";
/**
 * The still of a talking clip. The person stands at middle distance (section 21), so the face is
 * a small part of the frame and needs the pixels: 1152 x 2048, the size the study of 12 Dec made
 * its stills at for the talking model in use. (The model of the first test took 421 s from a
 * still of this size and 146 to 227 s from 720 x 1280; it is no longer the default.)
 */
export const TALK_STILL_SIZE = "1152x2048";
const CLIP_SECONDS = 5;
const MAX_CLIP_BYTES = 40 * 1024 * 1024;

async function readJson(res: Response, what: string): Promise<Record<string, unknown>> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok || body === null || typeof body !== "object") {
    const detail = body && typeof body === "object" ? JSON.stringify(body).slice(0, 200) : "";
    throw new Error(`${what} answered ${res.status}. ${detail}`);
  }
  return body as Record<string, unknown>;
}

export function createOpenAiImageAdapter(options: { apiKey: string; model: string; baseURL?: string; retryWaitMs?: { busy: number; other: number } }): ImageAdapter {
  const base = (options.baseURL ?? "https://api.openai.com/v1").replace(/\/+$/, "");
  return {
    async generate({ prompt, reference, references, size, signal }) {
      const refs: ImageReference[] = references ?? (reference ? [{ image: reference, type: "image/jpeg", name: "product.jpg" }] : []);
      const settings = { model: options.model, prompt, size: size ?? STILL_SIZE, quality: "medium", output_format: "jpeg", output_compression: "85", n: "1" };
      const send = (): Promise<Response> => {
        if (refs.length > 0) {
          // The edit call of the Image API takes the reference photos as `image[]` (multipart), in order.
          const form = new FormData();
          for (const [name, value] of Object.entries(settings)) form.append(name, value);
          for (const ref of refs) form.append("image[]", new Blob([new Uint8Array(ref.image)], { type: ref.type }), ref.name);
          return fetch(`${base}/images/edits`, { method: "POST", signal, headers: { authorization: `Bearer ${options.apiKey}` }, body: form });
        }
        return fetch(`${base}/images/generations`, {
          method: "POST",
          signal,
          headers: { authorization: `Bearer ${options.apiKey}`, "content-type": "application/json" },
          body: JSON.stringify({ ...settings, output_compression: 85, n: 1 }),
        });
      };
      const res = await fetchWithRetry(send, signal, options.retryWaitMs);
      const body = await readJson(res, "The image provider");
      const first = Array.isArray(body.data) ? (body.data[0] as { b64_json?: unknown } | undefined) : undefined;
      if (typeof first?.b64_json !== "string" || first.b64_json.length === 0) throw new Error("The image provider returned no image.");
      return Buffer.from(first.b64_json, "base64");
    },
  };
}

/** The queue calls every fal model shares: submit a body, read the status, download the clip. */
export function falQueue(options: { apiKey: string; endpoint: string; baseURL?: string; retryWaitMs?: { busy: number; other: number } }) {
  const base = (options.baseURL ?? "https://queue.fal.run").replace(/\/+$/, "");
  const auth = { authorization: `Key ${options.apiKey}` };
  return {
    async submit(input: Record<string, unknown>, signal: AbortSignal): Promise<VideoJob> {
      // A submit that was refused (429, 5xx) or never answered is sent once more; an accepted job never is.
      const res = await fetchWithRetry(
        () =>
          fetch(`${base}/${options.endpoint.replace(/^\/+/, "")}`, {
            method: "POST",
            signal,
            headers: { ...auth, "content-type": "application/json" },
            body: JSON.stringify(input),
          }),
        signal,
        options.retryWaitMs,
      );
      const body = await readJson(res, "The video provider");
      if (typeof body.request_id !== "string" || typeof body.status_url !== "string" || typeof body.response_url !== "string") {
        throw new Error("The video provider did not accept the job.");
      }
      return { requestId: body.request_id, statusUrl: body.status_url, responseUrl: body.response_url };
    },

    async status(job: VideoJob, signal: AbortSignal): Promise<VideoState> {
      const res = await fetch(job.statusUrl, { headers: auth, signal });
      const body = await readJson(res, "The video provider");
      if (body.error) return "failed";
      if (body.status === "COMPLETED") return "completed";
      if (body.status === "IN_PROGRESS") return "rendering";
      if (body.status === "IN_QUEUE") return "queued";
      return "failed";
    },

    async download(job: VideoJob, signal: AbortSignal): Promise<Buffer> {
      const result = await readJson(await fetch(job.responseUrl, { headers: auth, signal }), "The video provider");
      const url = (result.video as { url?: unknown } | undefined)?.url;
      if (typeof url !== "string" || !url.startsWith("https://")) throw new Error("The video provider returned no clip.");
      // The media host needs no credential, so none is sent.
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(`The clip could not be downloaded (${res.status}).`);
      const bytes = Buffer.from(await res.arrayBuffer());
      if (bytes.length === 0 || bytes.length > MAX_CLIP_BYTES) throw new Error("The clip has an unexpected size.");
      return bytes;
    },
  };
}

/**
 * Whether the video model rewrites the prompt it is given before it renders ("prompt expansion",
 * on by default at the provider). Our motion prompt is already written out in full, with rules
 * that must hold (the phone is held in one place, the product stays in frame, no new text). In
 * two comparisons on 12 Dec, same still and same prompt, the rewriting moved the camera and put
 * lettering on a bag in one and moved a wristband to the other wrist in the other; without it
 * the camera stayed and the markings held. So it is switched off for the model family that has
 * the switch, unless FAL_VIDEO_PROMPT_EXPANSION says `on`. Other families are sent nothing.
 */
export function promptExpansionFor(endpoint: string, setting: string | undefined): boolean | null {
  const value = setting?.trim().toLowerCase();
  if (value === "on" || value === "true") return true;
  if (value === "off" || value === "false") return false;
  return /(^|\/)wan[-/]/i.test(endpoint) ? false : null;
}

export function createFalVideoAdapter(options: { apiKey: string; endpoint: string; baseURL?: string; seconds?: number; promptExpansion?: boolean | null; retryWaitMs?: { busy: number; other: number } }): VideoAdapter {
  const queue = falQueue(options);
  return {
    submit: ({ prompt, still, seconds, signal }) =>
      queue.submit(
        {
          prompt,
          start_image_url: `data:image/jpeg;base64,${still.toString("base64")}`,
          resolution: "720p",
          aspect_ratio: "9:16",
          // The length that covers the voice (clip-timing.ts), else the configured one.
          duration: seconds ?? options.seconds ?? CLIP_SECONDS,
          audio: false,
          ...(options.promptExpansion === true || options.promptExpansion === false ? { enable_prompt_expansion: options.promptExpansion } : {}),
        },
        signal,
      ),
    status: queue.status,
    download: queue.download,
  };
}

/**
 * The request shapes of the talking-video models, named after the field the motion text goes in.
 * Which model runs stays a setting (FAL_TALK_ENDPOINT); this table only says how to ask it.
 * Measured on 12 Dec: `motion_prompt` (the model in use) answers in 50 to 100 s at 1080 x 1920 and
 * takes the voice as a data URI; `prompt` (the model of the first test) took 146 s to 227 s at
 * 704 x 1248 and refuses a data URI for audio.
 */
export const TALK_REQUEST_SHAPES = {
  motion_prompt: { promptField: "motion_prompt", resolution: "1080p", audio: "inline" },
  prompt: { promptField: "prompt", resolution: "720p", audio: "url" },
} as const satisfies Record<string, { promptField: string; resolution: string; audio: "inline" | "url" }>;
export type TalkShape = keyof typeof TALK_REQUEST_SHAPES;

/** The shape each provider family on fal takes, by a segment of its endpoint path. */
const TALK_SHAPE_BY_FAMILY: Record<string, TalkShape> = { heygen: "motion_prompt", bytedance: "prompt" };

/** The request shape of an endpoint: FAL_TALK_SHAPE when set, else by the endpoint's family, else none. */
export function talkShapeFor(endpoint: string, explicit?: string): TalkShape | null {
  if (explicit && explicit in TALK_REQUEST_SHAPES) return explicit as TalkShape;
  for (const segment of endpoint.toLowerCase().split("/")) {
    const shape = TALK_SHAPE_BY_FAMILY[segment];
    if (shape) return shape;
  }
  return null;
}

export function createFalTalkAdapter(options: { apiKey: string; endpoint: string; shape: TalkShape; baseURL?: string }): TalkAdapter {
  const queue = falQueue(options);
  const shape = TALK_REQUEST_SHAPES[options.shape];
  return {
    audio: shape.audio,
    async submit({ prompt, still, audio, audioUrl, signal }) {
      if (shape.audio === "url" && !audioUrl) throw new Error("This talking model needs the voice at a public address.");
      return queue.submit(
        {
          [shape.promptField]: prompt,
          image_url: `data:image/jpeg;base64,${still.toString("base64")}`,
          audio_url: shape.audio === "url" ? audioUrl : `data:audio/mpeg;base64,${audio.toString("base64")}`,
          resolution: shape.resolution,
        },
        signal,
      );
    },
    status: queue.status,
    download: queue.download,
  };
}

/**
 * Where this app is reachable from outside: PUBLIC_BASE_URL, else the domain Railway gives the
 * service (RAILWAY_PUBLIC_DOMAIN). A provider that fetches a file itself (the voice, for a
 * talking model of the `url` kind; the clip a sound bed is made for) gets it from the app's own
 * media route; with neither variable set those steps cannot run.
 */
export function publicBaseUrl(env: Record<string, string | undefined>): string | null {
  const explicit = env.PUBLIC_BASE_URL?.trim().replace(/\/+$/, "");
  if (explicit && /^https:\/\/[^\s/]+/.test(explicit)) return explicit;
  const domain = env.RAILWAY_PUBLIC_DOMAIN?.trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");
  return domain && /^[A-Za-z0-9.-]+$/.test(domain) ? `https://${domain}` : null;
}

/** FAL_VIDEO_SECONDS: the length of a clip, 5 to 10 s. Default 5; a saved clip with a voice is made at 7. */
export function clipSeconds(value: string | undefined): number {
  const seconds = Number(value);
  return Number.isInteger(seconds) && seconds >= 5 && seconds <= 10 ? seconds : CLIP_SECONDS;
}

/** The adapters this environment can build. Either may be null: then no live preview is made. */
export function previewAdaptersFromEnv(env: Record<string, string | undefined>): { image: ImageAdapter | null; video: VideoAdapter | null; talk: TalkAdapter | null } {
  const image =
    env.OPENAI_API_KEY && env.AI_IMAGE_MODEL
      ? createOpenAiImageAdapter({ apiKey: env.OPENAI_API_KEY, model: env.AI_IMAGE_MODEL, baseURL: env.OPENAI_BASE_URL || undefined })
      : null;
  const video =
    env.FAL_KEY && env.FAL_VIDEO_ENDPOINT
      ? createFalVideoAdapter({
          apiKey: env.FAL_KEY,
          endpoint: env.FAL_VIDEO_ENDPOINT,
          baseURL: env.FAL_QUEUE_URL || undefined,
          seconds: clipSeconds(env.FAL_VIDEO_SECONDS),
          promptExpansion: promptExpansionFor(env.FAL_VIDEO_ENDPOINT, env.FAL_VIDEO_PROMPT_EXPANSION),
        })
      : null;
  // The talking-video model is its own variable; with it missing only faceless previews are made.
  const shape = env.FAL_TALK_ENDPOINT ? talkShapeFor(env.FAL_TALK_ENDPOINT, env.FAL_TALK_SHAPE) : null;
  if (env.FAL_TALK_ENDPOINT && !shape) console.warn("[content] FAL_TALK_ENDPOINT is of an unknown family and FAL_TALK_SHAPE is not set: no talking preview.");
  const talk =
    env.FAL_KEY && env.FAL_TALK_ENDPOINT && shape ? createFalTalkAdapter({ apiKey: env.FAL_KEY, endpoint: env.FAL_TALK_ENDPOINT, shape, baseURL: env.FAL_QUEUE_URL || undefined }) : null;
  return { image, video, talk };
}
