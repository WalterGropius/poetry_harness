"use client";
/**
 * Local-first state: everything lives in this browser (self-hosted, no database).
 * A tiny external store persisted to localStorage, read with useSyncExternalStore.
 */
import { useSyncExternalStore } from "react";
import type { Lang } from "@/lib/atlas/types";
import type { Signature, Skeleton } from "@/lib/prosody/types";
import { DEFAULT_PLAYER, type PlayerSettings } from "./player";

export type Provenance = "chosen" | "written" | "varied" | "cento" | "draft";

export interface LoomLine {
  text: string;
  prov: Provenance;
  move?: string;
  /** how many alternatives were on the table when this line was chosen */
  of?: number;
}

export interface TrailEvent {
  t: number;
  kind: "keep" | "reject" | "write" | "vary" | "steer" | "draft" | "edit" | "clear";
  text?: string;
  detail?: string;
}

export interface RelayStep {
  id: string;
  text: string;
  lang: Lang;
  register?: string;
  story?: string;
  title?: string;
  author?: string;
  fit?: number | null;
  offline?: boolean;
}

/** A poem kept in the notebook (the Library's own shelf). */
export interface SavedPoem {
  id: string;
  title: string;
  author?: string;
  text: string;
  lang: Lang;
  created: number;
  updated: number;
  origin: "lab" | "loom" | "transpose" | "import" | "link";
  form?: string;
  scheme?: string;
  lines?: number;
  signature?: Signature;
  /** Line-by-line provenance when the poem was woven in the Loom. */
  prov?: LoomLine[];
}

/** One day's daily set in the Dojo. */
export interface DojoDay {
  score: number;
  total: number;
  /** One mark per challenge: "1" right, "0" wrong. */
  marks: string;
}

export interface DojoStats {
  xp: number;
  streak: number;
  best: number;
  lastDay: string | null;
  days: Record<string, DojoDay>;
  byKind: Record<string, { right: number; seen: number }>;
}

export interface VersoState {
  ui: { lang: Lang; theme: "night" | "paper"; player: PlayerSettings };
  lab: { text: string; lang: Lang | "auto"; title?: string; author?: string };
  loom: {
    lang: Lang;
    subject: string;
    register: string;
    form: string; // engine form key, "free", or "skeleton"
    skeleton: Skeleton | null;
    lines: LoomLine[];
    trail: TrailEvent[];
    chaos: number;
    k: number;
    steer: string[];
  };
  relay: RelayStep[];
  notebook: SavedPoem[];
  dojo: DojoStats;
}

const DEFAULT: VersoState = {
  ui: { lang: "en", theme: "night", player: DEFAULT_PLAYER },
  lab: { text: "", lang: "auto" },
  loom: { lang: "en", subject: "", register: "plain", form: "form:sonnet-shakespearean", skeleton: null, lines: [], trail: [], chaos: 0.15, k: 4, steer: [] },
  relay: [],
  notebook: [],
  dojo: { xp: 0, streak: 0, best: 0, lastDay: null, days: {}, byKind: {} },
};

const KEY = "verso:v1";
let state: VersoState = DEFAULT;
let hydrated = false;
const listeners = new Set<() => void>();

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<VersoState>;
      state = {
        ...DEFAULT,
        ...s,
        ui: { ...DEFAULT.ui, ...s.ui, player: { ...DEFAULT.ui.player, ...s.ui?.player } },
        lab: { ...DEFAULT.lab, ...s.lab },
        loom: { ...DEFAULT.loom, ...s.loom },
        relay: s.relay ?? [],
        notebook: s.notebook ?? [],
        dojo: { ...DEFAULT.dojo, ...s.dojo },
      };
    }
  } catch {
    /* private mode or corrupted — start fresh */
  }
}

function persist() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked */
  }
}

export function getState(): VersoState {
  hydrate();
  return state;
}

export function setState(fn: (s: VersoState) => VersoState) {
  hydrate();
  state = fn(state);
  persist();
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useVerso<T>(select: (s: VersoState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => select(getState()),
    () => select(DEFAULT),
  );
}

export const patch = {
  ui: (p: Partial<VersoState["ui"]>) => setState((s) => ({ ...s, ui: { ...s.ui, ...p } })),
  lab: (p: Partial<VersoState["lab"]>) => setState((s) => ({ ...s, lab: { ...s.lab, ...p } })),
  loom: (p: Partial<VersoState["loom"]>) => setState((s) => ({ ...s, loom: { ...s.loom, ...p } })),
  relay: (r: RelayStep[]) => setState((s) => ({ ...s, relay: r })),
  player: (p: Partial<PlayerSettings>) => setState((s) => ({ ...s, ui: { ...s.ui, player: { ...s.ui.player, ...p } } })),
  dojo: (p: Partial<DojoStats>) => setState((s) => ({ ...s, dojo: { ...s.dojo, ...p } })),
};

/** Keep a poem. Saving the same text again (same language) updates the entry instead of duplicating it. */
export function savePoem(p: Omit<SavedPoem, "id" | "created" | "updated"> & { id?: string }): SavedPoem {
  const now = Date.now();
  const cur = getState().notebook;
  const same = cur.find((x) => (p.id ? x.id === p.id : x.text.trim() === p.text.trim() && x.lang === p.lang));
  const entry: SavedPoem = same ? { ...same, ...p, id: same.id, created: same.created, updated: now } : { ...p, id: `p${now.toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`, created: now, updated: now };
  setState((s) => ({ ...s, notebook: [entry, ...s.notebook.filter((x) => x.id !== entry.id)] }));
  return entry;
}

export function removePoem(id: string) {
  setState((s) => ({ ...s, notebook: s.notebook.filter((x) => x.id !== id) }));
}

export function importPoems(list: SavedPoem[]): number {
  const cur = getState().notebook;
  const seen = new Set(cur.map((x) => `${x.lang}:${x.text.trim()}`));
  const fresh = list.filter((x) => x && typeof x.text === "string" && x.text.trim() && ["en", "fr", "cs"].includes(x.lang) && !seen.has(`${x.lang}:${x.text.trim()}`));
  const now = Date.now();
  const clean: SavedPoem[] = fresh.map((x, i) => ({
    id: `p${(now + i).toString(36)}i`,
    title: String(x.title ?? "").slice(0, 200) || x.text.trim().split("\n")[0].slice(0, 60),
    author: x.author ? String(x.author).slice(0, 200) : undefined,
    text: x.text.slice(0, 20000),
    lang: x.lang,
    created: Number(x.created) || now,
    updated: now,
    origin: "import",
    form: typeof x.form === "string" ? x.form : undefined,
    scheme: typeof x.scheme === "string" ? x.scheme : undefined,
    lines: typeof x.lines === "number" ? x.lines : undefined,
    signature: x.signature,
    prov: Array.isArray(x.prov) ? x.prov : undefined,
  }));
  if (clean.length) setState((s) => ({ ...s, notebook: [...clean, ...s.notebook] }));
  return clean.length;
}

export function trail(e: Omit<TrailEvent, "t">) {
  setState((s) => ({ ...s, loom: { ...s.loom, trail: [...s.loom.trail, { ...e, t: Date.now() }].slice(-400) } }));
}
