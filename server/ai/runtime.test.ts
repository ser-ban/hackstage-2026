import { describe, expect, it } from "vitest";
import { z } from "zod";
import { AdminStatsSchema } from "../../shared/contracts";
import { AiRuntime, BREAKER_OPEN_MS } from "./runtime";
import { FAKE_ENV, fakeAdapter } from "./testing";
import { ModelError, type ModelRequest } from "./types";

const request: ModelRequest = {
  task: "parse", system: "s", user: "u", schemaName: "x", jsonSchema: { type: "object" }, maxOutputTokens: 100, timeoutMs: 30,
};
const schema = z.object({ answer: z.string() });
const kindOf = async (p: Promise<unknown>) => p.then(() => "ok", (e: unknown) => (e instanceof ModelError ? e.kind : "other"));

describe("mode", () => {
  it("no key: cache_only, and live cannot be switched on", () => {
    const ai = new AiRuntime({ env: {} });
    expect(ai.mode).toBe("cache_only");
    expect(ai.provider).toBeNull();
    expect(ai.setMode("live")).toBe("cache_only");
    expect(ai.shouldCallModel()).toBe(false);
  });

  it("a key without an adapter or model ids still starts in cache_only", () => {
    const ai = new AiRuntime({ env: { OPENAI_API_KEY: "x", AI_MODE: "live" } });
    expect(ai.provider).toBe("openai");
    expect(ai.mode).toBe("cache_only");
    expect(ai.configured()).toBe(false);
  });

  it("configured: live by default, switchable at run time", () => {
    const ai = new AiRuntime({ env: FAKE_ENV, adapters: [fakeAdapter([{ kind: "ok", data: { answer: "a" } }])] });
    expect(ai.mode).toBe("live");
    expect(ai.shouldCallModel()).toBe(true);
    expect(ai.setMode("cache_only")).toBe("cache_only");
    expect(ai.shouldCallModel()).toBe(false);
    expect(ai.setMode("live")).toBe("live");
    expect(new AiRuntime({ env: { ...FAKE_ENV, AI_MODE: "cache_only" }, adapters: [fakeAdapter([{ kind: "hang" }])] }).mode).toBe("cache_only");
  });
});

describe("callModel: one function, three error kinds", () => {
  it("returns validated data and records the call", async () => {
    const ai = new AiRuntime({ env: FAKE_ENV, adapters: [fakeAdapter([{ kind: "ok", data: { answer: "a", extra: 1 } }])] });
    const result = await ai.callModel(request, schema);
    expect(result).toMatchObject({ data: { answer: "a" }, provider: "openai", model: "fake-parse-model", usage: { inputTokens: 10, outputTokens: 5 } });
    const stats = AdminStatsSchema.parse(ai.stats());
    expect(stats.modelCalls).toBe(1);
    expect(stats.calls).toHaveLength(1);
    expect(stats.calls[0]).toMatchObject({ task: "parse", provider: "openai", model: "fake-parse-model", outcome: "ok" });
  });

  it("timeout, provider_error, invalid_output", async () => {
    const ai = new AiRuntime({
      env: FAKE_ENV,
      adapters: [fakeAdapter([{ kind: "hang" }, { kind: "provider_error" }, { kind: "invalid_json" }, { kind: "ok", data: { wrong: true } }])],
    });
    expect(await kindOf(ai.callModel(request, schema))).toBe("timeout");
    expect(await kindOf(ai.callModel(request, schema))).toBe("provider_error");
    expect(await kindOf(ai.callModel(request, schema))).toBe("invalid_output");
    expect(await kindOf(ai.callModel(request, schema))).toBe("invalid_output");
    expect(ai.stats().calls.map((call) => call.outcome)).toEqual(["timeout", "provider_error", "invalid_output", "invalid_output"]);
    expect(await kindOf(new AiRuntime({ env: {} }).callModel(request, schema))).toBe("provider_error");
  });

  it("keeps the last 20 calls", async () => {
    const ai = new AiRuntime({ env: FAKE_ENV, adapters: [fakeAdapter([{ kind: "ok", data: { answer: "a" } }])] });
    for (let i = 0; i < 23; i += 1) await ai.callModel(request, schema);
    expect(AdminStatsSchema.parse(ai.stats())).toMatchObject({ modelCalls: 23 });
    expect(ai.stats().calls).toHaveLength(20);
  });
});

describe("call ceiling", () => {
  it("switches to cache_only at the ceiling, and live cannot be switched back on", async () => {
    const ai = new AiRuntime({ env: FAKE_ENV, adapters: [fakeAdapter([{ kind: "ok", data: { answer: "a" } }])], callCeiling: 3 });
    await ai.callModel(request, schema);
    await ai.callModel(request, schema);
    expect(ai.mode).toBe("live");
    await ai.callModel(request, schema);
    expect(ai.mode).toBe("cache_only");
    expect(ai.shouldCallModel()).toBe(false);
    expect(ai.setMode("live")).toBe("cache_only");
  });
});

describe("circuit breaker", () => {
  it("two failed calls within 60 s open it for 60 s; one trial call closes or re-opens it", () => {
    let now = 1_000_000;
    const ai = new AiRuntime({ env: FAKE_ENV, adapters: [fakeAdapter([{ kind: "hang" }])], now: () => now });
    ai.recordOutcome(false);
    expect(ai.stats().breaker).toBe("closed");
    ai.recordOutcome(true);
    ai.recordOutcome(false);
    expect(ai.stats().breaker).toBe("closed");
    now += 61_000;
    ai.recordOutcome(false);
    expect(ai.stats().breaker).toBe("closed");
    now += 5_000;
    ai.recordOutcome(false);
    expect(ai.stats().breaker).toBe("open");
    expect(ai.shouldCallModel()).toBe(false);

    now += BREAKER_OPEN_MS;
    expect(ai.shouldCallModel()).toBe(true);
    expect(ai.shouldCallModel()).toBe(false);
    ai.recordOutcome(false);
    expect(ai.stats().breaker).toBe("open");
    expect(ai.shouldCallModel()).toBe(false);

    now += BREAKER_OPEN_MS;
    expect(ai.shouldCallModel()).toBe(true);
    ai.recordOutcome(true);
    expect(ai.stats().breaker).toBe("closed");
    expect(ai.shouldCallModel()).toBe(true);
  });
});
