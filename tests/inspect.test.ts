import { describe, expect, test } from "vitest";
import { analyze } from "@/lib/prosody/analyze";
import { cmuLexicon } from "@/lib/prosody/cmu";
import { chunksFor, pronounce } from "@/lib/prosody/en";
import { coupes, explain, readLine, variationDigest } from "@/lib/prosody/inspect";
import { poemById } from "@/lib/corpus/poems";
import type { Lang } from "@/lib/prosody/types";

const A = (id: string) => {
  const p = poemById(id)!;
  return analyze(p.text, { lang: p.lang as Lang, lexicon: cmuLexicon });
};
const lineOf = (a: ReturnType<typeof analyze>, n: number) => a.lines.filter((l) => l.words.length)[n - 1];
const keys = (a: ReturnType<typeof analyze>, n: number) => readLine(a, lineOf(a, n).index)!.notes.map((x) => x.key);

describe("Line inspector", () => {
  test("Sonnet 18: the famous feet are named", () => {
    const a = A("sonnet-18");
    // "Rough winds do shake…" opens on a spondee; "Sometime too hot…" on an inversion.
    const l3 = readLine(a, lineOf(a, 3).index)!;
    expect(l3.feet[0].kind).toBe("spondee");
    expect(l3.notes.find((n) => n.key === "spondee")?.words).toEqual(["Rough winds"]);
    expect(keys(a, 5)).toContain("initial-inversion");
    // The same word, later in a line, simply shifts its stress: no inversion is claimed.
    expect(keys(a, 7)).not.toContain("inversion");
    // "thee to" carries a beat on a light word.
    expect(keys(a, 1)).toContain("pyrrhic");
    expect(readLine(a, lineOf(a, 8).index)!.notes.map((n) => n.key)).toEqual(["regular"]);
  });

  test("The Tyger: catalexis, and the iambic line that walks in with a pickup", () => {
    const a = A("the-tyger");
    expect(keys(a, 1)).toContain("catalectic");
    expect(keys(a, 4)).toContain("anacrusis"); // Could frame thy fearful symmetry?
    // Blake's ampersand is spoken, so it is counted.
    expect(lineOf(a, 9).count).toBe(7);
  });

  test("a line with the right count is read against the poem's metre, strain and all", () => {
    const a = A("maj");
    const l4 = lineOf(a, 4); // kde borový zaváněl háj.
    expect(l4.meter?.template).toBe("x/x/x/x/");
    expect(l4.meter?.slots.every((s) => s >= 0)).toBe(true);
    expect(keys(a, 4)).toContain("inversion");
    expect(keys(a, 1)).toEqual(expect.arrayContaining(["cs-liquid", "cs-mono-opening"]));
    expect(keys(a, 2)).toContain("cs-dactyl-incipit");
    expect(readLine(a, lineOf(a, 3).index)!.notes.find((n) => n.key === "cs-proclitic")?.words).toEqual(["ku lásce"]);
  });

  test("L'Albatros: the counting decisions and the coupes", () => {
    const a = A("albatros");
    const r = readLine(a, lineOf(a, 1).index)!;
    expect(r.feet).toEqual([]);
    expect(r.notes.find((n) => n.key === "fr-emuet")?.words).toEqual(["hommes"]);
    expect(r.notes.find((n) => n.key === "fr-final-e")?.words).toEqual(["d'équipage"]);
    expect(coupes(lineOf(a, 1))).toBe("2/4//2/4");
    expect(coupes(lineOf(a, 4))).toBe("3/3//3/3"); // Le navire glissant sur les gouffres amers.
    expect(keys(a, 13)).toContain("fr-dierese"); // nu-ées
  });

  test("every note explains itself in three languages", () => {
    for (const id of ["sonnet-18", "the-tyger", "albatros", "maj", "prsi-prsi"]) {
      const a = A(id);
      for (const l of a.lines.filter((x) => x.words.length))
        for (const n of readLine(a, l.index)!.notes)
          for (const lang of ["en", "fr", "cs"] as Lang[]) {
            const s = explain(n, lang);
            expect(s.length).toBeGreaterThan(10);
            expect(s).not.toMatch(/undefined|NaN/);
          }
    }
    expect(variationDigest(A("sonnet-18")).join(" ")).toMatch(/l\.3: spondee \(Rough winds\)/);
  });

  test("a folk song that opens on its stress is trochaic", () => {
    const a = A("prsi-prsi");
    expect(a.meter.foot).toBe("trochee");
    expect(a.meter.feet).toBe(4);
  });
});

describe("English display syllables", () => {
  const chunks = (w: string) => {
    const { phones } = pronounce(w, cmuLexicon);
    return chunksFor(w, phones.filter((p) => /[012]$/.test(p)).length, phones).join("|");
  };
  test("silent e's fold into the syllable before them", () => {
    expect(chunks("sometime")).toBe("some|time");
    expect(chunks("lovely")).toBe("love|ly");
    expect(chunks("create")).toBe("cre|ate");
    expect(chunks("lifetime")).toBe("life|time");
  });
  test("-le, qu and syllabic consonants", () => {
    expect(chunks("little")).toBe("lit|tle");
    expect(chunks("people")).toBe("peo|ple");
    expect(chunks("quiet")).toBe("qui|et");
    expect(chunks("rhythm")).toBe("rhy|thm");
  });
});
