/**
 * The names of rhyme families, in order: A–Z, then a–z, then Greek and Cyrillic for very long poems.
 * One character each, so a scheme stays a string with a letter per line. "x" always means unrhymed, so X is
 * left out in both cases, and so are the Greek and Cyrillic letters that look like it.
 */
export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWYZabcdefghijklmnopqrstuvwyzαβγδεζηθικλμνξοπρστυφψωабвгдежзийклмнопрстуфцчшщъыьэюя";

/** The k-th family's letter. Past the end of the alphabet a line counts as unrhymed: better no letter than a false rhyme. */
export const letterAt = (k: number): string => LETTERS[k] ?? "x";
