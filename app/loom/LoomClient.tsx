"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Lang } from "@/lib/atlas/types";
import { NODES } from "@/lib/atlas/nodes";
import { REGISTERS } from "@/lib/ai/registers";
import { streamNdjson, useAnalysis, useStatus, useT, useUiLang, LETTER_COLORS } from "@/lib/client/hooks";
import { download, formLabel, useMoves } from "@/lib/client/moves";
import { getState, patch, savePoem, trail, useVerso, type LoomLine } from "@/lib/client/store";
import { toast } from "@/lib/client/toast";
import { fmt } from "@/lib/i18n";
import { accents } from "@/lib/prosody/score";
import { fitSkeleton, formSkeleton, SKELETON_FORMS } from "@/lib/prosody/skeleton";
import type { Analysis, LineFit, Skeleton, SkeletonLine } from "@/lib/prosody/types";
import { Key, Knob, Panel, Screen, Spinner, Track } from "@/components/ui/controls";
import { Player } from "@/components/poem/Player";
import { useBabel } from "@/components/poem/BabelCard";

interface Candidate {
  id: string;
  text: string;
  move?: string;
  technique?: string;
  sources?: string[];
  fit?: { score: number | null; notes?: string[]; line?: { count: number; pattern: string; letter: string } | null; scheme?: string };
  judge?: { image: number; fresh: number | null };
  repaired?: boolean;
}

const STEER_KEYS = ["sound", "measure", "shape", "image", "voice", "turn", "strange"] as const;
const STEER_LABEL: Record<string, Record<Lang, string>> = {
  sound: { en: "Sound", fr: "Son", cs: "Zvuk" },
  measure: { en: "Measure", fr: "Mesure", cs: "Míra" },
  shape: { en: "Shape", fr: "Forme", cs: "Tvar" },
  image: { en: "Image", fr: "Image", cs: "Obraz" },
  voice: { en: "Voice", fr: "Voix", cs: "Hlas" },
  turn: { en: "Turn", fr: "Volta", cs: "Obrat" },
  strange: { en: "Strange", fr: "Étrange", cs: "Divné" },
};

const PROV_GLYPH: Record<LoomLine["prov"], string> = { chosen: "✦", written: "✎", varied: "⟲", cento: "❝", draft: "▤" };
const fitTone = (s: number | null | undefined) => (s == null ? "var(--ink-4)" : s > 0.85 ? "var(--ok)" : s > 0.6 ? "var(--warn)" : "var(--bad)");

function stanzaBreaks(s: Skeleton | null, n: number): Set<number> {
  const out = new Set<number>();
  if (!s) return out;
  let acc = 0;
  for (const k of s.stanzas) {
    acc += k;
    if (acc < n) out.add(acc);
  }
  return out;
}

/** Lines as poem text, with the skeleton's stanza breaks. */
const asText = (lines: string[], breaks: Set<number>) => lines.map((l, i) => (breaks.has(i) ? "\n" : "") + l).join("\n");

