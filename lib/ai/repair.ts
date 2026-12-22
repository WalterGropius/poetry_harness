import "server-only";
/**
 * The harness, closed: what the poet writes goes back through the engine, and the lines the
 * engine says miss the contract are sent back with its exact notes: a single line
 * once, a whole poem at most twice. The engine never
 * rewrites anything itself — it only measures, twice — and a rewrite is kept only if it measures better.
 */
import { Output, generateText } from "ai";
import { z } from "zod";
import type { Lang } from "@/lib/atlas/types";
import { fitSkeleton } from "@/lib/prosody/skeleton";
import type { Skeleton, SkeletonFit } from "@/lib/prosody/types";
import { analyzeText } from "@/lib/server/engine";
import { gatewayOptions, limits, MODELS } from "./config";
import { LANG_NAME, POET } from "./prompts";

/** A line misses when its fit is poor for a reason the engine can name. */
export const MISS = 0.86;

export function contractRow(s: Skeleton, i: number, target: Lang): string {
  const l = s.lines[i];
  if (!l) return "";
  const bits = [`${l.syllables} syllables`];
  if (target !== "fr" && l.pattern) bits.push(`stresses ${l.pattern}`);
  bits.push(l.rhyme === "x" ? "unrhymed" : `rhyme ${l.rhyme}`);
  if (target === "fr") bits.push(l.ending === "f" ? "feminine ending" : "masculine ending");
  if (l.caesura && target === "fr") bits.push(`césure after ${l.caesura}`);
  if (l.refrain) bits.push(`refrain ${l.refrain}`);
  if (l.end) bits.push(`end word ${l.end}`);
  return bits.join("; ");
}

export function joinStanzas(lines: string[], s: Skeleton): string {
  const out: string[] = [];
  let i = 0;
  for (const n of s.stanzas) {
    const chunk = lines.slice(i, i + n);
    if (!chunk.length) break;
    out.push(chunk.join("\n"));
    i += n;
  }
  if (i < lines.length) out.push(lines.slice(i).join("\n"));
  return out.join("\n\n");
}

export interface RepairResult {
  lines: string[];
  /** Indices that were rewritten and kept. */
  changed: number[];
  before: number;
  after: number;
}

