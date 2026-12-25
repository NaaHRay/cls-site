// The Writers' Guild scene (three.js 0.165). One value P (0..1) drives everything; see timeline.ts.
// Lights use physical units, so the Study's r128 intensities are multiplied by PI and decay is 0.
import * as THREE from "three";
import { canvasDpr, lowPower } from "@/lib/device";
import { phase, outro, ending, smooth, trackLength, INTRO, OUTRO } from "./timeline";
import { makeBook } from "./book";
import { makeCloud } from "./cloud";
import { makePost, FOG } from "./post";
import type { Project } from "./art";

export type Hud = { hero: number; spread: number; open: boolean; outro: boolean };
type Opts = {
  mobile: boolean;
  still: boolean; // reduced motion: no cloud drift, no parallax, no easing
  onHud: (h: Hud) => void; // only when something changes
  onFrame: (focus: number, outro: number, intro: number, white: number) => void; // every frame, for CSS variables
  cta: () => HTMLElement | null; // the link pinned to spread 5's right page
};

const HERO = new THREE.Vector3(0, 0.2, 0.6);
const EXIT = new THREE.Vector3(-8, 2.6, -5);
// Waiting books sit deep in the fog, past the loose pages: blurred specks until they fly in,
// so the next book stays a surprise.
const IDLE = [
  new THREE.Vector3(-3, 1.5, -44),
  new THREE.Vector3(3.5, -1, -46),
  new THREE.Vector3(-1.5, -2.5, -48),
  new THREE.Vector3(2, 2.5, -50),
];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const TAN = Math.tan(THREE.MathUtils.degToRad(18)); // half of fov 36

