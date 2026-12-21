import "server-only";
import { NODES } from "@/lib/atlas/nodes";
import { CS_WORDS } from "@/lib/lexicon/cs-words";
import { FREQ_TIERS } from "@/lib/lexicon/freq";
import { FR_WORDS } from "@/lib/lexicon/fr-words";
import { foldLetters } from "@/lib/prosody/acrostic";
import { cmuLexicon } from "@/lib/prosody/cmu";
import type { Lang } from "@/lib/prosody/types";

let atlas: Set<string> | null = null;
/** Every word of the Atlas, in all three languages: its poets are the names a poem is likeliest to be signed with. */
const atlasWords = () => (atlas ??= new Set(NODES.flatMap((n) => [...Object.values(n.label), ...Object.values(n.gloss)]).flatMap((s) => (s.match(/\p{L}+/gu) ?? []).map(foldLetters))));

const lists = new Map<Lang, Set<string>>();
function listed(lang: Lang): Set<string> {
  let s = lists.get(lang);
  if (!s) {
    s = new Set([...(lang === "fr" ? FR_WORDS : lang === "cs" ? CS_WORDS : []), ...FREQ_TIERS[lang].flatMap((block) => block.split(/\s+/))].filter(Boolean).map(foldLetters));
    lists.set(lang, s);
  }
  return s;
}

/** Whether these capitals, accents dropped, are a word of the language or a name the Atlas knows. */
export const knowsWord = (lang: Lang) => (word: string) => atlasWords().has(word) || listed(lang).has(word) || (lang === "en" && !!cmuLexicon(word.toLowerCase()));
