/**
 * The score: a poem turned into timed events a player can perform.
 * "pulse" plays the metre the way a teacher taps it — one slot per syllable, the beats accented,
 * a short rest where a line runs on and a longer one where it stops. "beat" lays each line over a
 * four-beat bar the way a verse sits on an instrumental: the last stress lands on the four.
 * Pure: time is counted in units (syllable slots, or quarter-note beats); the player sets the tempo.
 */
import { weigh } from "./inspect";
import type { Analysis, Line, Syllable } from "./types";

export type ScoreMode = "pulse" | "beat";

export interface ScoreEvent {
  /** Onset in units: syllable slots (pulse) or quarter-note beats (beat). */
  t: number;
  line: number;
  /** Index among the line's counted syllables. */
  syl: number;
  word: number;
  /** 0 weak · 1 secondary · 2 strong. */
  accent: 0 | 1 | 2;
  long?: boolean;
  /** Last counted syllable of its line. */
  end?: boolean;
  /** Rhyme class of the line (0 = A, 1 = B, …), carried by the syllable the rhyme starts on. */
  rhyme?: number;
  /** Rhyme-family id of this syllable (flow). */
  fam?: number;
}

export interface Score {
  mode: ScoreMode;
  events: ScoreEvent[];
  /** Per line: its first onset and the moment the next line may start. */
  lines: { line: number; from: number; to: number }[];
  /** Bar starts, in beats (beat mode only). */
  bars: number[];
  length: number;
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWYZ";

function counted(l: Line): Syllable[] {
  return l.syllables.filter((s) => !s.elided);
}

/** How each syllable is performed: the metre decides for words that could go either way. */
export function accents(a: Analysis, l: Line, natural = false): (0 | 1 | 2)[] {
  const c = counted(l);
  if (a.lang === "fr") return c.map((s) => (s.stress === 1 ? 2 : s.stress === 2 ? 1 : 0));
  const w = c.map((s) => weigh(s, l.words[s.word]?.norm ?? "", a.lang));
  const m = l.meter;
  if (natural || !m || a.meter.kind !== "accentual-syllabic") return w.map((x) => (x >= 3 ? 2 : x === 2 ? 1 : 0));
  return c.map((_, i) => {
    const slot = m.slots?.[i] ?? -1;
    const strong = slot >= 0 && m.template[slot] === "/";
    if (w[i] === 4) return 2;
    if (strong) return w[i] === 0 ? 1 : 2;
    return w[i] === 3 ? 1 : 0;
  });
}

function rhymeSyllable(acc: (0 | 1 | 2)[]): number {
  const n = acc.length;
  for (let i = n - 1; i >= Math.max(0, n - 3); i--) if (acc[i] === 2) return i;
  return n - 1;
}

export function buildScore(a: Analysis, mode: ScoreMode, opts: { from?: number; to?: number } = {}): Score {
  const real = a.lines.filter((l) => l.words.length && l.count > 0).filter((l) => (opts.from === undefined || l.index >= opts.from) && (opts.to === undefined || l.index <= opts.to));
  const events: ScoreEvent[] = [];
  const lines: Score["lines"] = [];
  const bars: number[] = [];
  let t = 0;
  real.forEach((l, k) => {
    const c = counted(l);
    const acc = accents(a, l, mode === "beat");
    const letter = l.letter && l.letter !== "x" ? LETTERS.indexOf(l.letter) : -1;
    const rs = rhymeSyllable(acc);
    const fams = a.flow.map[l.index] ?? [];
    const next = real[k + 1];
    const from = t;
    const push = (i: number, at: number) =>
      events.push({
        t: Math.round(at * 1000) / 1000,
        line: l.index,
        syl: i,
        word: c[i].word,
        accent: acc[i],
        long: c[i].long || undefined,
        end: i === c.length - 1 || undefined,
        rhyme: letter >= 0 && i === rs ? letter : undefined,
        fam: fams[i] >= 0 ? fams[i] : undefined,
      });
    if (mode === "pulse") {
      let at = t;
      c.forEach((_, i) => {
        push(i, at);
        at += 1;
        if (l.caesura && i === l.caesura - 1) at += 0.5; // the hinge of the alexandrine
      });
      at += l.endStopped ? 2 : 1; // a run-on line takes a shorter breath
      if (next && next.stanza !== l.stanza) at += 2;
      t = at;
    } else {
      // The last stress lands on beat four; everything before it runs up to it in sixteenths.
      const nBars = Math.max(1, Math.ceil(c.length / 16));
      const span = nBars * 4;
      let s = c.length - 1;
      for (let i = c.length - 1; i >= 0; i--)
        if (acc[i] === 2) {
          s = i;
          break;
        }
      const land = span - 1;
      const step = s === 0 ? 0.25 : Math.min(0.25, land / s);
      const tail = c.length - 1 - s;
      const tailStep = tail ? Math.min(step, 0.9 / tail) : 0;
      for (let b = 0; b < nBars; b++) bars.push(t + b * 4);
      c.forEach((_, i) => push(i, t + (i <= s ? land - (s - i) * step : land + (i - s) * tailStep)));
      t += span;
      if (next && next.stanza !== l.stanza) {
        bars.push(t); // one bar of instrumental between stanzas
        t += 4;
      }
    }
    lines.push({ line: l.index, from, to: t });
  });
  return { mode, events, lines, bars, length: t };
}
