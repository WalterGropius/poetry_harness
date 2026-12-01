import type { Lang } from "@/lib/atlas/types";

/** What the parallel lexicon answers for one word. */
export interface BabelResult {
  word: string;
  lang: Lang;
  display: string;
  rough: string;
  ending: "m" | "f";
  /** Syllables of the word itself. */
  syllables: number;
  /** Perfect rhymes, best first. */
  rhymes: string[];
  /** The same rhymes, by syllable count. */
  groups: { n: number; words: string[] }[];
  near: string[];
  twins: Partial<Record<Lang, string[]>>;
}
