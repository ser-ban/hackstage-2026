// The face reference of a creator: one image and a note about where it comes from. A talking
// preview is made from it, so a concept that puts the creator on camera can have a preview only
// for a creator listed here. For the fictional example roster the images are generated portraits
// (`kind: "fictional"`). A real person's photo, given with consent, is one more row in
// data/media/people/manifest.json (`kind: "consented"`, the note says who agreed); no code changes.
//
// A second folder holds the portraits made on demand (portrait.ts): <DATA_DIR>/people/, with a
// manifest of the same shape. It is read at boot and written when a portrait is made, so a
// fictional creator keeps the face they were given. Only `fictional` rows are read from it, and a
// row of the repository always wins over a row of that folder.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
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
  /** True for a portrait made on demand and kept under DATA_DIR, not in the repository. */
  runtime?: boolean;
}

export function imageType(file: string): string {
  if (file.endsWith(".png")) return "image/png";
  if (file.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

export class FaceReferences {
  private readonly byCreator = new Map<string, FaceReference>();
  readonly dir: string;
  /** Where portraits made on demand are kept, or "" when there is no such folder. */
  readonly runtimeDir: string;

  constructor(dataDir: string | null, runtimeDir: string | null = null) {
    this.dir = dataDir ? path.join(dataDir, PEOPLE_FOLDER) : "";
    this.runtimeDir = runtimeDir ?? "";
    // The folder of made portraits first, so that a row of the repository replaces it.
    if (this.runtimeDir) this.read(this.runtimeDir, true);
    if (this.dir) this.read(this.dir, false);
  }

  private read(dir: string, runtime: boolean): void {
    const manifest = path.join(dir, PEOPLE_MANIFEST);
    const where = runtime ? "the folder of made portraits" : "data/media/people/manifest.json";
    if (!existsSync(manifest)) return;
    try {
      // Rows are judged one by one: a row added by hand with a mistake in it costs only that row.
      for (const row of ManifestSchema.parse(JSON.parse(readFileSync(manifest, "utf8"))).people) {
        const parsed = FaceRowSchema.safeParse(row);
        if (!parsed.success) {
          console.warn(`[content] a row of ${where} is not valid: ignored.`, parsed.error.issues[0]?.message ?? "");
          continue;
        }
        // A real person's photo is only ever a row of the repository.
        if (runtime && parsed.data.kind !== "fictional") continue;
        const file = path.join(dir, parsed.data.file);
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
        this.byCreator.set(parsed.data.creatorId, { ...parsed.data, image, type: imageType(parsed.data.file), ...(runtime ? { runtime: true } : {}) });
      }
    } catch (error) {
      console.warn(`[content] ${where} could not be read: no face references from it.`, error instanceof Error ? error.message.slice(0, 200) : error);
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

  /** The file name a portrait made on demand for this creator has, before and after it exists. */
  static fileFor(creatorId: string): string {
    return `${creatorId.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70)}.jpg`;
  }

  /** The face reference that is served under this file name, or null. */
  byFile(file: string): FaceReference | null {
    return [...this.byCreator.values()].find((item) => item.file === file) ?? null;
  }

  /**
   * Keeps a portrait made on demand: the creator has this face from now on. With a runtime folder
   * (DATA_DIR) the JPEG and its manifest row are written there and read back at the next boot;
   * without one the portrait lives as long as the process. A creator who already has a face
   * reference keeps it.
   */
  keep(row: { creatorId: string; note: string; subject?: "He" | "She" }, image: Buffer): FaceReference {
    const existing = this.byCreator.get(row.creatorId);
    if (existing) return existing;
    const file = FaceReferences.fileFor(row.creatorId);
    const stored = FaceRowSchema.parse({ creatorId: row.creatorId, file, kind: "fictional", note: row.note, ...(row.subject ? { subject: row.subject } : {}) });
    if (this.runtimeDir) {
      try {
        mkdirSync(this.runtimeDir, { recursive: true });
        writeFileSync(path.join(this.runtimeDir, file), image);
        const manifest = path.join(this.runtimeDir, PEOPLE_MANIFEST);
        let people: unknown[] = [];
        try {
          if (existsSync(manifest)) people = ManifestSchema.parse(JSON.parse(readFileSync(manifest, "utf8"))).people;
        } catch {
          people = [];
        }
        people = [...people.filter((item) => (item as { creatorId?: unknown } | null)?.creatorId !== row.creatorId), stored];
        writeFileSync(`${manifest}.tmp`, `${JSON.stringify({ people }, null, 2)}\n`);
        renameSync(`${manifest}.tmp`, manifest);
      } catch (error) {
        console.warn(`[content] the portrait of ${row.creatorId} could not be written to DATA_DIR; it is kept in memory only.`, error instanceof Error ? error.message.slice(0, 200) : error);
      }
    }
    const face: FaceReference = { ...stored, image, type: "image/jpeg", runtime: true };
    this.byCreator.set(row.creatorId, face);
    return face;
  }
}
