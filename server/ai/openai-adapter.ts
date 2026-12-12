// The OpenAI adapter: Chat Completions with a strict JSON Schema response format.
// Written from the SDK's README and type definitions (openai 6.x) and the Structured Outputs guide:
// maxRetries 0, an explicit per-request timeout, `response_format: { type: "json_schema",
// json_schema: { name, schema, strict: true } }`, a refusal in `message.refusal`, truncation as
// `finish_reason: "length"`. No SDK zod helper: the schema is a plain object and the result is
// validated again with zod by the caller.
//
// Provider quirks owned here: models differ in which sampling and reasoning parameters they take.
// The adapter starts with a low temperature and reasoning at the lowest setting, and when the API
// answers 400 naming one of those parameters it steps that parameter down or drops it, then
// remembers the result for the model. No model id is written in this file.
import OpenAI from "openai";
import { ModelError, type ModelRequest, type ProviderAdapter } from "./types";

type Effort = "none" | "minimal" | "low";
const EFFORT_LADDER: Array<Effort | null> = ["none", "minimal", "low", null];
const TEMPERATURE = 0.2;
/** Room for hidden reasoning tokens when a model cannot switch reasoning fully off. */
const REASONING_HEADROOM_TOKENS = 1_500;

interface Settings {
  temperature: boolean;
  /** Index into EFFORT_LADDER; the last entry means the parameter is not sent. */
  effortAt: number;
}

export interface OpenAiAdapter extends ProviderAdapter {
  /** The parameters settled for a model so far, for the probe's report. */
  settingsFor(model: string): { temperature: number | null; reasoningEffort: string | null };
}

export function createOpenAiAdapter(options: { apiKey: string; baseURL?: string }): OpenAiAdapter {
  const client = new OpenAI({ apiKey: options.apiKey, baseURL: options.baseURL, maxRetries: 0, timeout: 15_000 });
  const settled = new Map<string, Settings>();
  const settingsOf = (model: string): Settings => {
    let s = settled.get(model);
    if (!s) {
      s = { temperature: true, effortAt: 0 };
      settled.set(model, s);
    }
    return s;
  };

  async function once(request: ModelRequest, model: string, signal: AbortSignal, s: Settings) {
    const effort = EFFORT_LADDER[s.effortAt];
    return client.chat.completions.create(
      {
        model,
        messages: [
          { role: "system", content: request.system },
          { role: "user", content: request.user },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: request.schemaName, schema: request.jsonSchema, strict: true },
        },
        max_completion_tokens: request.maxOutputTokens + (effort === "none" || effort === null ? 0 : REASONING_HEADROOM_TOKENS),
        ...(s.temperature ? { temperature: TEMPERATURE } : {}),
        ...(effort ? { reasoning_effort: effort } : {}),
      },
      { signal, timeout: request.timeoutMs, maxRetries: 0 },
    );
  }

  return {
    name: "openai",

    settingsFor(model) {
      const s = settingsOf(model);
      return { temperature: s.temperature ? TEMPERATURE : null, reasoningEffort: EFFORT_LADDER[s.effortAt] };
    },

    async call({ request, model, signal }) {
      const s = settingsOf(model);
      // At most a handful of fast 400s while the parameters of a new model are found.
      for (let attempt = 0; attempt < 6; attempt += 1) {
        try {
          const completion = await once(request, model, signal, s);
          const choice = completion.choices[0];
          if (!choice) throw new ModelError("provider_error", "The provider returned no choice.");
          if (choice.message.refusal) throw new ModelError("provider_error", "The model refused the request.");
          if (choice.finish_reason === "length") throw new ModelError("invalid_output", "The output was cut at the token limit.");
          if (choice.finish_reason === "content_filter") throw new ModelError("provider_error", "The output was filtered.");
          const text = choice.message.content;
          if (!text) throw new ModelError("invalid_output", "The output is empty.");
          let data: unknown;
          try {
            data = JSON.parse(text);
          } catch {
            throw new ModelError("invalid_output", "The output is not JSON.");
          }
          const usage = completion.usage
            ? { inputTokens: completion.usage.prompt_tokens, outputTokens: completion.usage.completion_tokens }
            : null;
          return { data, usage };
        } catch (error) {
          if (error instanceof ModelError) throw error;
          if (signal.aborted || error instanceof OpenAI.APIConnectionTimeoutError || error instanceof OpenAI.APIUserAbortError) {
            throw new ModelError("timeout", "The provider did not answer in time.");
          }
          if (error instanceof OpenAI.BadRequestError) {
            const about = `${error.param ?? ""} ${error.message}`.toLowerCase();
            if (s.temperature && about.includes("temperature")) {
              s.temperature = false;
              continue;
            }
            if (s.effortAt < EFFORT_LADDER.length - 1 && about.includes("reasoning")) {
              s.effortAt += 1;
              continue;
            }
          }
          if (error instanceof OpenAI.APIError) {
            throw new ModelError("provider_error", `The provider answered ${error.status ?? "an error"}: ${error.message.slice(0, 200)}`);
          }
          throw new ModelError("provider_error", error instanceof Error ? error.message.slice(0, 200) : "The provider call failed.");
        }
      }
      throw new ModelError("provider_error", "The model rejects the request parameters.");
    },
  };
}
