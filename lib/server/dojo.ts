import "server-only";
/**
 * The Dojo's question-setter. Every drill is cut from the public-domain library and
 * refereed by the prosody engine, so the answers are the engine's own readings — and a
 * seed makes a set reproducible (the daily five are the same five for everyone that day).
 */
import { POEMS, type Poem } from "@/lib/corpus/poems";
import type { Lang, Tri } from "@/lib/atlas/types";
import type { Challenge, CountChallenge, DojoKind, DojoSet, FillChallenge, FormChallenge, MetreChallenge, RhymeChallenge, RhymeClass, ScanChallenge, SchemeChallenge, Source } from "@/lib/dojo/types";
import { DOJO_KINDS, KIND_LANGS } from "@/lib/dojo/types";
import { rhymeFor } from "@/lib/prosody/analyze";
import { cmuLexicon } from "@/lib/prosody/cmu";
import { normalizeScheme } from "@/lib/prosody/form";
import { readLine, weigh } from "@/lib/prosody/inspect";
import { compareRhyme } from "@/lib/prosody/rhyme";
import { sliceAnalysis } from "@/lib/prosody/slice";
import { isFunctionWord } from "@/lib/prosody/text";
import type { Analysis, Foot, Line } from "@/lib/prosody/types";
import { analyzeText } from "./engine";

// ─── Library, analysed once ──────────────────────────────────────────────────

const analysed = new Map<string, Analysis>();
function read(p: Poem): Analysis {
  let a = analysed.get(p.id);
  if (!a) {
    a = analyzeText(p.text, p.lang);
    analysed.set(p.id, a);
  }
  return a;
}
const real = (a: Analysis) => a.lines.filter((l) => l.words.length);
const numberOf = (a: Analysis, l: Line) => real(a).findIndex((x) => x.index === l.index) + 1;
const src = (p: Poem, line?: number): Source => ({ poem: p.id, title: p.title, author: p.author, line });

function rand(seed: number) {
  let x = (seed >>> 0) || 0x9e3779b9;
  return () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x / 4294967296;
  };
}
type R = () => number;
const pick = <T,>(xs: T[], r: R): T | undefined => (xs.length ? xs[Math.floor(r() * xs.length)] : undefined);
function shuffle<T>(xs: T[], r: R): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ─── Pools (built lazily per language) ───────────────────────────────────────

interface LineRef {
  p: Poem;
  a: Analysis;
  l: Line;
}

const pools = new Map<string, unknown>();
function pool<T>(key: string, build: () => T): T {
  if (!pools.has(key)) pools.set(key, build());
  return pools.get(key) as T;
}

const poemsOf = (lang: Lang) => POEMS.filter((p) => p.lang === lang);

function scanPool(lang: Lang): LineRef[] {
  return pool(`scan:${lang}`, () => {
    const out: LineRef[] = [];
    for (const p of poemsOf(lang)) {
      const a = read(p);
      if (a.meter.kind !== "accentual-syllabic" || a.meter.regularity < 0.5) continue;
      // A steady poem lends any clean line; a loose one (a folk song, sprung rhythm) only its flawless ones.
      const limit = a.meter.regularity >= 0.7 ? 0.17 : 0.07;
      for (const l of real(a)) {
        const m = l.meter;
        if (!m || l.count < 6 || l.count > 12 || m.cost > limit || m.template.length !== l.count || m.slots.some((s) => s < 0)) continue;
        const r = readLine(a, l.index);
        if (!r || r.feet.some((f) => f.kind === "inversion" || f.kind === "substitution" || f.kind === "spondee")) continue;
        out.push({ p, a, l });
      }
    }
    return out;
  });
}

function countPool(lang: Lang): LineRef[] {
  return pool(`count:${lang}`, () => {
    const out: LineRef[] = [];
    for (const p of poemsOf(lang)) {
      const a = read(p);
      // Only lines the poem itself vouches for: the count the engine found is the count the poem keeps.
      if (a.meter.kind === "free") continue;
      const stanzaCounts = a.stanzas.map((s) => s.map((i) => a.lines[i].count).join(","));
      const columnar = a.stanzas.length >= 2 && new Set(stanzaCounts).size <= Math.ceil(a.stanzas.length / 2);
      for (const l of real(a)) {
        if (l.count < 4 || l.count > 14) continue;
        if (!columnar && l.count !== a.meter.syllables) continue;
        const interesting =
          lang === "fr"
            ? l.syllables.some((s) => s.emuet || s.dierese || (s.elided && s.word !== l.words.length - 1))
            : l.words.some((w) => w.syllables.some((s) => s.nucleus === "r" || s.nucleus === "l")) || l.words.some((w) => w.syllables.length >= 3);
        if (interesting) out.push({ p, a, l });
      }
    }
    return out;
  });
}

