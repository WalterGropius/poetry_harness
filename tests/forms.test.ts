import { describe, expect, test } from "vitest";
import { analyze } from "@/lib/prosody/analyze";
import { rhymeFor } from "@/lib/prosody/analyze";
import { cmuLexicon } from "@/lib/prosody/cmu";
import { g2p } from "@/lib/prosody/fr";
import { compareRhyme } from "@/lib/prosody/rhyme";
import { extractSkeleton, fitSkeleton, formSkeleton, lineEnding, SKELETON_FORMS } from "@/lib/prosody/skeleton";
import { NODES } from "@/lib/atlas/nodes";
import { poemById } from "@/lib/corpus/poems";
import type { Lang } from "@/lib/prosody/types";

const en = (text: string) => analyze(text, { lang: "en", lexicon: cmuLexicon });

describe("Form skeletons", () => {
  test("every form on offer has a skeleton in every language, and a name in the Atlas", () => {
    for (const f of SKELETON_FORMS) {
      expect(NODES.some((n) => n.engine === f), f).toBe(true);
      for (const lang of ["en", "fr", "cs"] as Lang[]) {
        const s = formSkeleton(f, lang)!;
        expect(s, `${f}/${lang}`).toBeTruthy();
        expect(s.stanzas.reduce((a, b) => a + b, 0)).toBe(s.lines.length);
      }
    }
  });

  test("the sestina rotates six end words by retrogradatio cruciata", () => {
    const s = formSkeleton("form:sestina", "en")!;
    expect(s.lines).toHaveLength(39);
    const ends = s.lines.map((l) => l.end);
    expect(ends.slice(0, 6)).toEqual(["W1", "W2", "W3", "W4", "W5", "W6"]);
    expect(ends.slice(6, 12)).toEqual(["W6", "W1", "W5", "W2", "W4", "W3"]);
    expect(ends.slice(36)).toEqual(["W5", "W3", "W1"]);
    // after six stanzas the order would come home
    expect(ends.slice(30, 36)).toEqual(["W2", "W4", "W6", "W5", "W3", "W1"]);
  });

  test("the pantoum's lines come back where they should", () => {
    const s = formSkeleton("form:pantoum", "en")!;
    const r = s.lines.map((l) => l.refrain);
    expect(r[1]).toBe(r[4]); // line 2 → line 5
    expect(r[3]).toBe(r[6]); // line 4 → line 7
    expect(r[15]).toBe(r[0]); // the last line is the first
    expect(r[13]).toBe(r[2]);
  });

  test("fit: a refrain must return, an end word must return", () => {
    const tri = formSkeleton("form:triolet", "en")!;
    const good = en("The rain has come to stay with me,\nIt taps the glass and will not go.\nIt hums a tune I used to know,\nThe rain has come to stay with me.\nIt pours the dark into my tea,\nIt slows the clock, it bends the bough.\nThe rain has come to stay with me,\nIt taps the glass and will not go.");
    const bad = en("The rain has come to stay with me,\nIt taps the glass and will not go.\nIt hums a tune I used to know,\nA dog is barking by the sea.\nIt pours the dark into my tea,\nIt slows the clock, it bends the bough.\nThe rain has come to stay with me,\nIt taps the glass and will not go.");
    expect(fitSkeleton(tri, good).lines[3].rhyme).toBe("ok");
    const miss = fitSkeleton(tri, bad).lines[3];
    expect(miss.rhyme).toBe("miss");
    expect(miss.notes.join(" ")).toMatch(/refrain/);
    expect(fitSkeleton(tri, bad, { ui: "fr" }).lines[3].notes.join(" ")).toMatch(/refrain : devrait reprendre le vers 1/);

    const gh = formSkeleton("form:ghazal", "en")!;
    const couplets = en("I counted every lamp along the river tonight,\nand lost the count in water, in the river tonight.\n\nThe ferry coughs its diesel at the sleeping quay;\nno one is crossing over the river today.");
    const f = fitSkeleton(gh, couplets);
    expect(f.lines[1].rhyme).toBe("ok");
    expect(f.lines[3].rhyme).toBe("miss");
    expect(f.lines[3].notes.join(" ")).toMatch(/should end on “tonight”/);
  });

  test("extracted skeletons carry the end words of a poem built on them", () => {
    const a = en("the river tonight\nholds the river tonight\n\nwhat falls in the river tonight\nstays in the river tonight");
    const s = extractSkeleton(a);
    expect(new Set(s.lines.map((l) => l.end))).toEqual(new Set(["W1"]));
  });

  test("a promoted ending is masculine: the metre says how a line ends", () => {
    const a = analyze(poemById("sonnet-18")!.text, { lang: "en", lexicon: cmuLexicon });
    const l2 = a.lines[1]; // …and more temperate:
    expect(l2.rhyme?.ending).toBe("f");
    expect(lineEnding(a, l2)).toBe("m");
    expect(extractSkeleton(a).lines.every((l) => l.ending === "m")).toBe(true);
  });
});

