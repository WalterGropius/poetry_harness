import "server-only";
/**
 * The parallel lexicon: every word's rhymes in its own language and its sound-twins in the
 * other two, through one rough phonetic alphabet shared by English, French and Czech.
 * Words are ranked by how often the public-domain poets used them (lib/lexicon/freq.ts),
 * so "day" brings "away, may, decay" before the surnames the pronouncing dictionary is full of.
 */
import { CS_WORDS } from "@/lib/lexicon/cs-words";
import { FR_WORDS } from "@/lib/lexicon/fr-words";
import { FREQ_TIERS } from "@/lib/lexicon/freq";
import { cmuLexicon, cmuWords } from "@/lib/prosody/cmu";
import { rhymeFor } from "@/lib/prosody/analyze";
import { compareRhyme } from "@/lib/prosody/rhyme";
import { looseTail, nuclei } from "@/lib/prosody/cs";
import { rhymeFromPhones } from "@/lib/prosody/en";
import { countWord } from "@/lib/prosody/fr";
import { POEMS } from "@/lib/corpus/poems";
import type { BabelResult } from "@/lib/lexicon/types";
import type { Lang, RhymeInfo } from "@/lib/prosody/types";

interface Entry {
  word: string;
  r: RhymeInfo;
  /** Syllables when the word stands alone. */
  n: number;
  /** Higher = more at home in verse. */
  rank: number;
}

interface Index {
  byTail: Map<string, Entry[]>;
  byRough: Map<string, Entry[]>;
  /** Buckets for near rhymes: the last syllable, and the closing consonants. */
  byLast: Map<string, Entry[]>;
  byCoda: Map<string, Entry[]>;
}

const tailKey = (lang: Lang, r: RhymeInfo) => (lang === "cs" ? looseTail(r) : r.tail.join("|"));
const push = (m: Map<string, Entry[]>, k: string, e: Entry) => {
  const list = m.get(k);
  if (list) list.push(e);
  else m.set(k, [e]);
};

const tiers = new Map<Lang, Map<string, number>>();
/** Tier of a word (0 = most frequent in the poets), or -1 if they never used it. */
function tierOf(lang: Lang, word: string): number {
  let m = tiers.get(lang);
  if (!m) {
    m = new Map();
    FREQ_TIERS[lang].forEach((block, t) => {
      for (const w of block.split(/\s+/)) if (w && !m!.has(w)) m!.set(w, t);
    });
    tiers.set(lang, m);
  }
  return m.get(word) ?? -1;
}

