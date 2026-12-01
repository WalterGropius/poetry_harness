"use client";
import { useCallback, useEffect, type RefObject } from "react";
import { useT } from "@/lib/client/hooks";
import { mark, play, retune, stop, usePlayerState, type PlayerMode } from "@/lib/client/player";
import { patch, useVerso } from "@/lib/client/store";
import type { Analysis } from "@/lib/prosody/types";

const MODES: PlayerMode[] = ["pulse", "beat", "voice"];

/**
 * The transport: hear the poem. Pulse taps the metre, Beat lays the verse on a drum loop,
 * Voice reads it. The syllable being sounded lights up inside `scope`.
 */
export function Player({ a, scope, id, from, to, mini = false, hotkey = false }: { a: Analysis; scope: RefObject<HTMLElement | null>; id: string; from?: number; to?: number; mini?: boolean; hotkey?: boolean }) {
  const t = useT();
  const s = useVerso((x) => x.ui.player);
  const st = usePlayerState();
  const mine = st.owner === id;

  const start = useCallback(() => {
    play(a, {
      owner: id,
      settings: s,
      from,
      to,
      onEvent: (e) => mark(scope.current, e),
      messages: { noAudio: t("play.noAudio"), noVoice: t("play.noVoice") },
    });
  }, [a, id, s, from, to, scope, t]);

  const toggle = useCallback(() => (mine ? stop() : start()), [mine, start]);

  // Stop when the view goes away; stop when the poem under a running player changes.
  useEffect(() => () => stop(), [a]);

  useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON" || el?.isContentEditable || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " ") {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey, toggle]);

  const setMode = (mode: PlayerMode) => {
    patch.player({ mode });
    if (mine) stop();
  };

  const tempo = s.mode === "pulse" ? { v: s.pulse, min: 90, max: 360, step: 10, unit: "σ/min", key: "pulse" as const } : s.mode === "beat" ? { v: s.bpm, min: 60, max: 140, step: 4, unit: "bpm", key: "bpm" as const } : { v: s.rate, min: 0.5, max: 1.4, step: 0.1, unit: "×", key: "rate" as const };
  const nudge = (dir: 1 | -1) => {
    const v = Math.round(Math.max(tempo.min, Math.min(tempo.max, tempo.v + dir * tempo.step)) * 10) / 10;
    patch.player({ [tempo.key]: v });
    if (mine) stop();
  };

  const button = (
    <button type="button" onClick={toggle} className={`key ${mini ? "key-sm" : ""} ${mine ? "key-ion" : "key-accent"}`} aria-pressed={mine} title={`${t(mine ? "play.stop" : "play.play")}${hotkey ? " (space)" : ""}`}>
      <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden>
        {mine ? <rect x="1.5" y="1.5" width="9" height="9" rx="1.5" fill="currentColor" /> : <path d="M2.5 1.2v9.6L11 6z" fill="currentColor" />}
      </svg>
      {!mini && <span>{t(mine ? "play.stop" : "play.play")}</span>}
    </button>
  );

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("play.title")}>
      {button}
      <div className="track">
        {MODES.map((m) => (
          <button key={m} type="button" aria-pressed={s.mode === m} onClick={() => setMode(m)} title={t(`play.${m}.tip`)}>
            {t(`play.${m}`)}
          </button>
        ))}
      </div>
      <div className="track items-center" title={t("play.tempo")}>
        <button type="button" onClick={() => nudge(-1)} aria-label="−" className="!px-2">
          −
        </button>
        <span className="mono tabular min-w-[4.6rem] text-center text-[10.5px] text-[var(--ink-2)]">
          {tempo.key === "rate" ? `×${tempo.v.toFixed(1)}` : `${tempo.v} ${tempo.unit}`}
        </span>
        <button type="button" onClick={() => nudge(1)} aria-label="+" className="!px-2">
          +
        </button>
      </div>
      {!mini && s.mode !== "voice" && (
        <button
          type="button"
          className="key key-sm"
          aria-pressed={s.chime}
          data-pressed={s.chime ? "true" : undefined}
          onClick={() => {
            patch.player({ chime: !s.chime });
            retune({ chime: !s.chime });
          }}
          title={t("play.chime.tip")}
        >
          <span className="led" data-on={s.chime ? "true" : "false"} data-tone="ion" />
          {t("play.chime")}
        </button>
      )}
      {!mini && (
        <button
          type="button"
          className="key key-sm"
          aria-pressed={s.loop}
          data-pressed={s.loop ? "true" : undefined}
          onClick={() => {
            patch.player({ loop: !s.loop });
            retune({ loop: !s.loop });
          }}
          title={t("play.loop")}
        >
          <span className="led" data-on={s.loop ? "true" : "false"} data-tone="ion" />
          ↻
        </button>
      )}
      {st.notice && !st.owner && <span className="text-[12px] text-[var(--warn)]">{st.notice}</span>}
    </div>
  );
}
