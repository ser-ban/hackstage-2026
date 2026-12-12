// What every route file receives, plus the error envelope helpers.
import type { z } from "zod";
import type { BriefPipeline } from "./ai/pipeline";
import type { AiRuntime } from "./ai/runtime";
import type { Matcher } from "./match/matcher";
import type { Dataset } from "./store/dataset";
import type { LikenessStore } from "./store/likeness";
import type { OfferStore } from "./store/offers";

export interface AppContext {
  dataset: Dataset;
  matcher: Matcher;
  store: OfferStore;
  /** Likeness and consent: what each signed creator agreed to, as the label records it. */
  likeness: LikenessStore;
  bootId: string;
  startedAtMs: number;
  sha: string;
  ai: AiRuntime;
  pipeline: BriefPipeline;
  adminToken: string | null;
  /** Hold instant answers of the brief endpoints to their minimum duration, so the visual can play. */
  holdResults: boolean;
  production: boolean;
}

/** Thrown by routes; the error handler turns it into the ApiError envelope. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export function envelope(code: string, message: string, details?: Record<string, unknown>) {
  return { error: details === undefined ? { code, message } : { code, message, details } };
}

/** Parses a request body with its schema; a failure is 400 invalid_request. */
export function parseBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new HttpError(400, "invalid_request", "The request does not match the contract.", {
      issues: result.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
    });
  }
  return result.data;
}

/**
 * Validates a response with its schema. Development: a mismatch throws (fail loudly).
 * Production, or `lenient` (the brief endpoints, which never answer 5xx): log and send.
 */
export function checked<S extends z.ZodTypeAny>(
  ctx: AppContext,
  schema: S,
  data: z.infer<S>,
  where: string,
  lenient = false,
): z.infer<S> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const summary = result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
  console.error(`[contract] response of ${where} does not match its schema: ${summary}`);
  if (ctx.production || lenient) return data;
  throw new Error(`Response of ${where} does not match its schema: ${summary}`);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
