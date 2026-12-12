// Snapshots for the flythrough: the screen as the user sees it, a cache of each page's last snapshot,
// and a title card for pages never visited. Every bitmap is flipped at creation (the strip's shader expects it).
import { domToCanvas } from "modern-screenshot";
import type { Section } from "@/lib/sections";

export const captureScale = () => Math.min(devicePixelRatio, 1.5);

const flip = (c: HTMLCanvasElement) => createImageBitmap(c, { imageOrientation: "flipY" });

// Skip the flythrough's own layers, and anything wholly below the fold: it can't move what's above it,
// and cloning it is most of the capture's cost (Home: 1150 ms whole, 390 ms cut).
const onScreen = (n: Node) => {
  if (!(n instanceof Element)) return true;
  if (n.hasAttribute("data-fly") || n.tagName === "IFRAME") return false; // iframes: their canvases are painted in after
  return n.getBoundingClientRect().top < innerHeight || getComputedStyle(n).position === "fixed";
};

/** The viewport, exactly as shown: the whole body, shifted by the scroll and cut to one screen. */
export async function captureScreen(): Promise<ImageBitmap> {
  const html = document.documentElement;
  const canvas = await domToCanvas(document.body, {
    width: innerWidth,
    height: innerHeight,
    scale: captureScale(),
    backgroundColor: getComputedStyle(document.body).backgroundColor || getComputedStyle(html).backgroundColor,
    style: { transform: `translateY(${-scrollY}px)`, margin: "0" },
    filter: onScreen,
  });
  paintFrames(canvas);
  return flip(canvas);
}

// A same-origin iframe (the Editorial shelf) costs seconds to clone, so it's skipped above and its
// canvases are drawn straight into its place. Its DOM text overlay is not drawn.
// ponytail: canvases only; capture the frame's own DOM if a frame's overlay ever matters on landing.
function paintFrames(out: HTMLCanvasElement) {
  const g = out.getContext("2d")!, k = out.width / innerWidth;
  for (const f of document.querySelectorAll("iframe")) {
    const fr = f.getBoundingClientRect();
    if (fr.bottom <= 0 || fr.top >= innerHeight) continue;
    let doc: Document | null = null;
    try { doc = f.contentDocument; } catch { /* cross-origin */ }
    for (const c of doc?.querySelectorAll("canvas") ?? []) {
      const r = c.getBoundingClientRect();
      if (r.width && r.height) g.drawImage(c, (fr.left + r.left) * k, (fr.top + r.top) * k, r.width * k, r.height * k);
    }
  }
}

// Each page's last snapshot and the scroll it was taken at: a start-of-flight stand-in only while that still matches.
type Shot = { bmp: ImageBitmap; scrollY: number };
const cache = new Map<string, Shot>();
const key = (id: string) => `${id}@${innerWidth}x${innerHeight}`;

export function remember(id: string, bmp: ImageBitmap, atScroll = 0) {
  const k = key(id), old = cache.get(k);
  if (old && old.bmp !== bmp) old.bmp.close();
  cache.set(k, { bmp, scrollY: atScroll });
}

/** A section's snapshot at the current size; with `atScroll`, only one taken at that scroll. */
export function cached(id: string, atScroll?: number): ImageBitmap | undefined {
  const s = cache.get(key(id));
  return s && (atScroll === undefined || Math.abs(s.scrollY - atScroll) < 1) ? s.bmp : undefined;
}

export function invalidateAll() {
  cache.forEach((s) => s.bmp.close());
  cache.clear();
}

/** Keep only these sections' snapshots (at the current size); close the rest. */
export function keepOnly(ids: string[]) {
  const keep = new Set(ids.map(key));
  for (const [k, s] of cache) if (!keep.has(k)) (s.bmp.close(), cache.delete(k));
}

// Title card grounds, in the society palette, per section (the reference's colours).
const CARD = {
  home: ["#c9bea6", "#141110", "#9e1b2e"],
  writers: ["#141110", "#f5f1ea", "#c8283c"],
  quizzers: ["#9e1b2e", "#f5f1ea", "#141110"],
  debaters: ["#c9bea6", "#141110", "#9e1b2e"],
  improv: ["#141110", "#f5f1ea", "#c8283c"],
  editorial: ["#f5f1ea", "#141110", "#9e1b2e"],
  contact: ["#9e1b2e", "#f5f1ea", "#141110"],
} as Record<string, [string, string, string]>;

/** A stand-in for a page with no snapshot yet: its name on its colour, on the reference's grid. */
export function titleCard(s: Section): Promise<ImageBitmap> {
  const k = captureScale(), W = innerWidth, H = innerHeight;
  const c = document.createElement("canvas");
  c.width = Math.round(W * k);
  c.height = Math.round(H * k);
  const g = c.getContext("2d")!;
  g.scale(k, k);
  const [bg, fg, ac] = CARD[s.id] ?? CARD.home;
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = fg;
  g.globalAlpha = 0.05;
  for (let x = 0; x <= W; x += 80) g.strokeRect(x, -1, 0, H + 2);
  for (let y = 0; y <= H; y += 80) g.strokeRect(-1, y, W + 2, 0);
  g.globalAlpha = 1;
  const pad = Math.max(24, W * 0.07);
  g.fillStyle = ac;
  g.font = '500 13px Montserrat, system-ui, sans-serif';
  g.letterSpacing = "4px";
  g.fillText(s.chapter ? `CHAPTER ${s.chapter}` : "CRESCENT LITERARY SOCIETY", pad, H * 0.32);
  g.letterSpacing = "0px";
  g.fillStyle = fg;
  g.font = `italic 700 ${Math.round(Math.min(W * 0.08, 96))}px "Playfair Display", Georgia, serif`;
  g.fillText(s.label, pad, H * 0.32 + Math.min(W * 0.1, 120));
  return flip(c);
}
