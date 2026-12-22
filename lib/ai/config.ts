import "server-only";

/** An environment variable, where blank counts as unset (`VERSO_POET_MODEL=` in a copied .env means "the default"). */
const env = (name: string, fallback: string) => process.env[name]?.trim() || fallback;

/** A whole number of at least `min` from the environment; anything else is ignored. */
function envInt(name: string, min: number): number | undefined {
  const raw = process.env[name]?.trim();
  const n = raw ? Number(raw) : NaN;
  return Number.isInteger(n) && n >= min ? n : undefined;
}

/**
 * Every model call goes through Vercel AI Gateway (plain "provider/model" strings).
 * Locally: AI_GATEWAY_API_KEY. On Vercel: OIDC is picked up automatically.
 * Without either (or with VERSO_OFFLINE=1) the harness runs its offline twins.
 */
export const MODELS = {
  /** Writes poems, lines and transpositions. */
  poet: env("VERSO_POET_MODEL", "anthropic/claude-opus-5.5"),
  /** Composes the generative-UI reading (Lens). */
  reader: env("VERSO_READER_MODEL", "anthropic/claude-opus-5.5"),
  /** Gateway fallbacks, tried in order if the primary is unavailable. "none" turns them off. */
  fallbacks: env("VERSO_FALLBACK_MODELS", "anthropic/claude-sonnet-5.5").split(",").map((s) => s.trim()).filter((s) => s && s !== "none"),
  /** Decision model for the "second reader" scores. */
  judge: env("VERSO_JUDGE_MODEL", "typesafe-ai/jev"),
};

export function hasGateway(): boolean {
  if (process.env.VERSO_OFFLINE === "1") return false;
  return !!(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || process.env.VERCEL);
}

export function gatewayOptions(tags: string[] = []) {
  return {
    gateway: {
      models: MODELS.fallbacks,
      tags: ["verso", ...tags],
    },
  };
}

/** Nothing the harness asks for needs more than this; a model that runs on is cut off here. */
const TOKEN_CEILING = 32000;

/**
 * What one call may cost: how long it may take, how much it may write (reasoning included), how often it is retried.
 * The seconds are chosen so that a route's calls together end before its `maxDuration`.
 */
export function limits(want: { seconds: number; tokens: number }) {
  return {
    timeout: envInt("VERSO_TIMEOUT_MS", 1) ?? want.seconds * 1000,
    maxOutputTokens: Math.min(Math.round(want.tokens), envInt("VERSO_MAX_OUTPUT_TOKENS", 1) ?? TOKEN_CEILING),
    maxRetries: envInt("VERSO_MAX_RETRIES", 0) ?? 2,
  };
}