function metrePool(lang: Lang): LineRef[] {
  return pool(`metre:${lang}`, () => {
    const out: LineRef[] = [];
    for (const p of poemsOf(lang)) {
      const a = read(p);
      // The metre must be unmistakable: steady, and not one the ear could take two ways.
      if (a.meter.kind !== "accentual-syllabic" || !a.meter.foot || a.meter.regularity < (a.meter.alt ? 0.76 : 0.74)) continue;
      const rl = real(a);
      for (let k = 0; k + 1 < rl.length; k++) {
        const [x, y] = [rl[k], rl[k + 1]];
        if (x.stanza !== y.stanza || !x.meter || !y.meter || x.meter.cost > 0.18 || y.meter.cost > 0.18) continue;
        out.push({ p, a, l: x });
      }
    }
    return out;
  });
}

const SCHEMES: Record<number, string[]> = {
  3: ["AAA", "ABA", "AxA", "xAA", "AAx"],
  4: ["ABAB", "ABBA", "AABB", "xAxA", "AAxA", "AAAA"],
  5: ["AABBA", "ABABB", "ABAAB", "ABBAB", "AABAB"],
  6: ["ABABCC", "AABBCC", "ABCABC", "AABCCB", "ABABAB", "ABBAAB"],
  7: ["ABABBCC", "ABABCCB", "AABBCCC"],
  8: ["ABABABCC", "ABABCDCD", "ABBAABBA", "AABBCCDD", "ABABBCBC"],
};

interface StanzaRef {
  p: Poem;
  a: Analysis;
  lines: number[];
  scheme: string;
}

function schemePool(lang: Lang): StanzaRef[] {
  return pool(`scheme:${lang}`, () => {
    const out: StanzaRef[] = [];
    for (const p of poemsOf(lang)) {
      const a = read(p);
      for (const st of a.stanzas) {
        const opts = SCHEMES[st.length];
        if (!opts) continue;
        // Letters as the stanza alone shows them: a rhyme that only answers outside the stanza is, inside it, free.
        const letters = st.map((i) => a.lines[i].letter);
        const local = letters.map((x) => (x !== "x" && letters.filter((y) => y === x).length < 2 ? "x" : x));
        const scheme = normalizeScheme(local.join(""));
        if (opts.includes(scheme)) out.push({ p, a, lines: st, scheme });
      }
    }
    return out;
  });
}

interface EndWord {
  word: string;
  count: number;
  line: Line;
}

