// The page wheel's shape, camera and timing. Units: the screen is 2 x HW wide, and a page is `H` high (as tall as the
// screen). Lying flat (morph 0) a page is exactly the screen; closed (morph 1) all the pages make one wheel, facing out.
// Shared by both threads and by the shader (shaders.ts runs the same bend). No imports: the node check runs it.

const DEG = Math.PI / 180;
export const HW = 1.8;

/**
 * Seconds. A flight: the page curls into the wheel (`open`), the wheel spins up (`up`), makes its `turns` full turns and
 * the last part of one to the target, a turn every `turn` seconds, brakes (`down`), and uncurls onto the page (`flat`).
 * A page that isn't ready when it would brake gets one more turn; after that the wheel waits `hold` at most.
 */
export const TIMING = { open: 0.6, spinAt: 0.28, up: 0.7, down: 1.15, turn: 0.42, turns: 3, flat: 0.62, overlap: 0.22, hold: 0.4 } as const;

export type Plan = { from: number; to: number; pages: number; dir: 1 | -1; turns: number; brakeAt: number; restAt: number };

/** From page `from` to page `to` on a wheel of `pages`: forwards for a later page, backwards for an earlier one. */
export function planFlight(from: number, to: number, pages: number, extra = 0): Plan {
  const { spinAt, up, down, turn } = TIMING, dir = to > from ? 1 : -1;
  const turns = TIMING.turns + extra + (dir * (to - from)) / pages;
  const cruise = turns * turn - (up + down) / 2; // seconds at full speed
  const brakeAt = spinAt + up + cruise;
  return { from, to, pages, dir, turns, brakeAt, restAt: brakeAt + down };
}

/** Where the wheel is (in pages, unwrapped) and how fast it goes (pages a second), t seconds in. */
export function spin(p: Plan, t: number): { pos: number; speed: number } {
  const { spinAt, up, down, turn } = TIMING, v = 1 / turn;
  if (t <= spinAt) return { pos: p.from, speed: 0 };
  if (t >= p.restAt) return { pos: p.from + p.dir * p.turns * p.pages, speed: 0 };
  const u = t - spinAt;
  const [x, s] =
    u < up ? [(v * u * u) / (2 * up), (v * u) / up]
    : t < p.brakeAt ? [v * (u - up / 2), v]
    : [p.turns - (v * (p.restAt - t) ** 2) / (2 * down), (v * (p.restAt - t)) / down];
  return { pos: p.from + p.dir * x * p.pages, speed: s * p.pages };
}
/** The fastest the wheel goes, in pages a second. */
export const topSpeed = (pages: number) => pages / TIMING.turn;

export const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2);
/** How closed the wheel is: 0 flat .. 1 wheel. `flatAt`: when it starts to uncurl (Infinity until that is known). */
export const morphAt = (t: number, flatAt: number) => (t < flatAt ? ease(t / TIMING.open) : 1 - ease((t - flatAt) / TIMING.flat));

/** A page's place on the wheel from the one in front, in pages: -pages/2 .. pages/2. */
export const wrap = (d: number, pages: number) => d - pages * Math.round(d / pages);

/** The bend: s along the strip from the front (down is +), k its curvature → [y, z]. Flat at k 0. */
export function bend(s: number, k: number): [number, number] {
  const a = s * k;
  return Math.abs(a) < 1e-4 ? [-s, 0] : [-Math.sin(a) / k, (Math.cos(a) - 1) / k];
}

export type View = { w: number; h: number; H: number; R: number; fov: number; D: number };
export function viewFor(w: number, h: number, pages: number): View {
  const aspect = w / h, H = (2 * HW) / aspect, fov = (aspect > 1.4 ? 51 : aspect > 1 ? 59 : 73) * DEG;
  return { w, h, H, R: (pages * H) / (2 * Math.PI), fov, D: H / 2 / Math.tan(fov / 2) }; // D: a page at z 0 fills the screen
}

// ---------- 4x4 matrices, column-major ----------

type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };

/** The camera: straight on to the page at morph 0; at morph 1 it stands back, `yaw` round the wheel and a little above. */
export function camera(v: View, morph: number, yaw: number): Float32Array {
  const { R, D } = v, y = yaw * morph, p = 0.16 * morph, d = R + D * (1 + 1.05 * morph), roll = -0.12 * yaw * morph;
  const eye: V3 = [d * Math.sin(y) * Math.cos(p), d * Math.sin(p), d * Math.cos(y) * Math.cos(p) - R];
  const z = unit(sub(eye, [0, 0, -R])), x0 = unit(cross([Math.sin(roll), Math.cos(roll), 0], z)), y0 = cross(z, x0);
  const near = 0.05, far = 12 * (R + D), f = 1 / Math.tan(v.fov / 2), fx = (f * v.h) / v.w, a = (far + near) / (near - far), b = (2 * far * near) / (near - far);
  const m = new Float32Array(16);
  for (let i = 0; i < 3; i++) {
    m[i * 4] = fx * x0[i];
    m[i * 4 + 1] = f * y0[i];
    m[i * 4 + 2] = a * z[i];
    m[i * 4 + 3] = -z[i];
  }
  m[12] = -fx * dot(x0, eye);
  m[13] = -f * dot(y0, eye);
  m[14] = -a * dot(z, eye) + b;
  m[15] = dot(z, eye);
  return m;
}

/** A point on the screen in px, or null when it is behind the camera. */
export function project(m: Float32Array, v: View, x: number, y: number, z: number): [number, number] | null {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (w < 0.05) return null;
  return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w / 2 + 0.5) * v.w, (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w / 2) * v.h];
}
