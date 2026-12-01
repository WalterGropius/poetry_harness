"use client";
import { useEffect, useRef, useState } from "react";
import { useT, useUiLang } from "@/lib/client/hooks";
import { canvasBlob, cardLabels, CARD_SIZE, drawCard, type CardFormat, type CardStyle, type CardTheme } from "@/lib/client/card";
import { formLabel } from "@/lib/client/moves";
import { useVerso } from "@/lib/client/store";
import { toast } from "@/lib/client/toast";
import type { Analysis } from "@/lib/prosody/types";
import { Key, Track } from "@/components/ui/controls";

/** The poem as a picture: preview, pick a look, download or copy. */
export function CardDialog({ a, title, author, meter, onClose }: { a: Analysis; title?: string; author?: string; meter: string; onClose: () => void }) {
  const t = useT();
  const ui = useUiLang();
  const hull = useVerso((s) => s.ui.theme);
  const [theme, setTheme] = useState<CardTheme>(hull);
  const [style, setStyle] = useState<CardStyle>("blueprint");
  const [format, setFormat] = useState<CardFormat>("portrait");
  const ref = useRef<HTMLCanvasElement>(null);
  const [w, h] = CARD_SIZE[format];

  useEffect(() => {
    if (ref.current) void drawCard(ref.current, a, { theme, style, format, title, author, labels: cardLabels(ui, formLabel(a.form.key, ui), meter) });
  }, [a, theme, style, format, title, author, ui, meter]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const name = `${(title ?? "verso").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase() || "verso"}.png`;
  const download = async () => {
    const blob = ref.current && (await canvasBlob(ref.current));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };
  const copy = async () => {
    const blob = ref.current && (await canvasBlob(ref.current));
    if (!blob) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast(t("common.copied"));
    } catch {
      toast(t("card.nocopy"), "warn");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={t("card.title")} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="plate rise flex max-h-full w-full max-w-[920px] flex-col gap-4 overflow-auto p-4 md:flex-row md:p-5">
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <canvas ref={ref} className="h-auto max-h-[72vh] w-auto max-w-full rounded-xl border border-[var(--line-2)]" style={{ aspectRatio: `${w} / ${h}` }} />
        </div>
        <div className="flex shrink-0 flex-col gap-4 md:w-[240px]">
          <div className="flex items-center justify-between">
            <span className="eyebrow !text-[var(--ink-2)]">{t("card.title")}</span>
            <Key size="sm" tone="ghost" onClick={onClose} aria-label="Close">
              ×
            </Key>
          </div>
          <Track label={t("card.look")} value={style} onChange={setStyle} options={[{ value: "blueprint", label: t("card.blueprint") }, { value: "clean", label: t("card.clean") }]} />
          <Track label={t("card.hull")} value={theme} onChange={setTheme} options={[{ value: "night", label: t("theme.night") }, { value: "paper", label: t("theme.paper") }]} />
          <Track label={t("card.format")} value={format} onChange={setFormat} options={[{ value: "portrait", label: "4:5" }, { value: "square", label: "1:1" }, { value: "story", label: "9:16" }]} />
          <div className="mt-auto flex flex-col gap-2">
            <Key tone="accent" onClick={download}>
              {t("card.download")}
            </Key>
            <Key onClick={copy}>{t("card.copy")}</Key>
          </div>
        </div>
      </div>
    </div>
  );
}
