// The flight itself: the wheel of pages (WebGL2), the void round it (2D canvas) and the clock. It knows nothing of the
// page, so it runs in a worker (engine.worker.ts) and the page can load at full tilt without the wheel missing a
// frame; where a browser can't do that, driver.ts runs this same code on the page's own thread.
import { SECTIONS } from "@/lib/sections";
import { boxesFor } from "@/lib/skeletons";
import { HW, TIMING, bend, camera, morphAt, planFlight, project, spin, topSpeed, viewFor, wrap, type Plan, type View } from "./math";
import { FRAG, VERT } from "./shaders";

export type In =
  | { type: "begin"; from: number; to: number; w: number; h: number; dpr: number; ground: string; ink: string } // the click
  | { type: "picture"; index: number; bitmap: ImageBitmap | null } // the page being left; null: do without one
  | { type: "go"; freezeEnd?: boolean }
  | { type: "target"; bitmap: ImageBitmap | null } // the page arrived; null: it is up, but there is no picture of it
  | { type: "release" } // tests: go on from freezeEnd
  | { type: "stop" };
export type Out =
  | { type: "ready" }
  | { type: "failed"; why: string }
  | { type: "drawn" } // the first frame (the page being left, flat) is on the canvas
  | { type: "flat" } // uncurling onto the target
  | { type: "frozen" }
  | { type: "done"; picture: boolean; textures: number; fps: number; worst: number }; // picture: it landed on the page's own picture, so the swap can't be seen

type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const N = SECTIONS.length, ROWS = 40;
const PAPER = (a: number) => `rgba(245,241,234,${a.toFixed(3)})`;

const scratch = (w: number, h: number): Canvas => (typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h }));

/** A page's skeleton as a picture (the same boxes <Skeleton> draws). Half size: it is only grey blocks. */
function skeleton(path: string, w: number, h: number, ground: string, ink: string) {
  const c = scratch(Math.round(w / 2), Math.round(h / 2)), g = c.getContext("2d") as Ctx2D;
  const { bg, fg, boxes } = boxesFor(path, w < 768);
  g.fillStyle = bg ?? ground;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg ?? ink;
  g.globalAlpha = 0.13;
  for (const [x, y, bw, bh, r = 6] of boxes) {
    const W = (bw / 100) * c.width, H = (bh / 100) * c.height;
    g.beginPath();
    g.roundRect((x / 100) * c.width, (y / 100) * c.height, W, H, Math.min(r / 2, W / 2, H / 2));
    g.fill();
  }
  return c;
}

