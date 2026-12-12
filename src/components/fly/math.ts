// The flythrough's shape, camera and timing: the numbers of `reff/CLS 3D scroll world.html`.
// Keep in step with curve.glsl.ts (the shader runs the same curve). No imports: the node check runs it.

const DEG = Math.PI / 180;

export const SHAPE = { HW: 1.8, A: 1.0, RAD: 10, TM: 40 * DEG, TM_PORTRAIT: 30 * DEG } as const;

// captureFailMs: the spec's 400 ms is under a live capture here (280-560 ms); its 120 ms cache budget is unused
// because a cached frame of a moving page jumps back in time on the swap.
export const TIMING = { tilt: 0.55, flatten: 0.55, overlap: 0.12, captureFailMs: 1200 } as const;

export type Vec3 = [number, number, number];

/** Arc length s along the strip (from the camera end) → [x, y, z, nx, ny, nz]. Flat for A, a C of radius RAD up to tm, then straight. */
export function curve(s: number, tm: number = SHAPE.TM): [number, number, number, number, number, number] {
  const { A, RAD } = SHAPE;
  if (s < A) return [0, 0, -s, 0, 1, 0];
  const t = s - A, ARC = tm * RAD;
  if (t < ARC) {
    const th = t / RAD;
    return [0, RAD * (1 - Math.cos(th)), -(A + RAD * Math.sin(th)), 0, Math.cos(th), Math.sin(th)];
  }
  const u = t - ARC, c = Math.cos(tm), sn = Math.sin(tm);
  return [0, RAD * (1 - c) + u * sn, -(A + RAD * sn) - u * c, 0, c, sn];
}

/** Page pixel py → arc length, with the page scrolled to `scroll` (px) and `upx` page px per world unit. */
export const pageToS = (py: number, scroll: number, upx: number) => (scroll + 0.75 * SHAPE.A * upx - py) / upx;

/** Vertical FOV in degrees for a viewport aspect (width / height). */
export const fovFor = (aspect: number) => (aspect > 1.4 ? 51 : aspect > 1 ? 59 : 73);

/** The curve's maximum angle: gentler on portrait screens. */
export const tmFor = (aspect: number) => (aspect > 1 ? SHAPE.TM : SHAPE.TM_PORTRAIT);

/** Camera distance at which a plane at z=0 fills the viewport height exactly. */
export const flatDistance = (innerH: number, upx: number, fovDeg: number) => innerH / upx / 2 / Math.tan((fovDeg * DEG) / 2);

/** Slide time for a flight d sections long. */
export const slideSeconds = (d: number) => Math.min(2, 0.55 + 0.22 * (d - 1));

export const ringRadii = () => [2.3, 2.9, 3.6, 4.5, 5.6, 7].map((r) => r * SHAPE.HW * 0.8);

const CURVED = { pos: [0, 3, 1] as Vec3, target: [0, 0, -2] as Vec3 };
const lerp3 = (a: Vec3, b: Vec3, m: number): Vec3 => [a[0] * (1 - m) + b[0] * m, a[1] * (1 - m) + b[1] * m, a[2] * (1 - m) + b[2] * m];

/** The camera between the flat pose (morph 0, at distance D) and the curved pose (morph 1). */
export const cameraAt = (morph: number, D: number) => ({
  pos: lerp3([0, 0, D], CURVED.pos, morph),
  target: lerp3([0, 0, 0], CURVED.target, morph),
});
