"use client";
/**
 * The player: VERSO's ear made audible. One Web Audio context for the whole app,
 * synthesised sounds only (no samples), three ways to hear a poem:
 *   pulse — the metre tapped out, one slot per syllable, beats accented, rhymes chiming;
 *   beat  — the verse laid over a drum loop, rhyme families ringing as a melody;
 *   voice — the device's speech synthesis reading it line by line.
 * Playback follows a pure Score (lib/prosody/score.ts); the view is marked imperatively
 * through data attributes so a hundred syllables can light up without a React render.
 */
import { useSyncExternalStore } from "react";
import type { Lang } from "@/lib/atlas/types";
import { buildScore, type Score, type ScoreEvent } from "@/lib/prosody/score";
import type { Analysis } from "@/lib/prosody/types";

export type PlayerMode = "pulse" | "beat" | "voice";

export interface PlayerSettings {
  mode: PlayerMode;
  /** Syllables per minute in pulse mode. */
  pulse: number;
  /** Beats per minute in beat mode. */
  bpm: number;
  /** Speech rate in voice mode. */
  rate: number;
  /** Ring the rhyme scheme as notes. */
  chime: boolean;
  loop: boolean;
}

export const DEFAULT_PLAYER: PlayerSettings = { mode: "pulse", pulse: 200, bpm: 88, rate: 0.9, chime: true, loop: false };

export interface PlayerState {
  /** Who is playing (a view id), or null. */
  owner: string | null;
  line: number;
  syl: number;
  word: number;
  /** A message for the listener (e.g. no voice for this language). */
  notice: string | null;
}

const IDLE: PlayerState = { owner: null, line: -1, syl: -1, word: -1, notice: null };
let state: PlayerState = IDLE;
const listeners = new Set<() => void>();
const set = (p: Partial<PlayerState>) => {
  state = { ...state, ...p };
  listeners.forEach((l) => l());
};

export function usePlayerState(): PlayerState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => IDLE,
  );
}

// ─── Audio graph ─────────────────────────────────────────────────────────────

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(comp);
    comp.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    let x = 22222;
    for (let i = 0; i < d.length; i++) {
      x = (x * 16807) % 2147483647;
      d[i] = (x / 2147483647) * 2 - 1;
    }
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(at: number, freq: number, gain: number, dur: number, type: OscillatorType = "triangle", glide = 1) {
  if (!ctx || !master) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (glide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * glide), at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g);
  g.connect(master);
  o.start(at);
  o.stop(at + dur + 0.03);
}

function hiss(at: number, gain: number, dur: number, highpass: number) {
  if (!ctx || !master || !noise) return;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = "highpass";
  f.frequency.value = highpass;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(at, Math.random() * 0.5, dur + 0.02);
}

