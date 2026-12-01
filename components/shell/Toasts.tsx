"use client";
import { useToasts } from "@/lib/client/toast";

export function Toasts() {
  const list = useToasts();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[76px] z-50 flex flex-col items-center gap-2 px-4 md:bottom-6" role="status" aria-live="polite">
      {list.map((x) => (
        <div key={x.id} className="plate rise flex items-center gap-2.5 px-3.5 py-2">
          <span className="led" data-on="true" data-tone={x.tone === "ok" ? "ok" : x.tone === "info" ? "ion" : "accent"} />
          <span className="text-[13px] text-[var(--ink)]">{x.text}</span>
        </div>
      ))}
    </div>
  );
}
