import { Output, streamText } from "ai";
import { z } from "zod";
import { gatewayOptions, hasGateway, limits, MODELS } from "@/lib/ai/config";
import { centoCandidates, centoPoem } from "@/lib/ai/offline";
import { chaosInstruction, describeSkeletonForPrompt, LANG_NAME, POET, registerBrief, STEERS } from "@/lib/ai/prompts";
import { joinStanzas, MISS, repairCandidates } from "@/lib/ai/repair";
import { watchStream } from "@/lib/ai/watch";
import { NODES } from "@/lib/atlas/nodes";
import { fitSkeleton, formSkeleton } from "@/lib/prosody/skeleton";
import type { Lang, Skeleton } from "@/lib/prosody/types";
import { analyzeText } from "@/lib/server/engine";
import { body } from "@/lib/server/http";
import { ndjson, sleep } from "@/lib/server/ndjson";
import { LangSchema, SkeletonSchema } from "@/lib/server/schemas";

export const maxDuration = 120;

const Body = z.object({
  mode: z.enum(["draft", "next", "vary"]),
  lang: LangSchema,
  seed: z.object({ subject: z.string().max(2000).default(""), register: z.string().max(60).optional(), voice: z.string().max(300).optional(), constraints: z.string().max(600).optional() }).default({ subject: "" }),
  form: z.string().max(60).optional(),
  skeleton: SkeletonSchema.optional(),
  lines: z.array(z.string().max(600)).max(400).default([]),
  index: z.number().int().min(0).max(400).optional(),
  steer: z.array(z.string().max(20)).max(8).default([]),
  chaos: z.number().min(0).max(1).default(0),
  chaosSeed: z.number().int().optional(),
  k: z.number().int().min(1).max(6).optional(),
  rejected: z.array(z.string().max(600)).max(60).default([]),
  /** Send candidates that miss their slot back to the poet once. */
  repair: z.boolean().default(true),
  ui: LangSchema.default("en"),
});
type ComposeBody = z.infer<typeof Body>;

const TECHNIQUES = NODES.filter((n) => ["device", "meter", "concept", "constraint"].includes(n.kind)).map((n) => n.id);

function skeletonFor(b: ComposeBody): Skeleton | null {
  if (b.skeleton) return b.skeleton;
  if (b.form) return formSkeleton(b.form, b.lang);
  return null;
}

/** Lines as a poem text with the skeleton's stanza breaks. */
const withStanzas = (lines: string[], s: Skeleton | null) => (s ? joinStanzas(lines, s) : lines.join("\n"));

function scoreLine(lang: Lang, ui: Lang, s: Skeleton | null, lines: string[], index: number) {
  const a = analyzeText(withStanzas(lines, s), lang);
  const real = a.lines.filter((l) => l.words.length);
  const line = real[index];
  if (!s || !line) return { score: null as number | null, notes: [] as string[], line: line ? { count: line.count, pattern: line.pattern, letter: line.letter } : null };
  const lf = fitSkeleton(s, a, { ui }).lines[index];
  return { score: lf?.score ?? null, notes: lf?.notes ?? [], line: { count: line.count, pattern: line.pattern, letter: line.letter } };
}

function scoreDraft(lang: Lang, ui: Lang, s: Skeleton | null, text: string) {
  const a = analyzeText(text, lang);
  const fit = s ? fitSkeleton(s, a, { ui }) : null;
  return { score: fit?.score ?? null, scheme: a.scheme, form: a.form.key, meter: a.meter, signature: a.signature, notes: fit ? [...new Set(fit.lines.flatMap((l) => l.notes))].slice(0, 4) : [] };
}

