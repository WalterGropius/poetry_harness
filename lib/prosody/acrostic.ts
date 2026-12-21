/**
 * The poem in the margin: line initials that spell something when read downward.
 * Most columns of letters spell nothing, and with a large dictionary almost any of them can be cut into scraps,
 * so only long words count, and only where a poet would sign: the whole poem, a stanza, or a stanza up to its refrain.
 */
import type { Device, Line } from "./types";

const LONG = 5;

/** Letters without their accents, in capitals: É signs as E. */
export const foldLetters = (s: string) => s.normalize("NFD").replace(/[^\p{L}]/gu, "").replace(/œ/gi, "oe").toUpperCase();

/** Cut a column into known words of at least five letters, longest first; null if a letter is left over. */
function cut(column: string, knows: (word: string) => boolean): string[] | null {
  if (!column) return [];
  for (let n = column.length; n >= LONG; n--) {
    const head = column.slice(0, n);
    const rest = knows(head) ? cut(column.slice(n), knows) : null;
    if (rest) return [head, ...rest];
  }
  return null;
}

export function findAcrostics(lines: Line[], knows: (word: string) => boolean): Device[] {
  const real = lines.filter((l) => l.words.length);
  const read = (ls: Line[]): Device | null => {
    if (ls.length < LONG) return null;
    const words = cut(ls.map((l) => foldLetters(l.words[0].text)[0] ?? "?").join(""), knows);
    return words && { key: "device:acrostic", lines: ls.map((l) => l.index), evidence: words.join(" "), words: Object.fromEntries(ls.map((l) => [l.index, [0]])) };
  };
  const whole = read(real);
  if (whole) return [whole];
  const stanzas = [...new Set(real.map((l) => l.stanza))].map((s) => real.filter((l) => l.stanza === s));
  return stanzas.map((ls) => read(ls) ?? read(ls.slice(0, -1))).filter((d) => d !== null);
}
