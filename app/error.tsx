"use client";
import { useEffect } from "react";
import { useT } from "@/lib/client/hooks";
import { Key } from "@/components/ui/controls";

/** A station failed to render: say so plainly, keep the rail, offer the retry. */
export default function StationError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-[640px] flex-col items-center justify-center gap-5 px-4 text-center">
      <span className="eyebrow !text-[var(--bad)]">{t("common.error")}</span>
      <h1 className="verse text-[34px] leading-tight">{t("err.title")}</h1>
      <p className="text-[14px] leading-relaxed text-[var(--ink-3)]">{t("err.body")}</p>
      <code className="mono max-w-full truncate rounded-md border border-[var(--line)] px-3 py-1.5 text-[11px] text-[var(--ink-3)]">{error instanceof Error ? error.message : String(error)}</code>
      <Key tone="accent" onClick={() => retry()}>
        {t("err.retry")}
      </Key>
    </div>
  );
}