describe("Form detection", () => {
  test("Spenserian sonnet, rubai, ottava rima, rhyme royal by their rhymes", () => {
    const word = (r: string) => ({ A: ["day", "way", "stay", "play", "gray", "say"], B: ["night", "light", "bright", "sight", "white", "flight"], C: ["sea", "tree", "free", "key", "bee", "knee"], D: ["stone", "bone", "alone", "thrown"], E: ["rain", "plain"], x: ["window", "orange", "silver", "chimney"] })[r as "A"];
    const build = (scheme: string, stanzas: number[]) => {
      const used: Record<string, number> = {};
      const lines = [...scheme].map((r) => `I walk the road and think about the ${word(r)[(used[r] = (used[r] ?? -1) + 1)]}`);
      let i = 0;
      return stanzas.map((n) => lines.slice(i, (i += n)).join("\n")).join("\n\n");
    };
    expect(en(build("ABABBCBCCDCDEE", [4, 4, 4, 2])).form.key).toBe("form:sonnet-spenserian");
    expect(en(build("AAxABBxB", [4, 4])).form.key).toBe("form:rubai");
    expect(en(build("ABABABCC", [8])).form.key).toBe("form:ottava-rima");
    expect(en(build("ABABBCC", [7])).form.key).toBe("form:rhyme-royal");
  });
});

describe("French rhyme, by ear", () => {
  const q = (a: string, b: string) => compareRhyme(rhymeFor("fr", a), rhymeFor("fr", b), "fr").quality;
  test("the infinitive's -er is a closed é with a silent r", () => {
    expect(g2p("aimer").at(-1)).toBe("e");
    expect(g2p("mer").slice(-2)).toEqual(["è", "r"]);
    expect(q("aimer", "mer")).toBe("none"); // the old rime normande
    expect(q("aimer", "chanter")).not.toBe("none");
    expect(q("berger", "léger")).not.toBe("none");
    expect(q("mer", "hiver")).not.toBe("none");
  });
  test("silent consonants after r; femme is said with an a", () => {
    expect(q("or", "dort")).toBe("perfect");
    expect(q("mort", "port")).not.toBe("none");
    expect(q("femme", "flamme")).toBe("perfect");
    expect(q("mer", "mère")).toBe("none"); // masculine never with feminine
  });
});

describe("The wider library, read right", () => {
  const A = (id: string) => {
    const p = poemById(id)!;
    return analyze(p.text, { lang: p.lang as Lang, lexicon: cmuLexicon });
  };
  test("forms", () => {
    expect(A("bright-star").form.key).toBe("form:sonnet-shakespearean"); // Eremite rhymes with night by its known ending
    expect(A("ode-to-the-west-wind").form.key).toBe("form:terza-rima");
    expect(A("amoretti-75").form.key).toBe("form:sonnet-spenserian");
    expect(A("rubaiyat").form.key).toBe("form:rubai");
    expect(A("triolet-bridges").form.key).toBe("form:triolet");
    expect(A("harmonie-du-soir").form.key).toBe("form:pantoum");
    expect(A("house-on-the-hill").form.key).toBe("form:villanelle");
    expect(A("we-wear-the-mask").form.key).toBe("form:rondeau");
    expect(A("paradise-lost").form.key).toBe("form:blank-verse");
  });
  test("couplets and alexandrines are not rap", () => {
    for (const id of ["essay-on-criticism", "destruction-of-sennacherib", "brise-marine", "les-roses-de-saadi", "svou-violu", "ach-synku-synku", "sloky"]) expect(A(id).form.key, id).not.toBe("form:rap-verse");
  });
  test("metres", () => {
    expect(A("destruction-of-sennacherib").meter.foot).toBe("anapest");
    expect(A("charge-of-the-light-brigade").meter.foot).toBe("dactyl");
    expect(A("house-on-the-hill").meter.foot).toBe("iamb");
    expect(A("polednice").meter.foot).toBe("trochee");
  });
  test("French: heterometric verse is still counted verse; old spellings count", () => {
    expect(A("les-djinns").meter.kind).toBe("syllabic");
    expect(A("le-pont-mirabeau").meter.kind).toBe("syllabic");
    const all = (id: string, n: number) => A(id).lines.filter((l) => l.words.length).every((l) => l.count === n);
    expect(all("quand-vous-serez-bien-vieille", 12)).toBe(true);
    expect(all("heureux-qui-comme-ulysse", 12)).toBe(true);
    expect(all("les-conquerants", 12)).toBe(true);
    expect(all("art-poetique", 9)).toBe(true);
  });
});
