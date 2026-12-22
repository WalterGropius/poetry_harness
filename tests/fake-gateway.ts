import { Experimental_DecisionMockModelV4, MockLanguageModelV4, simulateReadableStream } from "ai/test";

/**
 * A gateway made of cardboard: the routes run for real, with their real prompts and settings, but every
 * "provider/model" string resolves to a scripted model. No key, no network, no cost.
 */
type LanguageModel = InstanceType<typeof MockLanguageModelV4>;
type Call = Parameters<LanguageModel["doStream"]>[0];
type StreamPart = Awaited<ReturnType<LanguageModel["doStream"]>>["stream"] extends ReadableStream<infer P> ? P : never;

export interface Script {
  /** Streamed text for each streaming call, in order (the last one repeats); an Error is thrown; "hang" never answers. */
  stream?: (string | Error | "hang")[];
  /** The same for calls that return in one piece (repairs, remixes). */
  generate?: (string | Error | "hang")[];
  /** Break the stream with this error after the text. */
  breakWith?: Error;
  decide?: Error | ((questions: string[]) => Record<string, unknown>);
}

const usage = { inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 20, text: 20, reasoning: undefined } };
const finishReason = { unified: "stop" as const, raw: undefined };
const until = (signal?: AbortSignal) => new Promise<never>((_, no) => (signal?.aborted ? no(signal.reason) : signal?.addEventListener("abort", () => no(signal.reason), { once: true })));

export function fakeGateway(script: Script) {
  const calls: { id: string; kind: "stream" | "generate"; options: Call }[] = [];
  let streams = 0;
  let generations = 0;
  const next = async (list: Script["stream"], k: number, signal?: AbortSignal) => {
    const answer = list?.[Math.min(k, list.length - 1)] ?? new Error("the script has no answer for this call");
    if (answer === "hang") return until(signal);
    if (answer instanceof Error) throw answer;
    return answer;
  };
  const languageModel = (id: string) =>
    new MockLanguageModelV4({
      modelId: id,
      doStream: async (options) => {
        calls.push({ id, kind: "stream", options });
        const text = await next(script.stream, streams++, options.abortSignal);
        const chunks: StreamPart[] = [{ type: "stream-start", warnings: [] }, { type: "text-start", id: "t" }];
        for (const delta of text.match(/[\s\S]{1,24}/g) ?? []) chunks.push({ type: "text-delta", id: "t", delta });
        if (script.breakWith) chunks.push({ type: "error", error: script.breakWith });
        else chunks.push({ type: "text-end", id: "t" }, { type: "finish", finishReason, usage });
        return { stream: simulateReadableStream({ chunks, initialDelayInMs: null, chunkDelayInMs: null }) };
      },
      doGenerate: async (options) => {
        calls.push({ id, kind: "generate", options });
        const text = await next(script.generate, generations++, options.abortSignal);
        return { content: [{ type: "text", text }], finishReason, usage, warnings: [] };
      },
    });
  const decisionModel = (id: string) =>
    new Experimental_DecisionMockModelV4({
      modelId: id,
      doDecide: async ({ questions }: { questions: Record<string, unknown> }) => {
        if (!script.decide || script.decide instanceof Error) throw script.decide ?? new Error("no judge");
        return { answers: script.decide(Object.keys(questions)), usage: { inputTokens: 1, outputTokens: 1 }, warnings: [] };
      },
    } as never);
  (globalThis as Record<string, unknown>).AI_SDK_DEFAULT_PROVIDER = { specificationVersion: "v4", languageModel, decisionModel };
  return { calls };
}

export function noGateway() {
  delete (globalThis as Record<string, unknown>).AI_SDK_DEFAULT_PROVIDER;
}

/** What the SDK expects from a model asked for an array of elements. */
export const elements = (xs: unknown[]) => JSON.stringify({ elements: xs });

export const post = (body: unknown, signal?: AbortSignal) => new Request("http://verso.test/api", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal });

export type Event = Record<string, unknown> & { type: string };
export async function events(res: Response): Promise<Event[]> {
  return (await res.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l) as Event);
}