const score = (lines: string[], s: Skeleton, lang: Lang) => fitSkeleton(s, analyzeText(joinStanzas(lines, s), lang), { ui: "en" });
const endOf = (line: string) => line.trim().split(/\s+/).pop()?.replace(/[^\p{L}'’-]/gu, "") ?? "";

/**
 * A bounded repair of a whole poem written to a skeleton: at most `passes` round trips.
 * Each rewrite is tried on its own and kept only if the poem as a whole then measures better,
 * so a line cannot buy its syllable count with a neighbour's rhyme.
 */
export async function repairPoem(opts: { lines: string[]; skeleton: Skeleton; lang: Lang; fit: SkeletonFit; signal?: AbortSignal; tag: string; max?: number; passes?: number }): Promise<RepairResult> {
  const { skeleton: s, lang } = opts;
  let lines = opts.lines;
  let current = score(lines, s, lang); // notes in English: they are written for the model
  const before = current.score;
  const changed = new Set<number>();

  for (let pass = 0; pass < (opts.passes ?? 2); pass++) {
    const misses = current.lines
      .map((f, k) => ({ k, f }))
      .filter(({ f }) => f.score < MISS && f.notes.length)
      .sort((x, y) => x.f.score - y.f.score)
      .slice(0, opts.max ?? 8)
      .sort((x, y) => x.k - y.k);
    if (!misses.length || (pass > 0 && misses.length < 2)) break;

    const wanted = new Set(misses.map((m) => m.k));
    const asks = misses
      .map(({ k, f }) => {
        const want = s.lines[k];
        // Rhyme partners that are NOT being rewritten: their end words are fixed points.
        const anchors = want.rhyme === "x" ? [] : s.lines.map((l, j) => (j !== k && l.rhyme === want.rhyme && !wanted.has(j) && lines[j] ? `“${endOf(lines[j])}” (line ${j + 1})` : "")).filter(Boolean);
        return `- Line ${k + 1}: “${lines[k]}”\n  engine: ${f.notes.join("; ")}.\n  contract: ${contractRow(s, k, lang)}.${anchors.length ? `\n  its rhyme must still answer ${anchors.join(", ")}.` : ""}`;
      })
      .join("\n");
    const prompt = [
      `REPAIR PASS. You wrote this ${LANG_NAME[lang]} poem to a fixed skeleton. A deterministic prosody engine has counted it; the lines below miss the contract.`,
      `Rewrite ONLY those lines so they meet it exactly. Keep each line's image and its place in the poem's syntax where you can. Every other line stays as it is.`,
      ``,
      `The poem:`,
      lines.map((l, i) => `${i + 1}. ${l}`).join("\n"),
      ``,
      `Lines to rewrite:`,
      asks,
      ``,
      `Count before you answer: say each new line slowly, syllable by syllable${lang === "fr" ? " (a mute e counts before a consonant, vanishes before a vowel and at the line end)" : ""}. Return exactly ${misses.length} elements: "line" is the line number, "text" the new line (no numbering).`,
    ].join("\n");

    let rewrites: { line: number; text: string }[];
    try {
      const res = await generateText({
        model: MODELS.poet,
        instructions: POET,
        prompt,
        reasoning: "low",
        output: Output.array({ element: z.object({ line: z.number().int(), text: z.string() }), minItems: 1, maxItems: misses.length }),
        providerOptions: gatewayOptions([`${opts.tag}:repair`]),
        abortSignal: opts.signal,
        ...limits({ seconds: 25, tokens: 8000 }),
      });
      rewrites = res.output ?? [];
    } catch (err) {
      // A later pass that fails must not cost the rewrites an earlier one already won.
      if (!changed.size || opts.signal?.aborted) throw err;
      console.error(`[${opts.tag} repair, pass ${pass + 1}]`, err);
      break;
    }

    let improved = false;
    for (const r of rewrites) {
      const k = r.line - 1;
      const text = r.text.replace(/^\s*\d+[.)]\s*/, "").split("\n")[0].trim();
      if (!wanted.has(k) || !text || text === lines[k]) continue;
      const trial = lines.map((l, j) => (j === k ? text : l));
      const tried = score(trial, s, lang);
      if (tried.score > current.score + 0.001) {
        lines = trial;
        current = tried;
        changed.add(k);
        improved = true;
      }
    }
    if (!improved) break;
  }
  return { lines, changed: [...changed].sort((x, y) => x - y), before, after: current.score };
}

/** Candidates for ONE line that miss their slot, sent back together. Returns the rewrites, by candidate index. */
export async function repairCandidates(opts: { poem: string[]; index: number; skeleton: Skeleton; lang: Lang; items: { n: number; text: string; notes: string[] }[]; signal?: AbortSignal }): Promise<Map<number, string>> {
  const { poem, index, skeleton: s, lang, items } = opts;
  const out = new Map<number, string>();
  if (!items.length) return out;
  const want = s.lines[index];
  const partners = want && want.rhyme !== "x" ? s.lines.map((l, i) => (i !== index && l.rhyme === want.rhyme ? poem[i] : null)).filter(Boolean) : [];
  const prompt = [
    `REPAIR PASS for line ${index + 1} of a ${LANG_NAME[lang]} poem. A deterministic prosody engine has counted these candidate lines; each misses the slot it was written for.`,
    `The slot: ${contractRow(s, index, lang)}.${partners.length ? ` It must rhyme with: ${partners.map((p) => `“${p}”`).join(", ")}.` : ""}`,
    ``,
    `The poem so far:`,
    poem.map((l, i) => `${i + 1}. ${i === index ? "[the line being written]" : l}`).join("\n") || "(empty)",
    ``,
    `Candidates to rewrite — keep what is alive in each, change only what the count demands:`,
    items.map((it) => `- #${it.n}: “${it.text}”\n  engine: ${it.notes.join("; ")}.`).join("\n"),
    ``,
    `Count before you answer: say each new line slowly, syllable by syllable. Return exactly ${items.length} elements: "n" is the candidate number, "text" the new line.`,
  ].join("\n");
  const res = await generateText({
    model: MODELS.poet,
    instructions: POET,
    prompt,
    reasoning: "low",
    output: Output.array({ element: z.object({ n: z.number().int(), text: z.string() }), minItems: 1, maxItems: items.length }),
    providerOptions: gatewayOptions(["compose:repair"]),
    abortSignal: opts.signal,
    ...limits({ seconds: 25, tokens: 8000 }),
  });
  const valid = new Set(items.map((i) => i.n));
  for (const r of res.output ?? []) {
    const text = r.text.split("\n")[0].trim();
    if (valid.has(r.n) && text) out.set(r.n, text);
  }
  return out;
}
