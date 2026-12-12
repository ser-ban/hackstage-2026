// A voice and a persona for every fictional creator of the example roster, as data
// (data/voices.json): which stock voice speaks their lines, a two- or three-word delivery note, a
// short persona note, and how a generated portrait should present them. Written once by
// server/content/warm-personas.ts; no code guesses any of it at run time. A creator who is not in
// the file has no voice of their own and no persona: then the voice of the environment speaks,
// as before, and the plan is written from the bio and captions alone.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

export const VOICES_FILE = "voices.json";
/** The value of `voice` for the creator whose voice was cloned from a sample: the voice of the environment. */
export const CLONED_VOICE = "cloned";

export const PersonaSchema = z.object({
  /** A stock voice id of the speech provider, or `cloned` for the voice of the environment. */
  voice: z.string().min(1),
  /** Two or three words on how the lines are said: "warm, quick". */
  delivery: z.string().min(1).max(40),
  /** How this creator talks and what about, in English, for the prompt that writes their words. */
  persona: z.string().min(1).max(140),
  /** The word a prompt calls this person by. */
  subject: z.enum(["She", "He"]),
  /** The age band the bio implies. */
  age: z.enum(["20s", "30s", "40s", "50s", "60s"]),
});
export type Persona = z.infer<typeof PersonaSchema>;

export const StockVoiceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  presentation: z.enum(["woman", "man"]),
  /** Which ages the voice is given to. */
  ages: z.enum(["younger", "older"]),
  note: z.string().min(1),
});
export type StockVoice = z.infer<typeof StockVoiceSchema>;

export const VoicesFileSchema = z.object({
  note: z.string().optional(),
  voices: z.array(StockVoiceSchema),
  creators: z.record(PersonaSchema),
});
export type VoicesFile = z.infer<typeof VoicesFileSchema>;

export class Personas {
  private readonly byCreator = new Map<string, Persona>();
  readonly voices: StockVoice[] = [];

  constructor(dataDir: string | null) {
    const file = dataDir ? path.join(dataDir, VOICES_FILE) : "";
    if (!file || !existsSync(file)) return;
    try {
      const parsed = VoicesFileSchema.parse(JSON.parse(readFileSync(file, "utf8")));
      this.voices.push(...parsed.voices);
      for (const [creatorId, persona] of Object.entries(parsed.creators)) this.byCreator.set(creatorId, persona);
    } catch (error) {
      console.warn("[content] data/voices.json could not be read: no creator has a voice or a persona of their own.", error instanceof Error ? error.message.slice(0, 200) : error);
    }
  }

  get size(): number {
    return this.byCreator.size;
  }

  find(creatorId: string): Persona | null {
    return this.byCreator.get(creatorId) ?? null;
  }

  /**
   * The stock voice of this creator, or null: no row, or the cloned voice of the environment
   * (then the adapter's own voice speaks and the page says "cloned").
   */
  stockVoice(creatorId: string): { id: string; delivery: string } | null {
    const persona = this.byCreator.get(creatorId);
    return persona && persona.voice !== CLONED_VOICE ? { id: persona.voice, delivery: persona.delivery } : null;
  }
}
