/**
 * Skeletons: a poem's rhythm with the words taken out. Extract one from any analysis,
 * then measure how well another poem (in any of the three languages) fills it.
 */
import { compareRhyme } from "./rhyme";
import type { Analysis, Ending, Lang, Line, LineFit, Skeleton, SkeletonFit } from "./types";

/**
 * How a line ends, metrically. Under a stress metre it is the metre that says so: a line whose
 * last slot is a fall ends feminine, whatever the last word's own stress ("temperate" closes a
 * ten-syllable iambic line on a promoted beat — masculine). Elsewhere the rhyme word decides.
 */
export function lineEnding(a: Analysis, l: Line): Ending {
  if (a.lang !== "fr" && a.meter.kind === "accentual-syllabic" && l.meter && l.meter.slots.every((x) => x >= 0)) return l.meter.template.endsWith("x") ? "f" : "m";
  return l.rhyme?.ending ?? "m";
}

export function extractSkeleton(a: Analysis, meta: { title?: string; author?: string } = {}): Skeleton {
  const real = a.lines.filter((l) => l.words.length);
  const refrainOf = new Map<number, string>();
  let r = 0;
  for (const d of a.devices.filter((d) => d.key === "device:refrain")) {
    const id = `R${++r}`;
    d.lines.forEach((i) => refrainOf.set(i, id));
  }
  // End words that return (a sestina's six, a ghazal's radif) become slots the new poem must honour.
  const endOf = new Map<number, string>();
  const byEnd = new Map<string, number[]>();
  real.forEach((l) => {
    const w = l.words[l.words.length - 1];
    if (!w || w.fn || refrainOf.has(l.index)) return;
    byEnd.set(w.norm, [...(byEnd.get(w.norm) ?? []), l.index]);
  });
  const returning = [...byEnd.values()].filter((idx) => idx.length >= 2);
  const share = returning.reduce((n, idx) => n + idx.length, 0) / Math.max(1, real.length);
  if (a.form.key === "form:sestina" || a.form.key === "form:ghazal" || share >= 0.5) {
    returning.sort((x, y) => x[0] - y[0]).forEach((idx, k) => idx.forEach((i) => endOf.set(i, `W${k + 1}`)));
  }
  return {
    v: 1,
    title: meta.title,
    author: meta.author,
    lang: a.lang,
    stanzas: a.stanzas.map((s) => s.length),
    lines: real.map((l) => ({
      syllables: l.count,
      pattern: a.lang === "fr" ? "" : l.pattern.replace(/\\/g, "x"),
      rhyme: l.letter || "x",
      ending: lineEnding(a, l),
      caesura: l.caesura,
      refrain: refrainOf.get(l.index),
      end: endOf.get(l.index),
      endWord: l.words[l.words.length - 1]?.norm,
    })),
    meter: { foot: a.meter.foot, feet: a.meter.feet, kind: a.meter.kind },
    form: a.form.key,
  };
}

/** Human-readable one-liner, e.g. "14 × 10σ · iamb ×5 · ABAB CDCD EFEF GG". */
export function describeSkeleton(s: Skeleton): string {
  const counts = s.lines.map((l) => l.syllables);
  const uniq = [...new Set(counts)];
  const len = uniq.length === 1 ? `${s.lines.length} × ${uniq[0]}σ` : `${s.lines.length} lines (${Math.min(...counts)}–${Math.max(...counts)}σ)`;
  const meter = s.meter.foot ? `${s.meter.foot} ×${s.meter.feet}` : s.meter.kind;
  let i = 0;
  const scheme = s.stanzas
    .map((n) => {
      const part = s.lines.slice(i, i + n).map((l) => l.rhyme).join("");
      i += n;
      return part;
    })
    .join(" ");
  return `${len} · ${meter} · ${scheme}`;
}

function patternSimilarity(want: string, got: string): number {
  if (!want || !got) return 1;
  const n = Math.max(want.length, got.length);
  let same = 0;
  for (let i = 0; i < Math.min(want.length, got.length); i++) {
    if (want[i] === got[i]) same++;
    else if (got[i] === "\\") same += 0.6;
  }
  return same / n;
}