/** A minor pentatonic: any two rhymes sound well together, and a couplet is a repeated note. */
const SCALE = [440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
const note = (k: number, octave = 1) => SCALE[((k % SCALE.length) + SCALE.length) % SCALE.length] * octave;

const sounds = {
  /** The metre's tap: strong is a woodblock, weak a breath of it; a long Czech vowel rings longer. */
  tap(at: number, accent: 0 | 1 | 2, long = false) {
    if (accent === 2) {
      tone(at, 1040, 0.34, long ? 0.2 : 0.085, "triangle", 0.72);
      tone(at, 2080, 0.07, 0.03, "sine");
    } else if (accent === 1) tone(at, 780, 0.19, long ? 0.16 : 0.07, "triangle", 0.8);
    else tone(at, 520, 0.085, long ? 0.13 : 0.045, "sine", 0.9);
  },
  /** A rhyme rings: the same letter is the same bell. */
  chime(at: number, k: number) {
    const f = note(k);
    tone(at, f, 0.16, 0.9, "sine");
    tone(at, f * 2.005, 0.05, 0.6, "sine");
    tone(at, f * 3.01, 0.018, 0.3, "sine");
  },
  /** A syllable inside a rhyme family: plucked, one pitch per family. */
  pluck(at: number, k: number, accent: 0 | 1 | 2) {
    tone(at, note(k, 0.5), accent === 2 ? 0.24 : 0.16, 0.16, "triangle");
    tone(at, note(k, 1), 0.05, 0.08, "sine");
  },
  tick(at: number, accent: 0 | 1 | 2) {
    hiss(at, accent === 2 ? 0.09 : 0.045, 0.025, 4200);
  },
  kick(at: number) {
    tone(at, 150, 0.95, 0.16, "sine", 0.3);
  },
  snare(at: number) {
    hiss(at, 0.34, 0.13, 1600);
    tone(at, 190, 0.22, 0.09, "triangle", 0.7);
  },
  hat(at: number, open = false) {
    hiss(at, open ? 0.1 : 0.07, open ? 0.09 : 0.03, 7500);
  },
};

/** Tiny interface sounds for the Dojo. */
export function sfx(kind: "ok" | "bad" | "tap" | "win") {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + 0.01;
  if (kind === "tap") tone(t, 700, 0.12, 0.04, "triangle", 0.8);
  else if (kind === "ok") {
    tone(t, note(2), 0.16, 0.25, "sine");
    tone(t + 0.09, note(4), 0.16, 0.4, "sine");
  } else if (kind === "bad") tone(t, 196, 0.2, 0.28, "sawtooth", 0.7);
  else [0, 2, 4, 5].forEach((k, i) => tone(t + i * 0.09, note(k), 0.15, 0.5, "sine"));
}

// ─── Transport ───────────────────────────────────────────────────────────────

interface Run {
  owner: string;
  score: Score;
  unit: number;
  t0: number;
  nextEvent: number;
  nextBar: number;
  cursor: number;
  timer: ReturnType<typeof setInterval>;
  raf: number;
  settings: PlayerSettings;
  onEvent: (e: ScoreEvent | null) => void;
}

let run: Run | null = null;
let speaking: { cancelled: boolean } | null = null;

const KICK = [0, 7, 10];
const SNARE = [4, 12];

function scheduleAhead(r: Run) {
  if (!ctx) return;
  const horizon = ctx.currentTime + 0.16;
  const ev = r.score.events;
  while (r.nextEvent < ev.length && r.t0 + ev[r.nextEvent].t * r.unit < horizon) {
    const e = ev[r.nextEvent++];
    const at = Math.max(ctx.currentTime, r.t0 + e.t * r.unit);
    if (r.score.mode === "pulse") {
      sounds.tap(at, e.accent, e.long);
      if (r.settings.chime && e.rhyme !== undefined) sounds.chime(at, e.rhyme);
    } else {
      if (e.fam !== undefined) sounds.pluck(at, e.fam, e.accent);
      else sounds.tick(at, e.accent);
      if (r.settings.chime && e.rhyme !== undefined) sounds.chime(at, e.rhyme);
    }
  }
  const bars = r.score.bars;
  while (r.nextBar < bars.length && r.t0 + bars[r.nextBar] * r.unit < horizon) {
    const b = r.t0 + bars[r.nextBar++] * r.unit;
    const step = r.unit / 4;
    for (let s = 0; s < 16; s++) {
      const at = Math.max(ctx.currentTime, b + s * step + (s % 2 ? step * 0.12 : 0)); // a little swing on the off sixteenths
      if (KICK.includes(s)) sounds.kick(at);
      if (SNARE.includes(s)) sounds.snare(at);
      if (s % 2 === 0) sounds.hat(at, s === 14);
    }
  }
}

function frame() {
  const r = run;
  if (!r || !ctx) return;
  const now = ctx.currentTime;
  const ev = r.score.events;
  let last: ScoreEvent | null = null;
  while (r.cursor < ev.length && r.t0 + ev[r.cursor].t * r.unit <= now + 0.012) last = ev[r.cursor++];
  if (last) {
    set({ line: last.line, syl: last.syl, word: last.word });
    r.onEvent(last);
  }
  if (now > r.t0 + r.score.length * r.unit) {
    if (r.settings.loop) {
      r.t0 += r.score.length * r.unit;
      r.nextEvent = 0;
      r.nextBar = 0;
      r.cursor = 0;
    } else {
      stop();
      return;
    }
  }
  r.raf = requestAnimationFrame(frame);
}

export function stop() {
  if (run) {
    clearInterval(run.timer);
    cancelAnimationFrame(run.raf);
    run.onEvent(null);
    run = null;
  }
  if (speaking) {
    speaking.cancelled = true;
    speaking = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }
  if (state.owner) set({ owner: null, line: -1, syl: -1, word: -1 });
}

export interface PlayOptions {
  owner: string;
  settings: PlayerSettings;
  /** Line range (Line.index, inclusive). */
  from?: number;
  to?: number;
  onEvent?: (e: ScoreEvent | null) => void;
  /** Words for the listener when the device cannot do what was asked. */
  messages?: { noAudio: string; noVoice: string };
}

export function play(a: Analysis, o: PlayOptions) {
  stop();
  const onEvent = o.onEvent ?? (() => {});
  if (o.settings.mode === "voice") return speak(a, o, onEvent);
  const c = audio();
  if (!c) {
    set({ notice: o.messages?.noAudio ?? "No audio on this device." });
    return;
  }
  const mode = o.settings.mode === "beat" ? "beat" : "pulse";
  const score = buildScore(a, mode, { from: o.from, to: o.to });
  if (!score.events.length) return;
  const unit = mode === "pulse" ? 60 / o.settings.pulse : 60 / o.settings.bpm;
  const r: Run = {
    owner: o.owner,
    score,
    unit,
    t0: c.currentTime + 0.12,
    nextEvent: 0,
    nextBar: 0,
    cursor: 0,
    timer: setInterval(() => run && scheduleAhead(run), 25),
    raf: 0,
    settings: o.settings,
    onEvent,
  };
  run = r;
  set({ owner: o.owner, line: -1, syl: -1, word: -1, notice: null });
  scheduleAhead(r);
  r.raf = requestAnimationFrame(frame);
}

/** Change loop/chime on the fly without restarting. */
export function retune(p: Partial<PlayerSettings>) {
  if (run) run.settings = { ...run.settings, ...p };
}

// ─── Voice ───────────────────────────────────────────────────────────────────

const VOICE_TAG: Record<Lang, string[]> = { en: ["en-GB", "en-US", "en"], fr: ["fr-FR", "fr"], cs: ["cs-CZ", "cs"] };

export function voicesFor(lang: Lang): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const all = window.speechSynthesis.getVoices();
  const out: SpeechSynthesisVoice[] = [];
  for (const tag of VOICE_TAG[lang]) for (const v of all) if (v.lang.replace("_", "-").toLowerCase().startsWith(tag.toLowerCase()) && !out.includes(v)) out.push(v);
  return out;
}

