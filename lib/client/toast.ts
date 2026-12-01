"use client";
import { useSyncExternalStore } from "react";

/** One line of feedback at the bottom of the hull: saved, copied, shared. */
export interface Toast {
  id: number;
  text: string;
  tone: "ok" | "warn" | "info";
}

let toasts: Toast[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const NONE: Toast[] = [];

export function toast(text: string, tone: Toast["tone"] = "ok", ms = 2600) {
  const id = ++seq;
  toasts = [...toasts.slice(-2), { id, text, tone }];
  emit();
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== id);
    emit();
  }, ms);
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => toasts,
    () => NONE,
  );
}