const NOTES = {
  beyond: { en: "beyond the skeleton", fr: "au-delà du squelette", cs: "nad rámec kostry" },
  count: {
    en: (got: number, want: number) => `${got} for ${want} syllables`,
    fr: (got: number, want: number) => `${got} syllabes pour ${want}`,
    cs: (got: number, want: number) => `${got} slabik místo ${want}`,
  },
  drift: { en: "stresses drift from the pattern", fr: "les accents s'écartent du schéma", cs: "přízvuky se odchylují od vzorce" },
  rhyme: {
    en: (n: number) => `should rhyme with line ${n}`,
    fr: (n: number) => `devrait rimer avec le vers ${n}`,
    cs: (n: number) => `má se rýmovat s veršem ${n}`,
  },
  fem: { en: "wants a feminine ending", fr: "demande une terminaison féminine", cs: "žádá ženské zakončení" },
  masc: { en: "wants a masculine ending", fr: "demande une terminaison masculine", cs: "žádá mužské zakončení" },
  cesure: {
    en: (n: number) => `césure should fall after ${n}`,
    fr: (n: number) => `la césure devrait tomber après la ${n}ᵉ`,
    cs: (n: number) => `césura má padnout po ${n}. slabice`,
  },
  refrain: {
    en: (n: number) => `refrain: should repeat line ${n}`,
    fr: (n: number) => `refrain : devrait reprendre le vers ${n}`,
    cs: (n: number) => `refrén: má zopakovat verš ${n}`,
  },
  end: {
    en: (w: string, n: number) => `should end on “${w}” like line ${n}`,
    fr: (w: string, n: number) => `devrait finir sur « ${w} » comme le vers ${n}`,
    cs: (w: string, n: number) => `má končit slovem „${w}“ jako verš ${n}`,
  },
} as const;

