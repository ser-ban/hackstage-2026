// A likeness on demand: the portrait of a fictional creator of the example roster, made the first
// time a talking preview is asked for them and kept from then on (face-refs.ts, the folder under
// DATA_DIR). Never for a real account: only a profile of the roster lane whose row says it is
// synthetic, and never one that already has a face reference.
//
// The portrait is written from the profile: how the first name usually presents and the age band
// the bio implies (both read once by the text model and stored in data/voices.json), the niche,
// and the place where their content happens as the background. When the avatar atlas of the web
// app is in the checkout (web/src/ui/faces/) and ffmpeg is here, the creator's small avatar goes
// to the image model as a loose reference, so the person in the clip is the person on the card.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { DataRow } from "../store/dataset";
import type { Persona } from "./personas";
import type { ImageAdapter, ImageReference } from "./preview-adapters";
import { ffmpegAvailable } from "./transcode";
import { worldForDeal } from "./world";

export const PORTRAIT_SIZE = "1024x1536";
export const PORTRAIT_NOTE = "Fictional person. Generated face.";
const AVATAR_PX = 384;

/** Only these get a made portrait: a synthetic profile of the example roster. */
export function isFictionalRosterProfile(profile: { card: { lane: string }; row: { synthetic: boolean } } | undefined): boolean {
  return profile !== undefined && profile.card.lane === "roster" && profile.row.synthetic === true;
}

/** The avatar atlas of the web app: one picture of small faces and the cell each profile shows. */
export class AvatarAtlas {
  private constructor(
    private readonly file: string,
    private readonly cells: Map<string, number>,
    private readonly cell: number,
    private readonly cols: number,
  ) {}

  /** The atlas of this checkout, or null when the folder, the picture or the map is not there. */
  static load(folder: string = fileURLToPath(new URL("../../web/src/ui/faces", import.meta.url))): AvatarAtlas | null {
    const file = path.join(folder, "faces.jpeg");
    const map = path.join(folder, "map.ts");
    if (!existsSync(file) || !existsSync(map)) return null;
    try {
      const source = readFileSync(map, "utf8");
      const cell = Number(/FACE_CELL\s*=\s*(\d+)/.exec(source)?.[1]);
      const cols = Number(/FACE_COLS\s*=\s*(\d+)/.exec(source)?.[1]);
      const cells = new Map<string, number>();
      for (const match of source.matchAll(/^\s*"([^"]+)":\s*(\d+),?\s*$/gm)) cells.set(match[1], Number(match[2]));
      if (!Number.isInteger(cell) || !Number.isInteger(cols) || cell <= 0 || cols <= 0 || cells.size === 0) return null;
      return new AvatarAtlas(file, cells, cell, cols);
    } catch {
      return null;
    }
  }

  get size(): number {
    return this.cells.size;
  }

  has(creatorId: string): boolean {
    return this.cells.has(creatorId);
  }

  /** The creator's avatar, drawn larger, as PNG bytes; null with no cell for them or no ffmpeg here. */
  crop(creatorId: string): Buffer | null {
    const index = this.cells.get(creatorId);
    if (index === undefined || !ffmpegAvailable()) return null;
    const x = (index % this.cols) * this.cell;
    const y = Math.floor(index / this.cols) * this.cell;
    const out = spawnSync("ffmpeg", ["-v", "error", "-i", this.file, "-vf", `crop=${this.cell}:${this.cell}:${x}:${y},scale=${AVATAR_PX}:${AVATAR_PX}:flags=lanczos`, "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"], {
      maxBuffer: 8 * 1024 * 1024,
      timeout: 15_000,
    });
    return out.status === 0 && out.stdout.length > 100 ? out.stdout : null;
  }
}

const SAME_PERSON =
  "The person is the same person as in the reference image: the same hair, the same age, the same complexion and the same face shape. The reference is a small low-resolution crop of their face; draw the same person again in full detail. Any cap, hat or headband is plain, with no print.";
const LOOK =
  "Seen from the chest up, facing the camera, with a relaxed, friendly resting expression: a slight smile with the lips together, the eyes open and bright. The whole face is visible and evenly lit. Plain unbranded clothes. A candid vertical photo taken on a phone, natural light of that place only, slight grain, the background softly out of focus. One person only. No text, no letters, no logos anywhere.";
const AGE_WORDS: Record<Persona["age"], string> = { "20s": "in their twenties", "30s": "in their thirties", "40s": "in their forties", "50s": "in their fifties", "60s": "in their sixties" };
const PLAIN_ROOM = "a room at home with a shelf and a window, daylight";

/** Where this creator's content happens, as the background of the portrait. */
export function portraitPlace(row: Pick<DataRow, "name" | "kind" | "niches" | "city" | "bio" | "recentCaptions">): string {
  const world = worldForDeal(
    { offerId: "", lang: "ro", brief: { title: "", text: "" }, brandName: "", deliverable: { type: "tiktok_video", qty: 1 }, profile: { name: row.name, kind: row.kind, niches: row.niches, city: row.city, bio: row.bio, captions: row.recentCaptions } },
    { hook: "", beats: [] },
  );
  return world.place.startsWith("the place the beats name") ? PLAIN_ROOM : world.place;
}

/**
 * The prompt of a portrait. Nothing of the profile's own text reaches the image model: only the
 * niches, the presentation and age the data file holds, and the place. With the avatar as a
 * reference the age is the one the avatar shows, so no age is named.
 */
export function portraitPrompt(row: Pick<DataRow, "name" | "kind" | "niches" | "city" | "bio" | "recentCaptions">, persona: Pick<Persona, "subject" | "age"> | null, fromAvatar: boolean): string {
  const noun = persona ? (persona.subject === "She" ? "a woman" : "a man") : "an adult";
  const age = !fromAvatar && persona ? ` ${AGE_WORDS[persona.age]}` : "";
  const what = row.kind === "artist" ? "who makes music" : row.niches.length > 0 ? `who posts about ${row.niches.slice(0, 2).join(" and ")}` : "who posts short videos";
  return [`A portrait photo of a fictional person for an example profile: ${noun}${age} from Romania ${what}.`, fromAvatar ? SAME_PERSON : "", `Background: ${portraitPlace(row)}.`, LOOK].filter(Boolean).join(" ");
}

/**
 * Makes the portrait: one call to the image model, with the avatar as a loose reference when
 * there is one. Returns the JPEG and whether the avatar was used.
 */
export async function makePortrait(
  image: ImageAdapter,
  row: Pick<DataRow, "id" | "name" | "kind" | "niches" | "city" | "bio" | "recentCaptions">,
  persona: Pick<Persona, "subject" | "age"> | null,
  atlas: AvatarAtlas | null,
  signal: AbortSignal,
): Promise<{ jpeg: Buffer; fromAvatar: boolean }> {
  const avatar = atlas?.crop(row.id) ?? null;
  const references: ImageReference[] = avatar ? [{ image: avatar, type: "image/png", name: "avatar.png" }] : [];
  const jpeg = await image.generate({ prompt: portraitPrompt(row, persona, avatar !== null), ...(references.length > 0 ? { references } : {}), size: PORTRAIT_SIZE, signal });
  return { jpeg, fromAvatar: avatar !== null };
}
