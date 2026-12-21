import { streamText } from "ai";
import { z } from "zod";
import { body as readBody } from "@/lib/server/http";
import { LangOrAuto, LangSchema } from "@/lib/server/schemas";
import { gatewayOptions, hasGateway, limits, MODELS } from "@/lib/ai/config";
import { analysisDigest, POET } from "@/lib/ai/prompts";
import { watchStream } from "@/lib/ai/watch";
import { NODES } from "@/lib/atlas/nodes";
import type { Lang } from "@/lib/atlas/types";
import { offlineLensPatches } from "@/lib/genui/offline-spec";
import { lensCatalog } from "@/lib/genui/catalog";
import { fullAnalysis } from "@/lib/server/engine";
import { sleep } from "@/lib/server/ndjson";

export const maxDuration = 120;

const TYPES = new Set(lensCatalog.componentNames);

const LENS_RULES = `You compose a READING of one poem as a generative interface, using only the glyphs below. You are the master in the margin: every word you write is about THIS poem, specific, surprising, teachable. Discovery should feel accidental — point at a technique, name its history once, move on.

OUTPUT FORMAT — JSONL, one RFC 6902 JSON Patch per line, nothing else (no prose, no code fences):
{"op":"add","path":"/root","value":"spread"}
{"op":"add","path":"/elements/spread","value":{"type":"Spread","props":{"title":"…","kicker":"…","columns":"2"},"children":["s1","s2"]}}
{"op":"add","path":"/elements/s1","value":{"type":"Section","props":{"index":"01","title":"…"},"children":["a","b"]}}
Emit the root, then each element right after its parent so the reading assembles while it streams. Every child key must be defined. Every element has "children" (use [] for leaves). Props marked nullable may be null.

GLYPHS:
- Spread {title, kicker|null, columns "1"|"2"|"3"|null} — root. Title = your thesis about the poem in ≤ 8 words.
- Section {index|null, title} — 3 to 5 sections, each with 2–4 glyphs.
- Margin {text, tone "observe"|"praise"|"warn"|"dare"|null} — 1–3 sentences.
- Lines {from, to, mode "text"|"scansion"|"rhyme"|"flow"|null, caption|null} — 1-based line numbers; the engine renders them. Use "flow" to show rap-style rhyme families, "scansion" for stress grids.
- Device {node, lines[], note} — node must be an Atlas id from the list below.
- Lineage {nodes[], caption|null} — 2–6 Atlas ids, oldest first.
- Meter {caption|null}, Pentagon {caption|null}, FlowMap {caption|null} — engine instruments.
- Quote {text, source} — ≤ 2 lines of public-domain verse you know verbatim; otherwise don't.
- Compare {left, right, leftLabel, rightLabel} — a line vs a rewrite that shows one technique.
- Exercise {title, prompt, form|null} — a 10-minute exercise from this poem.
- Fork {question, options[{label, op "transpose"|"remix"|"loom"|"atlas", arg}]} — finish with one Fork. transpose arg = "lang|register-id" (registers: contemporary-rap, boom-bap, elizabethan, symbolist, romantic, poetism, folk, plain, spoken-word, imagist, baroque); remix arg ∈ reverse, mirror, erasure, cento, compress, explode, invert.

Trust the ENGINE FACTS for counts, stresses and rhymes; never contradict them, but you may interpret them (e.g. why a line breaks the metre).`;

// The stream hook may send more than this (its own bookkeeping); only these fields are read.
const Body = z.looseObject({
  prompt: z.string().max(800).optional(),
  context: z
    .looseObject({ text: z.string().max(20000).optional(), lang: LangOrAuto.optional(), ui: LangSchema.optional(), title: z.string().max(300).optional(), author: z.string().max(300).optional() })
    .optional(),
});

