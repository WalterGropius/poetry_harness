import "server-only";
import { z } from "zod";

/** Shapes of what the stations send. Everything that reaches the engine or a model passes through here. */
export const LangSchema = z.enum(["en", "fr", "cs"]);
export const LangOrAuto = z.enum(["en", "fr", "cs", "auto"]);
export const PoemText = z.string().max(20000);

export const SkeletonSchema = z.object({
  v: z.literal(1),
  title: z.string().max(300).optional(),
  author: z.string().max(300).optional(),
  lang: LangSchema,
  stanzas: z.array(z.number().int().min(1).max(400)).max(200),
  lines: z
    .array(
      z.object({
        syllables: z.number().int().min(0).max(60),
        pattern: z.string().max(80),
        rhyme: z.string().min(1).max(2),
        ending: z.enum(["m", "f"]),
        caesura: z.number().int().min(0).max(60).nullable(),
        refrain: z.string().max(8).optional(),
        end: z.string().max(8).optional(),
        endWord: z.string().max(80).optional(),
      }),
    )
    .min(1)
    .max(400),
  meter: z.object({
    foot: z.enum(["iamb", "trochee", "anapest", "dactyl", "amphibrach"]).nullable(),
    feet: z.number().int().min(0).max(12).nullable(),
    kind: z.enum(["accentual-syllabic", "syllabic", "accentual", "free"]),
  }),
  form: z.string().max(80),
});
