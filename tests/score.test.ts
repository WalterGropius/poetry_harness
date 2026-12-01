import { describe, expect, test } from "vitest";
import { analyze } from "@/lib/prosody/analyze";
import { cmuLexicon } from "@/lib/prosody/cmu";
import { accents, buildScore } from "@/lib/prosody/score";
import { sliceAnalysis } from "@/lib/prosody/slice";
import { poemById } from "@/lib/corpus/poems";
import type { Lang } from "@/lib/prosody/types";

const A = (id: string) => {
  const p = poemById(id)!;
  return analyze(p.text, { lang: p.lang as Lang, lexicon: cmuLexicon });
};

describe("The score (what the player performs)", () => {
  test("pulse: iambic pentameter is ten slots, the beats on the even ones", () => {
    const a = A("sonnet-18");
    const s = buildScore(a, "pulse");
    expect(s.events).toHaveLength(140);
    const l8 = s.events.filter((e) => e.line === a.lines.filter((l) => l.words.length)[7].index); // a perfectly regular line
    expect(l8.map((e) => (e.accent === 2 ? "/" : "x")).join("")).toBe("x/x/x/x/x/");
    expect(l8.map((e) => e.t - l8[0].t)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    // every line rings its rhyme once, and the couplet rings the same bell twice
    const bells = s.events.filter((e) => e.rhyme !== undefined).map((e) => e.rhyme);
    expect(bells).toEqual([0, 1, 0, 1, 2, 3, 2, 3, 4, 5, 4, 5, 6, 6]);
    expect(s.length).toBeGreaterThan(140);
    expect(s.lines).toHaveLength(14);
  });

  test("pulse: a run-on line takes a shorter breath than a stopped one", () => {
    const a = analyze("I wandered lonely as a cloud\nThat floats on high o'er vales and hills,\nWhen all at once I saw a crowd,", { lang: "en", lexicon: cmuLexicon });
    const s = buildScore(a, "pulse");
    const gap = (k: number) => s.lines[k].to - s.lines[k].from - a.lines[k].count;
    expect(gap(0)).toBe(1); // "…as a cloud / That floats" runs on
    expect(gap(1)).toBe(2);
  });

  test("pulse: the alexandrine hinges at the césure", () => {
    const a = A("albatros");
    const first = a.lines[0];
    const ev = buildScore(a, "pulse", { from: first.index, to: first.index }).events;
    expect(ev).toHaveLength(12);
    expect(ev[6].t - ev[5].t).toBe(1.5);
    expect(ev[5].accent).toBe(2);
    expect(ev[11].accent).toBe(2);
  });

  test("beat: the last stress of every bar lands on the four", () => {
    const a = A("the-tyger");
    const s = buildScore(a, "beat");
    for (const l of s.lines) {
      const ev = s.events.filter((e) => e.line === l.line);
      const lastStrong = [...ev].reverse().find((e) => e.accent === 2)!;
      expect((lastStrong.t - l.from) % 4).toBe(3);
      expect(ev.every((e, i) => i === 0 || e.t > ev[i - 1].t)).toBe(true);
      expect(ev[ev.length - 1].t).toBeLessThan(l.from + 4);
    }
    expect(s.bars.length).toBeGreaterThanOrEqual(s.lines.length);
  });

  test("the metre decides for words that could go either way", () => {
    const a = analyze("So long as men can breathe or eyes can see,\nSo long lives this, and this gives life to thee.", { lang: "en", lexicon: cmuLexicon });
    expect(accents(a, a.lines[0]).map((x) => (x === 2 ? "/" : "x")).join("")).toBe("x/x/x/x/x/");
  });

  test("an excerpt keeps its own lines, re-indexed, and re-letters its rhymes", () => {
    const a = A("sonnet-18");
    const s = sliceAnalysis(a, 4, 7, { reletter: true });
    expect(s.lines.map((l) => l.index)).toEqual([0, 1, 2, 3]);
    expect(s.scheme).toBe("ABAB");
    expect(s.lines[0].text).toBe(a.lines[4].text);
    expect(buildScore(s, "pulse").events).toHaveLength(40);
    // a rhyme whose partner is outside the excerpt is, inside it, free
    expect(sliceAnalysis(a, 0, 1, { reletter: true }).scheme).toBe("xx");
  });
});
