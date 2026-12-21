import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { POST as compose } from "@/app/api/compose/route";
import { POST as judge } from "@/app/api/judge/route";
import { POST as lens } from "@/app/api/lens/route";
import { POST as remix } from "@/app/api/remix/route";
import { POST as transpose } from "@/app/api/transpose/route";
import { elements, events, fakeGateway, noGateway, post } from "./fake-gateway";

const COUPLET = "Shall I compare thee to a summer's day?\nRough winds do shake the darling buds of May,";
const candidate = (text: string) => ({ text, move: "a plain statement", technique: "device:assonance" });
const next = { mode: "next", lang: "en", k: 2 };
const carry = { source: { text: COUPLET, lang: "en" }, target: { lang: "en" } };
const refused = () => new Error("Payment required");

beforeEach(() => {
  vi.stubEnv("AI_GATEWAY_API_KEY", "test");
  vi.stubEnv("VERSO_OFFLINE", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  noGateway();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("Loom", () => {
  test("streams the poet's candidates, each measured by the engine", async () => {
    const { calls } = fakeGateway({ stream: [elements([candidate("The morning puts its ladder to the wall"), candidate("A kettle sings the winter out of doors")])] });
    const got = await events(await compose(post({ ...next, form: "form:couplet", repair: false })));
    expect(got.map((e) => e.type)).toEqual(["meta", "candidate", "candidate", "done"]);
    expect((got[1].fit as { line: { count: number } }).line.count).toBe(10);
    expect(calls).toHaveLength(1);
    expect(calls[0].id).toBe("anthropic/claude-opus-5.5");
  });

  test("a candidate that misses its slot goes back once, and the better version replaces it", async () => {
    const { calls } = fakeGateway({ stream: [elements([candidate("A ladder")])], generate: [elements([{ n: 1, text: "The morning puts its ladder to the wall" }])] });
    const got = await events(await compose(post({ ...next, k: 1, form: "form:couplet" })));
    expect(got.at(-2)).toMatchObject({ type: "candidate", id: "l0", repaired: true, text: "The morning puts its ladder to the wall" });
    expect(calls.map((c) => c.kind)).toEqual(["stream", "generate"]);
    expect(JSON.stringify(calls[1].options.prompt)).toContain("for 10 syllables");
  });

  test("one candidate too many does not cost the others", async () => {
    fakeGateway({ stream: [elements(["One", "Two", "Three"].map(candidate))] });
    expect((await events(await compose(post(next)))).map((e) => e.text ?? e.type)).toEqual(["meta", "One", "Two", "done"]);
  });

  test("a repair that fails leaves the first version standing", async () => {
    fakeGateway({ stream: [elements([candidate("A ladder")])], generate: [refused()] });
    const got = await events(await compose(post({ ...next, k: 1, form: "form:couplet" })));
    expect(got.map((e) => e.type)).toEqual(["meta", "candidate", "done"]);
  });
});

describe("a model that fails says so", () => {
  const failures = [
    ["refuses the call", { stream: [refused()] }],
    ["breaks off before the first word", { stream: [""], breakWith: refused() }],
  ] as const;
  test.each(failures)("when it %s", async (_, script) => {
    const s = { stream: [...script.stream], breakWith: "breakWith" in script ? script.breakWith : undefined };
    fakeGateway(s);
    expect((await events(await compose(post(next)))).at(-1)).toEqual({ type: "error", message: "Payment required" });
    fakeGateway(s);
    const carried = await events(await transpose(post(carry)));
    expect(carried.map((e) => e.type)).toEqual(["meta", "error"]); // and never the "fit" of a poem that was not written
    fakeGateway(s);
    const reading = await lens(post({ context: { text: COUPLET } }));
    expect(reading.status).toBe(502);
    expect(await reading.json()).toEqual({ error: "Payment required" });
  });

  test("when it answers in prose instead of the format asked for", async () => {
    fakeGateway({ stream: ["I would rather not."] });
    expect((await events(await compose(post(next)))).at(-1)?.type).toBe("error");
    expect((await events(await transpose(post(carry)))).at(-1)?.type).toBe("error");
    expect((await lens(post({ context: { text: COUPLET } }))).status).toBe(502);
  });

  test("when it hangs: the call is cut off at its time limit", async () => {
    vi.stubEnv("VERSO_TIMEOUT_MS", "40");
    fakeGateway({ stream: ["hang"], generate: ["hang"] });
    const slow = /took too long/;
    expect((await events(await compose(post(next)))).at(-1)?.message).toMatch(slow);
    expect((await events(await transpose(post(carry)))).at(-1)?.message).toMatch(slow);
    expect(((await (await lens(post({ context: { text: COUPLET } }))).json()) as { error: string }).error).toMatch(slow);
    expect(((await (await remix(post({ text: COUPLET, op: "invert" }))).json()) as { error: string }).error).toMatch(slow);
  });

  test("in a remix, as JSON the Lab can read", async () => {
    fakeGateway({ generate: [refused()] });
    const res = await remix(post({ text: COUPLET, op: "invert" }));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "Payment required" });
  });

  test("the second reader scores image and freshness", async () => {
    fakeGateway({ decide: (qs) => Object.fromEntries(qs.map((q) => [q, q.startsWith("image") ? { type: "score", score: 1.5, probabilities: { 0: 0, 1: 0.5, 2: 0.5 } } : { type: "boolean", probability: 0.7 }])) });
    expect(await (await judge(post({ candidates: ["a line"] }))).json()).toEqual({ offline: false, model: "typesafe-ai/jev", scores: [{ image: 0.75, fresh: 0.7 }] });
  });

  test("as the second reader it is simply not heard", async () => {
    fakeGateway({ decide: refused() });
    expect(await (await judge(post({ candidates: ["a line"] }))).json()).toEqual({ offline: false, error: "Payment required", scores: [] });
  });
});

describe("Transpose", () => {
  test("a line too many does not cost the poem", async () => {
    fakeGateway({ stream: [elements([{ text: "The tram goes by and takes the light away" }, { text: "And leaves the rails to finish out the day" }, { text: "One more" }])] });
    const got = await events(await transpose(post({ ...carry, repair: false })));
    expect(got.at(-1)?.type).toBe("done");
    expect(got.find((e) => e.type === "fit")?.text).toBe("The tram goes by and takes the light away\nAnd leaves the rails to finish out the day");
  });

  test("a second repair pass that fails keeps what the first one won", async () => {
    // Four lines, all short: the first pass mends two of them, the second pass never answers.
    const source = `${COUPLET}\n\n${COUPLET}`;
    const bad = ["A tram", "A rail", "A lamp", "A door"].map((text) => ({ text }));
    fakeGateway({
      stream: [elements(bad)],
      generate: [elements([{ line: 1, text: "The tram goes by and takes the light away" }, { line: 2, text: "And leaves the rails to finish out the day" }]), refused()],
    });
    const got = await events(await transpose(post({ ...carry, source: { text: source, lang: "en" } })));
    expect(got.filter((e) => e.type === "repair").map((e) => e.i)).toEqual([0, 1]);
    expect(got.find((e) => e.type === "fit")?.text).toContain("The tram goes by and takes the light away");
  });
});

describe("Lens", () => {
  const glyph = (key: string, type: string) => JSON.stringify({ op: "add", path: `/elements/${key}`, value: { type, props: {}, children: [] } });
  const root = JSON.stringify({ op: "add", path: "/root", value: "spread" });

  test("forwards the catalog's glyphs and nothing else", async () => {
    fakeGateway({ stream: [["```jsonl", root, glyph("a", "Margin"), glyph("b", "IframeOfDoom"), '{"not":"a patch"}', '{"op":"add",', "```"].join("\n")] });
    const res = await lens(post({ context: { text: COUPLET } }));
    expect((await res.text()).trim().split("\n")).toEqual([root, glyph("a", "Margin")]);
  });

  test("a reading that breaks off halfway is an error, not a finished reading", async () => {
    fakeGateway({ stream: [`${root}\n${glyph("a", "Margin")}\n`], breakWith: refused() });
    const reader = (await lens(post({ context: { text: COUPLET } }))).body!.getReader();
    const drawn: string[] = [];
    await expect(
      (async () => {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) return;
          drawn.push(new TextDecoder().decode(value));
        }
      })(),
    ).rejects.toThrow("Payment required");
    expect(drawn.join("")).toContain(root);
  });
});