function speak(a: Analysis, o: PlayOptions, onEvent: (e: ScoreEvent | null) => void) {
  const synth = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
  const noVoice = o.messages?.noVoice ?? "No voice for this language on this device.";
  // Voices load lazily in some browsers: an empty list is not yet a "no".
  if (!synth || (synth.getVoices().length > 0 && !voicesFor(a.lang).length)) {
    set({ notice: noVoice });
    return;
  }
  const lines = a.lines.filter((l) => l.words.length && (o.from === undefined || l.index >= o.from) && (o.to === undefined || l.index <= o.to));
  if (!lines.length) return;
  const token = { cancelled: false };
  speaking = token;
  set({ owner: o.owner, line: -1, syl: -1, word: -1, notice: null });
  let k = 0;
  let spoke = false;
  const giveUp = () => {
    if (token.cancelled) return;
    token.cancelled = true;
    speaking = null;
    synth.cancel();
    onEvent(null);
    set({ owner: null, line: -1, syl: -1, word: -1, notice: noVoice });
  };
  // A device with no speech engine never calls back at all.
  const watchdog = setTimeout(() => !spoke && giveUp(), 3000);
  const next = () => {
    if (token.cancelled) return;
    if (k >= lines.length) {
      if (o.settings.loop && spoke) {
        k = 0;
        return next();
      }
      speaking = null;
      onEvent(null);
      set({ owner: null, line: -1, syl: -1, word: -1 });
      return;
    }
    const l = lines[k++];
    const u = new SpeechSynthesisUtterance(l.text.trim());
    const v = voicesFor(a.lang)[0];
    if (v) u.voice = v;
    u.lang = v?.lang ?? VOICE_TAG[a.lang][0];
    u.rate = o.settings.rate;
    const here = (word: number) => {
      set({ line: l.index, syl: -1, word });
      onEvent({ t: 0, line: l.index, syl: -1, word, accent: 0 });
    };
    u.onstart = () => {
      spoke = true;
      clearTimeout(watchdog);
      here(-1);
    };
    u.onboundary = (ev) => {
      if (token.cancelled) return;
      const at = ev.charIndex + (l.text.length - l.text.trimStart().length);
      const wi = l.words.findIndex((w) => at >= w.start && at < w.end);
      if (wi >= 0) here(wi);
    };
    const gap = lines[k] && lines[k].stanza !== l.stanza ? 650 : l.endStopped ? 260 : 60;
    u.onend = () => setTimeout(next, gap);
    u.onerror = () => {
      if (token.cancelled) return;
      if (spoke) setTimeout(next, gap);
      else {
        clearTimeout(watchdog);
        giveUp();
      }
    };
    synth.speak(u);
  };
  next();
}

// ─── Marking the view ────────────────────────────────────────────────────────

/**
 * Light the syllable (or word, or just the line) being sounded inside `scope`.
 * PoemView tags rows with data-line, words with data-w="line:word" and syllables with data-s="line:syl".
 */
export function mark(scope: HTMLElement | null, e: { line: number; syl: number; word: number } | null) {
  if (!scope) return;
  scope.querySelectorAll(".now").forEach((el) => el.classList.remove("now"));
  if (!e) {
    scope.querySelectorAll(".line-now").forEach((el) => el.classList.remove("line-now"));
    return;
  }
  const row = scope.querySelector<HTMLElement>(`[data-line="${e.line}"]`);
  if (row && !row.classList.contains("line-now")) {
    scope.querySelectorAll(".line-now").forEach((el) => el.classList.remove("line-now"));
    row.classList.add("line-now");
    row.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  const target = (e.syl >= 0 ? scope.querySelector(`[data-s="${e.line}:${e.syl}"]`) : null) ?? (e.word >= 0 ? scope.querySelector(`[data-w="${e.line}:${e.word}"]`) : null);
  target?.classList.add("now");
}
