"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Lang } from "@/lib/atlas/types";
import { useT, useUiLang } from "@/lib/client/hooks";
import { FOOT_LABEL, formLabel } from "@/lib/client/moves";
import { sfx } from "@/lib/client/player";
import { copyText } from "@/lib/client/share";
import { getState, patch, useVerso } from "@/lib/client/store";
import { toast } from "@/lib/client/toast";
import { DOJO_KINDS, KIND_LANGS, type Challenge, type DojoKind, type DojoSet, type RhymeClass } from "@/lib/dojo/types";
import { fmt, type DictKey } from "@/lib/i18n";
import { explain } from "@/lib/prosody/inspect";
import { FEET_NAMES } from "@/lib/prosody/meter";
import type { Foot } from "@/lib/prosody/types";
import { Key, Panel, Screen, Spinner } from "@/components/ui/controls";
import { PoemView } from "@/components/poem/PoemView";
import { Player } from "@/components/poem/Player";

type Value = number[] | number | string | null;
interface Verdict {
  right: boolean;
  /** scan: how many graded syllables differ, and whether any of them is a real error. */
  off?: number;
  hard?: boolean;
}

const LANGS: Lang[] = ["en", "fr", "cs"];
const FOOT_GLYPH: Record<Foot, string> = { iamb: "x /", trochee: "/ x", anapest: "x x /", dactyl: "/ x x", amphibrach: "x / x" };
const KIND_GLYPH: Record<DojoKind, string> = { scan: "x/", count: "12", metre: "♩", scheme: "AB", rhyme: "≈", fill: "＿", form: "▤" };

