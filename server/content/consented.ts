// One saved talking clip of a real person who agreed to it: their face and their voice, made with
// the recipe of the talking preview. It belongs to no deal and no roster profile; a page shows it
// as an example of what a creator's own likeness looks like, with the note that says consent was
// given. The clip, its voice take and its still are committed files; the `consented` section of
// data/media/manifest.json describes them. With no section, or a file missing, there is no clip
// and nothing else changes.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { ConsentedClip } from "../../shared/contracts";
import { SavedCaptionsSchema } from "./captions";
import { MEDIA_FOLDER, MEDIA_MANIFEST } from "./saved-clips";

export const CONSENT_NOTE = "Face and voice from samples given with consent.";

export const ConsentedSectionSchema = z.object({
  /** The clip, with the voice and the camera drift inside it. */
  file: z.string().regex(/^[A-Za-z0-9_-]{1,80}\.mp4$/),
  /** The voice take the clip was made from: the caption cues are keyed by it. */
  audio: z.string().regex(/^[A-Za-z0-9_-]{1,80}\.mp3$/).nullable().default(null),
  /** The still the clip was made from: a file under data/media/people/ with a `consented` row. */
  face: z.string().optional(),
  displayName: z.string().min(1).max(80),
  /** What the person says in the clip, one sentence per line, as it was sent to the voice. */
  voiceover: z.array(z.string().min(1)).min(1).max(6),
  note: z.string().min(1).max(200).default(CONSENT_NOTE),
  voiceSeed: z.number().int().nonnegative().optional(),
  /** How lively that take measures (take-energy.ts): lift plus half the punch. */
  voiceEnergy: z.number().nonnegative().optional(),
  savedAt: z.string().optional(),
  madeWith: z.string().optional(),
  /** A small poster for a grid, and the length of the clip in seconds. */
  thumb: z.string().regex(/^[A-Za-z0-9_-]{1,80}\.jpg$/).optional(),
  durationS: z.number().positive().optional(),
});
export type ConsentedSection = z.infer<typeof ConsentedSectionSchema>;

export const NO_CONSENTED_CLIP: ConsentedClip = { available: false, url: null, displayName: null, voiceover: [], note: null, cues: [] };

export class ConsentedClips {
  private readonly section: ConsentedSection | null = null;
  private readonly cues: ConsentedClip["cues"] = [];

  /** `dataDir`: the folder that holds media/. `route`: where the media route serves the file from. */
  constructor(dataDir: string | null, private readonly route: string) {
    const file = dataDir ? path.join(dataDir, MEDIA_FOLDER, MEDIA_MANIFEST) : "";
    if (!file || !existsSync(file)) return;
    try {
      const manifest = z.object({ consented: ConsentedSectionSchema.optional(), captions: SavedCaptionsSchema.default({}) }).parse(JSON.parse(readFileSync(file, "utf8")));
      if (!manifest.consented) return;
      if (!existsSync(path.join(dataDir as string, MEDIA_FOLDER, manifest.consented.file))) {
        console.warn(`[content] the consented clip ${manifest.consented.file} is in the manifest but not on disk: ignored.`);
        return;
      }
      this.section = manifest.consented;
      // Without timed cues the clip plays without captions.
      this.cues = manifest.consented.audio ? (manifest.captions[manifest.consented.audio]?.cues ?? []) : [];
    } catch (error) {
      console.warn("[content] the consented clip in data/media/manifest.json could not be read: none is shown.", error instanceof Error ? error.message.slice(0, 200) : error);
    }
  }

  /** True for the clip's own file: the media route may serve it. */
  has(file: string): boolean {
    return this.section !== null && (this.section.file === file || this.section.thumb === file);
  }

  /** The manifest section of the clip, or null: what the gallery lists it from. */
  describe(): ConsentedSection | null {
    return this.section;
  }

  get(): ConsentedClip {
    if (!this.section) return NO_CONSENTED_CLIP;
    return { available: true, url: `${this.route}/${this.section.file}`, displayName: this.section.displayName, voiceover: this.section.voiceover, note: this.section.note, cues: this.cues };
  }
}