export function createScene(canvas: HTMLCanvasElement, projects: Project[], opts: Opts) {
  const { mobile, still } = opts;
  const n = projects.length;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: true }); // readable, for the flythrough snapshot
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor("#2b2724");
  const dpr = canvasDpr(mobile ? 1.25 : 1.5);
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // the check stalls on each shader compile
  renderer.setPixelRatio(dpr);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog("#2b2724", FOG[0], FOG[1]); // same as the clear colour: far things melt into the room
  scene.add(new THREE.AmbientLight(0xe2dbd2, 0.8 * Math.PI)); // bright, near-neutral fill: soft shadows
  const spot = new THREE.SpotLight(0xffeed8, 1.05 * Math.PI, 0, 0.42, 0.45, 0);
  spot.position.set(-4.2, 5, 6.5);
  spot.castShadow = true;
  spot.shadow.mapSize.setScalar(mobile || lowPower ? 1024 : 2048);
  spot.shadow.radius = 5;
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 0.02; // no acne stripes on the near-flat pages
  spot.shadow.camera.near = 1;
  spot.shadow.camera.far = 40;
  scene.add(spot, spot.target);
  // Invisible slotted occluder halfway to the target: it leaves one diagonal band of light.
  const blocker = new THREE.Group();
  const bm = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  for (const s of [-1, 1]) {
    const part = new THREE.Mesh(new THREE.BoxGeometry(9, 3.4, 0.05), bm);
    part.position.y = s * (0.6 + 1.7);
    part.castShadow = true;
    blocker.add(part);
  }
  blocker.position.copy(spot.position).multiplyScalar(0.55);
  blocker.lookAt(spot.position);
  blocker.rotateZ(-1.0);
  scene.add(blocker);

  const cloud = makeCloud(mobile ? 28 : 60, mobile);
  scene.add(cloud.g);
  const books = projects.map(makeBook);
  books.forEach((b) => scene.add(b.root));
  const post = makePost(camera, mobile || lowPower);

  const mouse = { x: 0, y: 0, cx: 0, cy: 0 };
  const onMove = (e: PointerEvent) => {
    mouse.x = (e.clientX / innerWidth - 0.5) * 2;
    mouse.y = -(e.clientY / innerHeight - 0.5) * 2;
  };
  if (!mobile && !still) addEventListener("pointermove", onMove);

  let camZ = 5.6, size = { w: 1, h: 1 };
  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    size = { w, h };
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (h <= 500 && w > h) camera.setViewOffset(w, h, -0.11 * w, 0, w, h); // phones on their side: the book moves right of the title
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camZ = Math.max(5.6, HERO.z + 2.0 / (TAN * camera.aspect)); // narrow screens: step back until the open book fits
    post.resize(w * dpr, h * dpr);
  }
  resize();

  let target = 0, P = 0, time = 0, raf = 0, prev = 0, held = false;
  let warm = false, snap = true, push = 0, sway = 0, swayV = 0, gust = 0; // page physics: see apply()
  let hud: Hud = { hero: -1, spread: 0, open: false, outro: false };
  let ctaShown = false;
  const v = new THREE.Vector3();

  function apply(dt: number) {
    const P0 = P;
    P = still ? target : P + (target - P) * (1 - Math.exp(-6 * dt));
    const move = still || snap ? 0 : dt; // 0: no physics, straight to the pose
    snap = false;
    gust += ((move ? (P - P0) / dt : 0) - gust) * (1 - Math.exp(-5 * dt)); // scroll wind, in tracks per second
    push = 0;
    if (!still) time += dt;
    let F = 0, hero = 0, spread = 1, ctaOn = false;
    books.forEach((b, i) => {
      const ph = phase(P, i, n);
      // Waiting books are not drawn at all, except in the very first frame (under the title curtain, and deep in the fog):
      // that readies their shaders and pictures, so nothing stalls when one first flies in.
      b.root.visible = !warm || (ph.exit < 1 && ph.approach > 0);
      const h = ph.approach * (1 - ph.back);
      b.root.position.copy(IDLE[i]).lerp(HERO, ph.approach).lerp(EXIT, ph.exit).lerp(IDLE[i], ph.back);
      b.root.scale.setScalar(1 - 0.35 * ph.exit);
      const spin = Math.sin(time * 0.3 + i) * 0.5 * (1 - h);
      b.pose.rotation.set((-0.1 - 0.4 * ph.tilt) * h, spin + (0.05 + sway) * h, (0.035 - sway * 0.35) * h);
      push += b.set(ph.angle, ph.leaves, b.root.visible ? move : 0, time, Math.min(1, 0.25 + Math.abs(gust) * 6)) * ph.focus;
      if (ph.focus > F) (F = ph.focus), (hero = i), (spread = ph.spread);
      if (ph.focus > 0.9 && ph.spread === 5 && ph.angle > 0.95) {
        b.root.updateMatrixWorld(true);
        v.copy(b.ctaPoint);
        b.pose.localToWorld(v);
        ctaOn = true;
      }
    });
    // The book gives under its pages: each turn rocks it on a soft spring.
    if (move) {
      swayV += (-60 * sway - 7 * swayV - push * 0.14) * dt;
      sway += swayV * dt;
    }
    warm = true;
    const O = outro(P, n);
    if (F < 0.01) hero = O > 0 ? n - 1 : 0;
    const next: Hud = { hero, spread, open: F > 0.5, outro: O > 0.5 };
    if (next.hero !== hud.hero || next.spread !== hud.spread || next.open !== hud.open || next.outro !== hud.outro) opts.onHud((hud = next));
    const E = ending(P, n);
    // intro text only until the first book arrives; the page whites out over the last fifth of the ending
    opts.onFrame(F, O, 1 - phase(P, 0, n).approach, smooth((E - 0.8) / 0.2));

    // Scroll stops pushing the tunnel once the ending starts, so pages gather from where they are.
    cloud.update(time, F, Math.min(P, (INTRO + n + OUTRO) / trackLength(n)), camZ, E, { dt: move, gust, push, x: mouse.cx, y: mouse.cy, aspect: camera.aspect });
    post.u.uFocus.value = lerp(9 * (camZ / 5.6), (camZ - HERO.z) * 0.96, F);
    post.u.uTime.value = time;
    mouse.cx += (mouse.x - mouse.cx) * 0.06;
    mouse.cy += (mouse.y - mouse.cy) * 0.06;
    camera.position.set(mouse.cx * 0.8, mouse.cy * 0.45, camZ); // enough sway for near and far pages to slide apart
    camera.lookAt(0, 0, -1);

    const el = opts.cta();
    if (el) {
      if (ctaOn) {
        camera.updateMatrixWorld();
        v.project(camera);
        el.style.transform = `translate(${((v.x + 1) / 2) * size.w}px, ${((1 - v.y) / 2) * size.h}px) translate(-50%, -50%)`;
      }
      if (ctaOn !== ctaShown) el.dataset.show = String((ctaShown = ctaOn));
    }
  }

  let ready: Promise<unknown> | undefined, wanted = false;
  function frame(t: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - prev) / 1000 || 0.016);
    prev = t;
    apply(dt);
    post.render(renderer, scene, camera);
    if (held) (cancelAnimationFrame(raf), (raf = 0)); // a flight is on screen: keep this frame (components/fly/hold.ts)
  }

  return {
    setP: (p: number) => (target = Math.min(1, Math.max(0, p))),
    jump: (p: number) => ((snap = true), (target = P = Math.min(1, Math.max(0, p)))),
    resize,
    // The first start waits for the shaders, built in the background: built by the first frame, they would stop
    // everything for half a second (a page-change flight on screen included).
    start: () => {
      wanted = true;
      (ready ??= post.compile(renderer, scene, camera)).then(() => {
        if (wanted && !raf) (prev = performance.now()), (raf = requestAnimationFrame(frame));
      });
    },
    /** While held, start() draws one frame and stops. */
    hold: (on: boolean) => void (held = on),
    stop: () => {
      wanted = false;
      cancelAnimationFrame(raf);
      raf = 0;
    },
    async dispose() {
      wanted = false;
      cancelAnimationFrame(raf);
      raf = 0;
      removeEventListener("pointermove", onMove);
      await ready; // three still polls the materials until they are built
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        [m.material].flat().forEach((x) => {
          (x as THREE.MeshStandardMaterial | undefined)?.map?.dispose();
          x?.dispose();
        });
      });
      post.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // dispose() alone keeps the context; navigation would pile them up
    },
  };
}
