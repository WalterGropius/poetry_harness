"use client";
import { useMemo, type RefObject } from "react";
import type { Lang } from "@/lib/atlas/types";
import { useT, useUiLang } from "@/lib/client/hooks";
import { mark, play, stop, usePlayerState } from "@/lib/client/player";
import { useVerso } from "@/lib/client/store";
import { explain, FOOT_KIND_LABEL, readLine, type FootKind } from "@/lib/prosody/inspect";
import type { Analysis } from "@/lib/prosody/types";

const KIND_TONE: Record<FootKind, string> = {
  regular: "var(--line-2)",
  inversion: "var(--accent)",
  spondee: "var(--warn)",
  pyrrhic: "var(--ion)",
  substitution: "var(--bad)",
  pickup: "var(--ink-3)",
  tail: "var(--ink-3)",
};

/** One line under the glass: its feet, the licences it takes, and why — in plain words. */
export function Inspector({ a, line, scope, onClose }: { a: Analysis; line: number; scope: RefObject<HTMLElement | null>; onClose: () => void }) {
  const t = useT();
  const ui: Lang = useUiLang();
  const settings = useVerso((s) => s.ui.player);
  const st = usePlayerState();
  const reading = useMemo(() => readLine(a, line), [a, line]);
  const l = a.lines.find((x) => x.index === line);
  if (!reading || !l) return null;
  const counted = l.syllables.filter((s) => !s.elided);
  const n = a.lines.filter((x) => x.words.length && x.index <= line).length;
  const id = `line:${line}`;
  const mine = st.owner === id;
  const hear = () =>
    mine
      ? stop()
      : play(a, { owner: id, settings: { ...settings, mode: settings.mode === "voice" ? "voice" : "pulse", loop: false }, from: line, to: line, onEvent: (e) => mark(scope.current, e), messages: { noAudio: t("play.noAudio"), noVoice: t("play.noVoice") } });
  return (
    <section className="rise screen flex flex-col gap-3 p-3.5" aria-label={t("lab.inspector")}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="eyebrow">
              <span className="text-[var(--accent)]">L{n}</span> · {t("lab.inspector")}
            </span>
            <span className="mono text-[10.5px] text-[var(--ink-3)]">
              {l.count}σ{reading.template ? ` · ${reading.template}` : ""}
              {l.rhyme && l.letter && l.letter !== "x" ? ` · ${l.letter} ${l.rhyme.display}` : ""}
            </span>
          </span>
          <p className="verse truncate text-[17px] italic">{l.text.trim()}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button type="button" className={`key key-sm ${mine ? "key-ion" : ""}`} onClick={hear} title={t("lab.hearLine")}>
            {mine ? "■" : "▶"}
          </button>
          <button type="button" className="key key-sm key-ghost" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
      </header>
      {reading.feet.length > 0 && (
        <div className="flex flex-wrap items-stretch gap-1.5">
          {reading.feet.map((f, i) => (
            <div key={i} className="flex min-w-[2.6rem] flex-col items-center gap-1 rounded-lg border px-2 py-1.5" style={{ borderColor: KIND_TONE[f.kind], background: f.kind === "regular" ? "transparent" : `color-mix(in oklab, ${KIND_TONE[f.kind]} 9%, transparent)` }}>
              <span className="verse text-[15px] leading-none">
                {f.syls.map((si, k) => (
                  <span key={k} className={f.actual[k] === "/" ? "" : "text-[var(--ink-2)]"}>
                    {k > 0 && counted[si]?.word !== counted[f.syls[k - 1]]?.word ? " " : ""}
                    {counted[si]?.text || "·"}
                  </span>
                ))}
                {!f.syls.length && <span className="text-[var(--ink-4)]">∅</span>}
              </span>
              <span className="mono text-[10px] tracking-[0.2em] text-[var(--ink-2)]">{f.actual || "–"}</span>
              <span className="mono text-[8.5px] uppercase tracking-[0.1em]" style={{ color: f.kind === "regular" ? "var(--ink-4)" : KIND_TONE[f.kind] }}>
                {f.kind === "regular" ? f.n : FOOT_KIND_LABEL[f.kind][ui]}
              </span>
            </div>
          ))}
        </div>
      )}
      <ul className="flex flex-col gap-1.5">
        {reading.notes.map((note, i) => (
          <li key={i} className="border-l-2 pl-2.5 text-[13px] leading-relaxed text-[var(--ink)]" style={{ borderColor: note.key === "regular" ? "var(--ok)" : "var(--line-3)" }}>
            {explain(note, ui)}
          </li>
        ))}
        {!reading.notes.length && <li className="text-[13px] text-[var(--ink-3)]">{t("lab.inspector.none")}</li>}
      </ul>
    </section>
  );
}
