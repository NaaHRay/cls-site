// The "Inside the club" scroll maths, in virtual pixels inside the pinned card. No DOM here, so
// club-scroll.check.mjs can run it under node. H is the card height; every chapter is at least 1.7 cards
// tall and the slab sits after the last (the third, or the fourth for the Writers' Guild).
export type Layout = {
  H: number;
  /** Each chapter's height. */
  heights: number[];
  tops: number[];
  MAX: number;
  /** Where the visitor can rest: each chapter top, then the slab. */
  stops: number[];
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** `content` is each chapter's natural height: a chapter is never shorter than it, nor than 1.7 cards. */
export function layout(H: number, content: number[]): Layout {
  const heights = content.map((c) => Math.max(Math.round(H * 1.7), Math.ceil(c)));
  const tops = heights.map((_, i) => heights.slice(0, i).reduce((a, b) => a + b, 0));
  const MAX = heights.reduce((a, b) => a + b, 0);
  return { H, heights, tops, MAX, stops: [...tops, MAX] };
}

export const lerpStep = (cur: number, tgt: number, dt: number) => cur + (tgt - cur) * Math.min(1, dt * 8);

/** How far the numeral rides down its chapter: it holds in view until the chapter's content ends. */
export const numeralPin = (rel: number, HC: number, numH: number, numTop: number) =>
  clamp(-rel, 0, Math.max(0, HC - numH - numTop - 30));

/** 1 when the chapter's centre is on the card's centre, 0.25 a full chapter away. */
export const fadeOpacity = (rel: number, HC: number, H: number) =>
  1 - 0.75 * Math.min(1, Math.abs(rel + HC / 2 - H / 2) / HC);

export function activeIndex(cur: number, L: Layout): number {
  const probe = cur + L.H * 0.4;
  return Math.max(0, L.tops.filter((t) => t <= probe).length - 1);
}

/** The stop to settle on after an idle pause, or null when none is close enough (or already there). */
export function snapTarget(cur: number, L: Layout): number | null {
  const near = L.stops.reduce((a, b) => (Math.abs(b - cur) < Math.abs(a - cur) ? b : a));
  const d = Math.abs(near - cur);
  return d >= 1 && d <= 0.22 * L.H ? near : null;
}

/** The keyboard's next stop, or null when there is none: the key then belongs to the page. */
export function stepTarget(cur: number, L: Layout, dir: 1 | -1 | "first" | "last"): number | null {
  if (dir === "first") return cur > 1 ? 0 : null;
  if (dir === "last") return cur < L.MAX - 1 ? L.MAX : null;
  if (dir === 1) return L.stops.find((s) => s > cur + 1) ?? null;
  return [...L.stops].reverse().find((s) => s < cur - 1) ?? null;
}

/** WCAG contrast ratio of two #rrggbb colours. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
