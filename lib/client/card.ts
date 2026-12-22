"use client";
/**
 * Poem cards: a poem drawn as a blueprint of itself — the text, its rhyme letters,
 * a strip of stresses under every line, the five-dimension signature. Drawn straight
 * onto a canvas with the page's own fonts, so it exports as a PNG with nothing uploaded.
 */
import type { Lang } from "@/lib/atlas/types";
import { LETTERS } from "@/lib/prosody/letters";
import { accents } from "@/lib/prosody/score";
import type { Analysis, Signature } from "@/lib/prosody/types";
import { FAMILY_COLORS } from "./hooks";

export type CardTheme = "night" | "paper";
export type CardStyle = "blueprint" | "clean";
export type CardFormat = "portrait" | "square" | "story";

export interface CardOptions {
  theme: CardTheme;
  style: CardStyle;
  format: CardFormat;
  title?: string;
  author?: string;
  /** Localised labels. */
  labels: { form: string; meter: string; dims: [string, string, string, string, string]; lines: string; syllables: string };
}

export const CARD_SIZE: Record<CardFormat, [number, number]> = { portrait: [1080, 1350], square: [1080, 1080], story: [1080, 1920] };

const PALETTE: Record<CardTheme, { bg: string; plate: string; line: string; ink: string; ink2: string; ink3: string; ink4: string; verse: string; accent: string; ion: string; dot: string }> = {
  night: { bg: "#0b0c0e", plate: "#111316", line: "rgba(255,255,255,0.10)", ink: "#ebe7df", ink2: "#a8a49c", ink3: "#6b6964", ink4: "#3d3c38", verse: "#f1eadc", accent: "#ff6a2b", ion: "#7fe0d2", dot: "rgba(255,255,255,0.045)" },
  paper: { bg: "#ece8df", plate: "#f6f3ec", line: "rgba(28,24,18,0.14)", ink: "#1c1a17", ink2: "#5a564f", ink3: "#8a857b", ink4: "#c2bcb0", verse: "#1c1a17", accent: "#e4531b", ion: "#127a6d", dot: "rgba(28,24,18,0.06)" },
};

const VERSE = '"Newsreader Variable", "Newsreader", Georgia, serif';
const SANS = '"Inter Tight Variable", "Inter Tight", system-ui, sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, monospace';

function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, tracking: number) {
  let at = x;
  for (const ch of text) {
    ctx.fillText(ch, at, y);
    at += ctx.measureText(ch).width + tracking;
  }
  return at;
}

