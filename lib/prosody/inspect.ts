/**
 * The line inspector: what a scanning teacher would write in the margin of one line.
 * It names the feet the metre fitter aligned (inversion, spondee, pyrrhic), the licence the
 * line takes (feminine ending, headless, catalexis), and — for French and Czech — the
 * decisions the counting made (e muet, elision, diérèse, césure, proclitics, syllabic r/l).
 * Pure: it only reads an Analysis.
 */
import { FEET } from "./meter";
import type { Analysis, Foot, Lang, Line, Syllable } from "./types";

export type FootKind = "regular" | "inversion" | "spondee" | "pyrrhic" | "substitution" | "pickup" | "tail";

export interface FootRead {
  /** 1-based foot number; 0 for an anacrusis (pickup) and for the feminine tail. */
  n: number;
  /** Indices into the line's counted syllables. */
  syls: number[];
  /** What the metre asks for, e.g. "x/". */
  expected: string;
  /** How the syllables weigh on their own: "/" heavy, "x" light, "·" could go either way. */
  actual: string;
  kind: FootKind;
}

export type NoteKey =
  | "regular"
  | "feminine"
  | "double-feminine"
  | "headless"
  | "catalectic"
  | "anacrusis"
  | "initial-inversion"
  | "inversion"
  | "spondee"
  | "pyrrhic"
  | "substitution"
  | "extra"
  | "missing"
  | "fr-emuet"
  | "fr-elision"
  | "fr-final-e"
  | "fr-dierese"
  | "fr-cesure"
  | "fr-no-cesure"
  | "fr-coupes"
  | "cs-proclitic"
  | "cs-liquid"
  | "cs-mono-opening"
  | "cs-dactyl-incipit"
  | "cs-caesura"
  | "off-count";

export interface LineNote {
  key: NoteKey;
  /** Feet concerned (1-based). */
  feet?: number[];
  /** Words (or word groups) concerned, as written. */
  words?: string[];
  n?: number;
  text?: string;
}

export interface LineReading {
  line: number;
  feet: FootRead[];
  notes: LineNote[];
  template: string | null;
}

// Monosyllables that almost never carry a beat by themselves.
const LIGHT: Record<Lang, Set<string>> = {
  en: new Set("a an the of to in on at by and or but nor for with from as is was be it its his her my thy our your their that than if i me we us he him she they them thee thou you ye".split(" ")),
  fr: new Set(),
  cs: new Set("a i že se si v ve k ke s z ze o u".split(" ")),
};

/** 0 unstressed inside a word · 1 light clitic · 2 either · 3 heavy monosyllable · 4 lexical stress. */
export function weigh(s: Syllable, word: string, lang: Lang): 0 | 1 | 2 | 3 | 4 {
  if (s.flex) return 2;
  if (s.mono) {
    if (!s.fn) return 3;
    return LIGHT[lang].has(word) ? 1 : 2;
  }
  if (s.stress === 1) return 4;
  if (s.stress === 2) return 2; // secondary stress: the metre decides ("sometime" opens one line and closes another)
  return 0;
}

const glyph = (w: number) => (w >= 3 ? "/" : w <= 1 ? "x" : "·");

function counted(l: Line): Syllable[] {
  return l.syllables.filter((s) => !s.elided);
}

/** Group template slots into feet, honouring a pickup, a headless first foot and a trailing weak tail. */
function footSlots(foot: Foot, feet: number, tplLen: number, lead: number): { n: number; from: number; to: number; kind?: "pickup" | "tail" }[] {
  const fl = FEET[foot].length;
  const out: { n: number; from: number; to: number; kind?: "pickup" | "tail" }[] = [];
  let at = 0;
  if (lead > 0) {
    out.push({ n: 0, from: 0, to: lead, kind: "pickup" });
    at = lead;
  }
  for (let f = 0; f < feet && at < tplLen; f++) {
    const len = f === 0 && lead < 0 ? fl + lead : fl;
    const to = Math.min(tplLen, at + Math.max(1, len));
    out.push({ n: f + 1, from: at, to });
    at = to;
  }
  if (at < tplLen) out.push({ n: 0, from: at, to: tplLen, kind: "tail" });
  return out;
}

