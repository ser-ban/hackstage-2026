// The two call sites: each owns its timeout, its single retry and what counts as failure
// (docs/05-ai-pipeline.md section 6). Both resolve to null when the model step did not produce a
// usable answer; the caller then answers from the plain-code matcher.
import type { ParsedBrief } from "../../shared/contracts";
import { ParsedBriefSchema } from "../../shared/contracts";
import { normalizeText } from "../../shared/format";
import { EMPTY_BRIEF } from "../match/parser";
import { PARSE_SYSTEM, parseUser, RERANK_SYSTEM } from "./prompts";
import type { AiRuntime } from "./runtime";
import {
  PARSE_JSON_SCHEMA,
  PARSE_SCHEMA_NAME,
  ParseOutputSchema,
  RERANK_JSON_SCHEMA,
  RERANK_SCHEMA_NAME,
  RerankOutputSchema,
  type ParseOutput,
  type RerankOutput,
} from "./schemas";
import { ModelError, type ProviderName } from "./types";

export interface CallTimeouts {
  /** Call 1: first attempt, then the one retry. */
  parseMs: number;
  parseRetryMs: number;
  /** Call 2: first attempt; a failure that arrived within `rerankRetryWithinMs` may retry inside `rerankTotalMs`. */
  rerankMs: number;
  rerankRetryWithinMs: number;
  rerankTotalMs: number;
}

export const DEFAULT_TIMEOUTS: CallTimeouts = {
  parseMs: 3_500,
  parseRetryMs: 2_500,
  rerankMs: 8_000,
  rerankRetryWithinMs: 4_000,
  rerankTotalMs: 12_000,
};

const PARSE_MAX_TOKENS = 500;
const RERANK_MAX_TOKENS = 1_400;

const unique = <T>(items: T[]): T[] => [...new Set(items)];
const cut = (text: string, max: number): string => {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : clean.slice(0, max).trimEnd();
};

/** Cuts the model's parse output to the limits of the contract. Counts and lengths are code's job. */
export function toParsedBrief(output: ParseOutput): ParsedBrief {
  if (output.kind === "not_a_brief") return { ...EMPTY_BRIEF, lang: output.lang };
  const audience = output.audience ? cut(output.audience, 60) : "";
  return ParsedBriefSchema.parse({
    kind: "brief",
    lang: output.lang,
    title: cut(output.title, 60),
    summary: cut(output.summary, 200),
    product: cut(output.product, 80),
    niches: unique(output.niches).slice(0, 3),
    platforms: unique(output.platforms).slice(0, 3),
    platformStrict: output.platformStrict && output.platforms.length > 0,
    cities: unique(output.cities.map((city) => city.trim()).filter(Boolean)).slice(0, 4),
    audience: audience === "" ? null : audience,
    budgetCents: output.budgetCents !== null && output.budgetCents > 0 ? output.budgetCents : null,
    creatorCount: output.creatorCount !== null && output.creatorCount >= 1 && output.creatorCount <= 20 ? output.creatorCount : null,
    tiers: unique(output.tiers).slice(0, 4),
    talent: output.talent,
    keywords: unique(output.keywords.map((word) => normalizeText(word).trim()).filter(Boolean)).slice(0, 8),
    outOfScope: output.outOfScope,
  });
}

/** Call 1 with its single retry. Null: fall back to the heuristic parser. */
export async function parseWithModel(
  ai: AiRuntime,
  text: string,
  timeouts: CallTimeouts = DEFAULT_TIMEOUTS,
): Promise<{ brief: ParsedBrief; provider: ProviderName } | null> {
  const request = {
    task: "parse" as const,
    system: PARSE_SYSTEM,
    user: parseUser(text),
    schemaName: PARSE_SCHEMA_NAME,
    jsonSchema: PARSE_JSON_SCHEMA,
    maxOutputTokens: PARSE_MAX_TOKENS,
  };
  // Retry on timeout, provider_error or invalid_output; the retry goes to the fallback provider if one is set.
  const attempts: Array<{ timeoutMs: number; target: ProviderName | null }> = [
    { timeoutMs: timeouts.parseMs, target: ai.provider },
    { timeoutMs: timeouts.parseRetryMs, target: ai.retryProvider() },
  ];
  for (const attempt of attempts) {
    try {
      const result = await ai.callModel({ ...request, timeoutMs: attempt.timeoutMs }, ParseOutputSchema, attempt.target);
      const brief = toParsedBrief(result.data);
      ai.recordOutcome(true);
      return { brief, provider: result.provider };
    } catch (error) {
      if (!(error instanceof ModelError)) console.error("[ai] parse: the output could not be used.", error);
    }
  }
  ai.recordOutcome(false);
  return null;
}

/** Call 2 with its single retry. Null: fall back to the naive order with template reasons. */
export async function rerankWithModel(
  ai: AiRuntime,
  user: string,
  timeouts: CallTimeouts = DEFAULT_TIMEOUTS,
): Promise<{ output: RerankOutput; provider: ProviderName } | null> {
  const request = {
    task: "rerank" as const,
    system: RERANK_SYSTEM,
    user,
    schemaName: RERANK_SCHEMA_NAME,
    jsonSchema: RERANK_JSON_SCHEMA,
    maxOutputTokens: RERANK_MAX_TOKENS,
  };
  const started = Date.now();
  try {
    const result = await ai.callModel({ ...request, timeoutMs: timeouts.rerankMs }, RerankOutputSchema);
    ai.recordOutcome(true);
    return { output: result.data, provider: result.provider };
  } catch (error) {
    // A timeout is not retried. A fast provider_error or invalid_output may retry inside the total.
    const fast = error instanceof ModelError && error.kind !== "timeout" && Date.now() - started <= timeouts.rerankRetryWithinMs;
    const left = timeouts.rerankTotalMs - (Date.now() - started);
    if (fast && left > 0) {
      try {
        const result = await ai.callModel({ ...request, timeoutMs: left }, RerankOutputSchema, ai.retryProvider());
        ai.recordOutcome(true);
        return { output: result.data, provider: result.provider };
      } catch {
        // falls through to the fallback
      }
    }
  }
  ai.recordOutcome(false);
  return null;
}