function libraryWords(lang: Lang): Set<string> {
  const s = new Set<string>();
  for (const p of POEMS.filter((p) => p.lang === lang)) for (const w of p.text.toLowerCase().match(/[\p{L}']+/gu) ?? []) s.add(w);
  return s;
}

const building = new Map<Lang, Promise<Index>>();
const pause = () => new Promise<void>((r) => setImmediate(r));

/** Built once per language, in slices, so the first lookup never freezes the other stations. */
function index(lang: Lang): Promise<Index> {
  let p = building.get(lang);
  if (!p) {
    p = build(lang);
    building.set(lang, p);
  }
  return p;
}

async function build(lang: Lang): Promise<Index> {
  const ix: Index = { byTail: new Map(), byRough: new Map(), byLast: new Map(), byCoda: new Map() };
  const library = libraryWords(lang);
  const add = (word: string, r: RhymeInfo, n: number, rank: number) => {
    const e: Entry = { word, r, n, rank };
    push(ix.byTail, tailKey(lang, r), e);
    const rk = roughKey(r.rough);
    if (rk) push(ix.byRough, rk, e);
    push(ix.byLast, `${r.ending}:${r.last.join("|")}`, e);
    if (r.coda.length) push(ix.byCoda, `${r.ending}:${r.coda.join("|")}`, e);
  };
  const rankOf = (w: string, fallback: number) => {
    const t = tierOf(lang, w);
    return (t >= 0 ? 7 - t : fallback) + (library.has(w) ? 0.5 : 0);
  };
  if (lang === "en") {
    const cmu = cmuWords();
    const hasFreq = FREQ_TIERS.en.length > 0;
    let k = 0;
    for (const [w, variants] of cmu) {
      if (++k % 6000 === 0) await pause();
      if (!/^[a-z]{2,14}$/.test(w)) continue;
      // The dictionary is half surnames. Real words inflect (-ed, -ing, -ly, -er); names mostly do not.
      const inflects = ["ed", "ing", "ly", "er", "ness"].some((x) => cmu.has(w + x) || cmu.has(w.replace(/e$/, "") + x));
      const fallback = inflects ? 1.5 : cmu.has(w + "s") ? 0.8 : 0;
      const rank = rankOf(w, fallback);
      // With the poets' word list in hand, a word they never used and that never inflects is left out.
      if (hasFreq && rank === 0) continue;
      const phones = variants[0].split(" ");
      add(w, rhymeFromPhones(phones, w), phones.filter((ph) => /[012]$/.test(ph)).length, rank);
    }
  } else {
    const base = lang === "fr" ? FR_WORDS : CS_WORDS;
    const seen = new Set<string>();
    const all = [...base, ...FREQ_TIERS[lang].flatMap((b) => b.split(/\s+/))];
    let k = 0;
    for (const w of all) {
      if (!w || seen.has(w) || w.length < 2) continue;
      seen.add(w);
      if (++k % 4000 === 0) await pause();
      // French: counted as a rhyme word is, at the line end, where a final mute e falls silent.
      const n = lang === "fr" ? countWord(w).base : nuclei(w).length;
      if (!n) continue;
      add(w, rhymeFor(lang, w), n, rankOf(w, 2));
    }
  }
  return ix;
}

/** Collapse the rough alphabet further so cross-language twins can meet. */
function roughKey(s: string): string {
  return s
    .toLowerCase()
    .replace(/[áà]/g, "a")
    .replace(/[éèêě]/g, "e")
    .replace(/[íý]/g, "i")
    .replace(/[óô]/g, "o")
    .replace(/[úůü]/g, "u")
    .replace(/ö/g, "e")
    .replace(/(ch|h)$/, "h")
    .replace(/[dt]$/, "t")
    .replace(/[bp]$/, "p")
    .replace(/[gk]$/, "k")
    .replace(/[zs]$/, "s")
    .replace(/[žš]$/, "š")
    .replace(/(.)\1+/g, "$1");
}

/** Words the poets used most come first; then the ones of a handy length. */
function ranked(list: Entry[], query: string): Entry[] {
  const seen = new Set<string>([query]);
  return list
    .filter((e) => (seen.has(e.word) ? false : (seen.add(e.word), true)))
    .sort((a, b) => b.rank - a.rank || Math.abs(a.word.length - 6) - Math.abs(b.word.length - 6) || a.word.localeCompare(b.word));
}

export async function babel(word: string, lang: Lang): Promise<BabelResult> {
  const w = word.toLowerCase().trim();
  const r = rhymeFor(lang, w, cmuLexicon);
  const own = await index(lang);
  // Czech: a monosyllable rhymes on one syllable, so "noc" also answers "pomoc" and "půlnoc" (and the reverse).
  const oneSyllable =
    lang === "cs"
      ? [...(own.byLast.get(`m:${r.last.join("|")}`) ?? []), ...(own.byLast.get(`f:${r.last.join("|")}`) ?? [])].filter((e) => (e.r.ending === "m" || r.ending === "m") && compareRhyme(e.r, r, lang).quality === "perfect")
      : [];
  const perfect = ranked([...(own.byTail.get(tailKey(lang, r)) ?? []), ...oneSyllable], w);
  const isPerfect = new Set(perfect.map((e) => e.word));
  // Near rhymes: neighbours by last syllable or by closing consonants, kept only if the engine hears a slant.
  const neighbours = [...(own.byLast.get(`${r.ending}:${r.last.join("|")}`) ?? []), ...(r.coda.length ? (own.byCoda.get(`${r.ending}:${r.coda.join("|")}`) ?? []) : [])];
  // Closest first: a shared last syllable, then pararhyme (the same consonants around a changed vowel), then the rest.
  const closeness = (e: Entry) => (compareRhyme(e.r, r, lang).quality === "weak" ? 2 : e.r.onset && e.r.onset === r.onset ? 1 : 0);
  const near = ranked(
    neighbours.filter((e) => !isPerfect.has(e.word) && e.word !== w && ["slant", "weak"].includes(compareRhyme(e.r, r, lang).quality)),
    w,
  )
    .map((e) => ({ e, c: closeness(e) }))
    .sort((a, b) => b.c - a.c)
    .map((x) => x.e);
  const twins: Partial<Record<Lang, string[]>> = {};
  for (const other of (["en", "fr", "cs"] as Lang[]).filter((l) => l !== lang)) {
    const ix = await index(other);
    twins[other] = ranked(ix.byRough.get(roughKey(r.rough)) ?? [], w)
      .slice(0, 24)
      .map((e) => e.word);
  }
  const top = perfect.slice(0, 120);
  const byN = new Map<number, string[]>();
  for (const e of top) byN.set(e.n, [...(byN.get(e.n) ?? []), e.word]);
  const selfN = lang === "en" ? (cmuLexicon(w)?.[0].split(" ").filter((ph) => /[012]$/.test(ph)).length ?? 0) : lang === "fr" ? countWord(w).base : nuclei(w).length;
  return {
    word: w,
    lang,
    display: r.display,
    rough: r.rough,
    ending: r.ending,
    syllables: selfN,
    rhymes: perfect.slice(0, 36).map((e) => e.word),
    groups: [...byN.entries()].sort((a, b) => a[0] - b[0]).map(([n, words]) => ({ n, words: words.slice(0, 40) })),
    near: near.slice(0, 24).map((e) => e.word),
    twins,
  };
}
