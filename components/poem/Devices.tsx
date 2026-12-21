"use client";
import { useMemo } from "react";
import { useUiLang } from "@/lib/client/hooks";
import { nodeByEngine } from "@/lib/client/moves";
import type { Analysis, Device } from "@/lib/prosody/types";
import { Glyph, KIND_COLOR } from "@/components/atlas/AtlasGraph";

export interface DeviceFocus {
  key: string;
  lines: Set<number>;
  words: Map<number, Set<number>>;
}

export function focusOf(key: string, ds: Device[]): DeviceFocus {
  const lines = new Set<number>();
  const words = new Map<number, Set<number>>();
  for (const d of ds) {
    d.lines.forEach((l) => lines.add(l));
    for (const [li, ws] of Object.entries(d.words ?? {})) words.set(Number(li), new Set([...(words.get(Number(li)) ?? []), ...ws]));
  }
  return { key, lines, words };
}

/** Everything the engine heard, grouped by device: hover to see it in the poem, click to hold it. */
export function Devices({ a, focus, held, onFocus, onHold, onAtlas }: { a: Analysis; focus: string | null; held: string | null; onFocus: (f: DeviceFocus | null) => void; onHold: (f: DeviceFocus | null) => void; onAtlas: (id: string) => void }) {
  const ui = useUiLang();
  const groups = useMemo(() => {
    const m = new Map<string, Device[]>();
    for (const d of a.devices) m.set(d.key, [...(m.get(d.key) ?? []), d]);
    return [...m.entries()].sort((x, y) => y[1].length - x[1].length);
  }, [a]);
  const lineNo = useMemo(() => {
    const m = new Map<number, number>();
    a.lines.filter((l) => l.words.length).forEach((l, k) => m.set(l.index, k + 1));
    return m;
  }, [a]);
  if (!groups.length) return <p className="text-[12px] text-[var(--ink-3)]">—</p>;
  return (
    <ul className="flex flex-col gap-1">
      {groups.map(([key, ds]) => {
        const node = nodeByEngine(key);
        const f = focusOf(key, ds);
        const lines = [...f.lines].map((l) => lineNo.get(l)).filter((x): x is number => !!x).sort((x, y) => x - y);
        const on = focus === key || held === key;
        return (
          <li key={key}>
            <div
              role="button"
              tabIndex={0}
              aria-pressed={held === key}
              onPointerEnter={() => onFocus(f)}
              onPointerLeave={() => onFocus(null)}
              onFocus={() => onFocus(f)}
              onBlur={() => onFocus(null)}
              onClick={() => onHold(held === key ? null : f)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onHold(held === key ? null : f))}
              className={`flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 transition-colors ${on ? "bg-[var(--ion-soft)]" : "hover:bg-[var(--bg-3)]"} ${held === key ? "ring-1 ring-[var(--ion)]/50" : ""}`}
            >
              {node && (
                <svg width="11" height="11" viewBox="-7 -7 14 14" className="shrink-0">
                  <Glyph kind={node.kind} r={4} color={KIND_COLOR[node.kind]} />
                </svg>
              )}
              <span className="min-w-0 flex-1 truncate text-[13px]">
                {node?.label[ui] ?? key.replace(/^\w+:/, "")}
                {key === "device:acrostic" && <span className="block whitespace-normal text-[12px] text-[var(--accent)]">{ds.map((d) => d.evidence).join(", ")}</span>}
              </span>
              <span className="mono shrink-0 text-[10px] text-[var(--ink-3)]">
                {lines.length > 6 ? `${lines.slice(0, 5).join(" ")} … ${lines.length}` : lines.join(" ")}
              </span>
              {node && (
                <button
                  type="button"
                  className="mono shrink-0 rounded px-1 text-[10px] text-[var(--ink-4)] hover:text-[var(--ion)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAtlas(node.id);
                  }}
                  title="Atlas"
                >
                  ↗
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