export async function POST(req: Request) {
  const parsed = await readBody(req, Body);
  if (!parsed.ok) return parsed.res;
  const body = parsed.data;
  const ctx = body.context ?? {};
  const text = (ctx.text ?? "").slice(0, 12000);
  if (!text.trim()) return Response.json({ error: "empty" }, { status: 400 });
  const ui: Lang = ctx.ui ?? "en";
  const { analysis, lit } = fullAnalysis(text, ctx.lang ?? "auto", { title: ctx.title, author: ctx.author });
  const enc = new TextEncoder();

  if (!hasGateway()) {
    const patches = offlineLensPatches(analysis, ui, NODES, lit, ctx.title);
    let gone = false;
    const stream = new ReadableStream<Uint8Array>({
      async start(c) {
        for (const p of patches) {
          if (gone) return;
          c.enqueue(enc.encode(JSON.stringify(p) + "\n"));
          await sleep(70);
        }
        if (!gone) c.close();
      },
      cancel() {
        gone = true;
      },
    });
    return new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8", "x-verso-offline": "1" } });
  }

  // Atlas ids the reader may cite: what the engine lit, their neighbours, and the core canon.
  const allowed = new Set<string>(lit);
  for (const id of lit) NODES.find((n) => n.id === id)?.links.forEach((l) => allowed.add(l));
  NODES.filter((n) => n.kind === "poet" || n.kind === "movement").forEach((n) => allowed.add(n.id));
  const atlasList = NODES.filter((n) => allowed.has(n.id))
    .map((n) => `${n.id} (${n.kind}: ${n.label.en})`)
    .join(", ");
  const langName = { en: "English", fr: "French", cs: "Czech" }[ui];

  const watch = watchStream("lens");
  // The reader closing the page must stop the model as well.
  const gone = new AbortController();
  const result = streamText({
    model: MODELS.reader,
    instructions: `${POET}\n\n${LENS_RULES}\n\nATLAS IDS: ${atlasList}`,
    prompt: `Write every visible string of the reading in ${langName} (the reader's interface language), quoting the poem in its own language.${body.prompt ? `\nThe reader asks: ${body.prompt}` : ""}\n\n${ctx.title ? `“${ctx.title}”${ctx.author ? ` — ${ctx.author}` : ""}\n` : ""}POEM:\n${text}\n\nENGINE FACTS:\n${analysisDigest(analysis)}\nLit Atlas nodes: ${lit.join(", ") || "none"}`,
    reasoning: "low",
    providerOptions: gatewayOptions(["lens"]),
    abortSignal: AbortSignal.any([req.signal, gone.signal]),
    ...limits({ seconds: 110, tokens: 16000 }),
    ...watch.callbacks,
  });

  // The first glyph is awaited before answering, so a model that fails outright is an error the Lens can show, not a blank page.
  const glyphs = readGlyphs(result.textStream);
  const first = await glyphs.next().catch((err: unknown) => {
    console.error("[lens stream]", err);
    return { done: true as const, value: undefined };
  });
  if (first.done) return Response.json({ error: watch.failure()?.message ?? "The reader returned nothing usable. Try again." }, { status: 502 });

  const stream = new ReadableStream<Uint8Array>({
    async start(c) {
      const send = (patch: Patch) => {
        if (!gone.signal.aborted) c.enqueue(enc.encode(JSON.stringify(patch) + "\n"));
      };
      try {
        send(first.value);
        for await (const patch of glyphs) send(patch);
        const failed = watch.failure();
        if (failed) throw failed;
        if (process.env.NODE_ENV !== "production") console.log("[lens] finish:", await result.finishReason, (await result.usage).outputTokens);
        if (!gone.signal.aborted) c.close();
      } catch (err) {
        if (!gone.signal.aborted) c.error(err); // the hook keeps what was drawn and says the reading broke off
      }
    },
    cancel() {
      gone.abort();
    },
  });
  return new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8" } });
}

interface Patch {
  op: string;
  path: string;
  value?: unknown;
}

/** The JSON patches in a model's text, one per line; anything else, and glyphs outside the catalog, never reach the client. */
async function* readGlyphs(text: AsyncIterable<string>): AsyncGenerator<Patch, undefined> {
  const read = (line: string): Patch | null => {
    const t = line.trim();
    if (!t.startsWith("{")) return null;
    try {
      const patch = JSON.parse(t) as Partial<Patch>;
      if (typeof patch.op !== "string" || typeof patch.path !== "string") return null;
      const v = patch.value;
      if (patch.path.startsWith("/elements/") && v && typeof v === "object" && "type" in v && !TYPES.has(String(v.type))) return null;
      return patch as Patch;
    } catch (e) {
      if (process.env.NODE_ENV !== "production") console.warn("[lens] dropped:", (e as Error).message, JSON.stringify(t.slice(-80)));
      return null;
    }
  };
  let buf = "";
  for await (const chunk of text) {
    buf += chunk;
    const parts = buf.split("\n");
    buf = parts.pop() ?? "";
    for (const p of parts) {
      const patch = read(p);
      if (patch) yield patch;
    }
  }
  const last = read(buf);
  if (last) yield last;
}