const lastWord = (line: string | undefined) => line?.trim().split(/\s+/).pop()?.replace(/[^\p{L}'’-]/gu, "") ?? "";

export default function LoomClient() {
  const t = useT();
  const ui = useUiLang();
  const loom = useVerso((s) => s.loom);
  const status = useStatus();
  const moves = useMoves();
  const [mode, setMode] = useState<"next" | "draft">("next");
  const [cands, setCands] = useState<Candidate[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [own, setOwn] = useState("");
  const [rejected, setRejected] = useState<string[]>([]);
  const [offline, setOffline] = useState(false);
  const [past, setPast] = useState<LoomLine[][]>([]);
  const [future, setFuture] = useState<LoomLine[][]>([]);
  const abort = useRef<(() => void) | null>(null);
  const poemRef = useRef<HTMLDivElement>(null);
  const ownRef = useRef<HTMLInputElement>(null);

  const skeleton: Skeleton | null = useMemo(() => {
    if (loom.form === "skeleton") return loom.skeleton;
    if (loom.form === "free") return null;
    return formSkeleton(loom.form, loom.lang);
  }, [loom.form, loom.skeleton, loom.lang]);

  const lines = loom.lines;
  const targetIndex = selected ?? lines.length;
  const target = skeleton?.lines[targetIndex];
  const full = !!skeleton && lines.length >= skeleton.lines.length && selected === null;
  const breaks = useMemo(() => stanzaBreaks(skeleton, (skeleton?.lines.length ?? lines.length) + 1), [skeleton, lines.length]);

  // The engine reads the poem as it stands, and the skeleton says how well each line sits.
  const text = useMemo(() => asText(lines.map((l) => l.text), breaks), [lines, breaks]);
  const { data } = useAnalysis(text, loom.lang);
  const a: Analysis | null = data?.analysis ?? null;
  const real = useMemo(() => (a ? a.lines.filter((l) => l.words.length) : []), [a]);
  const fit = useMemo(() => (a && skeleton ? fitSkeleton(skeleton, a, { ui }) : null), [a, skeleton, ui]);

  // The line being written, read live against its slot.
  const draft = own.trim();
  const draftText = useMemo(() => {
    if (!draft) return "";
    const ls = lines.map((l) => l.text);
    if (selected !== null) ls[selected] = draft;
    else ls.push(draft);
    return asText(ls, breaks);
  }, [draft, lines, selected, breaks]);
  const { data: draftData } = useAnalysis(draftText, loom.lang, {}, 180);
  const draftRead = useMemo(() => {
    const da = draftData?.analysis;
    if (!da || !draft) return null;
    const line = da.lines.filter((l) => l.words.length)[targetIndex];
    if (!line) return null;
    const lf: LineFit | undefined = skeleton ? fitSkeleton(skeleton, da, { ui }).lines[targetIndex] : undefined;
    return { line, lf, acc: accents(da, line) };
  }, [draftData, draft, targetIndex, skeleton, ui]);

  const partnerWords = useMemo(() => {
    if (!target || target.rhyme === "x" || !skeleton) return [];
    return skeleton.lines.map((l, i) => (i !== targetIndex && l.rhyme === target.rhyme ? lastWord(lines[i]?.text) : "")).filter(Boolean);
  }, [target, skeleton, targetIndex, lines]);
  const endWord = useMemo(() => {
    if (!target?.end || !skeleton) return "";
    const j = skeleton.lines.findIndex((l, i) => i !== targetIndex && l.end === target.end && lines[i]);
    return j >= 0 ? lastWord(lines[j].text) : "";
  }, [target, skeleton, targetIndex, lines]);
  const refrainLine = useMemo(() => {
    if (!target?.refrain || !skeleton) return "";
    const j = skeleton.lines.findIndex((l, i) => i !== targetIndex && l.refrain === target.refrain && lines[i]);
    return j >= 0 ? lines[j].text : "";
  }, [target, skeleton, targetIndex, lines]);
  const { data: babel } = useBabel(!full && partnerWords[0] ? partnerWords[0] : null, loom.lang);
  // The hook keeps its last answer while the next loads; only show rhymes that answer the current partner.
  const rhymes = babel && partnerWords[0] && babel.word === partnerWords[0].toLowerCase() ? babel : null;

  /** Every change to the poem goes through here, so it can be undone. */
  const commit = useCallback((next: LoomLine[]) => {
    const cur = getState().loom.lines;
    setPast((p) => [...p, cur].slice(-60));
    setFuture([]);
    patch.loom({ lines: next });
  }, []);
  const undo = useCallback(() => {
    if (!past.length) return;
    const cur = getState().loom.lines;
    setFuture([cur, ...future].slice(0, 60));
    setPast(past.slice(0, -1));
    patch.loom({ lines: past[past.length - 1] });
    setSelected(null);
    setOwn("");
  }, [past, future]);
  const redo = useCallback(() => {
    if (!future.length) return;
    const cur = getState().loom.lines;
    setPast([...past, cur].slice(-60));
    setFuture(future.slice(1));
    patch.loom({ lines: future[0] });
  }, [past, future]);

  const judge = useCallback((cs: Candidate[]) => {
    if (!cs.length) return;
    fetch("/api/judge", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ candidates: cs.map((c) => c.text), context: getState().loom.lines.map((l) => l.text).join("\n"), lang: getState().loom.lang }) })
      .then((r) => r.json())
      .then((j: { scores?: { image: number; fresh: number | null }[] }) => {
        if (!j.scores?.length) return;
        setCands((prev) => prev.map((c, i) => (j.scores![i] ? { ...c, judge: j.scores![i] } : c)));
      })
      .catch(() => {});
  }, []);

  const run = useCallback(
    (kind: "next" | "vary" | "draft", extraRejected: string[] = []) => {
      abort.current?.();
      setCands([]);
      setErr(null);
      setBusy(true);
      const s = getState().loom;
      const got: Candidate[] = [];
      abort.current = streamNdjson(
        "/api/compose",
        {
          mode: kind,
          lang: s.lang,
          ui: getState().ui.lang,
          seed: { subject: s.subject, register: s.register },
          form: s.form !== "skeleton" && s.form !== "free" ? s.form : undefined,
          skeleton: s.form === "skeleton" ? s.skeleton : undefined,
          lines: s.lines.map((l) => l.text),
          index: kind === "vary" ? (selected ?? undefined) : undefined,
          steer: s.steer,
          chaos: s.chaos,
          chaosSeed: Math.floor(Math.random() * 1e5),
          k: kind === "draft" ? Math.min(3, s.k) : s.k,
          rejected: [...rejected, ...extraRejected],
        },
        (e) => {
          if (e.type === "meta") setOffline(!!e.offline);
          if (e.type === "candidate") {
            const c = e as unknown as Candidate;
            const at = got.findIndex((x) => x.id === c.id);
            if (at >= 0) got[at] = c;
            else got.push(c);
            setCands((prev) => (prev.some((x) => x.id === c.id) ? prev.map((x) => (x.id === c.id ? c : x)) : [...prev, c]));
          }
          if (e.type === "error") setErr(String(e.message));
        },
        () => {
          setBusy(false);
          judge(got);
        },
      );
      trail({ kind: kind === "draft" ? "draft" : kind === "vary" ? "vary" : "steer", detail: s.steer.join("+") || undefined });
    },
    [rejected, selected, judge],
  );

  useEffect(() => () => abort.current?.(), []);

  const select = useCallback((i: number | null) => {
    setSelected(i);
    setCands([]);
    setOwn(i === null ? "" : (getState().loom.lines[i]?.text ?? ""));
    if (i !== null) requestAnimationFrame(() => ownRef.current?.focus());
  }, []);

  const keep = useCallback(
    (c: Candidate) => {
      const s = getState().loom;
      const prov: LoomLine["prov"] = offline ? "cento" : selected !== null ? "varied" : "chosen";
      if (mode === "draft" && selected === null) {
        const ls = c.text.split("\n").map((x) => x.trim()).filter(Boolean);
        commit(ls.map((line) => ({ text: line, prov: "draft" as const, move: c.move, of: cands.length })));
      } else if (selected !== null) {
        const next = [...s.lines];
        next[selected] = { text: c.text, prov, move: c.move, of: cands.length };
        commit(next);
        setSelected(null);
        setOwn("");
      } else {
        commit([...s.lines, { text: c.text, prov, move: c.move, of: cands.length }]);
      }
      trail({ kind: "keep", text: c.text, detail: c.move });
      setRejected((r) => [...r, ...cands.filter((x) => x.id !== c.id).map((x) => x.text)].slice(-30));
      setCands([]);
    },
    [cands, mode, selected, offline, commit],
  );

  const rejectAll = () => {
    const texts = cands.map((c) => c.text);
    texts.forEach((x) => trail({ kind: "reject", text: x }));
    setRejected((r) => [...r, ...texts].slice(-30));
    run(selected !== null ? "vary" : mode, texts);
  };

  const writeOwn = () => {
    const line = own.trim();
    if (!line) return;
    const s = getState().loom;
    if (selected !== null) {
      if (s.lines[selected]?.text !== line) {
        const next = [...s.lines];
        next[selected] = { text: line, prov: "written" };
        commit(next);
        trail({ kind: "edit", text: line });
      }
      setSelected(null);
    } else {
      commit([...s.lines, { text: line, prov: "written" }]);
      trail({ kind: "write", text: line });
    }
    setOwn("");
    setCands([]);
  };

  const remove = (i: number) => {
    commit(getState().loom.lines.filter((_, k) => k !== i));
    trail({ kind: "edit", detail: `− L${i + 1}` });
    select(null);
  };
  const move = (i: number, d: -1 | 1) => {
    const ls = [...getState().loom.lines];
    const j = i + d;
    if (j < 0 || j >= ls.length) return;
    [ls[i], ls[j]] = [ls[j], ls[i]];
    commit(ls);
    setSelected(j);
  };

  const addWord = (w: string) => {
    setOwn((cur) => (cur.trim() ? `${cur.replace(/\s+$/, "")} ${w}` : w));
    ownRef.current?.focus();
  };

  // keyboard: 1–6 keep, Enter = next, Esc = deselect, ⌘Z / ⇧⌘Z = undo / redo
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (e.key === "Escape") {
        select(null);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-6]$/.test(e.key) && cands[Number(e.key) - 1]) {
        e.preventDefault();
        e.stopPropagation();
        keep(cands[Number(e.key) - 1]);
      } else if (e.key === "Enter" && !busy && tag !== "BUTTON") run(selected !== null ? "vary" : mode);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [cands, keep, run, busy, mode, selected, undo, redo, select]);

  const stats = useMemo(() => {
    const chosen = lines.filter((l) => l.prov === "chosen" || l.prov === "cento" || l.prov === "draft").length;
    const seen = lines.reduce((n, l) => n + (l.of ?? 0), 0);
    return { chosen, written: lines.filter((l) => l.prov === "written").length, varied: lines.filter((l) => l.prov === "varied").length, seen };
  }, [lines]);

  const formKey = loom.form === "skeleton" ? (loom.skeleton?.form ?? "free") : loom.form;
  const exportMd = () => {
    const s = getState().loom;
    const prov = s.lines.map((l, i) => `${i + 1}. ${PROV_GLYPH[l.prov]} ${l.prov}${l.of ? ` (1 of ${l.of})` : ""}${l.move ? ` — ${l.move}` : ""}`).join("\n");
    download(`verso-loom-${Date.now()}.md`, `# ${s.subject || "Untitled"}\n\n${text}\n\n---\n\nForm: ${formLabel(formKey, "en")} · Language: ${s.lang}\n\n## Provenance — authorship by curation\n\n${prov}\n\n${stats.chosen} chosen from ${stats.seen} candidates · ${stats.written} written · ${stats.varied} varied · ${s.trail.length} decisions\n`, "text/markdown");
  };
  const save = () => {
    const s = getState().loom;
    savePoem({ title: s.subject.trim().slice(0, 80) || s.lines[0]?.text.slice(0, 60) || "Untitled", text, lang: s.lang, origin: "loom", form: a?.form.key ?? formKey, scheme: a?.scheme, lines: s.lines.length, signature: a?.signature, prov: s.lines });
    toast(t("lab.saved"));
  };

  const formOptions = [...SKELETON_FORMS.map((f) => ({ value: f as string, label: formLabel(f, ui) })), { value: "free", label: t("loom.free") }, ...(loom.skeleton ? [{ value: "skeleton", label: `${t("loom.skeleton")}: ${loom.skeleton.title ?? formLabel(loom.skeleton.form, ui)}` }] : [])];

  return (
    <div className="mx-auto flex max-w-[1680px] flex-col gap-4 px-3 py-4 md:px-6 md:py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="eyebrow">
            <span className="text-[var(--accent)]">03</span> / {t("nav.loom")}
          </span>
          <h1 className="verse text-[30px] leading-none md:text-[38px]">{loom.subject ? loom.subject.slice(0, 60) : t("loom.poem")}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {offline && (
            <span className="chip chip-accent" title={t("status.offline.tip")}>
              {t("status.offline")}
            </span>
          )}
          <Key size="sm" tone="ghost" onClick={undo} disabled={!past.length} title="⌘Z">
            ↶ {t("loom.undo")}
          </Key>
          <Key size="sm" tone="ghost" onClick={redo} disabled={!future.length} title="⇧⌘Z" aria-label={t("loom.redo")}>
            ↷
          </Key>
          <Key size="sm" tone="accent" onClick={save} disabled={!lines.length}>
            {t("loom.save")}
          </Key>
          <Key size="sm" onClick={() => moves.toLab(text, loom.lang, { title: loom.subject || undefined })} disabled={!lines.length}>
            {t("loom.toLab")}
          </Key>
          <Key size="sm" onClick={exportMd} disabled={!lines.length}>
            {t("loom.export")}
          </Key>
          <Key
            size="sm"
            tone="ghost"
            disabled={!lines.length}
            onClick={() => {
              const cur = getState().loom.lines;
              setPast((p) => [...p, cur].slice(-60));
              setFuture([]);
              patch.loom({ lines: [], trail: [...getState().loom.trail, { t: Date.now(), kind: "clear" }] });
              setCands([]);
              select(null);
            }}
          >
            {t("loom.clear")}
          </Key>
        </div>
      </div>

      {/* Seed console */}
      <section className="plate grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1.4fr)_auto_minmax(0,0.9fr)_minmax(0,0.9fr)]">
          <label className="flex flex-col gap-1.5">
            <span className="eyebrow">{t("loom.seed")}</span>
            <input className="field verse text-[16px]" value={loom.subject} placeholder={t("loom.subject")} onChange={(e) => patch.loom({ subject: e.target.value })} />
          </label>
          <Track label={t("lab.lang")} value={loom.lang} onChange={(v) => patch.loom({ lang: v })} options={(["en", "fr", "cs"] as Lang[]).map((l) => ({ value: l, label: l.toUpperCase() }))} />
          <label className="flex flex-col gap-1.5">
            <span className="eyebrow">{t("loom.form")}</span>
            <select className="field text-[13px]" value={loom.form} onChange={(e) => patch.loom({ form: e.target.value })}>
              {formOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="eyebrow">{t("loom.register")}</span>
            <select className="field text-[13px]" value={loom.register} onChange={(e) => patch.loom({ register: e.target.value })}>
              {REGISTERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label[ui]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex items-end justify-center gap-5">
          <Knob value={loom.chaos} onChange={(v) => patch.loom({ chaos: v })} steps={10} label={t("loom.chaos")} />
          <Knob value={(loom.k - 2) / 4} onChange={(v) => patch.loom({ k: Math.round(2 + v * 4) })} steps={4} label={t("loom.k")} tone="ion" format={() => String(loom.k)} size={52} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* Poem */}
        <Panel
          index="A"
          title={t("loom.poem")}
          right={
            <span className="flex items-center gap-3">
              {fit && lines.length > 0 && (
                <span className="mono text-[10.5px]" style={{ color: fitTone(fit.score) }}>
                  {t("loom.fitAll")} {Math.round(fit.score * 100)}%
                </span>
              )}
              <span className="mono text-[10px] text-[var(--ink-3)]">
                {skeleton ? `${lines.length}/${skeleton.lines.length}` : lines.length} {t("common.lines")}
              </span>
            </span>
          }
        >
          <div className="flex flex-col p-4 md:p-6">
            {a && lines.length > 0 && (
              <div className="mb-3 border-b border-[var(--line)] pb-3">
                <Player a={a} scope={poemRef} id="loom" mini />
              </div>
            )}
            {!lines.length && <p className="verse py-10 text-center text-[18px] italic text-[var(--ink-3)]">{t("loom.empty")}</p>}
            <div ref={poemRef}>
              {lines.map((l, i) => {
                const sk = skeleton?.lines[i];
                const isSel = selected === i;
                const lf = fit?.lines[i];
                const count = real[i]?.count;
                return (
                  <div key={i} data-line={real[i]?.index}>
                    {breaks.has(i) && <div className="h-5" />}
                    <div className={`group grid grid-cols-[1.6rem_1fr_auto] items-baseline gap-3 rounded-md px-2 py-1 transition-colors ${isSel ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]/40" : "hover:bg-[var(--bg-3)]"}`}>
                      <span className="mono text-right text-[10px] text-[var(--ink-4)]">{i + 1}</span>
                      <button type="button" onClick={() => select(isSel ? null : i)} className="verse min-w-0 text-left text-[19px] leading-snug" aria-pressed={isSel}>
                        {l.text}
                      </button>
                      <span className="flex items-center gap-1.5" title={[`${l.prov}${l.of ? ` · 1/${l.of}` : ""}${l.move ? ` · ${l.move}` : ""}`, ...(lf?.notes ?? [])].join("\n")}>
                        {count !== undefined && (
                          <span className="mono tabular text-[10px]" style={{ color: sk && count !== sk.syllables ? "var(--warn)" : "var(--ink-3)" }}>
                            {count}
                            {sk && count !== sk.syllables ? `/${sk.syllables}` : ""}
                          </span>
                        )}
                        {sk && sk.rhyme !== "x" && (
                          <span className="mono text-[10px]" style={{ color: lf?.rhyme === "miss" ? "var(--bad)" : LETTER_COLORS[sk.rhyme], textDecoration: lf?.rhyme === "miss" ? "line-through" : undefined }}>
                            {sk.rhyme}
                          </span>
                        )}
                        {lf && <span className="h-[7px] w-[7px] rounded-full" style={{ background: fitTone(lf.score) }} />}
                        <span className="text-[12px] text-[var(--ink-3)]">{PROV_GLYPH[l.prov]}</span>
                      </span>
                    </div>
                    {isSel && (
                      <div className="rise mb-1 ml-[2.6rem] mt-1 flex flex-wrap items-center gap-1.5">
                        <Key size="sm" tone="ghost" onClick={() => move(i, -1)} disabled={i === 0} title={t("loom.up")} aria-label={t("loom.up")}>
                          ↑
                        </Key>
                        <Key size="sm" tone="ghost" onClick={() => move(i, 1)} disabled={i === lines.length - 1} title={t("loom.down")} aria-label={t("loom.down")}>
                          ↓
                        </Key>
                        <Key size="sm" tone="ghost" onClick={() => remove(i)} title={t("loom.delete")} aria-label={t("loom.delete")}>
                          ⌫
                        </Key>
                        {lf?.notes.map((n, k) => (
                          <span key={k} className="mono text-[10px] text-[var(--warn)]">
                            {n}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* target slot */}
            {!full && (
              <div className="mt-2">
                {breaks.has(lines.length) && selected === null && <div className="h-4" />}
                <div className="screen flex flex-col gap-2 px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="led pulse" data-on="true" data-tone="ion" />
                    <span className="mono text-[11px] text-[var(--ink-2)]">
                      L{targetIndex + 1}
                      {target ? ` · ${target.syllables}σ` : ""}
                      {target?.pattern && loom.lang !== "fr" ? ` · ${target.pattern}` : ""}
                      {target && target.rhyme !== "x" ? ` · ${target.rhyme}${partnerWords.length ? ` ~ ${partnerWords.slice(0, 3).join(", ")}` : ""}` : ""}
                      {target?.refrain ? ` · ${target.refrain}` : ""}
                      {target?.end ? ` · ${target.end}${endWord ? ` = ${endWord}` : ""}` : ""}
                    </span>
                    {selected !== null && <span className="chip chip-accent">{fmt(t("loom.editing"), { n: selected + 1 })}</span>}
                  </div>
                  {(refrainLine || endWord || (rhymes && rhymes.rhymes.length > 0)) && (
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 border-t border-[var(--line)] pt-2">
                      {refrainLine && (
                        <button type="button" className="chip chip-lit" onClick={() => setOwn(refrainLine)}>
                          ↻ {t("loom.refrain")}
                        </button>
                      )}
                      {endWord && (
                        <button type="button" className="chip chip-lit" onClick={() => addWord(endWord)}>
                          {t("loom.endWord")}: {endWord}
                        </button>
                      )}
                      {!endWord && rhymes && rhymes.rhymes.length > 0 && (
                        <>
                          <span className="eyebrow !text-[9.5px]">
                            {t("loom.rhymesFor")} <span className="!normal-case text-[var(--ink-2)]">{rhymes.word}</span>
                          </span>
                          {rhymes.rhymes.slice(0, 16).map((w) => (
                            <button key={w} type="button" onClick={() => addWord(w)} className="verse text-[14.5px] italic text-[var(--ion)] hover:text-[var(--accent)]">
                              {w}
                            </button>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
            {full && <p className="verse mt-4 text-center text-[17px] italic text-[var(--ok)]">{t("loom.done")}</p>}

            <div className="mt-4 flex gap-2">
              <input ref={ownRef} className="field verse flex-1 text-[16px]" value={own} placeholder={t("loom.write")} aria-label={t("loom.write")} onChange={(e) => setOwn(e.target.value)} onKeyDown={(e) => e.key === "Enter" && writeOwn()} />
              <Key onClick={writeOwn} disabled={!own.trim()} aria-label={t("loom.write")}>
                ✎
              </Key>
            </div>
            {draftRead && <DraftMeter read={draftRead} want={target} lang={loom.lang} />}
          </div>
        </Panel>

        {/* Fork */}
        <Panel
          index="B"
          title={t("loom.candidates")}
          right={
            <Track
              value={selected !== null ? "next" : mode}
              onChange={(v) => setMode(v)}
              options={[
                { value: "next", label: selected !== null ? t("loom.vary") : t("loom.next") },
                { value: "draft", label: t("loom.draft") },
              ]}
            />
          }
        >
          <div className="flex flex-col gap-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Key tone="accent" size="lg" onClick={() => run(selected !== null ? "vary" : mode)} disabled={busy || (full && mode === "next")} kbd="⏎">
                {busy ? <Spinner /> : selected !== null ? t("loom.vary") : mode === "draft" ? t("loom.draft") : t("loom.next")}
              </Key>
              {cands.length > 0 && !busy && (
                <Key onClick={rejectAll} tone="ghost">
                  {t("loom.reject")}
                </Key>
              )}
              <span className="mono ml-auto text-[10px] text-[var(--ink-3)]">{status?.gateway ? status.models.poet : t("status.offline")}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="eyebrow">{t("loom.steer")}</span>
              <div className="flex flex-wrap gap-1.5">
                {STEER_KEYS.map((k) => {
                  const on = loom.steer.includes(k);
                  return (
                    <Key key={k} size="sm" led={on} onClick={() => patch.loom({ steer: on ? loom.steer.filter((x) => x !== k) : [...loom.steer, k] })}>
                      {STEER_LABEL[k][ui]}
                    </Key>
                  );
                })}
              </div>
            </div>
            {err && <p className="text-[13px] text-[var(--bad)]">{err}</p>}
            <div className="flex flex-col gap-2.5">
              {cands.map((c, i) => (
                <CandidateCard key={c.id} c={c} n={i + 1} onKeep={() => keep(c)} draft={mode === "draft" && selected === null} ui={ui} />
              ))}
              {busy && !cands.length && (
                <div className="scanline screen h-24">
                  <span className="sr-only">{t("common.working")}</span>
                </div>
              )}
            </div>
          </div>
        </Panel>
      </div>

      {/* Trail */}
      <Panel index="C" title={t("loom.trail")} right={<span className="mono text-[10px] text-[var(--ink-3)]">{`✦${stats.chosen} ✎${stats.written} ⟲${stats.varied} · ${stats.seen} seen · ${loom.trail.length} decisions`}</span>}>
        <div className="flex max-h-48 flex-col gap-1 overflow-auto p-4">
          {[...loom.trail].reverse().slice(0, 60).map((e, i) => (
            <div key={i} className="grid grid-cols-[4.5rem_4rem_1fr] items-baseline gap-2 text-[12.5px]">
              <span className="mono text-[10px] text-[var(--ink-4)]">{new Date(e.t).toLocaleTimeString(ui, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
              <span className={`mono text-[10px] uppercase ${e.kind === "keep" ? "text-[var(--ok)]" : e.kind === "reject" ? "text-[var(--bad)]" : "text-[var(--ink-3)]"}`}>{e.kind}</span>
              <span className={`verse truncate ${e.kind === "reject" ? "text-[var(--ink-3)] line-through decoration-[var(--line-3)]" : ""}`}>{e.text ?? e.detail ?? ""}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/** The line being typed, weighed against its slot as it grows: count, stresses, rhyme. */
function DraftMeter({ read, want, lang }: { read: { line: Analysis["lines"][number]; lf?: LineFit; acc: (0 | 1 | 2)[] }; want?: SkeletonLine; lang: Lang }) {
  const t = useT();
  const { line, lf, acc } = read;
  const countOk = !want || line.count === want.syllables;
  const strip = (cells: (0 | 1 | 2)[], tone: string) => (
    <span className="flex items-end gap-[2px]">
      {cells.map((v, k) => (
        <span key={k} className="block w-[8px] rounded-[1.5px]" style={{ height: v === 2 ? 13 : v === 1 ? 9 : 5, background: v ? tone : "var(--ink-4)", opacity: v === 1 ? 0.7 : 1 }} />
      ))}
    </span>
  );
  return (
    <div className="rise screen mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2" role="status">
      <span className="mono tabular text-[13px]" style={{ color: countOk ? "var(--ok)" : "var(--warn)" }}>
        {line.count}
        {want ? `/${want.syllables}` : ""}σ
      </span>
      {lang !== "fr" && (
        <span className="flex flex-col gap-1">
          {want?.pattern && (
            <span className="flex items-center gap-2">
              <span className="eyebrow w-[3.2rem] !text-[8.5px]">{t("loom.want")}</span>
              {strip([...want.pattern].map((ch) => (ch === "/" ? 2 : 0)), "var(--ink-2)")}
            </span>
          )}
          <span className="flex items-center gap-2">
            <span className="eyebrow w-[3.2rem] !text-[8.5px]">{t("loom.have")}</span>
            {strip(acc, "var(--accent)")}
          </span>
        </span>
      )}
      {lf?.stress != null && (
        <span className="mono text-[10.5px]" style={{ color: lf.stress >= 0.8 ? "var(--ok)" : lf.stress >= 0.6 ? "var(--warn)" : "var(--bad)" }}>
          {t("loom.stress")} {Math.round(lf.stress * 100)}%
        </span>
      )}
      {lf && lf.rhyme !== "free" && (
        <span className="mono text-[10.5px]" style={{ color: lf.rhyme === "ok" ? "var(--ok)" : "var(--bad)" }}>
          {lf.rhyme === "ok" ? `✓ ${t("loom.rhymeOk")}` : `✗ ${t("loom.rhymeMiss")}`}
        </span>
      )}
      {line.caesura && lang === "fr" && <span className="mono text-[10.5px] text-[var(--ion)]">‖ {line.caesura}</span>}
      {lf && lf.notes.length > 0 && <span className="mono text-[10px] text-[var(--ink-3)]">{lf.notes.join(" · ")}</span>}
    </div>
  );
}

function CandidateCard({ c, n, onKeep, draft, ui }: { c: Candidate; n: number; onKeep: () => void; draft: boolean; ui: Lang }) {
  const score = c.fit?.score;
  const tone = fitTone(score);
  const tech = c.technique ? NODES.find((x) => x.id === c.technique) : null;
  return (
    <div className="rise group relative rounded-xl border border-[var(--line)] bg-[var(--bg-2)] p-3 transition-colors hover:border-[var(--line-3)]" style={{ animationDelay: `${(n - 1) * 40}ms` }}>
      <div className="flex items-start gap-3">
        <button type="button" onClick={onKeep} className="key key-square !h-[38px] !w-[38px] shrink-0 !text-[13px]" title="Keep" aria-label={`Keep ${n}`}>
          {n}
        </button>
        <div className="min-w-0 flex-1">
          <p className={`verse ${draft ? "whitespace-pre-line text-[15.5px] leading-[1.45]" : "text-[19px] leading-snug"}`}>{c.text}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {c.move && <span className="text-[12px] italic text-[var(--ink-3)]">{c.move}</span>}
            {tech && <span className="chip">{tech.label[ui]}</span>}
            {c.repaired && (
              <span className="chip chip-lit" title={{ en: "The engine sent this one back once with its notes.", fr: "Le moteur l'a renvoyé une fois avec ses notes.", cs: "Engine ho jednou vrátil se svými poznámkami." }[ui]}>
                ⟲ {{ en: "repaired", fr: "repris", cs: "opraveno" }[ui]}
              </span>
            )}
          </div>
        </div>
        <Screen className="flex shrink-0 flex-col items-end gap-0.5 px-2 py-1.5">
          <span className="mono tabular text-[14px]" style={{ color: tone }}>
            {score == null ? "—" : `${Math.round(score * 100)}`}
          </span>
          {c.fit?.line && (
            <span className="mono text-[9.5px] text-[var(--ink-3)]">
              {c.fit.line.count}σ {c.fit.line.letter}
            </span>
          )}
          {c.fit?.scheme && <span className="mono max-w-[9rem] truncate text-[9.5px] text-[var(--ink-3)]">{c.fit.scheme}</span>}
          {c.judge && (
            <span className="mono text-[9.5px] text-[var(--ion)]" title="Second reader (decision model): image · freshness">
              ◐{Math.round(c.judge.image * 100)} {c.judge.fresh != null ? `✧${Math.round(c.judge.fresh * 100)}` : ""}
            </span>
          )}
        </Screen>
      </div>
      {c.fit?.notes && c.fit.notes.length > 0 && <p className="mono mt-2 pl-[50px] text-[10px] text-[var(--warn)]">{c.fit.notes.join(" · ")}</p>}
      {c.sources && <p className="mono mt-1 pl-[50px] text-[10px] text-[var(--ink-4)]">{[...new Set(c.sources)].slice(0, 4).join(" · ")}</p>}
    </div>
  );
}
