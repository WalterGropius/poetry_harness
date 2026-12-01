import { z } from "zod";
import { fullAnalysis } from "@/lib/server/engine";
import { body } from "@/lib/server/http";
import { LangOrAuto, PoemText } from "@/lib/server/schemas";

const Body = z.object({ text: PoemText, lang: LangOrAuto.default("auto"), title: z.string().max(300).optional(), author: z.string().max(300).optional() });

export async function POST(req: Request) {
  const b = await body(req, Body);
  if (!b.ok) return b.res;
  if (!b.data.text.trim()) return Response.json({ error: "empty" }, { status: 400 });
  return Response.json(fullAnalysis(b.data.text, b.data.lang, { title: b.data.title, author: b.data.author }));
}