function pentagon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, sig: Signature, labels: string[], p: (typeof PALETTE)["night"]) {
  const dims: (keyof Signature)[] = ["sound", "measure", "shape", "image", "voice"];
  const pt = (i: number, v: number): [number, number] => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return [cx + Math.cos(a) * r * v, cy + Math.sin(a) * r * v];
  };
  ctx.lineWidth = 1;
  for (const k of [0.33, 0.66, 1]) {
    ctx.beginPath();
    dims.forEach((_, i) => {
      const [x, y] = pt(i, k);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = p.line;
    ctx.stroke();
  }
  ctx.beginPath();
  dims.forEach((d, i) => {
    const [x, y] = pt(i, Math.max(0.05, sig[d]));
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = p.accent + "33";
  ctx.fill();
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = `500 15px ${MONO}`;
  ctx.fillStyle = p.ink3;
  ctx.textAlign = "center";
  dims.forEach((_, i) => {
    const [x, y] = pt(i, 1.32);
    ctx.fillText(labels[i].toUpperCase().slice(0, 7), x, y + 5);
  });
  ctx.textAlign = "left";
}

/** Draw the card. Resolves once the fonts it needs are ready. */
export async function drawCard(canvas: HTMLCanvasElement, a: Analysis, o: CardOptions): Promise<void> {
  const [W, H] = CARD_SIZE[o.format];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  try {
    await Promise.all([document.fonts.load(`34px ${VERSE}`), document.fonts.load(`italic 34px ${VERSE}`), document.fonts.load(`20px ${SANS}`), document.fonts.load(`500 16px ${MONO}`)]);
  } catch {
    /* draw with fallbacks */
  }
  const p = PALETTE[o.theme];
  const blueprint = o.style === "blueprint";
  const real = a.lines.filter((l) => l.words.length);

  // Hull
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = p.dot;
  for (let y = 16; y < H; y += 27) for (let x = 16; x < W; x += 27) ctx.fillRect(x, y, 2, 2);
  const M = 54;
  ctx.fillStyle = p.plate;
  ctx.strokeStyle = p.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(M, M, W - 2 * M, H - 2 * M, 30);
  ctx.fill();
  ctx.stroke();

  const X = M + 62;
  const R = W - M - 62;
  let y = M + 84;

  // Eyebrow
  ctx.font = `500 17px ${MONO}`;
  ctx.fillStyle = p.accent;
  ctx.textBaseline = "alphabetic";
  let ex = spaced(ctx, "VERSO", X, y, 4);
  ctx.fillStyle = p.ink3;
  ex = spaced(ctx, `  ·  ${a.lang.toUpperCase()}  ·  ${o.labels.form.toUpperCase()}`, ex, y, 2.2);
  if (o.labels.meter) spaced(ctx, `  ·  ${o.labels.meter.toUpperCase()}`, ex, y, 2.2);
  y += 34;

  // Title block
  const title = (o.title ?? "").trim();
  const author = (o.author ?? "").trim();
  if (title) {
    let size = 58;
    ctx.font = `500 ${size}px ${VERSE}`;
    while (size > 30 && ctx.measureText(title).width > R - X) ctx.font = `500 ${(size -= 2)}px ${VERSE}`;
    y += size + 14;
    ctx.fillStyle = p.verse;
    ctx.fillText(title, X, y);
  }
  if (author) {
    y += 40;
    ctx.font = `400 25px ${SANS}`;
    ctx.fillStyle = p.ink3;
    ctx.fillText(author, X, y);
  }
  y += 44;
  ctx.strokeStyle = p.line;
  ctx.beginPath();
  ctx.moveTo(X, y);
  ctx.lineTo(R, y);
  ctx.stroke();

  // Footer geometry first, so the poem knows its room.
  const footH = blueprint ? 236 : 96;
  const bodyTop = y + 40;
  const bodyBottom = H - M - footH - 26;
  const stanzaGaps = a.stanzas.length - 1;
  const gutter = blueprint ? 62 : 0;
  const perLine = blueprint ? 1.86 : 1.5;
  let size = 40;
  const fits = (s: number) => {
    ctx.font = `400 ${s}px ${VERSE}`;
    const widest = Math.max(...real.map((l) => ctx.measureText(l.text.trim()).width), 1);
    const height = real.length * s * perLine + stanzaGaps * s * 0.7;
    return widest <= R - X - gutter && height <= bodyBottom - bodyTop;
  };
  while (size > 13 && !fits(size)) size -= 1;
  const lh = size * perLine;
  const blockH = real.length * lh + stanzaGaps * size * 0.7;
  y = bodyTop + Math.max(0, (bodyBottom - bodyTop - blockH) / 2) + size;

  let prevStanza = real[0]?.stanza ?? 0;
  for (const l of real) {
    if (l.stanza !== prevStanza) {
      y += size * 0.7;
      prevStanza = l.stanza;
    }
    ctx.font = `400 ${size}px ${VERSE}`;
    ctx.fillStyle = p.verse;
    const text = l.text.trim();
    ctx.fillText(text, X, y);
    if (blueprint) {
      // The stress strip: each counted syllable gets a tick under its own letters.
      const acc = accents(a, l);
      const lead = l.text.length - l.text.trimStart().length;
      const spans: [number, number][] = [];
      for (const w of l.words) {
        const all = l.syllables.filter((sy) => sy.word === l.words.indexOf(w));
        const joined = all.map((sy) => sy.text).join("");
        let at = w.start - lead;
        const even = (w.end - w.start) / Math.max(1, all.length);
        all.forEach((sy, k) => {
          const len = joined.length === w.text.length ? sy.text.length : even;
          const from = joined.length === w.text.length ? at : w.start - lead + k * even;
          if (!sy.elided) spans.push([from, from + len]);
          at += len;
        });
      }
      const base = y + size * 0.52;
      spans.forEach(([c0, c1], i) => {
        const x0 = X + ctx.measureText(text.slice(0, Math.round(c0))).width;
        const x1 = X + ctx.measureText(text.slice(0, Math.round(c1))).width;
        const v = acc[i] ?? 0;
        const h = v === 2 ? size * 0.2 : v === 1 ? size * 0.13 : size * 0.07;
        ctx.fillStyle = v === 2 ? p.accent : v === 1 ? p.accent + "99" : p.ink4;
        ctx.beginPath();
        ctx.roundRect(x0 + 1, base - h, Math.max(3, x1 - x0 - 3), h, 1.5);
        ctx.fill();
        if (l.caesura && i === l.caesura - 1) {
          ctx.fillStyle = p.ion;
          ctx.fillRect(x1 + 2, base - size * 0.3, 2, size * 0.3);
        }
      });
      // Rhyme letter
      if (l.letter) {
        const k = LETTERS.indexOf(l.letter);
        const col = l.letter === "x" ? p.ink4 : FAMILY_COLORS[((k % FAMILY_COLORS.length) + FAMILY_COLORS.length) % FAMILY_COLORS.length];
        const box = Math.max(20, Math.min(34, size * 0.9));
        const bx = R - box;
        const by = y - box * 0.82;
        ctx.fillStyle = l.letter === "x" ? "transparent" : col + "30";
        ctx.strokeStyle = l.letter === "x" ? p.line : col;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, box, box, 6);
        ctx.fill();
        ctx.stroke();
        ctx.font = `500 ${Math.round(box * 0.56)}px ${MONO}`;
        ctx.fillStyle = col;
        ctx.textAlign = "center";
        ctx.fillText(l.letter, bx + box / 2, by + box * 0.7);
        ctx.textAlign = "left";
      }
    }
    y += lh;
  }

  // Footer
  const fy = H - M - footH;
  ctx.strokeStyle = p.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(X, fy);
  ctx.lineTo(R, fy);
  ctx.stroke();
  if (blueprint) {
    pentagon(ctx, X + 96, fy + 124, 62, a.signature, o.labels.dims, p);
    const tx = X + 250;
    ctx.font = `500 16px ${MONO}`;
    ctx.fillStyle = p.ink3;
    spaced(ctx, o.labels.form.toUpperCase(), tx, fy + 62, 2);
    ctx.font = `500 24px ${MONO}`;
    ctx.fillStyle = p.ink;
    let scheme = a.scheme;
    while (scheme.length > 6 && ctx.measureText(scheme).width > R - tx) scheme = scheme.slice(0, -2) + "…";
    ctx.fillText(scheme, tx, fy + 102);
    ctx.font = `400 19px ${MONO}`;
    ctx.fillStyle = p.ink2;
    ctx.fillText(`${a.stats.lines} ${o.labels.lines} · ${a.stats.syllables} ${o.labels.syllables}${o.labels.meter ? ` · ${o.labels.meter}` : ""}`, tx, fy + 140);
  } else {
    ctx.font = `400 19px ${MONO}`;
    ctx.fillStyle = p.ink3;
    ctx.fillText(`${a.scheme.slice(0, 40)}`, X, fy + 56);
  }
  // Mark
  ctx.textAlign = "right";
  ctx.font = `500 15px ${MONO}`;
  ctx.fillStyle = p.ink4;
  ctx.fillText("made with verso", R, H - M - 30);
  ctx.textAlign = "left";
}

export function cardLabels(ui: Lang, form: string, meter: string): CardOptions["labels"] {
  const D: Record<Lang, [string, string, string, string, string]> = {
    en: ["Sound", "Measure", "Shape", "Image", "Voice"],
    fr: ["Son", "Mesure", "Forme", "Image", "Voix"],
    cs: ["Zvuk", "Míra", "Tvar", "Obraz", "Hlas"],
  };
  return { form, meter, dims: D[ui], lines: { en: "lines", fr: "vers", cs: "veršů" }[ui], syllables: { en: "syllables", fr: "syllabes", cs: "slabik" }[ui] };
}

export function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((res) => canvas.toBlob((b) => res(b), "image/png"));
}
