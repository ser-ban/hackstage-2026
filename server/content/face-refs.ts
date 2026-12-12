// The face reference of a creator: one image and a note about where it comes from. A talking
// preview is made from it, so a concept that puts the creator on camera can have a preview only
// for a creator listed here. For the fictional example roster the images are generated portraits
// (`kind: "fictional"`). A real person's photo, given with consent, is one more row in
// data/media/people/manifest.json (`kind: "consented"`, the note says who agreed); no code changes.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { FaceReferenceKindSchema, type FaceReferenceKind } from "../../shared/contracts";

export const PEOPLE_FOLDER = path.join("media", "people");
export const PEOPLE_MANIFEST = "manifest.json";
const FILE_NAME = /^[A-Za-z0-9_-]{1,80}\.(jpg|jpeg|png|webp)$/;
const MAX_BYTES = 8 * 1024 * 1024;

export const FaceRowSchema = z.object({
  /** The roster id of the creator (`tiktok:tavo`). */
  creatorId: z.string().min(1),
  file: z.string().regex(FILE_NAME),
  kind: FaceReferenceKindSchema,
  /** Where the image comes from, and for a real person that consent was given. */
  note: z.string().min(1).max(300),
  /** The word the motion prompt calls this person by. Absent: "The person". */
  subject: z.enum(["He", "She"]).optional(),
});
const ManifestSchema = z.object({ people: z.array(z.unknown()) });

export interface FaceReference {
  creatorId: string;
  file: string;
  kind: FaceReferenceKind;
  note: string;
  subject?: "He" | "She";
  /** The image bytes and their media type, as the image model gets them. */
  image: Buffer;
  type: string;
}

export function imageType(file: string): string {
  if (file.endsWith(".png")) return "image/png";
  if (file.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

export class FaceReferences {
  private readonly byCreator = new Map<string, FaceReference>();
  readonly dir: string;

  constructor(dataDir: string | null) {
    this.dir = dataDir ? path.join(dataDir, PEOPLE_FOLDER) : "";
    const manifest = dataDir ? path.join(this.dir, PEOPLE_MANIFEST) : "";
    if (!manifest || !existsSync(manifest)) return;
    try {
      // Rows are judged one by one: a row added by hand with a mistake in it costs only that row.
      for (const row of ManifestSchema.parse(JSON.parse(readFileSync(manifest, "utf8"))).people) {
        const parsed = FaceRowSchema.safeParse(row);
        if (!parsed.success) {
          console.warn("[content] a row of data/media/people/manifest.json is not valid: ignored.", parsed.error.issues[0]?.message ?? "");
          continue;
        }
        const file = path.join(this.dir, parsed.data.file);
        if (!existsSync(file)) {
          console.warn(`[content] face reference ${parsed.data.file} is in the manifest but not on disk: ignored.`);
          continue;
        }
        const image = readFileSync(file);
        if (image.length === 0 || image.length > MAX_BYTES) {
          console.warn(`[content] face reference ${parsed.data.file} has an unexpected size: ignored.`);
          continue;
        }
        // The last row of a creator wins, so a consented photo can replace a generated portrait.
        this.byCreator.set(parsed.data.creatorId, { ...parsed.data, image, type: imageType(parsed.data.file) });
      }
    } catch (error) {
      console.warn("[content] data/media/people/manifest.json could not be read: no face references.", error instanceof Error ? error.message.slice(0, 200) : error);
    }
  }

  get size(): number {
    return this.byCreator.size;
  }

  find(creatorId: string): FaceReference | null {
    return this.byCreator.get(creatorId) ?? null;
  }

  has(file: string): boolean {
    return [...this.byCreator.values()].some((person) => person.file === file);
  }
}