function endWords(lang: Lang): EndWord[] {
  return pool(`ends:${lang}`, () => {
    const seen = new Set<string>();
    const out: EndWord[] = [];
    for (const p of poemsOf(lang))
      for (const l of real(read(p))) {
        const w = l.words[l.words.length - 1];
        // An elided clitic (d'Orphée, l'heure) makes a poor quiz word: the gap would swallow the clitic.
        if (!w || w.norm.length < 2 || seen.has(w.norm) || isFunctionWord(w.text, lang) || (lang === "fr" && /['’]/.test(w.text))) continue;
        seen.add(w.norm);
        out.push({ word: w.text, count: w.syllables.length, line: l });
      }
    return out;
  });
}

interface FillRef extends LineRef {
  partner: Line;
}

function fillPool(lang: Lang): FillRef[] {
  return pool(`fill:${lang}`, () => {
    const out: FillRef[] = [];
    for (const p of poemsOf(lang)) {
      const a = read(p);
      const rl = real(a);
      rl.forEach((l, k) => {
        if (!l.letter || l.letter === "x" || !l.rhyme || l.words.length < 3) return;
        const w = l.words[l.words.length - 1];
        if (w.norm.length < 2 || isFunctionWord(w.text, lang) || (lang === "fr" && /['’]/.test(w.text))) return;
        const partner = rl.slice(Math.max(0, k - 4), k).reverse().find((x) => x.letter === l.letter && x.rhyme && x.rhyme.word !== l.rhyme!.word);
        if (!partner || !partner.rhyme) return;
        const q = compareRhyme(l.rhyme, partner.rhyme, lang).quality;
        if (q !== "perfect" && q !== "rich") return;
        out.push({ p, a, l, partner });
      });
    }
    return out;
  });
}

const NAMEABLE = new Set([
  "form:sonnet-shakespearean",
  "form:sonnet-petrarchan",
  "form:sonnet-french",
  "form:sonnet-spenserian",
  "form:villanelle",
  "form:terza-rima",
  "form:triolet",
  "form:rondeau",
  "form:pantoum",
  "form:limerick",
  "form:ballad-stanza",
  "form:blank-verse",
  "form:couplet",
  "form:rubai",
  "form:ottava-rima",
  "form:free-verse",
]);

function formPool(lang: Lang): { p: Poem; a: Analysis }[] {
  return pool(`form:${lang}`, () =>
    poemsOf(lang)
      .map((p) => ({ p, a: read(p) }))
      .filter(({ a }) => NAMEABLE.has(a.form.key) && a.form.confidence >= 0.7 && a.stats.lines <= 24),
  );
}

// ─── Rhyme or not: pairs chosen by hand, kept only where the engine agrees ───

const t3 = (en: string, fr: string, cs: string): Tri => ({ en, fr, cs });
const WHY = {
  true: t3("A true rhyme: the same sounds from the last stressed vowel to the end.", "Rime vraie : les mêmes sons depuis la dernière voyelle accentuée jusqu'à la fin.", "Pravý rým: stejné hlásky od poslední přízvučné samohlásky do konce."),
  earOnly: t3("A true rhyme the eye would never guess: the spellings differ, the sounds agree.", "Une rime vraie que l'œil ne devinerait pas : l'orthographe diffère, les sons concordent.", "Pravý rým, který by oko neuhodlo: pravopis se liší, hlásky se shodují."),
  eye: t3("An eye rhyme: the spelling agrees, the vowels do not.", "Rime pour l'œil : l'orthographe concorde, pas les voyelles.", "Rým pro oko: pravopis se shoduje, samohlásky ne."),
  eyeNear: t3("Looks like a rhyme, sounds like half of one: the consonants agree, the vowels differ.", "On dirait une rime, ce n'en est que la moitié : les consonnes concordent, les voyelles diffèrent.", "Vypadá jako rým, zní jako půlka rýmu: souhlásky se shodují, samohlásky ne."),
  consonance: t3("Pararhyme: the consonant frame is kept and the vowel changed — Owen's signature.", "Pararime : la charpente de consonnes est gardée, la voyelle changée — la signature d'Owen.", "Pararým: souhlásková kostra zůstává, samohláska se mění — poznávací znamení Owena."),
  promoted: t3("A promoted rhyme: an unstressed last syllable is carried up to the rhyme by the metre.", "Rime promue : une dernière syllabe atone est hissée à la rime par le mètre.", "Povýšený rým: nepřízvučnou poslední slabiku vynese k rýmu metrum."),
  hymn: t3("A hymn-book near rhyme: one vowel apart.", "Rime approchée de cantique : à une voyelle près.", "Přibližný rým z kancionálu: rozdíl jedné samohlásky."),
  none: t3("No rhyme: neither the vowel nor what follows agrees.", "Pas de rime : ni la voyelle ni ce qui la suit ne concordent.", "Žádný rým: neshoduje se samohláska ani to, co následuje."),
  gender: t3("Not in classical verse: a masculine ending never rhymes with a feminine one, even when the sounds are close.", "Pas en vers classique : une terminaison masculine ne rime jamais avec une féminine, même quand les sons se touchent.", "V klasickém verši ne: mužské zakončení se nikdy nerýmuje s ženským, i když si jsou hlásky blízké."),
  normande: t3("The old “rime normande”: the infinitive's -er is a closed é with a silent r; in “mer” the r sounds. The eye rhymes, the ear does not.", "La vieille « rime normande » : le -er de l'infinitif est un é fermé à r muet ; dans « mer », l'r sonne. L'œil rime, l'oreille non.", "Stará „normanská“ rýmová licence: -er infinitivu je zavřené é s němým r; v „mer“ r zní. Oko rýmuje, ucho ne."),
  rich: t3("A rich rhyme: the consonant before the vowel agrees as well.", "Rime riche : la consonne d'appui concorde aussi.", "Bohatý rým: shoduje se i souhláska před samohláskou."),
  assonance: t3("Assonance only: the vowel agrees, the consonant after it does not.", "Simple assonance : la voyelle concorde, pas la consonne qui suit.", "Pouhá asonance: samohláska se shoduje, souhláska za ní ne."),
  femme: t3("A true rhyme: “femme” is said with an a.", "Rime vraie : « femme » se prononce avec un a.", "Pravý rým: „femme“ se vyslovuje s a."),
  penult: t3("A true Czech rhyme: longer words rhyme from the second-to-last vowel.", "Rime tchèque vraie : les mots longs riment depuis l'avant-dernière voyelle.", "Pravý český rým: delší slova se rýmují od předposlední samohlásky."),
  devoice: t3("A true rhyme: the final d is said t, so the endings sound alike.", "Rime vraie : le d final se prononce t, les finales sonnent donc pareil.", "Pravý rým: koncové d se vyslovuje jako t, zakončení tedy znějí stejně."),
  quantity: t3("Close, not exact: the vowels differ only in length.", "Proche, pas exacte : les voyelles ne diffèrent que par la durée.", "Blízko, ne přesně: samohlásky se liší jen délkou."),
  mne: t3("A true rhyme: mě and mně are one and the same sound.", "Rime vraie : mě et mně sont un seul et même son.", "Pravý rým: mě a mně je jedna a tatáž hláska."),
  liquid: t3("No rhyme: one syllable is built on r, the other on a vowel.", "Pas de rime : une syllabe repose sur un r, l'autre sur une voyelle.", "Žádný rým: jedna slabika stojí na r, druhá na samohlásce."),
};

const PAIRS: Record<Lang, [string, string, RhymeClass, keyof typeof WHY][]> = {
  en: [
    ["day", "May", "true", "true"],
    ["night", "bright", "true", "true"],
    ["breath", "death", "true", "true"],
    ["fire", "desire", "true", "true"],
    ["flying", "dying", "true", "true"],
    ["remember", "December", "true", "true"],
    ["bird", "heard", "true", "earOnly"],
    ["motion", "ocean", "true", "earOnly"],
    ["bough", "now", "true", "earOnly"],
    ["hour", "flower", "true", "earOnly"],
    ["beauty", "duty", "true", "earOnly"],
    ["moon", "June", "true", "earOnly"],
    ["cough", "though", "none", "eye"],
    ["bough", "through", "none", "eye"],
    ["word", "sword", "none", "eye"],
    ["were", "here", "none", "eye"],
    ["love", "move", "near", "eyeNear"],
    ["good", "flood", "near", "eyeNear"],
    ["stone", "gone", "near", "eyeNear"],
    ["home", "come", "near", "eyeNear"],
    ["tomb", "comb", "near", "eyeNear"],
    ["said", "maid", "near", "eyeNear"],
    ["laughter", "daughter", "near", "eyeNear"],
    ["heaven", "given", "near", "hymn"],
    ["temperate", "date", "near", "promoted"],
    ["escaped", "scooped", "near", "consonance"],
    ["groined", "groaned", "near", "consonance"],
    ["hall", "hell", "near", "consonance"],
    ["sing", "song", "near", "consonance"],
    ["cat", "cut", "near", "consonance"],
    ["room", "storm", "none", "none"],
    ["ring", "sun", "none", "none"],
  ],
  fr: [
    ["amour", "toujours", "true", "true"],
    ["voyage", "équipage", "true", "true"],
    ["nuit", "luit", "true", "true"],
    ["rose", "chose", "true", "true"],
    ["vent", "souvent", "true", "true"],
    ["tombe", "colombe", "true", "true"],
    ["monde", "onde", "true", "true"],
    ["aile", "elle", "true", "earOnly"],
    ["voix", "bois", "true", "earOnly"],
    ["beau", "eau", "true", "earOnly"],
    ["temps", "printemps", "true", "earOnly"],
    ["or", "dort", "true", "earOnly"],
    ["femme", "flamme", "true", "femme"],
    ["mer", "amer", "true", "rich"],
    ["ombre", "sombre", "true", "rich"],
    ["soir", "espoir", "true", "rich"],
    ["ciel", "miel", "true", "rich"],
    ["mer", "mère", "none", "gender"],
    ["pluie", "ennui", "none", "gender"],
    ["aimer", "mer", "none", "normande"],
    ["lit", "lys", "near", "assonance"],
    ["hélas", "las", "near", "assonance"],
  ],
  cs: [
    ["noc", "moc", "true", "true"],
    ["máj", "háj", "true", "true"],
    ["čas", "hlas", "true", "true"],
    ["sen", "den", "true", "true"],
    ["růže", "může", "true", "true"],
    ["hoře", "moře", "true", "true"],
    ["lásky", "krásky", "true", "true"],
    ["smrt", "krt", "true", "true"],
    ["odbila", "svítila", "true", "penult"],
    ["stinných", "jiných", "true", "penult"],
    ["květ", "pohled", "true", "devoice"],
    ["země", "jemně", "true", "mne"],
    ["kraj", "ráj", "near", "quantity"],
    ["láska", "maska", "near", "quantity"],
    ["vlna", "plná", "near", "quantity"],
    ["luka", "zakuká", "near", "quantity"],
    ["oči", "noci", "near", "assonance"],
    ["noc", "nos", "none", "none"],
    ["dům", "strom", "none", "none"],
    ["srdce", "ruce", "none", "liquid"],
  ],
};

const classOf = (q: string): RhymeClass => (q === "perfect" || q === "rich" || q === "identical" ? "true" : q === "weak" || q === "slant" ? "near" : "none");

/** The curated pairs with the engine's verdict beside the intended one (the tests keep them in step). */
export function rhymePairsAudit(): { lang: Lang; a: string; b: string; want: RhymeClass; got: RhymeClass }[] {
  const out: { lang: Lang; a: string; b: string; want: RhymeClass; got: RhymeClass }[] = [];
  for (const lang of ["en", "fr", "cs"] as Lang[])
    for (const [a, b, want] of PAIRS[lang]) out.push({ lang, a, b, want, got: classOf(compareRhyme(rhymeFor(lang, a, cmuLexicon), rhymeFor(lang, b, cmuLexicon), lang).quality) });
  return out;
}

function rhymePool(lang: Lang) {
  return pool(`rhyme:${lang}`, () => {
    const ok = new Set(rhymePairsAudit().filter((x) => x.lang === lang && x.want === x.got).map((x) => `${x.a}/${x.b}`));
    return PAIRS[lang].filter(([a, b]) => ok.has(`${a}/${b}`));
  });
}

// ─── Makers ──────────────────────────────────────────────────────────────────

const FEET_4: Foot[] = ["iamb", "trochee", "anapest", "dactyl"];

function makeScan(lang: Lang, r: R, id: string): ScanChallenge | null {
  const ref = pick(scanPool(lang), r);
  if (!ref) return null;
  const { p, a, l } = ref;
  const m = l.meter!;
  const reading = readLine(a, l.index)!;
  const counted = l.syllables.filter((s) => !s.elided);
  const light = new Set(reading.feet.filter((f) => f.kind === "pyrrhic").flatMap((f) => f.syls));
  const syllables = counted.map((s, i) => {
    const w = weigh(s, l.words[s.word]?.norm ?? "", lang);
    const strong = m.template[m.slots[i]] === "/";
    return { text: s.text, word: s.word, need: light.has(i) ? null : ((strong ? 1 : 0) as 0 | 1), hard: w === 0 || w === 4 };
  });
  return { id, kind: "scan", lang, source: src(p, numberOf(a, l)), a: sliceAnalysis(a, l.index, l.index), syllables, foot: m.foot, feet: m.feet, notes: reading.notes };
}

function makeCount(lang: Lang, r: R, id: string): CountChallenge | null {
  const ref = pick(countPool(lang), r);
  if (!ref) return null;
  const { p, a, l } = ref;
  const notes = (readLine(a, l.index)?.notes ?? []).filter((n) => ["fr-emuet", "fr-elision", "fr-final-e", "fr-dierese", "fr-cesure", "cs-liquid", "cs-proclitic"].includes(n.key));
  return { id, kind: "count", lang, source: src(p, numberOf(a, l)), a: sliceAnalysis(a, l.index, l.index), answer: l.count, notes };
}

function makeMetre(lang: Lang, r: R, id: string): MetreChallenge | null {
  const ref = pick(metrePool(lang), r);
  if (!ref) return null;
  const { p, a, l } = ref;
  const next = real(a)[numberOf(a, l)];
  const answer = a.meter.foot!;
  const options = shuffle(FEET_4.includes(answer) ? FEET_4 : [answer, ...shuffle(FEET_4, r).slice(0, 3)], r);
  return { id, kind: "metre", lang, source: src(p, numberOf(a, l)), a: sliceAnalysis(a, l.index, next.index), answer, feet: a.meter.feet ?? l.meter!.feet, options };
}

function makeScheme(lang: Lang, r: R, id: string): SchemeChallenge | null {
  const ref = pick(schemePool(lang), r);
  if (!ref) return null;
  const { p, a, lines, scheme } = ref;
  const others = shuffle(SCHEMES[lines.length].filter((x) => x !== scheme), r).slice(0, 3);
  return { id, kind: "scheme", lang, source: src(p, numberOf(a, a.lines[lines[0]])), a: sliceAnalysis(a, lines[0], lines[lines.length - 1], { reletter: true }), answer: scheme, options: shuffle([scheme, ...others], r) };
}

function makeRhyme(lang: Lang, r: R, id: string): RhymeChallenge | null {
  const row = pick(rhymePool(lang), r);
  if (!row) return null;
  const [a, b, answer, why] = row;
  const flip = r() < 0.5;
  return { id, kind: "rhyme", lang, a: flip ? b : a, b: flip ? a : b, answer, why: WHY[why] };
}

function makeFill(lang: Lang, r: R, id: string): FillChallenge | null {
  const ref = pick(fillPool(lang), r);
  if (!ref) return null;
  const { p, a, l, partner } = ref;
  const w = l.words[l.words.length - 1];
  const answerCount = w.syllables.length;
  const ends = shuffle(endWords(lang).filter((e) => e.word.toLowerCase() !== w.norm && e.line.rhyme && e.line.rhyme.word !== partner.rhyme!.word), r);
  const judged = ends.map((e) => ({ e, q: compareRhyme(e.line.rhyme!, partner.rhyme!, lang).quality }));
  const rhymesButLong = judged.find((x) => (x.q === "perfect" || x.q === "rich") && x.e.count !== answerCount);
  const sameCountNoRhyme = judged.filter((x) => x.q === "none" && x.e.count === answerCount);
  const noRhyme = judged.filter((x) => x.q === "none" && x.e.count !== answerCount);
  const wrong = [rhymesButLong, ...sameCountNoRhyme.slice(0, 3), ...noRhyme.slice(0, 3)].filter((x): x is NonNullable<typeof x> => !!x).slice(0, 3);
  if (wrong.length < 3) return null;
  const options = shuffle(
    [{ word: w.text, rhymes: true, count: l.count }, ...wrong.map((x) => ({ word: x.e.word, rhymes: x.q !== "none", count: l.count - answerCount + x.e.count }))],
    r,
  );
  // Context: from the rhyme partner (or three lines back, whichever is earlier) up to the gapped line.
  const rl = real(a);
  const k = rl.findIndex((x) => x.index === l.index);
  const start = Math.min(rl.findIndex((x) => x.index === partner.index), Math.max(0, k - 3));
  const before = rl.slice(start, k).map((x) => x.text.trim());
  const gapped = l.text.slice(0, w.start).trimStart() + "＿＿＿" + l.text.slice(w.end);
  return { id, kind: "fill", lang, source: src(p, numberOf(a, l)), before, gapped, partner: partner.words[partner.words.length - 1].text, count: l.count, options, answer: w.text, a: sliceAnalysis(a, rl[start].index, l.index, { reletter: true }) };
}

function makeForm(lang: Lang, r: R, id: string): FormChallenge | null {
  const ref = pick(formPool(lang), r);
  if (!ref) return null;
  const { p, a } = ref;
  const present = [...new Set((["en", "fr", "cs"] as Lang[]).flatMap((l) => formPool(l).map((x) => x.a.form.key)))];
  const others = shuffle([...new Set([...present, ...NAMEABLE])].filter((k) => k !== a.form.key && !(a.form.key.startsWith("form:sonnet") && k.startsWith("form:sonnet") && r() < 0.35)), r).slice(0, 3);
  return { id, kind: "form", lang, source: src(p), a: sliceAnalysis(a, 0, a.lines.length - 1), answer: a.form.key, options: shuffle([a.form.key, ...others], r) };
}

const MAKERS: Record<DojoKind, (lang: Lang, r: R, id: string) => Challenge | null> = { scan: makeScan, count: makeCount, metre: makeMetre, scheme: makeScheme, rhyme: makeRhyme, fill: makeFill, form: makeForm };

/** What can actually be asked, given the library as it stands. */
export function available(kind: DojoKind, lang: Lang): boolean {
  if (!KIND_LANGS[kind].includes(lang)) return false;
  switch (kind) {
    case "scan":
      return scanPool(lang).length > 0;
    case "count":
      return countPool(lang).length > 0;
    case "metre":
      return metrePool(lang).length > 0;
    case "scheme":
      return schemePool(lang).length > 0;
    case "rhyme":
      return rhymePool(lang).length > 0;
    case "fill":
      return fillPool(lang).length > 0;
    case "form":
      return formPool(lang).length > 0;
  }
}

export interface DojoRequest {
  seed: number;
  n: number;
  kinds?: DojoKind[];
  langs?: Lang[];
}

const DAILY_ORDER: DojoKind[][] = [
  ["scan", "count", "scheme", "fill", "rhyme"],
  ["metre", "rhyme", "count", "fill", "form"],
  ["rhyme", "scan", "scheme", "metre", "fill"],
];

export function buildSet(req: DojoRequest): DojoSet {
  const r = rand(req.seed);
  const langs = (req.langs?.length ? req.langs : (["en", "fr", "cs"] as Lang[])).filter((l) => ["en", "fr", "cs"].includes(l));
  const wanted = req.kinds?.length ? req.kinds.filter((k) => DOJO_KINDS.includes(k)) : null;
  const n = Math.max(1, Math.min(12, req.n));
  const usable = (k: DojoKind) => langs.filter((l) => available(k, l));
  const all = (wanted ?? DOJO_KINDS).filter((k) => usable(k).length);
  const out: Challenge[] = [];
  if (!all.length) return { seed: req.seed, challenges: out };
  // No kind asked for: a balanced set in a fixed order for the day; otherwise a shuffled run of the chosen kinds.
  const plan: DojoKind[] = wanted ? Array.from({ length: n }, (_, i) => all[i % all.length]) : DAILY_ORDER[req.seed % DAILY_ORDER.length].slice(0, n).map((k) => (usable(k).length ? k : pick(all, r)!));
  while (plan.length < n) plan.push(pick(all, r)!);
  const seen = new Set<string>();
  plan.forEach((kind, i) => {
    for (let attempt = 0; attempt < 12; attempt++) {
      const lang = pick(usable(kind), r) ?? pick(langs, r)!;
      const c = MAKERS[kind](lang, r, `${req.seed}-${i}`);
      if (!c) continue;
      const key = c.kind === "rhyme" ? `r:${[c.a, c.b].sort().join("/")}` : `${c.kind}:${c.source?.poem}:${c.source?.line}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(c);
      break;
    }
  });
  return { seed: req.seed, challenges: out };
}

/** How many questions each drill can draw on, per language (for the station's readout and for tests). */
export function poolSizes(): Record<DojoKind, Record<Lang, number>> {
  const size = (k: DojoKind, l: Lang) => (!KIND_LANGS[k].includes(l) ? 0 : k === "scan" ? scanPool(l).length : k === "count" ? countPool(l).length : k === "metre" ? metrePool(l).length : k === "scheme" ? schemePool(l).length : k === "rhyme" ? rhymePool(l).length : k === "fill" ? fillPool(l).length : formPool(l).length);
  return Object.fromEntries(DOJO_KINDS.map((k) => [k, { en: size(k, "en"), fr: size(k, "fr"), cs: size(k, "cs") }])) as Record<DojoKind, Record<Lang, number>>;
}
