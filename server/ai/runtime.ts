// Run-time state of the model step: the mode switch, the call ceiling, the circuit breaker, the
// last calls, and the one provider-neutral function `callModel`. No provider adapter lives here;
// adapters are registered at boot when a key exists. With none, the server is `cache_only` and
// every brief is answered by the plain-code matcher.
import type { z } from "zod";
import type { AdminStats } from "../../shared/contracts";
import {
  ModelError,
  type CallRecord,
  type ModelErrorKind,
  type ModelRequest,
  type ModelResult,
  type ModelTask,
  type ProviderAdapter,
  type ProviderName,
} from "./types";

/** After this many model calls in one process lifetime the server switches itself to cache_only. */
export const CALL_CEILING = 3_000;
/** Two consecutive failed calls (after the retry) within this window open the breaker. */
export const BREAKER_WINDOW_MS = 60_000;
export const BREAKER_OPEN_MS = 60_000;
const BREAKER_FAILURES = 2;
const KEPT_CALLS = 20;

export type AiMode = "live" | "cache_only";

export interface AiRuntimeOptions {
  env?: Record<string, string | undefined>;
  /** Adapters that are ready to call (a key exists). None: the model is never called. */
  adapters?: ProviderAdapter[];
  now?: () => number;
  callCeiling?: number;
}

function providerName(value: string | undefined): ProviderName | null {
  return value === "openai" || value === "anthropic" ? value : null;
}

export class AiRuntime {
  private currentMode: AiMode;
  /** The configured default provider, or null when no key exists for it. Reported by health. */
  readonly provider: ProviderName | null;
  readonly fallbackProvider: ProviderName | null;
  private readonly adapters = new Map<ProviderName, ProviderAdapter>();
  private readonly models: Record<ModelTask, string | null>;
  private readonly now: () => number;
  private readonly callCeiling: number;

  private modelCalls = 0;
  private cacheHits = 0;
  private calls: CallRecord[] = [];
  private breaker: "closed" | "open" = "closed";
  private breakerOpenedAt = 0;
  private trialRunning = false;
  private failureTimes: number[] = [];

  constructor(options: AiRuntimeOptions = {}) {
    const env = options.env ?? {};
    this.now = options.now ?? Date.now;
    this.callCeiling = options.callCeiling ?? CALL_CEILING;
    for (const adapter of options.adapters ?? []) this.adapters.set(adapter.name, adapter);

    const wanted = providerName(env.AI_PROVIDER) ?? "openai";
    const hasKey = Boolean(wanted === "anthropic" ? env.ANTHROPIC_API_KEY : env.OPENAI_API_KEY) || this.adapters.has(wanted);
    this.provider = hasKey ? wanted : null;
    const fallback = providerName(env.AI_FALLBACK_PROVIDER);
    this.fallbackProvider = fallback && this.adapters.has(fallback) ? fallback : null;
    // Model call 3 (content plan, song studio) reuses the rerank model unless AI_CONTENT_MODEL is set.
    const content = env.AI_CONTENT_MODEL || env.AI_RERANK_MODEL || null;
    this.models = { parse: env.AI_PARSE_MODEL || null, rerank: env.AI_RERANK_MODEL || null, content_plan: content, studio_plan: content, preview: content, preview_talk: content, posting_times: content };

    // `live` needs a key, an adapter and both model ids; anything less starts as cache_only.
    this.currentMode = this.configured() && env.AI_MODE !== "cache_only" ? "live" : "cache_only";
    if (env.AI_MODE === "live" && !this.configured()) {
      console.warn("[ai] AI_MODE=live but no provider adapter or model id is configured: starting in cache_only.");
    }
  }

  /** True when a model call could be made at all: an adapter for the provider and both model ids. */
  configured(): boolean {
    return this.provider !== null && this.adapters.has(this.provider) && this.models.parse !== null && this.models.rerank !== null;
  }

  get mode(): AiMode {
    return this.currentMode;
  }

  /** The kill switch. `live` only takes effect when the model step is configured. */
  setMode(mode: AiMode): AiMode {
    this.currentMode = mode === "live" && this.configured() && this.modelCalls < this.callCeiling ? "live" : "cache_only";
    return this.currentMode;
  }

