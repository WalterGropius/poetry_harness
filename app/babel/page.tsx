"use client";
import { useState } from "react";
import type { Lang } from "@/lib/atlas/types";
import { useT, useUiLang } from "@/lib/client/hooks";
import { useMoves } from "@/lib/client/moves";
import { Key, Panel, Spinner, Track } from "@/components/ui/controls";
import { useBabel, WordCloud } from "@/components/poem/BabelCard";

const START: Record<Lang, string> = { en: "night", fr: "nuit", cs: "noc" };

export default function BabelPage() {
  const t = useT();
  const ui = useUiLang();
  const moves = useMoves();
  // Until the reader types, the page shows a word of their own interface language.
  const [picked, setPicked] = useState<{ word: string; lang: Lang } | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const lang = picked?.lang ?? ui;
  const word = picked?.word ?? START[ui];
  const input = draft ?? word;
  const { data, busy } = useBabel(word, lang);
  const go = (w: string, l: Lang = lang) => {
    setPicked({ word: w, lang: l });
    setDraft(null);
  };
  return (
    <div className="mx-auto flex max-w-[1300px] flex-col gap-5 px-3 py-4 md:px-6 md:py-6">
      <div className="flex flex-col gap-1">
        <span className="eyebrow">
          <span className="text-[var(--accent)]">08</span> / {t("nav.babel")}
        </span>
        <h1 className="verse text-[30px] leading-none md:text-[38px]">{t("babel.title")}</h1>
        <p className="max-w-2xl text-[13.5px] text-[var(--ink-3)]">{t("babel.sub")}</p>
      </div>
      <form
        className="plate flex flex-wrap items-end gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) go(input.trim());
        }}
      >
        <input className="field verse min-w-[220px] flex-1 !text-[26px]" value={input} onChange={(e) => setDraft(e.target.value)} aria-label={t("babel.title")} autoFocus />
        <Track value={lang} onChange={(l) => go(input.trim() || word, l)} options={(["en", "fr", "cs"] as Lang[]).map((l) => ({ value: l, label: l.toUpperCase() }))} />
        <Key tone="accent" size="lg" type="submit" aria-label="Search">
          ⏎
        </Key>
        {busy && <Spinner />}
      </form>
      {data && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <Panel
            index={data.lang.toUpperCase()}
            title={`${t("babel.rhymes")} · ${data.display}`}
            right={
              <span className="mono text-[10px] text-[var(--ink-3)]">
                /{data.rough}/ · {data.syllables}σ · {data.ending === "f" ? "♀" : "♂"}
              </span>
            }
          >
            <div className="flex flex-col gap-4 p-4">
              {data.groups.length ? (
                data.groups.map((g) => (
                  <div key={g.n} className="grid grid-cols-[2.4rem_1fr] items-baseline gap-2">
                    <span className="mono text-[11px] text-[var(--accent)]">{g.n}σ</span>
                    <WordCloud words={g.words} onPick={(w) => go(w)} />
                  </div>
                ))
              ) : (
                <p className="text-[13px] text-[var(--ink-3)]">{t("babel.none")}</p>
              )}
              {data.near.length > 0 && (
                <div className="flex flex-col gap-1.5 border-t border-[var(--line)] pt-3">
                  <span className="eyebrow">{t("babel.near")}</span>
                  <WordCloud words={data.near} tone="accent" onPick={(w) => go(w)} />
                </div>
              )}
              <div className="flex flex-wrap gap-1.5 border-t border-[var(--line)] pt-3">
                <Key size="sm" onClick={() => moves.toLoom({ subject: data.word, lang: data.lang })}>
                  {t("atlas.try")}
                </Key>
              </div>
            </div>
          </Panel>
          {(Object.entries(data.twins) as [Lang, string[]][]).map(([l, ws]) => (
            <Panel key={l} index={l.toUpperCase()} title={`${t("babel.twins")} · ${t(`lang.${l}`)}`}>
              <div className="p-4">
                <WordCloud words={ws} tone="ion" onPick={(w) => go(w, l)} />
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
