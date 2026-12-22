import "server-only";

/** A model failure in words a reader can act on. */
export function explain(err: unknown): string {
  if (err instanceof Error && err.name === "TimeoutError") return "The model took too long to answer. Try again, or raise VERSO_TIMEOUT_MS.";
  return err instanceof Error && err.message ? err.message : String(err || "The model did not answer.");
}

/**
 * streamText does not throw when the model fails or times out: its streams just end, which reads like a short answer.
 * Spread `callbacks` into the call and ask `failure()` once the stream has ended.
 */
export function watchStream(label: string) {
  let failed: Error | null = null;
  const note = (err: unknown) => {
    failed ??= new Error(explain(err), { cause: err });
  };
  return {
    callbacks: {
      onError: ({ error }: { error: unknown }) => {
        console.error(`[${label}]`, error);
        note(error);
      },
      onAbort: ({ reason }: { reason?: unknown }) => note(reason ?? new DOMException("aborted", "TimeoutError")),
    },
    failure: () => failed,
  };
}
