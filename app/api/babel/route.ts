import { z } from "zod";
import { babel } from "@/lib/server/babel";
import { body } from "@/lib/server/http";
import { LangSchema } from "@/lib/server/schemas";

const Body = z.object({ word: z.string().trim().min(1).max(60), lang: LangSchema.default("en") });

export async function POST(req: Request) {
  const b = await body(req, Body);
  if (!b.ok) return b.res;
  return Response.json(await babel(b.data.word, b.data.lang));
}
