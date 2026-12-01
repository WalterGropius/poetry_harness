import { describe, expect, test } from "vitest";
import { DOJO_KINDS } from "@/lib/dojo/types";
import { buildSet, poolSizes, rhymePairsAudit } from "@/lib/server/dojo";

describe("Dojo", () => {
  test("the engine agrees with every hand-picked rhyme pair", () => {
    const off = rhymePairsAudit().filter((x) => x.want !== x.got);
    expect(off).toEqual([]);
  });

  test("the library can feed every drill", () => {
    const sizes = poolSizes();
    for (const k of DOJO_KINDS) expect(sizes[k].en + sizes[k].fr + sizes[k].cs, k).toBeGreaterThan(2);
    expect(sizes.scan.fr).toBe(0); // French verse has no stress to tap
    expect(sizes.count.fr).toBeGreaterThan(20);
  });

  test("a seed is a promise: the daily five are the same for everyone", () => {
    const a = buildSet({ seed: 161630408, n: 5 });
    const b = buildSet({ seed: 161630408, n: 5 });
    expect(a.challenges).toHaveLength(5);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(JSON.stringify(buildSet({ seed: 161630409, n: 5 }))).not.toBe(JSON.stringify(a));
    expect(new Set(a.challenges.map((c) => c.id)).size).toBe(5);
  });

  test("answers are sound: each drill can be answered from what it shows", () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const c of buildSet({ seed, n: 7, kinds: DOJO_KINDS }).challenges) {
        switch (c.kind) {
          case "scan":
            expect(c.syllables.length).toBe(c.a.lines[0].count);
            expect(c.syllables.some((s) => s.need === 1)).toBe(true);
            break;
          case "count":
            expect(c.answer).toBe(c.a.lines[0].count);
            break;
          case "metre":
            expect(c.options).toContain(c.answer);
            expect(c.a.lines.filter((l) => l.words.length)).toHaveLength(2);
            break;
          case "scheme":
            expect(c.options).toContain(c.answer);
            expect(new Set(c.options).size).toBe(c.options.length);
            expect(c.a.scheme.replace(/\s/g, "")).toBe(c.answer);
            break;
          case "rhyme":
            expect(["true", "near", "none"]).toContain(c.answer);
            break;
          case "fill": {
            const right = c.options.filter((o) => o.rhymes && o.count === c.count);
            expect(right.map((o) => o.word)).toEqual([c.answer]); // exactly one word both rhymes and keeps the count
            expect(c.gapped).toContain("＿＿＿");
            break;
          }
          case "form":
            expect(c.options).toContain(c.answer);
            break;
        }
      }
    }
  });

  test("languages are respected", () => {
    for (const c of buildSet({ seed: 99, n: 10, langs: ["fr"] }).challenges) expect(c.lang).toBe("fr");
    expect(buildSet({ seed: 5, n: 4, kinds: ["scan"], langs: ["fr"] }).challenges).toEqual([]);
  });
});