describe("what a call may cost", () => {
  test("every call has a token ceiling, and a reader who leaves stops the model", async () => {
    const { calls } = fakeGateway({ stream: ["hang"] });
    const reader = (await compose(post(next))).body!.getReader();
    await reader.read(); // the "meta" event
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].options.maxOutputTokens).toBe(8000);
    expect(calls[0].options.abortSignal?.aborted).toBe(false);
    await reader.cancel();
    expect(calls[0].options.abortSignal?.aborted).toBe(true);
  });

  test("the ceiling can be lowered from the environment", async () => {
    vi.stubEnv("VERSO_MAX_OUTPUT_TOKENS", "900");
    const { calls } = fakeGateway({ generate: ["A quiet street"] });
    await remix(post({ text: COUPLET, op: "compress" }));
    expect(calls[0].options.maxOutputTokens).toBe(900);
  });

  test("a passing failure is retried, as often as the environment allows", async () => {
    const { APICallError } = await import("ai");
    const busy = new APICallError({ message: "Overloaded", url: "", requestBodyValues: {}, statusCode: 529, isRetryable: true, responseHeaders: { "retry-after-ms": "1" } });
    let fake = fakeGateway({ generate: [busy, "A quiet street"] });
    expect(await (await remix(post({ text: COUPLET, op: "compress" }))).json()).toMatchObject({ text: "A quiet street" });
    vi.stubEnv("VERSO_MAX_RETRIES", "0");
    fake = fakeGateway({ generate: [busy, "A quiet street"] });
    expect((await remix(post({ text: COUPLET, op: "compress" }))).status).toBe(502);
    expect(fake.calls).toHaveLength(1);
  });

  test("a blank or senseless setting means the default", async () => {
    vi.resetModules();
    vi.stubEnv("VERSO_POET_MODEL", "");
    vi.stubEnv("VERSO_READER_MODEL", " anthropic/claude-haiku-5.5 ");
    vi.stubEnv("VERSO_FALLBACK_MODELS", "none");
    vi.stubEnv("VERSO_TIMEOUT_MS", "soon");
    vi.stubEnv("VERSO_MAX_RETRIES", "-1");
    const { MODELS, limits } = await import("@/lib/ai/config");
    expect(MODELS).toMatchObject({ poet: "anthropic/claude-opus-5.5", reader: "anthropic/claude-haiku-5.5", fallbacks: [] });
    expect(limits({ seconds: 5, tokens: 1e9 })).toEqual({ timeout: 5000, maxOutputTokens: 32000, maxRetries: 2 });
  });
});

describe("without a gateway", () => {
  test("the offline twins answer and no model is asked", async () => {
    vi.stubEnv("VERSO_OFFLINE", "1");
    const { calls } = fakeGateway({ stream: [refused()], generate: [refused()] });
    expect((await events(await transpose(post(carry)))).at(-1)?.type).toBe("done");
    expect((await events(await compose(post({ ...next, form: "form:couplet" })))).at(-1)?.type).toBe("done");
    expect((await remix(post({ text: COUPLET, op: "invert" }))).status).toBe(503);
    expect(calls).toHaveLength(0);
  });
});
