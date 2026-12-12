// The two output schemas of the model calls, written by hand as plain JSON Schema objects in the
// strict form both providers share: every property required, additionalProperties false, nullable
// fields as a union, no reliance on minItems or maxItems. Each has a zod twin used to validate
// the answer again. Counts and lengths are enforced in code afterwards.
import { z } from "zod";
import { NICHES, PLATFORMS, TIERS } from "../../shared/constants";

const OUT_OF_SCOPE = ["outside_romania", "no_matching_niche", "not_influencer_marketing"] as const;

export const PARSE_SCHEMA_NAME = "parsed_brief";
export const PARSE_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: [
    "kind", "lang", "title", "summary", "product", "niches", "platforms", "platformStrict", "cities", "audience",
    "budgetCents", "creatorCount", "tiers", "talent", "keywords", "outOfScope",
  ],
  properties: {
    kind: { type: "string", enum: ["brief", "not_a_brief"] },
    lang: { type: "string", enum: ["ro", "en"] },
    title: { type: "string" },
    summary: { type: "string" },
    product: { type: "string" },
    niches: { type: "array", items: { type: "string", enum: [...NICHES] } },
    platforms: { type: "array", items: { type: "string", enum: [...PLATFORMS] } },
    platformStrict: { type: "boolean" },
    cities: { type: "array", items: { type: "string" } },
    audience: { type: ["string", "null"] },
    budgetCents: { type: ["integer", "null"] },
    creatorCount: { type: ["integer", "null"] },
    tiers: { type: "array", items: { type: "string", enum: [...TIERS] } },
    talent: { type: "string", enum: ["creators", "artists", "any"] },
    keywords: { type: "array", items: { type: "string" } },
    outOfScope: { anyOf: [{ type: "string", enum: [...OUT_OF_SCOPE] }, { type: "null" }] },
  },
};

/** What the model may return for call 1, before lengths and counts are cut in code. */
export const ParseOutputSchema = z.object({
  kind: z.enum(["brief", "not_a_brief"]),
  lang: z.enum(["ro", "en"]),
  title: z.string(),
  summary: z.string(),
  product: z.string(),
  niches: z.array(z.enum(NICHES)),
  platforms: z.array(z.enum(PLATFORMS)),
  platformStrict: z.boolean(),
  cities: z.array(z.string()),
  audience: z.string().nullable(),
  budgetCents: z.number().int().nullable(),
  creatorCount: z.number().int().nullable(),
  tiers: z.array(z.enum(TIERS)),
  talent: z.enum(["creators", "artists", "any"]),
  keywords: z.array(z.string()),
  outOfScope: z.enum(OUT_OF_SCOPE).nullable(),
});
export type ParseOutput = z.infer<typeof ParseOutputSchema>;

/** The same 40 aliases for every request, so the provider compiles the schema once. */
export const ALIASES = Array.from({ length: 40 }, (_, i) => `c${String(i + 1).padStart(2, "0")}`);
export const EVIDENCE_REFS = ["bio", "cap1", "cap2", "cap3", "city", "niche", "engagement", "reach"] as const;
export type EvidenceRef = (typeof EVIDENCE_REFS)[number];

const pickJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["id", "reason", "evidence", "caveat"],
  properties: {
    id: { type: "string", enum: ALIASES },
    reason: { type: "string" },
    evidence: { type: "array", items: { type: "string", enum: [...EVIDENCE_REFS] } },
    caveat: { type: ["string", "null"] },
  },
};

export const RERANK_SCHEMA_NAME = "shortlist_picks";
export const RERANK_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["roster", "index"],
  properties: {
    roster: { type: "array", items: pickJsonSchema },
    index: { type: "array", items: pickJsonSchema },
  },
};

const PickSchema = z.object({
  id: z.string(),
  reason: z.string(),
  evidence: z.array(z.enum(EVIDENCE_REFS)),
  caveat: z.string().nullable(),
});
export const RerankOutputSchema = z.object({ roster: z.array(PickSchema), index: z.array(PickSchema) });
export type RerankOutput = z.infer<typeof RerankOutputSchema>;
export type ModelPick = z.infer<typeof PickSchema>;