export async function POST(req: Request) {
  const parsed = await body(req, Body);
  if (!parsed.ok) return parsed.res;
  const b = parsed.data;
  const s = skeletonFor(b);
  const lines = b.lines.map((l) => l.trim()).filter(Boolean);
  const k = b.k ?? (b.mode === "draft" ? 2 : 4);
  const chaosSeed = b.chaosSeed ?? Date.now() % 100000;
  const index = b.mode === "vary" ? Math.min(b.index ?? lines.length - 1, Math.max(0, lines.length - 1)) : lines.length;
  /** The poem with one candidate standing in the slot being written. */
  const withCandidate = (text: string) => {
    const next = [...lines];
    if (b.mode === "vary") next[index] = text;
    else next.push(text);
    return next;
  };

  return ndjson(async (emit, signal) => {
    const online = hasGateway();
    emit({ type: "meta", offline: !online, model: online ? MODELS.poet : "offline:cento" });

    // ── Offline twin: cento from the library ────────────────────────────────
    if (!online) {
      if (b.mode === "draft") {
        if (!s) throw new Error("Offline drafting needs a form or skeleton — pick one and the library will assemble a cento.");
        for (let c = 0; c < k; c++) {
          const picked = centoPoem(b.lang, s, chaosSeed + c * 101);
          const text = withStanzas(picked.map((p) => p.text), s);
          emit({ type: "candidate", id: `d${c}`, text, move: "cento — assembled from the public-domain library", sources: picked.map((p) => p.source), fit: scoreDraft(b.lang, b.ui, s, text) });
          await sleep(120);
        }
        return;
      }
      const want = s?.lines[index];
      const partnerIdx = want && want.rhyme !== "x" ? s!.lines.findIndex((l, i) => i !== index && l.rhyme === want.rhyme && lines[i]) : -1;
      const partner = partnerIdx >= 0 && lines[partnerIdx] ? analyzeText(lines[partnerIdx], b.lang).lines.find((l) => l.words.length)?.rhyme : null;
      const base = b.mode === "vary" ? lines.filter((_, i) => i !== index) : lines;
      const picks = centoCandidates(b.lang, { syllables: want?.syllables ?? 8, rhymeWith: partner, tolerance: 2 }, new Set([...base, ...b.rejected]), k, chaosSeed);
      for (const [c, p] of picks.entries()) {
        emit({ type: "candidate", id: `l${c}`, text: p.text, move: `cento — ${p.source}`, technique: "cento", fit: scoreLine(b.lang, b.ui, s, withCandidate(p.text), index) });
        await sleep(90);
      }
      return;
    }

    // ── Online: the poet through the gateway ────────────────────────────────
    const steer = b.steer.map((x) => STEERS[x]).filter(Boolean).join(" ");
    const chaosLine = chaosInstruction(b.chaos, chaosSeed);
    const contract = s ? describeSkeletonForPrompt(s, b.lang, "strict") : "Free form; choose line lengths deliberately.";
    const common = [
      `Write in ${LANG_NAME[b.lang]}.`,
      `Subject / story: ${b.seed.subject || "(the poet's choice)"}.`,
      registerBrief(b.seed.register),
      b.seed.voice ? `Voice: ${b.seed.voice}.` : "",
      b.seed.constraints ? `Constraints: ${b.seed.constraints}.` : "",
      steer,
      chaosLine,
    ]
      .filter(Boolean)
      .join("\n");

    let prompt: string;
    const element = z.object({ text: z.string(), move: z.string(), technique: z.string() });
    if (b.mode === "draft") {
      prompt = `${common}\n\nThe form, line by line:\n${contract}\n\nWrite ${k} complete, different drafts. Each draft: the poem's lines separated by \\n, stanzas separated by a blank line (\\n\\n). "move": one sentence naming the poem's central move. "technique": one Atlas id from this list that the draft leans on: ${TECHNIQUES.slice(0, 80).join(", ")}.`;
    } else {
      const want = s?.lines[index];
      const partners = want && want.rhyme !== "x" ? s!.lines.map((l, i) => (i !== index && l.rhyme === want.rhyme ? lines[i] : null)).filter(Boolean) : [];
      const sameEnd = want?.end ? s!.lines.map((l, i) => (i !== index && l.end === want.end ? lines[i] : null)).find(Boolean) : null;
      const target = want
        ? `Line ${index + 1} must have ${want.syllables} syllables${b.lang !== "fr" && want.pattern ? ` (stresses ${want.pattern})` : ""}${partners.length ? ` and rhyme with: ${partners.map((p) => `“${p}”`).join(", ")}` : want.rhyme === "x" ? ", unrhymed" : ` and open rhyme ${want.rhyme}`}${want.refrain && s!.lines.findIndex((l) => l.refrain === want.refrain) < index ? `. It is refrain ${want.refrain}: repeat that earlier line exactly, or vary it by one word at most` : ""}${sameEnd ? `. It must END on the same word as “${sameEnd}”` : ""}.`
        : "Continue with one line.";
      const poemSoFar = lines.map((l, i) => `${i + 1}. ${l}`).join("\n") || "(empty — this is the first line)";
      prompt =
        b.mode === "next"
          ? `${common}\n\nThe whole form:\n${contract}\n\nThe poem so far:\n${poemSoFar}\n\n${target}\n\nOffer ${k} genuinely different candidates for line ${index + 1} — different images, different syntax, not paraphrases. "move": 3–8 words naming what the line does. "technique": one Atlas id from: ${TECHNIQUES.slice(0, 80).join(", ")}.${b.rejected.length ? `\nThe author rejected these; go elsewhere: ${b.rejected.slice(-6).map((r) => `“${r}”`).join(", ")}` : ""}`
          : `${common}\n\nThe whole form:\n${contract}\n\nThe poem:\n${poemSoFar}\n\nRewrite line ${index + 1} (“${lines[index]}”). ${target}\n\nOffer ${k} variations that keep what is alive in it and change one thing each. "move": 3–8 words. "technique": one Atlas id from: ${TECHNIQUES.slice(0, 80).join(", ")}.`;
    }

    const watch = watchStream("compose");
    const result = streamText({
      model: MODELS.poet,
      instructions: POET,
      prompt,
      reasoning: b.mode === "draft" ? "medium" : "low",
      output: Output.array({ element, minItems: k, maxItems: k }),
      providerOptions: gatewayOptions([`compose:${b.mode}`]),
      abortSignal: signal,
      ...limits({ seconds: 75, tokens: b.mode === "draft" ? 8000 + k * (s?.lines.length ?? 40) * 60 : 8000 }),
      ...watch.callbacks,
    });
    let c = 0;
    const misses: { n: number; id: string; text: string; notes: string[]; score: number; move: string; technique: string }[] = [];
    for await (const el of result.elementStream) {
      const e = el as { text: string; move: string; technique: string };
      if (b.mode === "draft") {
        const text = e.text.replace(/\\n/g, "\n").trim();
        emit({ type: "candidate", id: `d${c++}`, text, move: e.move, technique: e.technique, fit: scoreDraft(b.lang, b.ui, s, text) });
        if (c === k) break;
        continue;
      }
      const text = e.text.split("\n")[0].trim();
      const id = `l${c++}`;
      emit({ type: "candidate", id, text, move: e.move, technique: e.technique, fit: scoreLine(b.lang, b.ui, s, withCandidate(text), index) });
      if (s && b.repair) {
        // The model reads the engine's notes in English, whatever the interface speaks.
        const f = scoreLine(b.lang, "en", s, withCandidate(text), index);
        if (f.score !== null && f.score < MISS && f.notes.length) misses.push({ n: c, id, text, notes: f.notes, score: f.score, move: e.move, technique: e.technique });
      }
      if (c === k) break; // the SDK fails the whole stream over one element too many, and these are already on the table
    }

    // The SDK's stream ends quietly on a failure. What arrived stays on the table; the reader is told why no more came.
    const failed = watch.failure();
    if (failed && c < k) throw failed;
    if (!c) throw new Error("The poet returned nothing usable. Ask again.");

    // The harness, closed: candidates that miss their slot go back once with the engine's notes.
    if (s && misses.length && !signal.aborted) {
      try {
        const fixed = await repairCandidates({ poem: withCandidate("…"), index, skeleton: s, lang: b.lang, items: misses, signal });
        for (const m of misses) {
          const text = fixed.get(m.n);
          if (!text || text === m.text) continue;
          const f = scoreLine(b.lang, "en", s, withCandidate(text), index);
          if (process.env.NODE_ENV !== "production") console.log(`[compose repair] #${m.n} ${Math.round(m.score * 100)} → ${Math.round((f.score ?? 0) * 100)} “${m.text}” → “${text}” ${f.notes.join("; ")}`);
          if ((f.score ?? 0) > m.score + 0.005) emit({ type: "candidate", id: m.id, text, move: m.move, technique: m.technique, repaired: true, fit: scoreLine(b.lang, b.ui, s, withCandidate(text), index) });
        }
      } catch (err) {
        if (signal.aborted) throw err;
        console.error("[compose repair]", err); // the first versions stand
      }
    }
  }, req.signal);
}