function readFeet(l: Line, lang: Lang): { feet: FootRead[]; extra: number[]; missing: number } {
  const m = l.meter;
  if (!m) return { feet: [], extra: [], missing: 0 };
  const syls = counted(l);
  const w = syls.map((s) => weigh(s, l.words[s.word]?.norm ?? "", lang));
  const groups = footSlots(m.foot, m.feet, m.template.length, m.lead ?? 0);
  const slotOf = m.slots ?? [];
  const extra: number[] = [];
  const bySlot = new Map<number, number>();
  slotOf.forEach((slot, i) => {
    if (slot < 0) extra.push(i);
    else bySlot.set(slot, i);
  });
  let missing = 0;
  const feet: FootRead[] = groups.map((g) => {
    const idx: number[] = [];
    for (let k = g.from; k < g.to; k++) {
      const i = bySlot.get(k);
      if (i === undefined) missing++;
      else idx.push(i);
    }
    const expected = m.template.slice(g.from, g.to);
    const actual = idx.map((i) => glyph(w[i])).join("");
    let kind: FootKind = g.kind ?? "regular";
    if (!g.kind && idx.length === g.to - g.from && expected.length >= 2) {
      if (expected.length === 2) {
        const weakAt = expected.indexOf("x");
        const strongAt = expected.indexOf("/");
        const a = w[idx[weakAt]];
        const b = w[idx[strongAt]];
        // The lenient reading of an opening foot ("Let me not…") belongs to rising metres only.
        const first = expected[0] === "x" && (g.from === 0 || (g.n === 1 && (m.lead ?? 0) > 0));
        if (a >= 3 && (b <= 1 || (b === 2 && first)) && (a === 4 || b === 0 || first)) kind = "inversion";
        else if (a >= 3 && b >= 3) kind = "spondee";
        else if (a <= 1 && b <= 1) kind = "pyrrhic";
      } else {
        const strongAt = expected.indexOf("/");
        const strong = strongAt >= 0 ? w[idx[strongAt]] : 4;
        const heavyWeak = idx.some((i, k) => expected[k] === "x" && w[i] === 4);
        if (strong === 0 || heavyWeak) kind = "substitution";
      }
    } else if (!g.kind && idx.length === 1 && expected === "/" ) {
      // A cut foot whose only syllable is slight: the beat is promoted ("symmetry", "temperate").
      if (w[idx[0]] <= 1) kind = "pyrrhic";
    } else if (!g.kind && idx.length < g.to - g.from) kind = "substitution";
    return { n: g.n, syls: idx, expected, actual, kind };
  });
  // Extra syllables ride with the foot of the syllable before them (or the first foot).
  for (const i of extra) {
    let host = feet.find((f) => f.syls.some((x) => x > i)) ?? feet[feet.length - 1];
    for (const f of feet) if (f.syls.some((x) => x < i)) host = f;
    if (host) {
      host.syls = [...host.syls, i].sort((x, y) => x - y);
      if (host.kind === "regular") host.kind = "substitution";
    }
  }
  return { feet, extra, missing };
}

const wordsOf = (l: Line, f: FootRead): string => {
  const c = counted(l);
  const ws = [...new Set(f.syls.map((i) => c[i]?.word).filter((x): x is number => x !== undefined))];
  return ws.map((wi) => l.words[wi]?.text ?? "").join(" ");
};

/** Accent groups of a French line, e.g. "2/4//3/3" for a classical tétramètre. */
export function coupes(l: Line): string | null {
  const c = counted(l);
  if (c.length < 6) return null;
  const accents = c.map((s, i) => (s.stress >= 1 && !s.emuet ? i + 1 : 0)).filter(Boolean);
  if (!accents.includes(c.length)) accents.push(c.length);
  const halves: number[][] = l.caesura ? [accents.filter((p) => p <= l.caesura!), accents.filter((p) => p > l.caesura!)] : [accents];
  const parts = halves.map((h, hi) => {
    const start = hi === 0 ? 0 : l.caesura!;
    const end = h[h.length - 1] ?? start;
    const len = end - start;
    // One mobile accent inside the hemistich: the one that divides it most evenly, never adjacent to its end.
    const inner = h.filter((p) => p < end - 1 && p > start).sort((x, y) => Math.abs(x - start - len / 2) - Math.abs(y - start - len / 2))[0];
    return inner ? `${inner - start}/${end - inner}` : `${len}`;
  });
  return parts.join("//");
}

