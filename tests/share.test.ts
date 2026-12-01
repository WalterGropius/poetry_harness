import { describe, expect, test } from "vitest";
import { decodeShare, encodeShare } from "@/lib/client/share";

describe("Share links", () => {
  test("a poem survives the trip through a URL fragment", async () => {
    const poem = { text: "Byl pozdní večer – první máj –\nvečerní máj – byl lásky čas.\n\nL'été s'en va, « l'œuvre » demeure…", lang: "cs" as const, title: "Máj", author: "K. H. Mácha" };
    const frag = "v1." + (await encodeShare(poem));
    expect(frag).toMatch(/^v1\.[zu]\.[A-Za-z0-9_-]+$/);
    expect(await decodeShare("#" + frag)).toEqual(poem);
  });
  test("compression earns its keep on a real poem", async () => {
    const text = Array.from({ length: 14 }, (_, i) => `So long as men can breathe or eyes can see, line ${i}`).join("\n");
    const enc = await encodeShare({ text, lang: "en" });
    expect(enc.startsWith("z.")).toBe(true);
    expect(enc.length).toBeLessThan(text.length);
  });
  test("garbage is refused, not thrown", async () => {
    expect(await decodeShare("#v1.z.not-a-poem")).toBeNull();
    expect(await decodeShare("#something-else")).toBeNull();
    expect(await decodeShare("#v1.u.e30")).toBeNull(); // {} has no text
  });
});
