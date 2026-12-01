import "server-only";
import type { z } from "zod";

/** Read and validate a JSON body. Returns the data, or a 400 response saying what is wrong. */
export async function body<S extends z.ZodType>(req: Request, schema: S): Promise<{ ok: true; data: z.infer<S> } | { ok: false; res: Response }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { ok: false, res: Response.json({ error: "Body must be JSON." }, { status: 400 }) };
  }
  const r = schema.safeParse(raw);
  if (r.success) return { ok: true, data: r.data };
  const first = r.error.issues[0];
  return { ok: false, res: Response.json({ error: `${first?.path.join(".") || "body"}: ${first?.message ?? "invalid"}` }, { status: 400 }) };
}