export function readLine(a: Analysis, index: number): LineReading | null {
  const l = a.lines.find((x) => x.index === index);
  if (!l || !l.words.length) return null;
  const notes: LineNote[] = [];
  const c = counted(l);
  let feet: FootRead[] = [];

  if (a.lang !== "fr" && l.meter && a.meter.kind === "accentual-syllabic") {
    const r = readFeet(l, a.lang);
    feet = r.feet;
    if (l.meter.licence) notes.push({ key: l.meter.licence });
    const inv = feet.filter((f) => f.kind === "inversion");
    const initial = inv.filter((f) => f.n === 1);
    const medial = inv.filter((f) => f.n !== 1);
    if (initial.length) notes.push({ key: "initial-inversion", feet: [1], words: initial.map((f) => wordsOf(l, f)) });
    if (medial.length) notes.push({ key: "inversion", feet: medial.map((f) => f.n), words: medial.map((f) => wordsOf(l, f)) });
    const sp = feet.filter((f) => f.kind === "spondee");
    if (sp.length) notes.push({ key: "spondee", feet: sp.map((f) => f.n), words: sp.map((f) => wordsOf(l, f)) });
    const py = feet.filter((f) => f.kind === "pyrrhic");
    if (py.length) notes.push({ key: "pyrrhic", feet: py.map((f) => f.n), words: py.map((f) => wordsOf(l, f)) });
    const sub = feet.filter((f) => f.kind === "substitution");
    if (sub.length && !r.extra.length && !r.missing) notes.push({ key: "substitution", feet: sub.map((f) => f.n), words: sub.map((f) => wordsOf(l, f)) });
    if (r.extra.length) notes.push({ key: "extra", n: r.extra.length, words: [...new Set(r.extra.map((i) => l.words[c[i].word]?.text ?? ""))] });
    if (r.missing) notes.push({ key: "missing", n: r.missing });
  } else if (a.meter.syllables && l.count !== a.meter.syllables && a.meter.kind === "syllabic") {
    // Heterometric stanzas (4·4·3) are regular by position, so only flag a line that breaks its own column.
    const stanza = a.stanzas.find((s) => s.includes(l.index));
    const pos = stanza ? stanza.indexOf(l.index) : -1;
    const sameShape = stanza ? a.stanzas.filter((s) => s.length === stanza.length) : [];
    const column = sameShape.map((s) => a.lines[s[pos]]?.count).filter((n): n is number => typeof n === "number");
    const usual = column.length >= 2 ? mode(column) : a.meter.syllables;
    if (usual !== l.count) notes.push({ key: "off-count", n: l.count, text: String(usual) });
  }

  if (a.lang === "fr") {
    const pick = (pred: (s: Syllable) => boolean) => [...new Set(l.syllables.filter(pred).map((s) => l.words[s.word]?.text ?? ""))].filter(Boolean);
    const lastWord = l.words.length - 1;
    const counts = pick((s) => !!s.emuet);
    const elided = pick((s) => !!s.elided && s.word !== lastWord);
    const final = pick((s) => !!s.elided && s.word === lastWord);
    const die = pick((s) => !!s.dierese);
    if (counts.length) notes.push({ key: "fr-emuet", words: counts });
    if (elided.length) notes.push({ key: "fr-elision", words: elided });
    if (final.length) notes.push({ key: "fr-final-e", words: final });
    if (die.length) notes.push({ key: "fr-dierese", words: die });
    if (l.caesura) notes.push({ key: "fr-cesure", n: l.caesura, text: `${l.caesura}//${l.count - l.caesura}` });
    else if (l.count === 12) notes.push({ key: "fr-no-cesure" });
    const cp = coupes(l);
    if (cp && cp.includes("/")) notes.push({ key: "fr-coupes", text: cp });
  }

  if (a.lang === "cs") {
    const groups: string[] = [];
    l.words.forEach((w, wi) => {
      if (w.syllables.length === 1 && w.syllables[0].flex && w.syllables[0].stress === 1 && l.words[wi + 1]) groups.push(`${w.text} ${l.words[wi + 1].text}`);
    });
    if (groups.length) notes.push({ key: "cs-proclitic", words: groups });
    const liquid = l.words.filter((w) => w.syllables.some((s) => s.nucleus === "r" || s.nucleus === "l")).map((w) => w.text);
    if (liquid.length) notes.push({ key: "cs-liquid", words: liquid });
    if (a.meter.foot === "iamb" && l.words[0]) {
      const n = l.words[0].syllables.length;
      if (n === 1) notes.push({ key: "cs-mono-opening", words: [l.words[0].text] });
      else if (n === 3) notes.push({ key: "cs-dactyl-incipit", words: [l.words[0].text] });
    }
    if (l.caesura) notes.push({ key: "cs-caesura", n: l.caesura });
  }

  if (!notes.length && l.meter && a.meter.kind === "accentual-syllabic") notes.push({ key: "regular" });
  return { line: l.index, feet, notes, template: l.meter && a.lang !== "fr" ? l.meter.template : null };
}

