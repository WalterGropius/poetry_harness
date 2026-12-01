"use client";
import { useEffect, useState } from "react";
import { useT } from "@/lib/client/hooks";
import type { DictKey } from "@/lib/i18n";
import { Key } from "@/components/ui/controls";

const ROWS: { where: DictKey; keys: [string, DictKey][] }[] = [
  { where: "help.everywhere", keys: [["1 – 8", "help.stations"], ["?", "help.this"]] },
  { where: "nav.bridge", keys: [["⌘ ⏎", "bridge.go"]] },
  { where: "nav.lab", keys: [["space", "help.play"], ["#", "help.line"], ["abc", "help.word"]] },
  { where: "nav.loom", keys: [["⏎", "help.ask"], ["1 – 6", "loom.keep"], ["⌘ Z", "loom.undo"], ["⇧ ⌘ Z", "loom.redo"], ["esc", "help.deselect"]] },
  { where: "nav.dojo", keys: [["1 – 9", "help.choose"], ["⏎", "help.check"]] },
];

/** “?” opens the keyboard map. */
export function Help() {
  const t = useT();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (e.key === "Escape") return setOpen(false);
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el?.isContentEditable || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "?") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("verso:help", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("verso:help", onOpen);
    };
  }, []);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={t("help.title")} onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="plate rise flex max-h-full w-full max-w-[560px] flex-col gap-4 overflow-auto p-5">
        <div className="flex items-center justify-between">
          <span className="eyebrow !text-[var(--ink-2)]">{t("help.title")}</span>
          <Key size="sm" tone="ghost" onClick={() => setOpen(false)} aria-label="Close">
            ×
          </Key>
        </div>
        {ROWS.map((r) => (
          <div key={r.where} className="grid grid-cols-[6.5rem_1fr] gap-3 border-t border-[var(--line)] pt-3">
            <span className="eyebrow !text-[var(--accent)]">{t(r.where)}</span>
            <div className="flex flex-col gap-1.5">
              {r.keys.map(([k, label]) => (
                <div key={k} className="flex items-baseline gap-3">
                  <kbd className="mono min-w-[4.2rem] rounded-md border border-[var(--line-2)] bg-[var(--bg-sunk)] px-1.5 py-0.5 text-center text-[10.5px] text-[var(--ink-2)]">{k}</kbd>
                  <span className="text-[13px]">{t(label)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export const openHelp = () => window.dispatchEvent(new Event("verso:help"));
