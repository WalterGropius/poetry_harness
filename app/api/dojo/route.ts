import { z } from "zod";
import { DOJO_KINDS } from "@/lib/dojo/types";
import { buildSet } from "@/lib/server/dojo";
import { body } from "@/lib/server/http";

const Body = z.object({
  seed: z.number().int().min(0).max(2 ** 31 - 1),
  n: z.number().int().min(1).max(12).default(5),
  kinds: z.array(z.enum(DOJO_KINDS as [string, ...string[]])).max(7).optional(),
  langs: z.array(z.enum(["en", "fr", "cs"])).max(3).optional(),
});

/** A set of drills, deterministic for a seed: the daily five are the same for everyone. */
export async function POST(req: Request) {
  const b = await body(req, Body);
  if (!b.ok) return b.res;
  return Response.json(buildSet({ seed: b.data.seed, n: b.data.n, kinds: b.data.kinds as never, langs: b.data.langs }));
}
