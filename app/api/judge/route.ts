import { experimental_decide } from "ai";
import { z } from "zod";
import { hasGateway, limits, MODELS } from "@/lib/ai/config";
import { explain } from "@/lib/ai/watch";
import { body as readBody } from "@/lib/server/http";

export const maxDuration = 30;

/**
 * The second reader: a decision model scores candidates on the two dimensions the
 * deterministic engine cannot measure — image and freshness. It advises; the author decides.
 */
const Body = z.object({ candidates: z.array(z.string().max(6000)).max(6).default([]), context: z.string().max(20000).optional(), lang: z.string().max(8).optional() });

export async function POST(req: Request) {
  const parsed = await readBody(req, Body);
  if (!parsed.ok) return parsed.res;
  const body = parsed.data;
  const cands = body.candidates;
  if (!hasGateway() || !cands.length) return Response.json({ offline: true, scores: [] });
  try {
    const questions: Record<string, Parameters<typeof experimental_decide>[0]["questions"][string]> = {};
    cands.forEach((_, i) => {
      questions[`image_${i}`] = { type: "score", instructions: `Candidate ${i + 1}: how concrete and surprising is its imagery?`, criteria: ["abstract or generic", "a clear image", "a vivid, specific, surprising image"] };
      questions[`fresh_${i}`] = { type: "boolean", instructions: `Candidate ${i + 1}: does it avoid cliché and stock phrasing?` };
    });
    const { timeout, ...caps } = limits({ seconds: 20, tokens: 2000 });
    const r = await experimental_decide({
      model: MODELS.judge,
      state: { poem_so_far: body.context ?? "", language: body.lang ?? "", candidates: cands.map((text, i) => ({ n: i + 1, text })) },
      questions,
      ...caps,
      abortSignal: AbortSignal.any([req.signal, AbortSignal.timeout(timeout)]),
    });
    const answers = r.answers as Record<string, { score?: number; probability?: number }>;
    const scores = cands.map((_, i) => ({ image: (answers[`image_${i}`]?.score ?? 0) / 2, fresh: answers[`fresh_${i}`]?.probability ?? null }));
    return Response.json({ offline: false, model: MODELS.judge, scores });
  } catch (err) {
    return Response.json({ offline: false, error: explain(err), scores: [] });
  }
}