function mode(xs: number[]): number {
  const m = new Map<number, number>();
  xs.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1));
  return [...m.entries()].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0][0];
}

/** Every line's variations in one compact list — fed to the reader model so it can cite real scansion. */
export function variationDigest(a: Analysis, max = 14): string[] {
  const out: string[] = [];
  const real = a.lines.filter((l) => l.words.length);
  real.forEach((l, k) => {
    const r = readLine(a, l.index);
    if (!r) return;
    const bits = r.notes
      .filter((n) => !["regular", "pyrrhic", "fr-final-e", "cs-mono-opening", "fr-cesure"].includes(n.key))
      .map((n) => `${n.key}${n.words?.length ? ` (${n.words.slice(0, 3).join(", ")})` : n.text ? ` ${n.text}` : ""}`);
    if (bits.length) out.push(`l.${k + 1}: ${bits.join("; ")}`);
  });
  return out.slice(0, max);
}

// ─── Plain words, in three languages ─────────────────────────────────────────

const q = (ws: string[] | undefined, lang: Lang) => {
  const [o, c] = lang === "fr" ? ["« ", " »"] : lang === "cs" ? ["„", "“"] : ["“", "”"];
  return (ws ?? []).map((w) => `${o}${w}${c}`).join(", ");
};
const ord = (feet: number[] | undefined, lang: Lang) => {
  const f = feet ?? [];
  if (!f.length) return "";
  return lang === "en" ? `foot ${f.join(", ")}` : lang === "fr" ? `pied ${f.join(", ")}` : `stopa ${f.join(", ")}`;
};

