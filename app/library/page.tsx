"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Lang } from "@/lib/atlas/types";
import { POEMS } from "@/lib/corpus/poems";
import { useT, useUiLang } from "@/lib/client/hooks";
import { download, formLabel, useMoves } from "@/lib/client/moves";
import { copyText, shareUrl } from "@/lib/client/share";
import { importPoems, patch, removePoem, useVerso, type SavedPoem } from "@/lib/client/store";
import { toast } from "@/lib/client/toast";
import { fmt, type DictKey } from "@/lib/i18n";
import { Key, Track } from "@/components/ui/controls";
import { Pentagon } from "@/components/poem/instruments";

const fold = (s: string) => s.toLocaleLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export default function LibraryPage() {
  const t = useT();
  const ui = useUiLang();
  const moves = useMoves();
  const notebook = useVerso((s) => s.notebook);
  const [shelf, setShelf] = useState<"public" | "yours">("public");
  const [lang, setLang] = useState<Lang | "all">("all");
  const [q, setQ] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const needle = fold(q.trim());
  const hit = (...fields: (string | undefined)[]) => !needle || fields.some((f) => f && fold(f).includes(needle));
  const publicList = POEMS.filter((p) => (lang === "all" || p.lang === lang) && hit(p.title, p.author, p.text));
  const mine = notebook.filter((p) => (lang === "all" || p.lang === lang) && hit(p.title, p.author, p.text));

  const onImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const j = JSON.parse(await f.text()) as { verso?: string; poems?: SavedPoem[] } | SavedPoem[];
      const list = Array.isArray(j) ? j : j.poems;
      if (!Array.isArray(list)) throw new Error("shape");
      const n = importPoems(list);
      toast(n ? fmt(t("lib.imported"), { n }) : t("lib.importNone"), n ? "ok" : "info");
    } catch {
      toast(t("lib.importBad"), "warn");
    }
    if (file.current) file.current.value = "";
  };
  const exportAll = () => download(`verso-shelf-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ verso: "shelf/1", exported: new Date().toISOString(), poems: notebook }, null, 2));
  const exportOne = (p: SavedPoem) => download(`${p.title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase() || "poem"}.md`, `# ${p.title}\n\n${p.author ? `*${p.author}*\n\n` : ""}${p.text}\n`, "text/markdown");
  const share = async (p: SavedPoem) => {
    const url = await shareUrl({ text: p.text, lang: p.lang, title: p.title, author: p.author });
    if (url.length > 7000) return toast(t("lab.shareLong"), "warn");
    toast((await copyText(url)) ? t("lab.shared") : t("common.error"));
  };
  const toLoom = (p: SavedPoem) => {
    patch.loom({ lines: p.prov ?? [], lang: p.lang, subject: p.title });
    moves.toLoom({ lang: p.lang, subject: p.title, keepLines: true });
  };

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5 px-3 py-4 md:px-6 md:py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="eyebrow">
            <span className="text-[var(--accent)]">07</span> / {t("nav.library")} · {shelf === "public" ? POEMS.length : notebook.length}
          </span>
          <h1 className="verse text-[30px] leading-none md:text-[38px]">{shelf === "public" ? t("lib.title") : t("lib.yours")}</h1>
          <p className="max-w-2xl text-[13.5px] text-[var(--ink-3)]">{shelf === "public" ? t("lib.note") : t("lib.yours.note")}</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <Track
            value={shelf}
            onChange={setShelf}
            options={[
              { value: "public", label: t("lib.public") },
              { value: "yours", label: `${t("lib.yours")}${notebook.length ? ` · ${notebook.length}` : ""}` },
            ]}
          />
          <Track value={lang} onChange={setLang} options={[{ value: "all", label: "∀" }, { value: "en", label: "EN" }, { value: "fr", label: "FR" }, { value: "cs", label: "CS" }]} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input className="field !w-auto min-w-[240px] flex-1 !py-2 text-[13.5px]" placeholder={t("lib.search")} aria-label={t("lib.search")} value={q} onChange={(e) => setQ(e.target.value)} />
        {shelf === "yours" && (
          <>
            <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onImport(e.target.files?.[0])} />
            <Key size="sm" onClick={() => file.current?.click()}>
              {t("lib.import")}
            </Key>
            <Key size="sm" onClick={exportAll} disabled={!notebook.length}>
              {t("lib.exportAll")}
            </Key>
          </>
        )}
      </div>

      {shelf === "public" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {publicList.map((p, i) => (
            <Link key={p.id} href={`/lab?p=${p.id}`} className="plate rise group flex flex-col gap-3 p-4 transition-transform hover:-translate-y-0.5" style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}>
              <div className="flex items-center justify-between">
                <span className="eyebrow">
                  {p.lang.toUpperCase()} · {p.year}
                  {p.excerpt ? ` · ${t("lib.excerpt")}` : ""}
                </span>
                <span className="mono text-[10px] text-[var(--ink-4)] group-hover:text-[var(--accent)]">{t("lib.open")} →</span>
              </div>
              <div>
                <h2 className="verse text-[22px] leading-tight">{p.title}</h2>
                <span className="text-[12.5px] text-[var(--ink-3)]">{p.author}</span>
              </div>
              <pre className="verse line-clamp-4 whitespace-pre-wrap text-[14.5px] leading-snug text-[var(--ink-2)]">{p.text.split("\n").slice(0, 4).join("\n")}</pre>
              <p className="mt-auto border-t border-[var(--line)] pt-3 text-[12.5px] italic leading-relaxed text-[var(--ink-3)]">{p.note[ui]}</p>
            </Link>
          ))}
          {!publicList.length && <p className="verse col-span-full py-16 text-center text-[18px] italic text-[var(--ink-3)]">{t("lib.none")}</p>}
        </div>
      ) : !notebook.length ? (
        <p className="verse mx-auto max-w-xl py-20 text-center text-[20px] italic leading-relaxed text-[var(--ink-3)]">{t("lib.yours.empty")}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {mine.map((p, i) => (
            <article key={p.id} className="plate rise flex flex-col gap-3 p-4" style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}>
              <div className="flex items-center justify-between gap-2">
                <span className="eyebrow truncate">
                  {p.lang.toUpperCase()} · {new Date(p.updated).toLocaleDateString(ui, { day: "numeric", month: "short", year: "numeric" })} · {t(`lib.from.${p.origin}` as DictKey)}
                </span>
                {p.form && <span className="chip shrink-0">{formLabel(p.form, ui)}</span>}
              </div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="verse truncate text-[22px] leading-tight">{p.title}</h2>
                  {p.author && <span className="text-[12.5px] text-[var(--ink-3)]">{p.author}</span>}
                  <pre className="verse mt-2 line-clamp-4 whitespace-pre-wrap text-[14.5px] leading-snug text-[var(--ink-2)]">{p.text.split("\n").filter((l) => l.trim()).slice(0, 4).join("\n")}</pre>
                </div>
                {p.signature && (
                  <div className="shrink-0 opacity-90">
                    <Pentagon sig={p.signature} size={84} label={false} />
                  </div>
                )}
              </div>
              <p className="mono text-[10px] text-[var(--ink-3)]">
                {p.lines ? `${p.lines} ${t("common.lines")}` : ""}
                {p.scheme ? ` · ${p.scheme.slice(0, 28)}` : ""}
                {p.prov?.length ? ` · ✦${p.prov.filter((l) => l.prov !== "written").length} ✎${p.prov.filter((l) => l.prov === "written").length}` : ""}
              </p>
              <div className="mt-auto flex flex-wrap gap-1.5 border-t border-[var(--line)] pt-3">
                <Key size="sm" tone="accent" onClick={() => moves.toLab(p.text, p.lang, { title: p.title, author: p.author })}>
                  {t("lib.open")}
                </Key>
                {p.prov?.length ? (
                  <Key size="sm" onClick={() => toLoom(p)}>
                    {t("lib.loom")}
                  </Key>
                ) : null}
                <Key size="sm" onClick={() => moves.toTranspose({ text: p.text, lang: p.lang, title: p.title, author: p.author })}>
                  {t("lab.toTranspose")}
                </Key>
                <Key size="sm" tone="ghost" onClick={() => share(p)}>
                  {t("lab.share")}
                </Key>
                <Key size="sm" tone="ghost" onClick={() => exportOne(p)}>
                  .md
                </Key>
                {confirm === p.id ? (
                  <Key
                    size="sm"
                    tone="ghost"
                    className="!text-[var(--bad)]"
                    onClick={() => {
                      removePoem(p.id);
                      setConfirm(null);
                      toast(t("lib.deleted"), "info");
                    }}
                    onBlur={() => setConfirm(null)}
                    autoFocus
                  >
                    {t("lib.deleteSure")}
                  </Key>
                ) : (
                  <Key size="sm" tone="ghost" onClick={() => setConfirm(p.id)} aria-label={t("lib.delete")} title={t("lib.delete")}>
                    ⌫
                  </Key>
                )}
              </div>
            </article>
          ))}
          {!mine.length && <p className="verse col-span-full py-16 text-center text-[18px] italic text-[var(--ink-3)]">{t("lib.none")}</p>}
        </div>
      )}
    </div>
  );
}
