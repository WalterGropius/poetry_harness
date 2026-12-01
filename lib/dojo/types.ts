import type { Lang, Tri } from "@/lib/atlas/types";
import type { LineNote } from "@/lib/prosody/inspect";
import type { Analysis, Foot } from "@/lib/prosody/types";

/** The Dojo's drills. Each is generated from the library by the engine: no model, no opinion. */
export type DojoKind = "scan" | "count" | "metre" | "scheme" | "rhyme" | "fill" | "form";

export const DOJO_KINDS: DojoKind[] = ["scan", "count", "metre", "scheme", "rhyme", "fill", "form"];

/** Which languages a drill makes sense in. */
export const KIND_LANGS: Record<DojoKind, Lang[]> = {
  scan: ["en", "cs"],
  count: ["fr", "cs"],
  metre: ["en", "cs"],
  scheme: ["en", "fr", "cs"],
  rhyme: ["en", "fr", "cs"],
  fill: ["en", "fr", "cs"],
  form: ["en", "fr", "cs"],
};

export interface Source {
  poem: string;
  title: string;
  author: string;
  /** 1-based number of the (first) line in the poem. */
  line?: number;
}

interface Base {
  id: string;
  kind: DojoKind;
  lang: Lang;
  source?: Source;
}

/** Tap the beats of one line. */
export interface ScanChallenge extends Base {
  kind: "scan";
  /** The line as a one-line analysis: the reveal and the player use it. */
  a: Analysis;
  /** Per counted syllable: its letters, its word, what the metre asks (null = either), and whether a miss is a real error. */
  syllables: { text: string; word: number; need: 0 | 1 | null; hard: boolean }[];
  foot: Foot;
  feet: number;
  notes: LineNote[];
}

/** How many syllables does the line count? */
export interface CountChallenge extends Base {
  kind: "count";
  a: Analysis;
  answer: number;
  notes: LineNote[];
}

/** Name the metre of two lines — by ear. */
export interface MetreChallenge extends Base {
  kind: "metre";
  a: Analysis;
  answer: Foot;
  feet: number;
  options: Foot[];
}

/** Letter the rhymes of a stanza. */
export interface SchemeChallenge extends Base {
  kind: "scheme";
  a: Analysis;
  answer: string;
  options: string[];
}

export type RhymeClass = "true" | "near" | "none";

/** Do these two words rhyme? */
export interface RhymeChallenge extends Base {
  kind: "rhyme";
  a: string;
  b: string;
  answer: RhymeClass;
  why: Tri;
}

/** Which word ends the line — it must rhyme and keep the count. */
export interface FillChallenge extends Base {
  kind: "fill";
  /** Lines before the gapped one (context), then the gapped line's text with ___ for the word. */
  before: string[];
  gapped: string;
  /** The word the gap must rhyme with. */
  partner: string;
  /** The line's syllable count when rightly filled. */
  count: number;
  options: { word: string; rhymes: boolean; count: number }[];
  answer: string;
  a: Analysis;
}

/** Name the form of a whole poem. */
export interface FormChallenge extends Base {
  kind: "form";
  a: Analysis;
  answer: string;
  options: string[];
}

export type Challenge = ScanChallenge | CountChallenge | MetreChallenge | SchemeChallenge | RhymeChallenge | FillChallenge | FormChallenge;

export interface DojoSet {
  seed: number;
  challenges: Challenge[];
}