export function explain(n: LineNote, lang: Lang): string {
  const w = q(n.words, lang);
  const f = ord(n.feet, lang);
  const T: Record<NoteKey, Record<Lang, string>> = {
    regular: {
      en: "The line sits exactly on the metre.",
      fr: "Le vers épouse exactement le mètre.",
      cs: "Verš sedí přesně v metru.",
    },
    feminine: {
      en: "Feminine ending: one unstressed syllable after the last beat. The line does not close; it leans.",
      fr: "Terminaison féminine : une syllabe atone après le dernier temps fort. Le vers ne se ferme pas, il penche.",
      cs: "Ženské zakončení: po posledním přízvuku ještě jedna nepřízvučná slabika. Verš se nezavírá, nahýbá se.",
    },
    "double-feminine": {
      en: "Two unstressed syllables trail after the last beat (a triple ending).",
      fr: "Deux syllabes atones traînent après le dernier temps fort.",
      cs: "Po posledním přízvuku doznívají dvě nepřízvučné slabiky (daktylské zakončení).",
    },
    headless: {
      en: "Headless line: the opening unstressed syllable is dropped, so the line starts on the beat.",
      fr: "Vers acéphale : la syllabe atone initiale manque, le vers attaque sur le temps fort.",
      cs: "Bezhlavý verš: úvodní nepřízvučná slabika chybí, verš začíná rovnou na přízvuku.",
    },
    catalectic: {
      en: "Catalectic: the last foot is cut short, so the line ends on a beat instead of a fall.",
      fr: "Vers catalectique : le dernier pied est tronqué, le vers finit sur un temps fort.",
      cs: "Katalektický verš: poslední stopa je useknutá, verš končí přízvukem, ne poklesem.",
    },
    anacrusis: {
      en: "Anacrusis: an extra unstressed syllable before the first beat, like a pickup note.",
      fr: "Anacrouse : une syllabe atone avant le premier temps fort, comme une levée en musique.",
      cs: "Předrážka: nepřízvučná slabika před prvním přízvukem, jako předtaktí v hudbě.",
    },
    "initial-inversion": {
      en: `Initial inversion: ${w} opens strong–weak against the metre — the commonest licence, and it makes an entrance.`,
      fr: `Inversion initiale : ${w} attaque fort–faible, à rebours du mètre — la licence la plus courante, et une entrée en scène.`,
      cs: `Úvodní inverze: ${w} začíná těžkou a lehkou slabikou proti metru — nejběžnější licence, a zároveň nástup.`,
    },
    inversion: {
      en: `Inversion in ${f}: ${w} turns the foot around. Mid-line, the ear feels the jolt.`,
      fr: `Inversion au ${f} : ${w} retourne le pied. En plein vers, l'oreille sent la secousse.`,
      cs: `Inverze (${f}): ${w} obrací stopu. Uprostřed verše to ucho pocítí jako škubnutí.`,
    },
    spondee: {
      en: `Heavy foot (spondee) in ${f}: ${w} — two weights side by side slow the line down.`,
      fr: `Pied lourd (spondée) au ${f} : ${w} — deux appuis côte à côte ralentissent le vers.`,
      cs: `Těžká stopa (spondej), ${f}: ${w} — dvě váhy vedle sebe verš zpomalí.`,
    },
    pyrrhic: {
      en: `Light foot (pyrrhic) in ${f}: ${w} — the beat falls on a light syllable and only the metre carries it. The line quickens here.`,
      fr: `Pied léger (pyrrhique) au ${f} : ${w} — le temps fort tombe sur une syllabe légère, seul le mètre le porte. Le vers accélère.`,
      cs: `Lehká stopa (pyrrhichius), ${f}: ${w} — přízvuk padá na lehkou slabiku a nese ho jen metrum. Verš tu zrychlí.`,
    },
    substitution: {
      en: `Substitution in ${f}: ${w} does not fill the foot the way the metre asks.`,
      fr: `Substitution au ${f} : ${w} ne remplit pas le pied comme le mètre le demande.`,
      cs: `Substituce (${f}): ${w} nevyplňuje stopu tak, jak metrum žádá.`,
    },
    extra: {
      en: `${n.n === 1 ? "One syllable" : `${n.n} syllables`} more than the metre has room for${w ? ` (around ${w})` : ""}. Either an elision the poet expects you to make, or a deliberate overflow.`,
      fr: `${n.n === 1 ? "Une syllabe" : `${n.n} syllabes`} de plus que le mètre n'en accueille${w ? ` (vers ${w})` : ""}. Une élision attendue, ou un débordement voulu.`,
      cs: `${n.n === 1 ? "Jedna slabika" : `${n.n} slabiky`} navíc oproti metru${w ? ` (u ${w})` : ""}. Buď elize, kterou básník čeká, nebo záměrné přetečení.`,
    },
    missing: {
      en: `${n.n === 1 ? "One position of the metre stays" : `${n.n} positions of the metre stay`} empty: a silent beat, a rest.`,
      fr: `${n.n === 1 ? "Une position du mètre reste vide" : `${n.n} positions du mètre restent vides`} : un temps muet, un silence.`,
      cs: `${n.n === 1 ? "Jedna pozice metra zůstává prázdná" : `${n.n} pozice metra zůstávají prázdné`}: němá doba, pomlka.`,
    },
    "fr-emuet": {
      en: `E muet counted in ${w}: before a consonant the mute e is a full syllable — say it.`,
      fr: `E muet compté dans ${w} : devant consonne, l'e muet vaut une syllabe — prononcez-le.`,
      cs: `Němé e se počítá v ${w}: před souhláskou je němé e plnou slabikou — vyslovte ho.`,
    },
    "fr-elision": {
      en: `Elision in ${w}: the mute e melts into the vowel that follows and is not counted.`,
      fr: `Élision dans ${w} : l'e muet se fond dans la voyelle qui suit et ne compte pas.`,
      cs: `Elize v ${w}: němé e splyne s následující samohláskou a nepočítá se.`,
    },
    "fr-final-e": {
      en: `Feminine line: the final e of ${w} is not counted — the line ends on a breath.`,
      fr: `Vers féminin : l'e final de ${w} ne compte pas — le vers finit sur un souffle.`,
      cs: `Ženský verš: koncové e v ${w} se nepočítá — verš končí výdechem.`,
    },
    "fr-dierese": {
      en: `Diérèse in ${w}: two vowels pulled apart into two syllables.`,
      fr: `Diérèse dans ${w} : deux voyelles disjointes en deux syllabes.`,
      cs: `Diereze v ${w}: dvě samohlásky roztažené do dvou slabik.`,
    },
    "fr-cesure": {
      en: `Césure after the ${n.n}th syllable (${n.text}).`,
      fr: `Césure après la ${n.n}ᵉ syllabe (${n.text}).`,
      cs: `Césura po ${n.n}. slabice (${n.text}).`,
    },
    "fr-no-cesure": {
      en: "Twelve syllables, but the sixth falls inside a word or on a mute e: no classical césure. A romantic trimètre, or a line that hides its hinge.",
      fr: "Douze syllabes, mais la sixième tombe dans un mot ou sur un e muet : pas de césure classique. Trimètre romantique, ou vers qui cache sa charnière.",
      cs: "Dvanáct slabik, ale šestá padá dovnitř slova nebo na němé e: klasická césura chybí. Romantický trimetr, nebo verš, který svůj pant skrývá.",
    },
    "fr-coupes": {
      en: `Accent groups (coupes): ${n.text}.`,
      fr: `Coupes : ${n.text}.`,
      cs: `Přízvukové úseky (coupes): ${n.text}.`,
    },
    "cs-proclitic": {
      en: `The preposition takes the stress of its noun: ${w} is one stress group, so the metre may read it either way.`,
      fr: `La préposition prend l'accent de son nom : ${w} forme un seul groupe accentuel, que le mètre peut lire dans les deux sens.`,
      cs: `Předložka přebírá přízvuk svého jména: ${w} tvoří jeden takt, a metrum ho může číst obojím způsobem.`,
    },
    "cs-liquid": {
      en: `Syllabic r / l in ${w}: the consonant itself is the syllable's core.`,
      fr: `r / l syllabique dans ${w} : la consonne elle-même forme le noyau de la syllabe.`,
      cs: `Slabikotvorné r / l v ${w}: jádrem slabiky je sama souhláska.`,
    },
    "cs-mono-opening": {
      en: `Opens on the monosyllable ${w}: the only way a Czech line can rise, since every longer word starts on its stress.`,
      fr: `Attaque sur le monosyllabe ${w} : la seule façon pour un vers tchèque de monter, puisque tout mot plus long commence par son accent.`,
      cs: `Začíná jednoslabičným ${w}: jediný způsob, jak může český verš stoupat, protože každé delší slovo začíná přízvukem.`,
    },
    "cs-dactyl-incipit": {
      en: `Dactylic incipit: the trisyllable ${w} opens an iambic line on a falling foot — a classic Czech licence.`,
      fr: `Incipit dactylique : le trisyllabe ${w} ouvre un vers iambique sur un pied descendant — licence tchèque classique.`,
      cs: `Daktylský incipit: trojslabičné ${w} otevírá jambický verš sestupnou stopou — klasická česká licence.`,
    },
    "cs-caesura": {
      en: `A word boundary after the ${n.n}th syllable divides the long line in two.`,
      fr: `Une frontière de mot après la ${n.n}ᵉ syllabe partage le long vers en deux.`,
      cs: `Mezislovní předěl po ${n.n}. slabice dělí dlouhý verš na dvě půle.`,
    },
    "off-count": {
      en: `${n.n} syllables where the poem usually keeps ${n.text}.`,
      fr: `${n.n} syllabes là où le poème en tient d'ordinaire ${n.text}.`,
      cs: `${n.n} slabik tam, kde báseň obvykle drží ${n.text}.`,
    },
  };
  return T[n.key][lang];
}

export const FOOT_KIND_LABEL: Record<FootKind, Record<Lang, string>> = {
  regular: { en: "regular", fr: "régulier", cs: "pravidelná" },
  inversion: { en: "inversion", fr: "inversion", cs: "inverze" },
  spondee: { en: "spondee", fr: "spondée", cs: "spondej" },
  pyrrhic: { en: "pyrrhic", fr: "pyrrhique", cs: "pyrrhichius" },
  substitution: { en: "substitution", fr: "substitution", cs: "substituce" },
  pickup: { en: "pickup", fr: "anacrouse", cs: "předrážka" },
  tail: { en: "tail", fr: "chute", cs: "dozvuk" },
};