const noSubscription = () => () => {};
const dayKey = (d: Date = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const daySeed = (langs: Lang[]) => Number(dayKey().replace(/-/g, "")) * 8 + LANGS.reduce((m, l, i) => m | (langs.includes(l) ? 1 << i : 0), 0);

function initial(c: Challenge): Value {
  if (c.kind === "scan") return c.syllables.map(() => 0);
  if (c.kind === "count") return 8;
  return null;
}

function grade(c: Challenge, v: Value): Verdict {
  switch (c.kind) {
    case "scan": {
      const picks = v as number[];
      const wrong = c.syllables.map((s, i) => (s.need !== null && picks[i] !== s.need ? i : -1)).filter((i) => i >= 0);
      const hard = wrong.some((i) => c.syllables[i].hard);
      const graded = c.syllables.filter((s) => s.need !== null).length;
      return { right: !hard && wrong.length <= Math.floor(graded * 0.2), off: wrong.length, hard };
    }
    case "count":
      return { right: v === c.answer };
    default:
      return { right: v === c.answer };
  }
}

const ready = (c: Challenge, v: Value) => (c.kind === "scan" ? (v as number[]).some((x) => x === 1) : v !== null);

export default function DojoClient() {
  const t = useT();
  const ui = useUiLang();
  const stats = useVerso((s) => s.dojo);
  const [langs, setLangs] = useState<Lang[]>(LANGS);
  const [kind, setKind] = useState<DojoKind | "mix">("mix");
  const [set, setSet] = useState<DojoSet | null>(null);
  const [mode, setMode] = useState<"daily" | "replay" | "practice">("practice");
  const [busy, setBusy] = useState(false);
  const [i, setI] = useState(0);
  const [value, setValue] = useState<Value>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [done, setDone] = useState(false);
  // The day is the reader's own (their clock, their midnight), so it is only known in the browser.
  const today = useSyncExternalStore(noSubscription, dayKey, () => null);

  const c = set?.challenges[i];
  const todays = today ? stats.days[today] : undefined;

  const begin = useCallback(
    async (m: "daily" | "replay" | "practice") => {
      setBusy(true);
      try {
        const body = m === "practice" ? { seed: Math.floor(Math.random() * 2 ** 30), n: 6, langs, kinds: kind === "mix" ? DOJO_KINDS : [kind] } : { seed: daySeed(langs), n: 5, langs };
        const r = await fetch("/api/dojo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
        const j = (await r.json()) as DojoSet;
        if (!j.challenges?.length) {
          toast(t("dojo.empty"), "warn");
          return;
        }
        setSet(j);
        setMode(m);
        setI(0);
        setValue(initial(j.challenges[0]));
        setVerdict(null);
        setMarks([]);
        setDone(false);
      } catch {
        toast(t("common.error"), "warn");
      } finally {
        setBusy(false);
      }
    },
    [langs, kind, t],
  );

  const check = useCallback(() => {
    if (!c || verdict || !ready(c, value)) return;
    const v = grade(c, value);
    setVerdict(v);
    setMarks((m) => [...m, v.right]);
    sfx(v.right ? "ok" : "bad");
    const s = getState().dojo;
    const k = s.byKind[c.kind] ?? { right: 0, seen: 0 };
    patch.dojo({ byKind: { ...s.byKind, [c.kind]: { right: k.right + (v.right ? 1 : 0), seen: k.seen + 1 } }, xp: s.xp + (v.right && mode !== "replay" ? (mode === "daily" ? 10 : 5) : 0) });
  }, [c, verdict, value, mode]);

  const next = useCallback(() => {
    if (!set || !verdict) return;
    if (i + 1 < set.challenges.length) {
      setI(i + 1);
      setValue(initial(set.challenges[i + 1]));
      setVerdict(null);
      return;
    }
    setDone(true);
    const score = marks.filter(Boolean).length;
    if (score >= Math.ceil(marks.length * 0.8)) sfx("win");
    if (mode === "daily") {
      const s = getState().dojo;
      const key = dayKey();
      if (!s.days[key]) {
        const y = new Date();
        y.setDate(y.getDate() - 1);
        const streak = s.lastDay === dayKey(y) ? s.streak + 1 : 1;
        patch.dojo({ days: { ...s.days, [key]: { score, total: marks.length, marks: marks.map((m) => (m ? "1" : "0")).join("") } }, lastDay: key, streak, best: Math.max(s.best, streak), xp: s.xp + (score === marks.length ? 15 : 0) });
      }
    }
  }, [set, verdict, i, marks, mode]);

  // Enter checks, then moves on; digits choose among options.
  useEffect(() => {
    if (!c || done) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        if (verdict) next();
        else check();
        return;
      }
      if (!/^[0-9]$/.test(e.key)) return;
      // Digits belong to the drill while one is open — never let them jump stations mid-set.
      e.preventDefault();
      e.stopPropagation();
      if (verdict || e.key === "0") return;
      const n = Number(e.key) - 1;
      const opts = c.kind === "metre" ? c.options : c.kind === "scheme" ? c.options : c.kind === "form" ? c.options : c.kind === "fill" ? c.options.map((o) => o.word) : c.kind === "rhyme" ? ["true", "near", "none"] : null;
      if (opts && opts[n] !== undefined) {
        setValue(opts[n]);
        sfx("tap");
      } else if (c.kind === "scan" && n < c.syllables.length) {
        setValue((v) => (v as number[]).map((x, k) => (k === n ? 1 - x : x)));
        sfx("tap");
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [c, done, verdict, check, next]);

  const share = async () => {
    const d = today ? getState().dojo.days[today] : undefined;
    const m = mode === "daily" && d ? d.marks : marks.map((x) => (x ? "1" : "0")).join("");
    const text = `VERSO Dojo ${today ?? ""} · ${[...m].filter((x) => x === "1").length}/${m.length}\n${[...m].map((x) => (x === "1" ? "🟧" : "⬛")).join("")}${getState().dojo.streak > 1 ? `\n${getState().dojo.streak} ${t("dojo.streak")}` : ""}`;
    if (await copyText(text)) toast(t("common.copied"));
  };

  // ── The mat ───────────────────────────────────────────────────────────────
  if (!set || !c) {
    return (
      <div className="mx-auto flex max-w-[1100px] flex-col gap-5 px-3 py-4 md:px-6 md:py-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="eyebrow">
              <span className="text-[var(--accent)]">05</span> / {t("nav.dojo")}
            </span>
            <h1 className="verse text-[30px] leading-none md:text-[38px]">{t("dojo.title")}</h1>
            <p className="max-w-2xl text-[13.5px] text-[var(--ink-3)]">{t("dojo.sub")}</p>
          </div>
          <Screen className="flex items-center gap-5 px-4 py-2.5">
            <Stat value={stats.streak} label={t("dojo.streak")} tone="var(--accent)" />
            <Stat value={stats.best} label={t("dojo.best")} />
            <Stat value={stats.xp} label={t("dojo.xp")} tone="var(--ion)" />
          </Screen>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow">{t("dojo.langs")}</span>
          <div className="track">
            {LANGS.map((l) => (
              <button key={l} type="button" aria-pressed={langs.includes(l)} onClick={() => setLangs((cur) => (cur.includes(l) ? (cur.length > 1 ? cur.filter((x) => x !== l) : cur) : LANGS.filter((x) => x === l || cur.includes(x))))}>
                {l}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <Panel index="A" title={t("dojo.daily")} right={<span className="mono text-[10px] text-[var(--ink-3)]">{today ?? ""}</span>}>
            <div className="flex h-full flex-col gap-4 p-5">
              <p className="verse text-[21px] leading-snug">{t("dojo.daily.sub")}</p>
              {todays ? (
                <>
                  <div className="flex items-center gap-2">
                    {[...todays.marks].map((m, k) => (
                      <span key={k} className="h-7 w-7 rounded-md border" style={m === "1" ? { background: "var(--accent)", borderColor: "#9c3409" } : { background: "var(--bg-sunk)", borderColor: "var(--line-2)" }} />
                    ))}
                    <span className="mono ml-2 text-[15px]">{fmt(t("dojo.score"), { score: todays.score, total: todays.total })}</span>
                  </div>
                  <p className="text-[13px] text-[var(--ink-3)]">{t("dojo.doneToday")}</p>
                  <div className="mt-auto flex flex-wrap gap-2">
                    <Key onClick={share}>{t("dojo.share")}</Key>
                    <Key tone="ghost" onClick={() => begin("replay")} disabled={busy}>
                      {t("dojo.again")}
                    </Key>
                  </div>
                </>
              ) : (
                <div className="mt-auto">
                  <Key tone="accent" size="lg" onClick={() => begin("daily")} disabled={busy || !today}>
                    {busy ? <Spinner /> : t("dojo.start")}
                  </Key>
                </div>
              )}
            </div>
          </Panel>

          <Panel index="B" title={t("dojo.practice")}>
            <div className="flex flex-col gap-4 p-5">
              <p className="text-[13.5px] text-[var(--ink-3)]">{t("dojo.practice.sub")}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <KindKey glyph="∗" label={t("dojo.mix")} on={kind === "mix"} onClick={() => setKind("mix")} />
                {DOJO_KINDS.map((k) => {
                  const usable = KIND_LANGS[k].some((l) => langs.includes(l));
                  const st = stats.byKind[k];
                  return <KindKey key={k} glyph={KIND_GLYPH[k]} label={t(`dojo.kind.${k}`)} on={kind === k} disabled={!usable} onClick={() => setKind(k)} sub={st?.seen ? `${Math.round((st.right / st.seen) * 100)}%` : undefined} />;
                })}
              </div>
              <div>
                <Key tone="accent" onClick={() => begin("practice")} disabled={busy}>
                  {busy ? <Spinner /> : t("dojo.start")}
                </Key>
              </div>
            </div>
          </Panel>
        </div>

        <Panel index="C" title={t("dojo.accuracy")}>
          <div className="grid gap-x-6 gap-y-2.5 p-5 sm:grid-cols-2">
            {DOJO_KINDS.map((k) => {
              const st = stats.byKind[k];
              const pct = st?.seen ? st.right / st.seen : 0;
              return (
                <div key={k} className="grid grid-cols-[9.5rem_1fr_3.2rem] items-center gap-3">
                  <span className="truncate text-[13px]">{t(`dojo.kind.${k}`)}</span>
                  <span className="h-[6px] overflow-hidden rounded-full bg-[var(--bg-sunk)]">
                    <span className="block h-full rounded-full" style={{ width: `${pct * 100}%`, background: pct >= 0.8 ? "var(--ok)" : pct >= 0.5 ? "var(--warn)" : "var(--accent)" }} />
                  </span>
                  <span className="mono text-right text-[10.5px] text-[var(--ink-3)]">{st?.seen ? `${st.right}/${st.seen}` : "—"}</span>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>
    );
  }

  // ── The result ────────────────────────────────────────────────────────────
  if (done) {
    const score = marks.filter(Boolean).length;
    const verdictKey: DictKey = score === marks.length ? "dojo.verdict.5" : score >= marks.length * 0.6 ? "dojo.verdict.3" : "dojo.verdict.0";
    return (
      <div className="mx-auto flex min-h-[70dvh] max-w-[720px] flex-col items-center justify-center gap-6 px-4 py-10 text-center">
        <span className="eyebrow">{mode === "practice" ? t("dojo.practice") : t("dojo.daily")}</span>
        <h1 className="verse text-[64px] leading-none">{fmt(t("dojo.score"), { score, total: marks.length })}</h1>
        <div className="flex items-center gap-2">
          {marks.map((m, k) => (
            <span key={k} className="rise h-9 w-9 rounded-lg border" style={{ animationDelay: `${k * 70}ms`, ...(m ? { background: "var(--accent)", borderColor: "#9c3409" } : { background: "var(--bg-sunk)", borderColor: "var(--line-2)" }) }} />
          ))}
        </div>
        <p className="verse text-[20px] italic text-[var(--ink-2)]">{t(verdictKey)}</p>
        {mode === "daily" && (
          <Screen className="flex items-center gap-6 px-5 py-3">
            <Stat value={stats.streak} label={t("dojo.streak")} tone="var(--accent)" />
            <Stat value={stats.xp} label={t("dojo.xp")} tone="var(--ion)" />
          </Screen>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <Key tone="accent" onClick={() => setSet(null)}>
            {t("dojo.home")}
          </Key>
          <Key onClick={share}>{t("dojo.share")}</Key>
          {mode === "practice" && <Key onClick={() => begin("practice")}>{t("dojo.start")} ↻</Key>}
        </div>
      </div>
    );
  }

  // ── A drill ───────────────────────────────────────────────────────────────
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-4 px-3 py-4 md:px-6 md:py-8">
      <div className="flex items-center justify-between gap-3">
        <button type="button" className="eyebrow hover:!text-[var(--ink)]" onClick={() => setSet(null)}>
          ← {t("nav.dojo")}
        </button>
        <div className="flex items-center gap-1.5" aria-label={`${i + 1} / ${set.challenges.length}`}>
          {set.challenges.map((_, k) => (
            <span key={k} className="h-[7px] w-7 rounded-full" style={{ background: k < marks.length ? (marks[k] ? "var(--accent)" : "var(--ink-4)") : k === i ? "var(--ion)" : "var(--bg-sunk)", boxShadow: "inset 0 1px 1px rgba(0,0,0,.4)" }} />
          ))}
        </div>
        <span className="mono text-[10.5px] text-[var(--ink-3)]">
          {c.lang.toUpperCase()} · {i + 1}/{set.challenges.length}
        </span>
      </div>

      <section className="plate flex flex-col gap-5 p-5 md:p-7" key={c.id}>
        <header className="flex flex-col gap-1.5">
          <span className="eyebrow !text-[var(--accent)]">{t(`dojo.kind.${c.kind}`)}</span>
          <h2 className="text-[17px] leading-snug text-[var(--ink)]">{c.kind === "fill" ? fmt(t("dojo.ask.fill"), { partner: c.partner }) : t(`dojo.ask.${c.kind}`)}</h2>
        </header>
        <Drill c={c} value={value} setValue={setValue} verdict={verdict} ui={ui} />
        <footer className="flex flex-wrap items-center gap-3">
          {verdict ? (
            <Key tone="accent" size="lg" onClick={next} kbd="⏎" autoFocus>
              {i + 1 < set.challenges.length ? t("dojo.next") : t("dojo.finish")}
            </Key>
          ) : (
            <Key tone="accent" size="lg" onClick={check} disabled={!ready(c, value)} kbd="⏎">
              {t("dojo.check")}
            </Key>
          )}
          {verdict && (
            <span className="rise flex items-center gap-2 text-[15px]" style={{ color: verdict.right ? "var(--ok)" : "var(--bad)" }} role="status">
              <span className="led" data-on="true" data-tone={verdict.right ? "ok" : "accent"} />
              {t(verdict.right ? "dojo.right" : "dojo.wrong")}
            </span>
          )}
        </footer>
        {verdict && <Reveal c={c} verdict={verdict} ui={ui} />}
      </section>
    </div>
  );
}

function Stat({ value, label, tone }: { value: number; label: string; tone?: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="mono tabular text-[20px] leading-none" style={{ color: tone ?? "var(--ink)" }}>
        {value}
      </span>
      <span className="eyebrow mt-1 !text-[9px]">{label}</span>
    </div>
  );
}

function KindKey({ glyph, label, on, onClick, disabled, sub }: { glyph: string; label: string; on: boolean; onClick: () => void; disabled?: boolean; sub?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors disabled:opacity-35 ${on ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--line)] bg-[var(--bg-2)] hover:border-[var(--line-3)]"}`}>
      <span className="mono text-[13px]" style={{ color: on ? "var(--accent)" : "var(--ink-3)" }}>
        {glyph}
      </span>
      <span className="text-[13px] leading-tight">{label}</span>
      <span className="mono text-[9.5px] text-[var(--ink-4)]">{sub ?? " "}</span>
    </button>
  );
}

function Option({ on, right, wrong, onClick, children, n, disabled }: { on: boolean; right?: boolean; wrong?: boolean; onClick: () => void; children: React.ReactNode; n?: number; disabled?: boolean }) {
  const border = right ? "var(--ok)" : wrong ? "var(--bad)" : on ? "var(--accent)" : "var(--line-2)";
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} className="flex min-h-[54px] items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors disabled:cursor-default" style={{ borderColor: border, background: right ? "color-mix(in oklab, var(--ok) 12%, transparent)" : wrong ? "color-mix(in oklab, var(--bad) 10%, transparent)" : on ? "var(--accent-soft)" : "var(--bg-2)" }}>
      {n !== undefined && <span className="mono text-[10px] text-[var(--ink-4)]">{n}</span>}
      <span className="min-w-0 flex-1">{children}</span>
    </button>
  );
}

function Drill({ c, value, setValue, verdict, ui }: { c: Challenge; value: Value; setValue: (v: Value | ((p: Value) => Value)) => void; verdict: Verdict | null; ui: Lang }) {
  const t = useT();
  const locked = !!verdict;
  const scope = useRef<HTMLDivElement>(null);
  const choose = (v: string) => {
    if (locked) return;
    setValue(v);
    sfx("tap");
  };
  const marksFor = (opt: string, answer: string) => ({ on: value === opt, right: locked && opt === answer, wrong: locked && value === opt && opt !== answer });

  switch (c.kind) {
    case "scan": {
      const picks = value as number[];
      return (
        <div className="flex flex-col gap-3">
          <p className="verse text-[19px] italic text-[var(--ink-2)]">{c.a.lines[0].text.trim()}</p>
          <div className="flex flex-wrap items-end gap-y-3">
            {c.syllables.map((s, k) => {
              const strong = picks[k] === 1;
              const gap = k > 0 && c.syllables[k - 1].word !== s.word;
              const state = !locked ? "" : s.need === null ? "free" : picks[k] === s.need ? "ok" : "bad";
              return (
                <button
                  key={k}
                  type="button"
                  disabled={locked}
                  aria-pressed={strong}
                  onClick={() => {
                    setValue((v) => (v as number[]).map((x, j) => (j === k ? 1 - x : x)));
                    sfx("tap");
                  }}
                  className={`tap ${strong ? "tap-on" : ""} ${state ? `tap-${state}` : ""}`}
                  style={{ marginLeft: gap ? 14 : 3 }}
                >
                  <span className="verse text-[22px] leading-none">{s.text || "·"}</span>
                  <span className="mono text-[11px]">{strong ? "/" : "x"}</span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }
    case "count": {
      const n = value as number;
      return (
        <div className="flex flex-col gap-4">
          <p className="verse text-[24px] leading-snug md:text-[28px]">{c.a.lines[0].text.trim()}</p>
          <div className="flex flex-wrap items-center gap-3">
            <div className="track items-center">
              <button type="button" disabled={locked} onClick={() => setValue(Math.max(1, n - 1))} className="!h-[44px] !px-4 !text-[16px]" aria-label="−">
                −
              </button>
              <span className="mono tabular w-[3.2rem] text-center text-[26px]" style={{ color: locked ? (n === c.answer ? "var(--ok)" : "var(--bad)") : "var(--ink)" }}>
                {n}
              </span>
              <button type="button" disabled={locked} onClick={() => setValue(Math.min(20, n + 1))} className="!h-[44px] !px-4 !text-[16px]" aria-label="+">
                +
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((k) => (
                <button key={k} type="button" disabled={locked} onClick={() => setValue(k)} className={`mono h-[30px] w-[30px] rounded-md border text-[11px] ${n === k ? "border-[var(--accent)] text-[var(--accent)]" : "border-[var(--line)] text-[var(--ink-3)] hover:text-[var(--ink)]"}`}>
                  {k}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }
    case "metre":
      return (
        <div className="flex flex-col gap-4">
          <div ref={scope} className="screen p-4">
            {locked ? <PoemView a={c.a} mode="scansion" compact /> : c.a.lines.filter((l) => l.words.length).map((l) => (
              <p key={l.index} data-line={l.index} className="verse rounded px-1 text-[21px] leading-[1.6]">
                {l.text.trim()}
              </p>
            ))}
          </div>
          <Player a={c.a} scope={scope} id={`dojo:${c.id}`} mini />
          <div className="grid grid-cols-2 gap-2">
            {c.options.map((f, k) => (
              <Option key={f} n={k + 1} disabled={locked} onClick={() => choose(f)} {...marksFor(f, c.answer)}>
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-[15px]">{FOOT_LABEL[f][ui]}</span>
                  <span className="mono text-[12px] text-[var(--ink-3)]">{FOOT_GLYPH[f]}</span>
                </span>
              </Option>
            ))}
          </div>
        </div>
      );
    case "scheme":
      return (
        <div className="flex flex-col gap-4">
          <div className="screen p-4">
            {locked ? <PoemView a={c.a} mode="text" compact /> : c.a.lines.filter((l) => l.words.length).map((l) => (
              <p key={l.index} className="verse text-[18px] leading-[1.6]">
                {l.text.trim()}
              </p>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {c.options.map((s, k) => (
              <Option key={s} n={k + 1} disabled={locked} onClick={() => choose(s)} {...marksFor(s, c.answer)}>
                <span className="mono text-[16px] tracking-[0.18em]">{s}</span>
              </Option>
            ))}
          </div>
        </div>
      );
    case "rhyme":
      return (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-center gap-x-6 gap-y-1 py-4">
            <span className="verse text-[40px] leading-none md:text-[52px]">{c.a}</span>
            <span className="mono text-[18px] text-[var(--ink-4)]">↔</span>
            <span className="verse text-[40px] leading-none md:text-[52px]">{c.b}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(["true", "near", "none"] as RhymeClass[]).map((r, k) => (
              <Option key={r} n={k + 1} disabled={locked} onClick={() => choose(r)} {...marksFor(r, c.answer)}>
                <span className="text-[14px]">{t(`dojo.rhyme.${r}`)}</span>
              </Option>
            ))}
          </div>
        </div>
      );
    case "fill":
      return (
        <div className="flex flex-col gap-4">
          <div className="screen p-4">
            {c.before.map((l, k) => (
              <p key={k} className="verse text-[18px] leading-[1.6] text-[var(--ink-2)]">
                {l}
              </p>
            ))}
            <p className="verse text-[18px] leading-[1.6]">{locked ? c.gapped.replace("＿＿＿", c.answer) : c.gapped}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {c.options.map((o, k) => (
              <Option key={o.word} n={k + 1} disabled={locked} onClick={() => choose(o.word)} {...marksFor(o.word, c.answer)}>
                <span className="flex flex-col">
                  <span className="verse text-[19px]">{o.word}</span>
                  {locked && <span className="mono text-[10px] text-[var(--ink-3)]">{o.word === c.answer ? fmt(t("dojo.fill.yes"), { n: o.count }) : o.rhymes ? fmt(t("dojo.fill.long"), { n: o.count }) : t("dojo.fill.no")}</span>}
                </span>
              </Option>
            ))}
          </div>
        </div>
      );
    case "form":
      return (
        <div className="flex flex-col gap-4">
          <div className="screen max-h-[42vh] overflow-auto p-4">
            {locked ? <PoemView a={c.a} mode="text" compact /> : c.a.lines.map((l) => (l.words.length ? <p key={l.index} className="verse text-[16px] leading-[1.55]">{l.text.trim()}</p> : <div key={l.index} className="h-3" />))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {c.options.map((f, k) => (
              <Option key={f} n={k + 1} disabled={locked} onClick={() => choose(f)} {...marksFor(f, c.answer)}>
                <span className="text-[14.5px]">{formLabel(f, ui)}</span>
              </Option>
            ))}
          </div>
        </div>
      );
  }
}

/** After the answer: what the engine heard, and where the line comes from. */
function Reveal({ c, verdict, ui }: { c: Challenge; verdict: Verdict; ui: Lang }) {
  const t = useT();
  const scope = useRef<HTMLDivElement>(null);
  const notes = c.kind === "scan" || c.kind === "count" ? c.notes : [];
  const head = useMemo(() => {
    if (c.kind === "scan") {
      const name = `${FOOT_LABEL[c.foot][ui]} · ${FEET_NAMES[c.feet] ?? c.feet}`;
      if (!verdict.off) return name;
      return `${fmt(t(verdict.right ? "dojo.scan.near" : "dojo.scan.miss"), { n: verdict.off })} ${name}.`;
    }
    if (c.kind === "count") return fmt(t("dojo.count.was"), { n: c.answer });
    if (c.kind === "metre") return `${FOOT_LABEL[c.answer][ui]} · ${FEET_NAMES[c.feet] ?? c.feet} (${FOOT_GLYPH[c.answer]})`;
    if (c.kind === "scheme") return c.answer;
    if (c.kind === "rhyme") return c.why[ui];
    if (c.kind === "form") return `${formLabel(c.answer, ui)} — ${c.a.form.notes.slice(0, 2).join(" · ")}`;
    return null;
  }, [c, verdict, ui, t]);
  return (
    <div className="rise flex flex-col gap-3 border-t border-[var(--line)] pt-4">
      {head && <p className="text-[14.5px] leading-relaxed text-[var(--ink)]">{head}</p>}
      {(c.kind === "scan" || c.kind === "count") && (
        <div className="flex flex-col gap-2.5">
          <div ref={scope} className="screen overflow-x-auto p-3">
            <PoemView a={c.a} mode="scansion" compact />
          </div>
          {c.kind === "scan" && <Player a={c.a} scope={scope} id={`dojo:${c.id}`} mini />}
        </div>
      )}
      {notes.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {notes.slice(0, 4).map((n, k) => (
            <li key={k} className="border-l-2 border-[var(--line-3)] pl-2.5 text-[13px] leading-relaxed text-[var(--ink-2)]">
              {explain(n, ui)}
            </li>
          ))}
        </ul>
      )}
      {c.source && (
        <p className="mono text-[10.5px] text-[var(--ink-3)]">
          {c.source.author}, <span className="italic">{c.source.title}</span>
          {c.source.line ? ` · l. ${c.source.line}` : ""} ·{" "}
          <Link href={`/lab?p=${c.source.poem}`} className="text-[var(--accent)] hover:underline">
            {t("dojo.openLab")} →
          </Link>
        </p>
      )}
    </div>
  );
}
