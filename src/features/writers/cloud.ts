// Loose pages in a deep tunnel around the view axis. They flow toward the camera with time and with
// scroll, so near pages sweep past fast and far ones crawl: that speed difference is the depth.
// Each page keeps a minimum distance from the axis, so it leaves the frame before it wraps to the back.
// Focus F widens the tunnel so the hero book stays clear.
import * as THREE from "three";
import { backPage, glyphPage, GLYPH_COUNT, PAPER } from "./art";
import { smooth } from "./timeline";

const NEAR = 1.8; // closest distance to the camera before a page wraps to the back
const DEPTH = 32; // tunnel length
const FLOW = 0.35; // idle drift, units per second
const SCROLL = 48; // units travelled over the whole scroll

export function makeCloud(count: number, mobile: boolean) {
  const [sx, sy] = mobile ? [0.3, 0.6] : [1, 0.65]; // tunnel shape follows the screen: wide on desktop, tall on phones
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(0.5, 0.68);
  const backs = [0, 1, 2].map((i) => new THREE.MeshStandardMaterial({ map: backPage(i), roughness: 0.9, side: THREE.BackSide }));
  const fronts = Array.from({ length: GLYPH_COUNT }, (_, i) => new THREE.MeshStandardMaterial({ map: glyphPage(i), roughness: 0.9 }));
  const pages = Array.from({ length: count }, (_, i) => {
    const r = (n: number) => Math.abs(Math.sin(i * 91.7 + n * 17.3) * 43758.5453) % 1;
    const p = new THREE.Group();
    for (const m of [fronts[i % GLYPH_COUNT], backs[i % 3]]) {
      const mesh = new THREE.Mesh(geo, m);
      mesh.receiveShadow = true;
      p.add(mesh);
    }
    p.scale.setScalar(0.7 + r(8) * 0.6);
    g.add(p);
    const th = r(2) * Math.PI * 2, rho = 1.4 + Math.sqrt(r(3)) * 10; // sqrt: even spread over the disc, not a clump on the axis
    return { p, cx: Math.cos(th) * rho * sx, cy: Math.sin(th) * rho * sy, d0: (i / count) * DEPTH + r(1), ph: r(5) * 6.28, v: 0.15 + r(6) * 0.25, t: r(7) * 6 };
  });
  // A few pages close to the screen, spaced around the frame edge. Each circles slowly round its own
  // spot and bobs on a mix of sines, so the float looks random. Lens blur makes them read as near.
  const near = mobile ? 3 : 6, aspect = mobile ? 0.46 : 1.6;
  const floaters = Array.from({ length: near }, (_, k) => {
    const r = (n: number) => Math.abs(Math.sin(k * 57.1 + n * 23.9 + 400) * 43758.5453) % 1;
    const p = new THREE.Group();
    for (const m of [fronts[(k * 5) % GLYPH_COUNT], backs[k % 3]]) {
      const mesh = new THREE.Mesh(geo, m);
      mesh.receiveShadow = true;
      p.add(mesh);
    }
    p.scale.setScalar(0.75 + r(1) * 0.2);
    g.add(p);
    const d = 3.2 + r(2) * 2; // distance from the camera
    // Spots run from bottom-right, over the top, to mid-left: never the bottom-left headline.
    const th = -1.3 + ((k + 0.3 + r(3) * 0.4) / near) * 4.4;
    const hw = d * 0.325 * aspect, hh = d * 0.325; // half the visible frame at that distance
    return {
      p, d,
      cx: Math.cos(th) * hw * 0.85, cy: Math.sin(th) * hh * 0.8,
      rad: 0.25 + r(4) * 0.35, w: (0.25 + r(5) * 0.2) * (r(6) > 0.5 ? 1 : -1),
      ph: r(7) * 6.28, f1: 0.4 + r(8) * 0.4, f2: 0.7 + r(9) * 0.5,
    };
  });

  // Ending: every page in turn leaves its orbit for a loose stack in the middle, facing the camera,
  // then the whole stack rushes at the lens until one page fills the screen.
  const all = [...floaters, ...pages].map((c) => c.p);
  // The last page to land sits on top and fills the screen: make it a blank sheet.
  (all[all.length - 1].children[0] as THREE.Mesh).material = new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.9 });
  const jit = all.map((_, k) => ({
    x: Math.sin(k * 12.9) * 0.08,
    y: Math.sin(k * 7.3) * 0.06,
    q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.sin(k * 4.1) * 0.25)),
  }));
  const stack = new THREE.Vector3(), tmp = new THREE.Vector3();

  return {
    g,
    update(time: number, F: number, P: number, camZ: number, E: number) {
      for (const c of floaters) {
        const a = c.ph + time * c.w, t = time + c.ph;
        const push = 1 + 0.8 * F; // out to the frame edge while a book is open
        c.p.position.set(
          c.cx * push + Math.cos(a) * c.rad + Math.sin(t * c.f1) * 0.12,
          c.cy * push + Math.sin(a) * c.rad + Math.sin(t * c.f2 + 1.3) * 0.1,
          camZ - c.d + Math.sin(t * c.f1 * 0.6) * 0.3,
        );
        c.p.rotation.set(0.7 * Math.sin(t * 0.45), c.ph + time * c.w * 0.8, 0.5 * Math.sin(t * c.f2 * 0.5));
      }
      for (const c of pages) {
        const a = time * c.v + c.ph;
        const d = NEAR + ((((c.d0 - time * FLOW - P * SCROLL) % DEPTH) + DEPTH) % DEPTH);
        const w = 1 + 0.5 * F;
        c.p.position.set(c.cx * w + Math.sin(a) * 0.3, c.cy * w + Math.sin(a * 0.8 + c.ph) * 0.3, camZ - d);
        c.p.rotation.set(time * c.v * 3 + c.t, time * c.v * 2 + c.t * 2, Math.sin(a) * 0.6);
      }
      if (E <= 0) return;
      // E 0..0.55: pages arrive one by one (each takes 0.12). 0.55..0.85: the stack flies at the lens.
      const fly = smooth((E - 0.55) / 0.3);
      stack.set(0, 0.1 * (1 - fly), camZ - (6 + (0.4 - 6) * fly));
      all.forEach((p, k) => {
        const gk = smooth((E - (k / all.length) * 0.43) / 0.12);
        if (!gk) return;
        const j = jit[k];
        tmp.set(stack.x + j.x * (1 - fly), stack.y + j.y * (1 - fly), stack.z + k * 0.002); // later pages land on top
        p.position.lerp(tmp, gk);
        p.quaternion.slerp(j.q, gk);
      });
    },
  };
}