export function createEngine(canvas: Canvas, back: Canvas, emit: (m: Out) => void) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "high-performance" }) as WebGL2RenderingContext | null;
  const g = back.getContext("2d", { alpha: false }) as Ctx2D | null;
  if (!gl || !g) throw new Error("no WebGL2 for the page wheel");

  const prog = gl.createProgram()!;
  for (const [kind, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`page wheel shaders: ${gl.getProgramInfoLog(prog)}`);
  gl.useProgram(prog);
  const U = Object.fromEntries(["uVP", "uOff", "uH", "uHW", "uK", "uMorph", "uBlur", "uFast"].map((n) => [n, gl.getUniformLocation(prog, n)]));
  // One sheet, ROWS strips tall, drawn once per page.
  const uv: number[] = [];
  for (let j = 0; j <= ROWS; j++) uv.push(0, j / ROWS, 1, j / ROWS);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, "aUV");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.frontFace(gl.CW); // the strip runs down the page
  gl.uniform1f(U.uHW, HW);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");

  // Pictures of pages already seen (the last three), for the wheel to show instead of their skeletons.
  const seen = new Map<number, ImageBitmap>();
  let seenKey = "";
  const keep = (i: number, b: ImageBitmap) => {
    if (seen.get(i) !== b) seen.get(i)?.close();
    seen.delete(i);
    seen.set(i, b);
    for (const [k, v] of seen) if (seen.size > 3) (v.close(), seen.delete(k));
  };

  const textures: (WebGLTexture | null)[] = Array(N).fill(null);
  function put(i: number, src: ImageBitmap | Canvas) {
    if (textures[i]) gl!.deleteTexture(textures[i]);
    gl!.bindTexture(gl!.TEXTURE_2D, (textures[i] = gl!.createTexture()));
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA8, gl!.RGBA, gl!.UNSIGNED_BYTE, src as TexImageSource);
    gl!.generateMipmap(gl!.TEXTURE_2D);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    if (aniso) gl!.texParameterf(gl!.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }

  let v: View = viewFor(1, 1, N), dpr = 1;
  let plan: Plan | undefined, want: Extract<In, { type: "begin" }> | undefined;
  let raf = 0, t = 0, last = 0, flatAt = Infinity, slow = 0, frames = 0, spent = 0, worst = 0;
  let arrived = false, pictured = false, extended = false, freezeEnd = false;

  function size(d: number) {
    dpr = d;
    for (const c of [canvas, back]) (c.width = Math.round(v.w * d)), (c.height = Math.round(v.h * d));
  }

  function draw(pos: number, morph: number, speed: number) {
    const fast = Math.min(1, speed / topSpeed(N)), k = morph / v.R;
    // It passes the camera from one side to the other as it turns.
    const along = plan ? Math.min(1, Math.max(0, (t - TIMING.spinAt) / (plan.restAt - TIMING.spinAt))) : 0;
    const yaw = (plan?.dir ?? 1) * (0.62 - 1.15 * (along * along * (3 - 2 * along)));
    const cam = camera(v, morph, yaw);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.uniformMatrix4fv(U.uVP, false, cam);
    gl!.uniform1f(U.uH, v.H);
    gl!.uniform1f(U.uK, k);
    gl!.uniform1f(U.uMorph, morph);
    gl!.uniform1f(U.uFast, fast);
    gl!.uniform1f(U.uBlur, (speed / 60) * 1.2);
    for (let i = 0; i < N; i++) {
      const off = wrap(i - pos, N);
      if (!textures[i] || (morph < 1e-3 && Math.abs(off) >= 1)) continue;
      gl!.uniform1f(U.uOff, off);
      gl!.bindTexture(gl!.TEXTURE_2D, textures[i]);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, (ROWS + 1) * 2);
    }
    drawVoid(cam, pos, k, morph, fast);
  }

  // Behind the wheel: its rails with a tick every quarter page, two hoops further out, rings on the floor, page names.
  function drawVoid(cam: Float32Array, pos: number, k: number, morph: number, fast: number) {
    const c = g!, { w, h, H, R } = v;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalAlpha = 1;
    c.fillStyle = "#070606";
    c.fillRect(0, 0, w, h);
    if (morph < 0.002) return;
    c.globalAlpha = morph;
    c.lineWidth = 1;
    // a glow behind it, hotter with speed
    const glow = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.62);
    glow.addColorStop(0, `rgba(176,34,52,${(0.2 + 0.3 * fast).toFixed(3)})`);
    glow.addColorStop(0.55, `rgba(95,14,26,${(0.1 + 0.16 * fast).toFixed(3)})`);
    glow.addColorStop(1, "rgba(7,6,6,0)");
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);
    const path = (n: number, point: (i: number) => [number, number] | null) => {
      let on = false;
      for (let i = 0; i <= n; i++) {
        const p = point(i);
        if (p) on ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]);
        on = !!p;
      }
    };
    const rim = (x: number, s: number, out = 0): [number, number] | null => { // a point beside the strip, `out` off its face
      const [y, z] = bend(s, k), a = s * k;
      return project(cam, v, x, y - Math.sin(a) * out, z + Math.cos(a) * out);
    };
    for (const side of [-1, 1]) {
      c.strokeStyle = PAPER(0.5);
      c.beginPath();
      path(120, (i) => rim(side * HW * 1.05, (i / 120 - 0.5) * N * H));
      c.stroke();
      c.strokeStyle = PAPER(0.6);
      c.beginPath();
      for (let q = 0; q < N * 4; q++) {
        const s = wrap(q / 4 - 0.5 - pos, N) * H, a = rim(side * HW * 1.05, s), b = rim(side * HW * (q % 4 ? 1.08 : 1.13), s);
        if (a && b) (c.moveTo(a[0], a[1]), c.lineTo(b[0], b[1]));
      }
      c.stroke();
      // the hoop turns the other way, slower
      c.strokeStyle = PAPER(0.3);
      const ro = R * 1.16, turn = (-pos / N) * Math.PI * 0.8;
      c.beginPath();
      path(96, (i) => { const a = (i / 96) * Math.PI * 2; return project(cam, v, side * HW * 1.42, Math.sin(a) * ro, Math.cos(a) * ro - R); });
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2 + turn, m = i % 4 ? 1.03 : 1.07;
        const p = project(cam, v, side * HW * 1.42, Math.sin(a) * ro, Math.cos(a) * ro - R), q = project(cam, v, side * HW * 1.42, Math.sin(a) * ro * m, Math.cos(a) * ro * m - R);
        if (p && q) (c.moveTo(p[0], p[1]), c.lineTo(q[0], q[1]));
      }
      c.stroke();
    }
    [1.3, 1.7, 2.2, 2.9].forEach((r, i) => {
      c.strokeStyle = PAPER(0.32 - i * 0.06);
      c.beginPath();
      path(96, (j) => { const a = (j / 96) * Math.PI * 2; return project(cam, v, Math.cos(a) * R * r, -1.22 * R, Math.sin(a) * R * r - R); });
      c.stroke();
    });
    // Names only once they can be read.
    if (fast < 0.35) {
      c.font = "500 12px Montserrat, system-ui, sans-serif";
      c.textAlign = "left";
      SECTIONS.forEach((sec, i) => {
        const s = wrap(i - pos, N) * H, face = Math.cos(s * k), p = face > 0.3 ? rim(HW * 1.2, s) : null;
        if (!p) return;
        c.fillStyle = PAPER(0.8 * (1 - fast / 0.35) * (face - 0.3));
        c.fillText(sec.label, p[0], p[1]);
      });
    }
    c.globalAlpha = 1;
  }

  function end() {
    cancelAnimationFrame(raf);
    raf = 0;
    textures.forEach((x, i) => x && (gl!.deleteTexture(x), (textures[i] = null)));
    plan = want = undefined;
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = (now - last) / 1000;
    last = now;
    frames++;
    spent += dt;
    worst = Math.max(worst, dt);
    // On the page's own thread a long stall holds the wheel instead of skipping ahead.
    t += Math.min(dt, 0.05);
    slow = dt > 0.025 ? slow + 1 : 0;
    if (slow >= 10 && dpr > 1) (size(1), (slow = 0));
    const p = plan!;
    if (!arrived && !extended && t >= p.brakeAt) (extended = true), (plan = planFlight(p.from, p.to, N, 1));
    const rest = plan!.restAt;
    if (flatAt === Infinity && t >= rest - TIMING.overlap && (arrived || t >= rest + TIMING.hold)) {
      flatAt = t;
      emit({ type: "flat" });
    }
    if (t >= flatAt + TIMING.flat) {
      t = flatAt + TIMING.flat;
      draw(p.to, 0, 0);
      cancelAnimationFrame(raf);
      raf = 0;
      if (freezeEnd) return emit({ type: "frozen" });
      return finish();
    }
    const s = spin(plan!, t);
    draw(s.pos, morphAt(t, flatAt), s.speed);
  }

  function finish() {
    const picture = pictured, fps = Math.round(frames / Math.max(0.001, spent));
    // one more frame, so the flat page is on the screen before the canvas goes
    requestAnimationFrame(() => {
      end();
      emit({ type: "done", picture, textures: textures.filter(Boolean).length, fps, worst: Math.round(worst * 1000) });
    });
  }

  function handle(m: In) {
    switch (m.type) {
      case "begin": {
        end();
        want = m;
        v = viewFor(m.w, m.h, N);
        size(m.dpr);
        const key = `${m.w}x${m.h} ${m.ground}`;
        if (key !== seenKey) (seen.forEach((b) => b.close()), seen.clear(), (seenKey = key)); // old pictures no longer fit
        SECTIONS.forEach((s, i) => put(i, seen.get(i) ?? skeleton(s.path, m.w, m.h, m.ground, m.ink)));
        arrived = pictured = extended = freezeEnd = false;
        t = slow = frames = spent = worst = 0;
        flatAt = Infinity;
        break;
      }
      case "picture":
        if (!want) return m.bitmap?.close();
        if (m.bitmap) (put(m.index, m.bitmap), keep(m.index, m.bitmap));
        draw(want.from, 0, 0);
        requestAnimationFrame(() => emit({ type: "drawn" }));
        break;
      case "go":
        if (!want) return;
        freezeEnd = !!m.freezeEnd;
        plan = planFlight(want.from, want.to, N);
        last = performance.now();
        raf = requestAnimationFrame(frame);
        break;
      case "target":
        if (!plan) return m.bitmap?.close();
        arrived = true;
        if (!m.bitmap) return;
        // Too late to change the page it is already uncurling onto: keep it for next time.
        if (flatAt === Infinity) (put(plan.to, m.bitmap), (pictured = true));
        keep(plan.to, m.bitmap);
        break;
      case "release":
        if (plan && !raf) finish();
        break;
      case "stop":
        end();
    }
  }
  return { handle, dispose: () => (end(), seen.forEach((b) => b.close()), gl.getExtension("WEBGL_lose_context")?.loseContext()) };
}
