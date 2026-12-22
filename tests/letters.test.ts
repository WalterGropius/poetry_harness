import { describe, expect, test } from "vitest";
import { normalizeScheme } from "@/lib/prosody/form";
import { LETTERS } from "@/lib/prosody/letters";
import { extractSkeleton, fitSkeleton } from "@/lib/prosody/skeleton";
import { analyzeText } from "@/lib/server/engine";

// Thirty couplets, thirty different rhymes: more families than the Latin capitals can name.
const PAIRS = "day may|night bright|rose nose|king ring|tree free|moon june|stone bone|cat hat|dog fog|hill still|bed red|sand land|rain pain|ice nice|gold cold|deep sleep|book look|star far|wind pinned|house mouse|fire wire|ship lip|truck luck|boy joy|chest rest|horn corn|bell well|rock clock|cup pup|fish dish";
const long = PAIRS.split("|").map((p) => p.split(" ").map((w) => `I went to find the ${w}`).join("\n")).join("\n\n");

describe("a poem with more rhymes than capitals", () => {
  const a = analyzeText(long, "en");
  test("gives every family a letter of its own", () => {
    const families = a.stanzas.map((s) => new Set(s.map((i) => a.lines[i].letter)));
    expect(families.every((f) => f.size === 1)).toBe(true);
    expect(new Set(families.map((f) => [...f][0])).size).toBe(30);
  });
  test("fills its own skeleton without being asked for rhymes it never had", () => {
    expect(fitSkeleton(extractSkeleton(a), a).lines.filter((l) => l.rhyme === "miss")).toEqual([]);
  });
});

test("the alphabet repeats nothing and never says x", () => {
  expect(new Set(LETTERS).size).toBe(LETTERS.length);
  expect(LETTERS).not.toMatch(/x/i);
  expect(normalizeScheme(LETTERS)).toBe(LETTERS);
});
