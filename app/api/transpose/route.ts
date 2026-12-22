import { Output, streamText } from "ai";
import { z } from "zod";
import { gatewayOptions, hasGateway, limits, MODELS } from "@/lib/ai/config";
import { centoPoem } from "@/lib/ai/offline";
import { analysisDigest, chaosInstruction, describeSkeletonForPrompt, LANG_NAME, POET, registerBrief } from "@/lib/ai/prompts";
import { joinStanzas, repairPoem } from "@/lib/ai/repair";
import { watchStream } from "@/lib/ai/watch";
import { extractSkeleton, fitSkeleton } from "@/lib/prosody/skeleton";
import { analyzeText, litNodes } from "@/lib/server/engine";
import { body } from "@/lib/server/http";
import { ndjson, sleep } from "@/lib/server/ndjson";
import { LangOrAuto, LangSchema, PoemText, SkeletonSchema } from "@/lib/server/schemas";

export const maxDuration = 180;

const Body = z.object({
  source: z.object({ text: PoemText.min(1), lang: LangOrAuto.optional(), title: z.string().max(300).optional(), author: z.string().max(300).optional() }),
  target: z.object({ lang: LangSchema, register: z.string().max(60).optional(), story: z.string().max(2000).optional() }),
  fidelity: z.enum(["strict", "loose"]).default("strict"),
  chaos: z.number().min(0).max(1).default(0),
  chaosSeed: z.number().int().optional(),
  skeleton: SkeletonSchema.optional(),
  /** Send the lines the engine flags back to the poet once. */
  repair: z.boolean().default(true),
  /** Interface language, for the engine's notes. */
  ui: LangSchema.default("en"),
});

export async function POST(req: Request) {
  const parsed = await body(req, Body);
  if (!parsed.ok) return parsed.res;
  const b = parsed.data;
  if (!b.source.text.trim()) return Response.json({ error: "source.text: empty" }, { status: 400 });
  const src = analyzeText(b.source.text, b.source.lang ?? "auto");
  const s = b.skeleton ?? extractSkeleton(src, { title: b.source.title, author: b.source.author });
  const n = s.lines.length;
  const target = b.target.lang;

  return ndjson(async (emit, signal) => {
    const online = hasGateway();
    emit({ type: "meta", offline: !online, model: online ? MODELS.poet : "offline:cento", skeleton: s, source: { lang: src.lang, scheme: src.scheme, form: src.form.key } });
    let lines: string[] = [];
    if (!online) {
      const picked = centoPoem(target, s, b.chaosSeed ?? 11);
      for (const [i, p] of picked.entries()) {
        lines.push(p.text);
        emit({ type: "line", i, text: p.text, source: p.source });
        await sleep(110);
      }
    } else {
      const prompt = [
        `TRANSPOSITION. Keep the rhythm, change everything else.`,
        `Source poem (${LANG_NAME[src.lang]}) — study its moves, do not translate it:`,
        b.source.text.trim(),
        ``,
        `Engine reading of the source:`,
        analysisDigest(src),
        ``,
        `Write a NEW poem in ${LANG_NAME[target]}.`,
        b.target.story ? `Its story: ${b.target.story}.` : `Its story: your choice — but not the source's subject.`,
        registerBrief(b.target.register),
        chaosInstruction(b.chaos, b.chaosSeed ?? 3),
        ``,
        `It must fill this skeleton exactly — ${n} lines, same stanza breaks, same rhyme letters${b.fidelity === "strict" ? ", same syllable counts" : ", syllables may breathe ±3"}:`,
        describeSkeletonForPrompt(s, target, b.fidelity),
        ``,
        `Where the source has multisyllabic or internal rhyme families, build equivalent families in the new language at the same positions. Return exactly ${n} lines; each element is one line, no numbering.`,
      ]
        .filter((x) => x !== "")
        .join("\n");
      const watch = watchStream("transpose");
      const result = streamText({
        model: MODELS.poet,
        instructions: POET,
        prompt,
        reasoning: "medium",
        output: Output.array({ element: z.object({ text: z.string() }), minItems: n, maxItems: n }),
        providerOptions: gatewayOptions(["transpose"]),
        abortSignal: signal,
        ...limits({ seconds: 110, tokens: 8000 + n * 60 }),
        ...watch.callbacks,
      });
      let i = 0;
      for await (const el of result.elementStream) {
        const text = (el as { text: string }).text.replace(/^\s*\d+[.)]\s*/, "").trim();
        lines.push(text);
        emit({ type: "line", i: i++, text });
        if (i === n) break; // the SDK fails the whole stream over a line too many, and the poem is already here
      }
      // The SDK's stream ends quietly on a failure; a poem cut short must not be measured as if it were whole.
      const failed = watch.failure();
      if (failed && lines.length < n) throw failed;
      if (!lines.length) throw new Error("The poet returned nothing usable. Try again.");
    }
    lines = lines.slice(0, n);
    let out = analyzeText(joinStanzas(lines, s), target);
    let fit = fitSkeleton(s, out, { ui: b.ui });
    let repaired: { changed: number[]; before: number; after: number } | null = null;

    // The harness, closed: lines that miss go back once with the engine's notes (strict fidelity only).
    if (online && b.repair && b.fidelity === "strict" && lines.length === n && fit.lines.some((f) => f.score < 0.86 && f.notes.length)) {
      emit({ type: "repairing", n: fit.lines.filter((f) => f.score < 0.86 && f.notes.length).length });
      try {
        const r = await repairPoem({ lines, skeleton: s, lang: target, fit, signal, tag: "transpose" });
        for (const k of r.changed) emit({ type: "repair", i: k, text: r.lines[k] });
        if (r.changed.length) {
          lines = r.lines;
          out = analyzeText(joinStanzas(lines, s), target);
          fit = fitSkeleton(s, out, { ui: b.ui });
        }
        repaired = { changed: r.changed, before: r.before, after: r.after };
      } catch (err) {
        if (signal.aborted) throw err;
        console.error("[transpose repair]", err); // the first version stands
      }
    }
    emit({ type: "fit", text: joinStanzas(lines, s), fit, repaired, analysis: { scheme: out.scheme, form: out.form, meter: out.meter, signature: out.signature, flow: { density: out.flow.density, multis: out.flow.multis } }, lit: litNodes(out) });
  }, req.signal);
}
