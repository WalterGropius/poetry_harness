import "server-only";

export type Emit = (event: Record<string, unknown>) => void;

/** Stream newline-delimited JSON events; errors become a final {type:"error"} event. When the reader leaves, `run` is told to stop. */
export function ndjson(run: (emit: Emit, signal: AbortSignal) => Promise<void>, signal: AbortSignal): Response {
  const enc = new TextEncoder();
  const gone = new AbortController();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit: Emit = (e) => {
        if (!gone.signal.aborted) controller.enqueue(enc.encode(JSON.stringify(e) + "\n"));
      };
      try {
        await run(emit, AbortSignal.any([signal, gone.signal]));
        emit({ type: "done" });
      } catch (err) {
        emit({ type: "error", message: err instanceof Error ? err.message : String(err) });
      } finally {
        if (!gone.signal.aborted) controller.close();
      }
    },
    cancel() {
      gone.abort();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