const plain = (text: string) => text.toLocaleLowerCase().replace(/[^\p{L}\s']/gu, " ").replace(/\s+/g, " ").trim();

/** Share of words two lines have in common (a refrain may vary by a word and still be the refrain). */
function overlap(a: string, b: string): number {
  const x = plain(a).split(" ");
  const y = plain(b).split(" ");
  if (!x[0] || !y[0]) return 0;
  const bag = new Map<string, number>();
  y.forEach((w) => bag.set(w, (bag.get(w) ?? 0) + 1));
  let same = 0;
  for (const w of x) {
    const n = bag.get(w) ?? 0;
    if (n > 0) {
      same++;
      bag.set(w, n - 1);
    }
  }
  return same / Math.max(x.length, y.length);
}

/**
 * Fit a candidate analysis against a skeleton. Cross-language rules:
 * French targets ignore stress; French sources supply no stress pattern; Czech and English
 * targets are judged on stress positions only where the skeleton has them.
 * Notes come back in the interface language (`ui`).
 */
export function fitSkeleton(s: Skeleton, a: Analysis, opts: { offset?: number; ui?: Lang } = {}): SkeletonFit {
  const real = a.lines.filter((l) => l.words.length);
  const offset = opts.offset ?? 0;
  const ui: Lang = opts.ui ?? "en";
  const target: Lang = a.lang;
  /** The candidate's line standing at skeleton position j, if it has been written. */
  const at = (j: number) => (j - offset >= 0 && j - offset < real.length ? real[j - offset] : undefined);
  const fits: LineFit[] = real.map((l, k) => {
    const i = k + offset;
    const want = s.lines[i];
    if (!want) return { index: l.index, score: 0, syllables: { want: 0, got: l.count }, stress: null, rhyme: "free", ending: "free", notes: [NOTES.beyond[ui]] };
    const notes: string[] = [];
    const dSyl = Math.abs(l.count - want.syllables);
    const sylScore = dSyl === 0 ? 1 : dSyl === 1 ? 0.65 : dSyl === 2 ? 0.35 : 0.1;
    if (dSyl) notes.push(NOTES.count[ui](l.count, want.syllables));
    let stress: number | null = null;
    if (target !== "fr" && want.pattern) {
      stress = patternSimilarity(want.pattern, l.pattern);
      if (stress < 0.7) notes.push(NOTES.drift[ui]);
    }
    // Rhyme: does this line rhyme with earlier lines that share its letter?
    let rhyme: LineFit["rhyme"] = "free";
    if (want.rhyme !== "x") {
      const partners = s.lines.map((sl, j) => (j < i && sl.rhyme === want.rhyme ? at(j) : undefined)).filter((p): p is NonNullable<typeof p> => !!p);
      if (partners.length && l.rhyme) {
        const ok = partners.some((p) => p.rhyme && compareRhyme(l.rhyme!, p.rhyme, target).quality !== "none");
        rhyme = ok ? "ok" : "miss";
        if (!ok) notes.push(NOTES.rhyme[ui](partners[0].index + 1));
      }
    }
    // Refrains return; end words return.
    if (want.refrain) {
      const j = s.lines.findIndex((sl, jj) => jj < i && sl.refrain === want.refrain);
      const first = j >= 0 ? at(j) : undefined;
      if (first) {
        if (overlap(l.text, first.text) >= 0.6) rhyme = "ok";
        else {
          rhyme = "miss";
          notes.push(NOTES.refrain[ui](first.index + 1));
        }
      }
    }
    if (want.end) {
      const j = s.lines.findIndex((sl, jj) => jj < i && sl.end === want.end);
      const first = j >= 0 ? at(j) : undefined;
      const word = first?.words[first.words.length - 1]?.norm;
      if (first && word) {
        if (l.words[l.words.length - 1]?.norm === word) rhyme = rhyme === "miss" ? "miss" : "ok";
        else {
          rhyme = "miss";
          notes.push(NOTES.end[ui](word, first.index + 1));
        }
      }
    }
    let ending: LineFit["ending"] = "free";
    if (l.rhyme && s.lang === target) {
      ending = lineEnding(a, l) === want.ending ? "ok" : "miss";
      if (ending === "miss") notes.push(want.ending === "f" ? NOTES.fem[ui] : NOTES.masc[ui]);
    }
    const caesuraOk = want.caesura && target === "fr" ? (l.caesura === want.caesura ? 1 : 0.6) : 1;
    if (caesuraOk < 1) notes.push(NOTES.cesure[ui](want.caesura!));
    const parts = [sylScore * (target === "fr" ? 0.55 : 0.4), (stress ?? sylScore) * (target === "fr" ? 0 : 0.25), rhyme === "miss" ? 0 : 0.25, ending === "miss" ? 0.03 : 0.08];
    const weight = target === "fr" ? 0.88 : 0.98;
    const score = Math.max(0, Math.min(1, (parts.reduce((x, y) => x + y, 0) / weight) * caesuraOk));
    return { index: l.index, score, syllables: { want: want.syllables, got: l.count }, stress, rhyme, ending, notes };
  });
  const score = fits.length ? fits.reduce((x, f) => x + f.score, 0) / fits.length : 0;
  return { score, lines: fits };
}

/** Built-in skeletons for forms, so you can write into a shape without a source poem. */
export function formSkeleton(form: string, lang: Lang): Skeleton | null {
  const L = (syllables: number, rhyme: string, pattern = "", ending: "m" | "f" = "m", caesura: number | null = null, refrain?: string, end?: string) => ({ syllables, rhyme, pattern, ending, caesura, refrain, end });
  const iamb = (k: number) => "x/".repeat(k);
  const troch = (k: number) => "/x".repeat(k);
  const len = lang === "fr" ? 12 : lang === "cs" ? 10 : 10;
  const pat = lang === "fr" ? "" : lang === "cs" ? iamb(5) : iamb(5);
  const cs = lang === "fr" ? 6 : null;
  const mk = (stanzas: number[], lines: ReturnType<typeof L>[], foot: Skeleton["meter"]["foot"], feet: number | null, kind: Skeleton["meter"]["kind"]): Skeleton => ({
    v: 1,
    lang,
    stanzas,
    lines,
    meter: { foot, feet, kind },
    form,
  });
  switch (form) {
    case "form:sonnet-shakespearean":
      return mk([4, 4, 4, 2], [..."ABABCDCDEFEFGG"].map((r) => L(len, r, pat, "m", cs)), lang === "fr" ? null : "iamb", lang === "fr" ? null : 5, lang === "fr" ? "syllabic" : "accentual-syllabic");
    case "form:sonnet-petrarchan":
      return mk([4, 4, 3, 3], [..."ABBAABBACDECDE"].map((r) => L(len, r, pat, "m", cs)), lang === "fr" ? null : "iamb", lang === "fr" ? null : 5, lang === "fr" ? "syllabic" : "accentual-syllabic");
    case "form:sonnet-french":
      return mk([4, 4, 3, 3], [..."ABBAABBACCDEED"].map((r, i) => L(12, r, lang === "fr" ? "" : iamb(6), i % 2 ? "f" : "m", 6)), lang === "fr" ? null : "iamb", lang === "fr" ? null : 6, lang === "fr" ? "syllabic" : "accentual-syllabic");
    case "form:haiku":
      return mk([3], [L(5, "x"), L(7, "x"), L(5, "x")], null, null, "syllabic");
    case "form:tanka":
      return mk([5], [5, 7, 5, 7, 7].map((n) => L(n, "x")), null, null, "syllabic");
    case "form:cinquain":
      return mk([5], [2, 4, 6, 8, 2].map((n) => L(n, "x")), null, null, "syllabic");
    case "form:limerick":
      return mk([5], [L(8, "A", "x/xx/xx/"), L(8, "A", "x/xx/xx/"), L(5, "B", "x/xx/"), L(5, "B", "x/xx/"), L(8, "A", "x/xx/xx/")], "amphibrach", 3, "accentual-syllabic");
    case "form:villanelle": {
      const s = "ABA ABA ABA ABA ABA ABAA".replace(/ /g, "");
      const refr = ["R1", "", "R2", "", "", "R1", "", "", "R2", "", "", "R1", "", "", "R2", "", "", "R1", "R2"];
      return mk([3, 3, 3, 3, 3, 4], [...s].map((r, i) => L(len, r, pat, "m", cs, refr[i] || undefined)), lang === "fr" ? null : "iamb", lang === "fr" ? null : 5, lang === "fr" ? "syllabic" : "accentual-syllabic");
    }
    case "form:terza-rima":
      return mk([3, 3, 3, 3, 2], [..."ABABCBCDCDEDEE"].map((r) => L(len, r, pat, "m", cs)), lang === "fr" ? null : "iamb", lang === "fr" ? null : 5, lang === "fr" ? "syllabic" : "accentual-syllabic");
    case "form:quatrain":
      return mk([4], [..."ABAB"].map((r) => L(lang === "fr" ? 8 : 8, r, lang === "fr" ? "" : iamb(4))), lang === "fr" ? null : "iamb", lang === "fr" ? null : 4, lang === "fr" ? "syllabic" : "accentual-syllabic");
    case "form:ballad-stanza":
      return mk([4, 4], [..."xAxAxBxB"].map((r, i) => L(i % 2 ? 6 : 8, r, i % 2 ? iamb(3) : iamb(4))), "iamb", 4, "accentual-syllabic");
    case "form:couplet":
      return mk([2, 2, 2], [..."AABBCC"].map((r) => L(len, r, pat, "m", cs)), lang === "fr" ? null : "iamb", lang === "fr" ? null : 5, lang === "fr" ? "syllabic" : "accentual-syllabic");
    case "form:triolet":
      return mk([8], [..."ABAAABAB"].map((r, i) => L(8, r, lang === "fr" ? "" : iamb(4), "m", null, i === 0 || i === 3 || i === 6 ? "R1" : i === 1 || i === 7 ? "R2" : undefined)), lang === "fr" ? null : "iamb", 4, lang === "fr" ? "syllabic" : "accentual-syllabic");
    case "form:blank-verse":
      return mk([10], Array.from({ length: 10 }, () => L(10, "x", iamb(5))), "iamb", 5, "accentual-syllabic");
    case "form:sonnet-spenserian":
      return mk([4, 4, 4, 2], [..."ABABBCBCCDCDEE"].map((r) => L(len, r, pat, "m", cs)), lang === "fr" ? null : "iamb", lang === "fr" ? null : 5, lang === "fr" ? "syllabic" : "accentual-syllabic");
    case "form:rubai":
      return mk([4, 4], [..."AAxABBxB"].map((r) => L(len, r, pat, "m", cs)), lang === "fr" ? null : "iamb", lang === "fr" ? null : 5, lang === "fr" ? "syllabic" : "accentual-syllabic");
    case "form:ottava-rima":
      return mk([8], [..."ABABABCC"].map((r) => L(len, r, pat, "m", cs)), lang === "fr" ? null : "iamb", lang === "fr" ? null : 5, lang === "fr" ? "syllabic" : "accentual-syllabic");
    case "form:rhyme-royal":
      return mk([7], [..."ABABBCC"].map((r) => L(len, r, pat, "m", cs)), lang === "fr" ? null : "iamb", lang === "fr" ? null : 5, lang === "fr" ? "syllabic" : "accentual-syllabic");
    case "form:sestina": {
      // Retrogradatio cruciata: each stanza takes the previous one's end words in the order 6 1 5 2 4 3.
      const order: number[][] = [[1, 2, 3, 4, 5, 6]];
      for (let k = 1; k < 6; k++) {
        const p = order[k - 1];
        order.push([p[5], p[0], p[4], p[1], p[3], p[2]]);
      }
      const ends = [...order.flat(), 5, 3, 1]; // envoi: the lines close on 5, 3, 1 (2, 4, 6 ride inside them)
      return mk([6, 6, 6, 6, 6, 6, 3], ends.map((w) => L(len, "x", pat, "m", cs, undefined, `W${w}`)), lang === "fr" ? null : "iamb", lang === "fr" ? null : 5, lang === "fr" ? "syllabic" : "accentual-syllabic");
    }
    case "form:pantoum": {
      // Lines 2 and 4 of each quatrain return as 1 and 3 of the next; the last stanza closes the ring on lines 3 and 1.
      const rh = "ABABBCBCCDCDDADA";
      const rf = ["R1", "R2", "R3", "R4", "R2", "R5", "R4", "R6", "R5", "R7", "R6", "R8", "R7", "R3", "R8", "R1"];
      const l8 = lang === "fr" ? 12 : 8;
      return mk([4, 4, 4, 4], [...rh].map((r, i) => L(l8, r, lang === "fr" ? "" : iamb(4), "m", lang === "fr" ? 6 : null, rf[i])), lang === "fr" ? null : "iamb", lang === "fr" ? null : 4, lang === "fr" ? "syllabic" : "accentual-syllabic");
    }
    case "form:ghazal":
      // Five couplets; the radif (one end word) closes both lines of the first and the second line of every other.
      return mk([2, 2, 2, 2, 2], [..."AAxAxAxAxA"].map((r) => L(12, r, "", "m", null, undefined, r === "A" ? "W1" : undefined)), null, null, "free");
    case "form:rondeau": {
      // AABBA AABr AABBAr — the rentrement (r) is the poem's opening words, come back alone.
      const rh = [..."AABBA", ..."AAB", "x", ..."AABBA", "x"];
      return mk([5, 4, 6], rh.map((r) => (r === "x" ? L(4, "x", lang === "fr" ? "" : iamb(2), "m", null, "R1") : L(8, r, lang === "fr" ? "" : iamb(4)))), lang === "fr" ? null : "iamb", lang === "fr" ? null : 4, lang === "fr" ? "syllabic" : "accentual-syllabic");
    }
    case "form:rap-verse":
      // Sixteen bars in couplets: the count is a breath, not a law, and no stress contract — the beat sets it.
      return mk([4, 4, 4, 4], [..."AABBCCDDEEFFGGHH"].map((r) => L(12, r)), null, null, "accentual");
    case "form:trochaic-tetrameter":
      return mk([4], Array.from({ length: 4 }, (_, i) => L(7, "AABB"[i], troch(4).slice(0, 7))), "trochee", 4, "accentual-syllabic");
    default:
      return null;
  }
}

export const SKELETON_FORMS = [
  "form:sonnet-shakespearean",
  "form:sonnet-petrarchan",
  "form:sonnet-french",
  "form:sonnet-spenserian",
  "form:villanelle",
  "form:terza-rima",
  "form:triolet",
  "form:rondeau",
  "form:pantoum",
  "form:sestina",
  "form:ghazal",
  "form:ottava-rima",
  "form:rhyme-royal",
  "form:rubai",
  "form:ballad-stanza",
  "form:quatrain",
  "form:couplet",
  "form:blank-verse",
  "form:rap-verse",
  "form:limerick",
  "form:haiku",
  "form:tanka",
  "form:cinquain",
] as const;
