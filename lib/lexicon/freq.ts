import type { Lang } from "@/lib/atlas/types";
import { CS_FREQ_TIERS } from "./cs-freq";
import { FR_FREQ_TIERS } from "./fr-freq";

/**
 * How often the public-domain poets used a word, as frequency tiers (0 = most frequent).
 * The tiers come from scripts/build-lexicon.mjs; a language with no generated file has none,
 * and the rhyme finder then falls back to its own heuristics.
 */
export const FREQ_TIERS: Record<Lang, string[]> = { en: [], fr: FR_FREQ_TIERS, cs: CS_FREQ_TIERS };
