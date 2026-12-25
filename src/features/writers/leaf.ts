// The physics of one turning page, without three.js so leaf.check.mjs can run it. In cross-section the sheet is a
// chain of SEGS short strips from the spine to the free edge; each has its own angle (0 flat on the right pile,
// PI flat on the left) and its own speed. Strips are stiff at the spine and slack at the edge, so the edge is
// picked up first, trails a fast turn, and flops down and bounces softly when it lands.
export const SEGS = 18;
const KINK = 0.2; // the most one strip may bend against the next, in radians
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export type Leaf = { a: Float32Array; w: Float32Array };
export const newLeaf = (): Leaf => ({ a: new Float32Array(SEGS), w: new Float32Array(SEGS) });

/** The resting shape at turn f: the free edge ahead of the spine while lifting, behind it while coming down. */
const shape = (f: number, t: number) => Math.PI * f + 0.95 * Math.sin(2 * Math.PI * f) * t ** 1.5;

/**
 * Moves the leaf by dt seconds towards turn f (0..1). dt 0 puts it there at once.
 * `lift` raises the free edge of a resting page a little (a draught). `under` is the sheet above this one on the
 * left pile: no strip may pass it. Every strip stays within 0..PI, so a page can't sink into either pile.
 */
export function stepLeaf(l: Leaf, f: number, dt: number, lift = 0, under?: Float32Array) {
  const n = Math.max(1, Math.ceil(dt * 180)), h = dt / n; // short fixed steps: the same motion at any frame rate
  for (let q = 0; q < n; q++) {
    for (let i = 0; i < SEGS; i++) {
      const t = (i + 0.5) / SEGS;
      const goal = shape(f, t) + (f < 0.5 ? lift : -lift) * t ** 3;
      if (!dt) (l.a[i] = goal), (l.w[i] = 0);
      else {
        const k = mix(30, 10, t); // spring, in rad/s
        l.w[i] += (k * k * (goal - l.a[i]) - 2 * mix(1, 0.5, t) * k * l.w[i]) * h;
        l.a[i] += l.w[i] * h;
      }
      if (i) l.a[i] = Math.min(l.a[i - 1] + KINK, Math.max(l.a[i - 1] - KINK, l.a[i]));
      const top = under ? under[i] : Math.PI;
      if (l.a[i] < 0) (l.a[i] = 0), (l.w[i] = Math.max(0, -0.3 * l.w[i]));
      if (l.a[i] > top) (l.a[i] = top), (l.w[i] = Math.min(0, -0.3 * l.w[i]));
    }
  }
}
