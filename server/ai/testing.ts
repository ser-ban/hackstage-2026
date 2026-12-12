// A scripted adapter for tests. It makes no network call. Not registered by the server.
import { ModelError, type ModelRequest, type ProviderAdapter, type ProviderName } from "./types";

export type FakeStep =
  | { kind: "ok"; data: unknown; delayMs?: number }
  | { kind: "hang" }
  | { kind: "provider_error"; delayMs?: number }
  | { kind: "invalid_json"; delayMs?: number };

export interface FakeAdapter extends ProviderAdapter {
  requests: ModelRequest[];
}

/** Answers with the steps in order; the last step repeats. */
export function fakeAdapter(steps: FakeStep[], name: ProviderName = "openai"): FakeAdapter {
  let at = 0;
  const requests: ModelRequest[] = [];
  return {
    name,
    requests,
    async call({ request, signal }) {
      requests.push(request);
      const step = steps[Math.min(at, steps.length - 1)];
      at += 1;
      if (step.kind === "hang") {
        return new Promise<never>((_, reject) => {
          signal.addEventListener("abort", () => reject(new Error("aborted")));
        });
      }
      if (step.delayMs) await new Promise((resolve) => setTimeout(resolve, step.delayMs));
      if (step.kind === "provider_error") throw new ModelError("provider_error", "The provider answered 500.");
      if (step.kind === "invalid_json") throw new ModelError("invalid_output", "The output is not JSON.");
      return { data: step.data, usage: { inputTokens: 10, outputTokens: 5 } };
    },
  };
}

export const FAKE_ENV = { AI_PROVIDER: "openai", AI_PARSE_MODEL: "fake-parse-model", AI_RERANK_MODEL: "fake-rerank-model" };