  /** Should this request try the model? False in cache_only, while the breaker is open, past the ceiling. */
  shouldCallModel(): boolean {
    if (this.currentMode !== "live" || !this.configured()) return false;
    if (this.breaker === "open") {
      // After the open period one trial call goes through; it closes or re-opens the breaker.
      if (this.now() - this.breakerOpenedAt < BREAKER_OPEN_MS || this.trialRunning) return false;
      this.trialRunning = true;
    }
    return true;
  }

  /**
   * A call that shouldCallModel() let through and that was then never made (a step before it
   * failed): the trial slot of an open breaker is given back, and the breaker learns nothing.
   */
  releaseCall(): void {
    if (this.breaker === "open") this.trialRunning = false;
  }

  /** Reports how a pipeline call ended after its retry. Drives the breaker. */
  recordOutcome(ok: boolean): void {
    const now = this.now();
    if (this.breaker === "open") {
      this.trialRunning = false;
      if (ok) {
        this.breaker = "closed";
        this.failureTimes = [];
      } else {
        this.breakerOpenedAt = now;
      }
      return;
    }
    if (ok) {
      this.failureTimes = [];
      return;
    }
    this.failureTimes = [...this.failureTimes.filter((at) => now - at < BREAKER_WINDOW_MS), now];
    if (this.failureTimes.length >= BREAKER_FAILURES) {
      this.breaker = "open";
      this.breakerOpenedAt = now;
      this.failureTimes = [];
      console.warn("[ai] circuit breaker open for 60 s: answering from the cache and the plain-code matcher.");
    }
  }

  recordCacheHit(): void {
    this.cacheHits += 1;
  }

  /** The provider of the single retry: the fallback provider if one is set, else the same one. */
  retryProvider(): ProviderName | null {
    return this.fallbackProvider ?? this.provider;
  }

  /**
   * The one provider-neutral model call. Resolves with data that passed the zod schema, or throws a
   * ModelError of exactly one of three kinds. Never retries: the retry rule belongs to the call site.
   */
  async callModel<S extends z.ZodTypeAny>(
    request: ModelRequest,
    schema: S,
    target: ProviderName | null = this.provider,
  ): Promise<ModelResult<z.infer<S>>> {
    const adapter = target ? this.adapters.get(target) : undefined;
    const model = this.models[request.task];
    if (!adapter || !target || !model) throw new ModelError("provider_error", "No provider adapter or model id is configured.");

    const started = this.now();
    const finish = (outcome: "ok" | ModelErrorKind) => {
      const ms = Math.max(0, this.now() - started);
      this.calls = [...this.calls, { task: request.task, provider: target, model, ms, outcome, at: new Date(this.now()).toISOString() }].slice(-KEPT_CALLS);
      return ms;
    };

    this.modelCalls += 1;
    if (this.modelCalls >= this.callCeiling && this.currentMode === "live") {
      this.currentMode = "cache_only";
      console.warn(`[ai] ${this.callCeiling} model calls in this process: switched to cache_only.`);
    }

    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new ModelError("timeout", `No answer within ${request.timeoutMs} ms.`));
      }, request.timeoutMs);
    });

    try {
      const answer = await Promise.race([adapter.call({ request, model, signal: controller.signal }), timeout]);
      const parsed = schema.safeParse(answer.data);
      if (!parsed.success) {
        const where = parsed.error.issues.slice(0, 3).map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
        throw new ModelError("invalid_output", `The output does not match the schema (${where}).`);
      }
      const ms = finish("ok");
      return { data: parsed.data, provider: target, model, ms, usage: answer.usage };
    } catch (error) {
      const kind: ModelErrorKind = error instanceof ModelError ? error.kind : controller.signal.aborted ? "timeout" : "provider_error";
      const ms = finish(kind);
      throw new ModelError(kind, error instanceof Error ? error.message : "The provider call failed.", ms);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  stats(): AdminStats {
    return { calls: [...this.calls], breaker: this.breaker, cacheHits: this.cacheHits, modelCalls: this.modelCalls };
  }
}
