"use client";
/**
 * Share links: the poem rides in the URL fragment, compressed. Nothing is uploaded —
 * a fragment never reaches a server — so a link is the poem itself, not a pointer to it.
 */
import type { Lang } from "@/lib/atlas/types";

export interface SharedPoem {
  text: string;
  lang: Lang | "auto";
  title?: string;
  author?: string;
}

const b64url = (bytes: Uint8Array) => {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const unb64url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encodeShare(p: SharedPoem): Promise<string> {
  const json = JSON.stringify({ t: p.text, l: p.lang, ...(p.title ? { n: p.title } : {}), ...(p.author ? { a: p.author } : {}) });
  const raw = new TextEncoder().encode(json);
  if (typeof CompressionStream !== "undefined") {
    try {
      return "z." + b64url(await pipe(raw, new CompressionStream("deflate-raw")));
    } catch {
      /* fall through to plain */
    }
  }
  return "u." + b64url(raw);
}

export async function decodeShare(fragment: string): Promise<SharedPoem | null> {
  const m = fragment.replace(/^#/, "").match(/^v1\.([zu])\.([A-Za-z0-9_-]+)$/);
  if (!m) return null;
  try {
    const bytes = m[1] === "z" ? await pipe(unb64url(m[2]), new DecompressionStream("deflate-raw")) : unb64url(m[2]);
    const j = JSON.parse(new TextDecoder().decode(bytes)) as { t?: unknown; l?: unknown; n?: unknown; a?: unknown };
    if (typeof j.t !== "string" || !j.t.trim()) return null;
    const lang = j.l === "en" || j.l === "fr" || j.l === "cs" ? j.l : "auto";
    return { text: j.t.slice(0, 20000), lang, title: typeof j.n === "string" ? j.n.slice(0, 200) : undefined, author: typeof j.a === "string" ? j.a.slice(0, 200) : undefined };
  } catch {
    return null;
  }
}

export async function shareUrl(p: SharedPoem): Promise<string> {
  return `${window.location.origin}/lab#v1.${await encodeShare(p)}`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API needs a secure context; fall back to a hidden field.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}
