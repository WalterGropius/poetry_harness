import { letterAt } from "./letters";
import type { Analysis } from "./types";

/**
 * A few lines of an analysed poem as a small analysis of their own (re-indexed from 0),
 * so a view or the player can work on an excerpt without re-running the engine out of context.
 * With `reletter`, rhyme letters restart at A inside the excerpt.
 */
export function sliceAnalysis(a: Analysis, from: number, to: number, opts: { reletter?: boolean } = {}): Analysis {
  const picked = a.lines.filter((l) => l.index >= from && l.index <= to);
  while (picked.length && !picked[0].words.length) picked.shift();
  while (picked.length && !picked[picked.length - 1].words.length) picked.pop();
  const base = picked[0]?.index ?? from;
  const firstStanza = picked[0]?.stanza ?? 0;
  const relabel = new Map<string, string>();
  const letterOf = (x: string) => {
    if (!opts.reletter || !x || x === "x") return x;
    if (!relabel.has(x)) relabel.set(x, letterAt(relabel.size));
    return relabel.get(x)!;
  };
  // A letter that has no partner inside the excerpt is, here, unrhymed.
  const counts = new Map<string, number>();
  picked.forEach((l) => l.letter && counts.set(l.letter, (counts.get(l.letter) ?? 0) + 1));
  const lines = picked.map((l) => ({ ...l, index: l.index - base, stanza: l.stanza - firstStanza, letter: opts.reletter && l.letter && l.letter !== "x" && (counts.get(l.letter) ?? 0) < 2 ? "x" : letterOf(l.letter) }));
  const map: Record<number, number[]> = {};
  for (const l of picked) if (a.flow.map[l.index]) map[l.index - base] = a.flow.map[l.index];
  const stanzas: number[][] = [];
  for (const l of lines) {
    if (!l.words.length) continue;
    (stanzas[l.stanza] ??= []).push(l.index);
  }
  const real = lines.filter((l) => l.words.length);
  const feminine = real.filter((l) => l.rhyme?.ending === "f").length;
  return {
    ...a,
    lines,
    stanzas: stanzas.filter(Boolean),
    scheme: stanzas
      .filter(Boolean)
      .map((s) => s.map((i) => lines[i].letter).join(""))
      .join(" "),
    pairs: [],
    devices: [],
    flow: { ...a.flow, families: [], map, bars: [] },
    stats: { lines: real.length, words: real.reduce((n, l) => n + l.words.length, 0), syllables: real.reduce((n, l) => n + l.count, 0), stanzas: stanzas.filter(Boolean).length, rhymed: real.filter((l) => l.letter && l.letter !== "x").length, feminine, masculine: real.length - feminine },
  };
}
