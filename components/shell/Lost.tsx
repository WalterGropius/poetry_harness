"use client";
import Link from "next/link";
import { useT } from "@/lib/client/hooks";

export function Lost() {
  const t = useT();
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-[640px] flex-col items-center justify-center gap-5 px-4 text-center">
      <span className="eyebrow !text-[var(--accent)]">404</span>
      <h1 className="verse text-[34px] leading-tight">{t("lost.title")}</h1>
      <p className="verse text-[18px] italic text-[var(--ink-3)]">{t("lost.body")}</p>
      <Link href="/" className="key key-accent">
        {t("nav.bridge")} →
      </Link>
    </div>
  );
}
