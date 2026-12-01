import { describe, expect, test } from "vitest";
import { NODES } from "@/lib/atlas/nodes";
import { offlineLensPatches } from "@/lib/genui/offline-spec";
import { lensCatalog } from "@/lib/genui/catalog";
import { poemById } from "@/lib/corpus/poems";
import { fullAnalysis } from "@/lib/server/engine";
import type { Lang } from "@/lib/prosody/types";

describe("Lens, offline twin", () => {
  test("composes a well-formed reading for every language, with close readings from the inspector", () => {
    const types = new Set(lensCatalog.componentNames);
    for (const id of ["sonnet-18", "albatros", "maj", "song-of-myself"]) {
      const p = poemById(id)!;
      const { analysis, lit } = fullAnalysis(p.text, p.lang);
      for (const ui of ["en", "fr", "cs"] as Lang[]) {
        const patches = offlineLensPatches(analysis, ui, NODES, lit, p.title);
        const elements = new Map<string, { type: string; props: Record<string, unknown>; children: string[] }>();
        for (const x of patches) if (x.path.startsWith("/elements/")) elements.set(x.path.slice(10), x.value as never);
        expect(patches[0]).toEqual({ op: "add", path: "/root", value: "spread" });
        for (const [key, el] of elements) {
          expect(types.has(el.type), `${id}/${ui}: ${el.type}`).toBe(true);
          for (const c of el.children) expect(elements.has(c), `${id}/${ui}: ${key} → ${c}`).toBe(true);
          // a child is always announced after its parent, so the reading assembles as it streams
          for (const c of el.children) expect(patches.findIndex((x) => x.path === `/elements/${c}`)).toBeGreaterThan(patches.findIndex((x) => x.path === `/elements/${key}`));
        }
      }
    }
    const { analysis, lit } = fullAnalysis(poemById("sonnet-18")!.text, "en");
    const close = offlineLensPatches(analysis, "en", NODES, lit).filter((x) => /\/elements\/cm\d/.test(x.path)).map((x) => (x.value as { props: { text: string } }).props.text);
    expect(close.join(" ")).toMatch(/Rough winds|Sometime/);
  });
});
