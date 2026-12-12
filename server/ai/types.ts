// The provider-neutral shape of a model call (docs/05-ai-pipeline.md section 3).
// One function, two adapters: an adapter owns its provider's quirks and nothing else.

// "content_plan" and "studio_plan" are model call 3 (docs/15-content-addon.md section 4), added by CONTENT.
// "preview" is the scene description of a generated preview (layer 2), also added by CONTENT.
// "preview_talk" is the scene of a talking preview, added by CONTENT.
// "posting_times" is the suggestion of when to post an accepted deal's content (server/posting/).
export type ModelTask = "parse" | "rerank" | "content_plan" | "studio_plan" | "preview" | "preview_talk" | "posting_times";
export type ProviderName = "openai" | "anthropic";

export interface ModelRequest {
  task: ModelTask;
  system: string;
  user: string;
  schemaName: string;
  /** A plain JSON Schema object, strict: every property required, additionalProperties false. */
  jsonSchema: Record<string, unknown>;
  maxOutputTokens: number;
  timeoutMs: number;
}

export interface ModelUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface ModelResult<T> {
  /** Already JSON-parsed and validated with zod. */
  data: T;
  provider: ProviderName;
  model: string;
  ms: number;
  usage: ModelUsage | null;
}

/** Exactly three kinds of failure. */
export type ModelErrorKind = "timeout" | "provider_error" | "invalid_output";

export class ModelError extends Error {
  constructor(
    readonly kind: ModelErrorKind,
    message: string,
    /** Time from the start of the attempt to the failure. */
    readonly ms = 0,
  ) {
    super(message);
    this.name = "ModelError";
  }
}

/**
 * What a provider adapter implements. It sends one request with SDK retries off and returns the
 * JSON-parsed output. It throws ModelError("provider_error") for network, 4xx, 5xx, rate limit or
 * refusal, and ModelError("invalid_output") when the answer is not JSON. It must stop when
 * `signal` aborts; the caller turns that into a timeout.
 */
export interface ProviderAdapter {
  readonly name: ProviderName;
  call(input: { request: ModelRequest; model: string; signal: AbortSignal }): Promise<{ data: unknown; usage: ModelUsage | null }>;
}

export interface CallRecord {
  task: ModelTask;
  provider: ProviderName;
  model: string;
  ms: number;
  outcome: "ok" | ModelErrorKind;
  at: string;
}
