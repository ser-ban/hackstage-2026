// Layer 2: the two outside calls of a preview, behind two small interfaces so tests can script
// them. The still comes from the OpenAI image API; the motion from an image-to-video model on
// fal's queue REST API (queue.fal.run): submit, poll the status, read the result, download the
// mp4. Written from the provider test of docs/15-content-addon.md section 7.
//
// No model id and no key is written here. The image model is AI_IMAGE_MODEL, the fal model is
// FAL_VIDEO_ENDPOINT, the keys are OPENAI_API_KEY and FAL_KEY. With any of them missing the
// adapter does not exist and a live preview is unavailable.

export interface ImageAdapter {
  /**
   * One vertical still for the prompt, as JPEG bytes. With `reference` (the brand's product
   * photo, JPEG) the still is made from it, so the product in the frame is that product.
   */
  generate(input: { prompt: string; reference?: Buffer | null; signal: AbortSignal }): Promise<Buffer>;
}

export interface VideoJob {
  requestId: string;
  statusUrl: string;
  responseUrl: string;
}

export type VideoState = "queued" | "rendering" | "completed" | "failed";

export interface VideoAdapter {
  /** Submits one job: five seconds, 9:16, from the still. */
  submit(input: { prompt: string; still: Buffer; signal: AbortSignal }): Promise<VideoJob>;
  status(job: VideoJob, signal: AbortSignal): Promise<VideoState>;
  /** The finished clip, as MP4 bytes. */
  download(job: VideoJob, signal: AbortSignal): Promise<Buffer>;
}

const STILL_SIZE = "1152x2048";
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

export function createOpenAiImageAdapter(options: { apiKey: string; model: string; baseURL?: string }): ImageAdapter {
  const base = (options.baseURL ?? "https://api.openai.com/v1").replace(/\/+$/, "");
  return {
    async generate({ prompt, reference, signal }) {
      const settings = { model: options.model, prompt, size: STILL_SIZE, quality: "medium", output_format: "jpeg", output_compression: "85", n: "1" };
      let res: Response;
      if (reference) {
        // The edit call of the Image API takes the reference photo as `image[]` (multipart).
        const form = new FormData();
        for (const [name, value] of Object.entries(settings)) form.append(name, value);
        form.append("image[]", new Blob([new Uint8Array(reference)], { type: "image/jpeg" }), "product.jpg");
        res = await fetch(`${base}/images/edits`, { method: "POST", signal, headers: { authorization: `Bearer ${options.apiKey}` }, body: form });
      } else {
        res = await fetch(`${base}/images/generations`, {
          method: "POST",
          signal,
          headers: { authorization: `Bearer ${options.apiKey}`, "content-type": "application/json" },
          body: JSON.stringify({ ...settings, output_compression: 85, n: 1 }),
        });
      }
      const body = await readJson(res, "The image provider");
      const first = Array.isArray(body.data) ? (body.data[0] as { b64_json?: unknown } | undefined) : undefined;
      if (typeof first?.b64_json !== "string" || first.b64_json.length === 0) throw new Error("The image provider returned no image.");
      return Buffer.from(first.b64_json, "base64");
    },
  };
}

export function createFalVideoAdapter(options: { apiKey: string; endpoint: string; baseURL?: string; seconds?: number }): VideoAdapter {
  const base = (options.baseURL ?? "https://queue.fal.run").replace(/\/+$/, "");
  const auth = { authorization: `Key ${options.apiKey}` };
  return {
    async submit({ prompt, still, signal }) {
      const res = await fetch(`${base}/${options.endpoint.replace(/^\/+/, "")}`, {
        method: "POST",
        signal,
        headers: { ...auth, "content-type": "application/json" },
        body: JSON.stringify({
          prompt,
          start_image_url: `data:image/jpeg;base64,${still.toString("base64")}`,
          resolution: "720p",
          aspect_ratio: "9:16",
          duration: options.seconds ?? CLIP_SECONDS,
          audio: false,
        }),
      });
      const body = await readJson(res, "The video provider");
      if (typeof body.request_id !== "string" || typeof body.status_url !== "string" || typeof body.response_url !== "string") {
        throw new Error("The video provider did not accept the job.");
      }
      return { requestId: body.request_id, statusUrl: body.status_url, responseUrl: body.response_url };
    },

    async status(job, signal) {
      const res = await fetch(job.statusUrl, { headers: auth, signal });
      const body = await readJson(res, "The video provider");
      if (body.error) return "failed";
      if (body.status === "COMPLETED") return "completed";
      if (body.status === "IN_PROGRESS") return "rendering";
      if (body.status === "IN_QUEUE") return "queued";
      return "failed";
    },

    async download(job, signal) {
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

/** FAL_VIDEO_SECONDS: the length of a clip, 5 to 10 s. Default 5; a saved clip with a voice is made at 7. */
function clipSeconds(value: string | undefined): number {
  const seconds = Number(value);
  return Number.isInteger(seconds) && seconds >= 5 && seconds <= 10 ? seconds : CLIP_SECONDS;
}

/** The adapters this environment can build. Either may be null: then no live preview is made. */
export function previewAdaptersFromEnv(env: Record<string, string | undefined>): { image: ImageAdapter | null; video: VideoAdapter | null } {
  const image =
    env.OPENAI_API_KEY && env.AI_IMAGE_MODEL
      ? createOpenAiImageAdapter({ apiKey: env.OPENAI_API_KEY, model: env.AI_IMAGE_MODEL, baseURL: env.OPENAI_BASE_URL || undefined })
      : null;
  const video =
    env.FAL_KEY && env.FAL_VIDEO_ENDPOINT
      ? createFalVideoAdapter({ apiKey: env.FAL_KEY, endpoint: env.FAL_VIDEO_ENDPOINT, baseURL: env.FAL_QUEUE_URL || undefined, seconds: clipSeconds(env.FAL_VIDEO_SECONDS) })
      : null;
  return { image, video };
}
