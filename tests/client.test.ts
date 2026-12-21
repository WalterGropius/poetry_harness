import { afterEach, describe, expect, test, vi } from "vitest";
import { streamNdjson } from "@/lib/client/hooks";

type Event = Record<string, unknown> & { type: string };
const listen = () => {
  const got: Event[] = [];
  let ended = 0;
  const done = Promise.withResolvers<void>();
  return { got, on: (e: Event) => void got.push(e), end: () => (ended++, done.resolve()), done: done.promise, ended: () => ended };
};

afterEach(() => vi.unstubAllGlobals());

describe("streamNdjson", () => {
  test("a refused request is an error event with the server's own words", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ error: "source.text: empty" }, { status: 400 }));
    const l = listen();
    streamNdjson("/api/transpose", {}, l.on, l.end);
    await l.done;
    expect(l.got).toEqual([{ type: "error", message: "source.text: empty" }]);
  });

  test("a crash page is reported by its status, not as broken JSON", async () => {
    vi.stubGlobal("fetch", async () => new Response("<html>Internal Server Error</html>", { status: 500 }));
    const l = listen();
    streamNdjson("/api/compose", {}, l.on, l.end);
    await l.done;
    expect(l.got).toEqual([{ type: "error", message: "HTTP 500" }]);
  });

  test("a run that was replaced does not end the run that replaced it", async () => {
    vi.stubGlobal("fetch", (_: string, { signal }: RequestInit) => new Promise((_, no) => signal!.addEventListener("abort", () => no(signal!.reason))));
    const l = listen();
    streamNdjson("/api/compose", {}, l.on, l.end)();
    await new Promise((r) => setTimeout(r, 5));
    expect(l.got).toEqual([]);
    expect(l.ended()).toBe(0);
  });
});
