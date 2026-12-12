// Saved preview clips: the stage shows the same clip every time. The mp4s and their stills are
// committed under data/media/ with a manifest that ties each one to a plan, a concept and the
// prompt versions it was made with. A clip answers only for exactly that concept: when the
// concept's text or a prompt version has changed, the clip is ignored.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { FaceReferenceKindSchema, PreviewClipKindSchema, type Concept } from "../../shared/contracts";
import { CONTENT_PROMPT_VERSION } from "./prompt";
import { SCENE_PROMPT_VERSION } from "./preview-scene";
import { TALK_PROMPT_VERSION } from "./talk-scene";

export const MEDIA_FOLDER = "media";
export const MEDIA_MANIFEST = "manifest.json";
const FILE_NAME = /^[A-Za-z0-9_-]{1,80}\.(mp4|jpg|mp3)$/;

export const SavedClipSchema = z.object({
  /** The plan: an offer id, or the studio key (`studio_en_morenito`). */
  key: z.string().min(1),
  conceptId: z.enum(["k1", "k2", "k3"]),
  /** Hash of the concept's format, hook and beats. */
  conceptHash: z.string(),
  contentPromptVersion: z.string(),
  scenePromptVersion: z.string(),
  file: z.string().regex(FILE_NAME),
  poster: z.string().regex(FILE_NAME).nullable(),
  /** The spoken lines as mp3, and what kind of voice made them. */
  audio: z.string().regex(FILE_NAME).nullable().default(null),
  voice: z.enum(["cloned", "placeholder"]).nullable().default(null),
  /** The voice the audio was made with, when it is not the one of the environment (a stock voice). */
  voiceId: z.string().optional(),
  savedAt: z.string(),
  madeWith: z.string(),
  note: z.string().optional(),
  /** A talking clip has the voice inside the mp4 and was made from one face reference. */
  kind: PreviewClipKindSchema.default("faceless"),
  /** The face reference a talking clip was made from: its file under data/media/people/ and its kind. */
  face: z.string().optional(),
  faceKind: FaceReferenceKindSchema.optional(),
  talkPromptVersion: z.string().optional(),
  /** The seed of the voice take a talking clip was made from: the same seed gives the same take. */
  voiceSeed: z.number().int().nonnegative().optional(),
  /** How lively that take measures (take-energy.ts): lift plus half the punch. */
  voiceEnergy: z.number().nonnegative().optional(),
  /** True when the light camera drift was baked into a talking clip after it was generated. */
  drift: z.boolean().optional(),
  /**
   * The generated sound bed of a faceless clip, kept as its own file. It is already mixed into
   * `audio` (under the voice, or alone when the clip has no voice).
   */
  bed: z.string().regex(FILE_NAME).optional(),
  /**
   * A slot for a music file that is not in the repository: an excerpt of the song, for the song
   * clip. The name of a file under <DATA_DIR>/songs/, where the upload of /ops puts it
   * (server/routes/songs.ts). When the file is there it is the clip's sound; when it is not, the
   * clip plays with `audio` as before.
   */
  music: z.string().regex(/^[a-z0-9-]{1,40}\.(mp3|m4a|mp4)$/).optional(),
  /** A small poster for a grid (about 360 px wide): a frame of the clip itself. */
  thumb: z.string().regex(FILE_NAME).optional(),
  /** The length of the clip in seconds, measured when it was filed. */
  durationS: z.number().positive().optional(),
});
export type SavedClip = z.infer<typeof SavedClipSchema>;
export const MediaManifestSchema = z.object({
  clips: z.array(SavedClipSchema),
  /**
   * Files under data/media/ that are served before the clip they belong to exists: the voice track
   * of a talking clip, which the video provider must be able to fetch from the deployed app.
   */
  staged: z.array(z.string().regex(FILE_NAME)).default([]),
})
  // Other sections of the file (the saved caption cues of captions.ts) pass through untouched,
  // so the tools that rewrite the manifest keep them.
  .passthrough();

/** Changes when the part of a concept the footage was made from changes. */
export function conceptHash(concept: Pick<Concept, "format" | "hook" | "beats">): string {
  return createHash("sha256").update(JSON.stringify([concept.format, concept.hook, concept.beats])).digest("hex").slice(0, 32);
}

export function isMediaFileName(name: string): boolean {
  return FILE_NAME.test(name);
}

export class SavedClips {
  private readonly clips: SavedClip[] = [];
  private readonly staged: string[] = [];
  readonly dir: string;

  constructor(dataDir: string | null) {
    this.dir = dataDir ? path.join(dataDir, MEDIA_FOLDER) : "";
    const file = dataDir ? path.join(this.dir, MEDIA_MANIFEST) : "";
    if (!file || !existsSync(file)) return;
    try {
      const manifest = MediaManifestSchema.parse(JSON.parse(readFileSync(file, "utf8")));
      this.staged.push(...manifest.staged.filter((name) => existsSync(path.join(this.dir, name))));
      for (const clip of manifest.clips) {
        // A faceless clip is tied to the scene prompt, a talking clip to the talk prompt.
        const footagePrompt = clip.kind === "talking" ? clip.talkPromptVersion === TALK_PROMPT_VERSION : clip.scenePromptVersion === SCENE_PROMPT_VERSION;
        if (clip.contentPromptVersion !== CONTENT_PROMPT_VERSION || !footagePrompt) {
          console.warn(`[content] saved clip ${clip.file} was made with other prompts: ignored.`);
          continue;
        }
        if (!existsSync(path.join(this.dir, clip.file))) {
          console.warn(`[content] saved clip ${clip.file} is in the manifest but not on disk: ignored.`);
          continue;
        }
        this.clips.push(clip);
      }
    } catch (error) {
      console.warn("[content] data/media/manifest.json could not be read: no saved clips.", error instanceof Error ? error.message.slice(0, 200) : error);
    }
  }

  get size(): number {
    return this.clips.length;
  }

  /** The saved clip of exactly this concept of this plan, or null. */
  find(key: string, concept: Concept): SavedClip | null {
    return this.clips.find((clip) => clip.key === key && clip.conceptId === concept.id && clip.conceptHash === conceptHash(concept)) ?? null;
  }

  /** Every saved clip that can be served, in the order of the manifest. */
  all(): readonly SavedClip[] {
    return this.clips;
  }

  /** True when any clip is saved for this plan key. */
  hasKey(key: string): boolean {
    return this.clips.some((clip) => clip.key === key);
  }

  /** The plan keys with a clip whose voice was cloned from a sample. */
  clonedVoiceKeys(): string[] {
    return [...new Set(this.clips.filter((clip) => clip.voice === "cloned").map((clip) => clip.key))];
  }

  has(file: string): boolean {
    return this.staged.includes(file) || this.clips.some((clip) => clip.file === file || clip.poster === file || clip.audio === file || clip.thumb === file);
  }
}
