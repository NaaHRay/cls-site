// The Writers' Guild intro: a pencil title on a plaster wall. Canvas 2D, driven by
// one frame number f (1..240 of the 24 fps reference clip). Numbers come from reff/look-plan.md.
// Layout is in "local space" (the reference at camera scale 1.0, 1280 x 720); everything that scales with
// the slow pull-back is drawn inside one transform. The wall plate stays in screen space.
import { canvasDpr } from "@/lib/device";
export const FRAMES = 240;
export const FPS = 24;

const LW = 1280, LH = 720;
const O = { x: 640, y: 346 }; // pull-back origin
const END_S = 0.76; // camera scale at the last frame
const scaleAt = (f: number) => (f <= 61 ? 1 : 1 - (1 - END_S) * Math.min(1, (f - 61) / 179));
/** A point measured on the last frame (scale 0.76) -> local space. */
const L = (x: number, y: number): [number, number] => [O.x + (x - O.x) / END_S, O.y + (y - O.y) / END_S];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => (t => t * t * (3 - 2 * t))(clamp(v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rad = (d: number) => (d * Math.PI) / 180;
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const canvasOf = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
};

// ---------- title ----------
const FONT = '"Barlow Semi Condensed"';
const CAP = 148; // cap height, px
// [outline starts, fill finished] per letter (frames, +-2)
const ROWS = [
  { text: "WRITERS", base: 318, at: [[13, 19], [19, 25], [23, 29], [25, 31], [27, 33], [31, 37], [35, 43]] },
  { text: "GUILD", base: 520, at: [[39, 47], [43, 51], [49, 55], [53, 59], [57, 65]] },
];
type Letter = { x0: number; x1: number; y0: number; y1: number; a: number; b: number };

function hatch(g: CanvasRenderingContext2D, box: [number, number, number, number], rnd: () => number) {
  const [x0, y0, x1, y1] = box;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 10;
  const d = { x: Math.cos(rad(70)), y: -Math.sin(rad(70)) }, n = { x: -d.y, y: d.x };
  g.lineCap = "round";
  for (let k = -R; k < R; k += 2.8 + rnd() * 0.5) {
    for (let s = -R; s < R; ) {
      const len = 14 + rnd() * 40;
      if (rnd() < 0.92) {
        const ox = cx + n.x * k, oy = cy + n.y * k;
        g.beginPath();
        g.moveTo(ox + d.x * s, oy + d.y * s);
        g.lineTo(ox + d.x * (s + len), oy + d.y * (s + len));
        g.lineWidth = 2.4 + rnd() * 1.0;
        g.strokeStyle = `rgba(40,37,28,${0.7 + rnd() * 0.25})`;
        g.stroke();
      }
      s += len + rnd() * 7;
    }
  }
}

function buildTitle(q: number) {
  const mk = () => {
    const c = canvasOf(LW * q, LH * q);
    const g = c.getContext("2d")!;
    g.scale(q, q);
    return { c, g };
  };
  const outline = mk(), fill = mk(), tmp = mk();
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = `700 100px ${FONT}`;
  const size = (CAP / probe.measureText("H").actualBoundingBoxAscent) * 100;
  const font = `700 ${size}px ${FONT}`;
  const rnd = rng(11);
  const letters: Letter[] = [];
  for (const row of ROWS) {
    probe.font = font;
    const width = probe.measureText(row.text).width;
    const startX = row.text === "WRITERS" ? 641 - width / 2 : 372;
    const top = row.base - CAP;
    // dark fill: hatch strokes clipped to the glyphs
    tmp.g.clearRect(0, 0, LW, LH);
    tmp.g.globalCompositeOperation = "source-over";
    tmp.g.fillStyle = "rgba(47,44,34,0.5)";
    tmp.g.fillRect(startX - 10, top - 14, width + 20, CAP + 28);
    hatch(tmp.g, [startX - 10, top - 14, startX + width + 10, row.base + 14], rnd);
    tmp.g.globalCompositeOperation = "destination-in";
    tmp.g.font = font;
    tmp.g.textBaseline = "alphabetic";
    tmp.g.fillStyle = "#000";
    tmp.g.fillText(row.text, startX, row.base);
    tmp.g.globalCompositeOperation = "source-over";
    fill.g.drawImage(tmp.c, 0, 0, LW * q, LH * q, 0, 0, LW, LH);
    // outlines
    for (const [g, w, col, ox, oy] of [
      [fill.g, 3.4, "rgba(40,37,28,0.95)", 0, 0],
      [fill.g, 1.6, "rgba(47,44,34,0.5)", 0.9, -0.7],
      [outline.g, 1.2, "rgba(120,112,96,0.6)", -1.2, 0.8],
      [outline.g, 1.1, "rgba(120,112,96,0.5)", 1.1, -0.9],
    ] as [CanvasRenderingContext2D, number, string, number, number][]) {
      g.font = font;
      g.lineWidth = w;
      g.lineJoin = "round";
      g.strokeStyle = col;
      g.strokeText(row.text, startX + ox, row.base + oy);
    }
    // construction ticks + letter spans
    const g = outline.g;
    g.strokeStyle = "rgba(70,64,52,0.35)";
    g.lineWidth = 1;
    [...row.text].forEach((_, i) => {
      probe.font = font;
      const x0 = startX + probe.measureText(row.text.slice(0, i)).width;
      const x1 = startX + probe.measureText(row.text.slice(0, i + 1)).width;
      const xs = [x0 + 3, x1 - 3];
      g.beginPath();
      for (const y of [top, row.base]) {
        g.moveTo(x0 - 6, y);
        g.lineTo(x0 + 8, y);
        g.moveTo(x1 - 8, y);
        g.lineTo(x1 + 6, y);
      }
      for (const x of xs) {
        g.moveTo(x, top - 8);
        g.lineTo(x, top + 4);
        g.moveTo(x, row.base - 4);
        g.lineTo(x, row.base + 8);
      }
      g.stroke();
      letters.push({ x0: x0 - 8, x1: x1 + 8, y0: top - 14, y1: row.base + 14, a: row.at[i][0], b: row.at[i][1] });
    });
  }
  return { outline: outline.c, fill: fill.c, letters, q };
}

// ---------- quill ----------
const sample = (p0: [number, number], c: [number, number], p1: [number, number], n: number) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]] as [number, number];
  });
const WRITE0 = 13, PER = 5; // first letter starts at f13, then 5 frames per letter

// The quill from the reference, with its nib at `at` (default: where the clip rests it).
const QNIB = L(725, 413), QTIP = L(810, 301);
const QLEAN = Math.atan2(QTIP[0] - QNIB[0], QNIB[1] - QTIP[1]); // how far the feather leans right of upright
const QLEN = Math.hypot(QTIP[0] - QNIB[0], QTIP[1] - QNIB[1]);
let qFill: { c: HTMLCanvasElement; x: number; y: number; w: number; h: number } | null = null;
// nib at `at`, turned by `rot` and scaled by `sc` about the nib
function drawQuill(g: CanvasRenderingContext2D, alpha: number, drop: number, at: [number, number], rot = 0, sc = 1, wide = 1) {
  const nib = QNIB, tip = QTIP, dropAt = L(725, 437);
  g.save();
  g.translate(at[0], at[1]);
  g.rotate(rot);
  g.scale(sc, sc);
  g.rotate(QLEAN); // widen across the feather's own axis, not the screen's
  g.scale(wide, 1);
  g.rotate(-QLEAN);
  g.translate(-nib[0], -nib[1]);
  g.globalAlpha = alpha;
  g.lineCap = "round";
  g.lineJoin = "round";
  const left = sample(nib, L(715, 345), tip, 20), right = sample(nib, L(760, 385), tip, 20);
  const vane = new Path2D();
  left.forEach(([x, y], i) => (i ? vane.lineTo(x, y) : vane.moveTo(x, y)));
  right.reverse().forEach(([x, y]) => vane.lineTo(x, y));
  vane.closePath();
  right.reverse();
  // the vane gets the same hatched graphite fill as the letters (built once, clipped to the feather)
  if (!qFill) {
    const pts = [...left, ...right], x = Math.min(...pts.map((p) => p[0])) - 6, y = Math.min(...pts.map((p) => p[1])) - 6;
    const w = Math.max(...pts.map((p) => p[0])) + 6 - x, h = Math.max(...pts.map((p) => p[1])) + 6 - y, c = canvasOf(w * 2, h * 2), cg = c.getContext("2d")!;
    cg.scale(2, 2);
    cg.translate(-x, -y);
    cg.fillStyle = "rgba(47,44,34,0.5)";
    cg.fillRect(x, y, w, h);
    hatch(cg, [x, y, x + w, y + h], rng(5));
    qFill = { c, x, y, w, h };
  }
  g.save();
  g.clip(vane);
  g.drawImage(qFill.c, qFill.x, qFill.y, qFill.w, qFill.h);
  g.restore();
  g.strokeStyle = "rgba(40,37,28,0.95)";
  g.lineWidth = 3.4;
  g.stroke(vane);
  // spine and barbs, picked out lightly against the dark vane
  const spine = sample(nib, L(735, 360), tip, 20);
  g.strokeStyle = "rgba(190,180,160,0.55)";
  g.lineWidth = 1.4;
  g.beginPath();
  spine.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 3; i < 19; i++) {
    const [sx, sy] = spine[i], [lx, ly] = left[i], [rx, ry] = right[i];
    g.moveTo(sx, sy);
    g.lineTo(lerp(sx, lx, 0.8), lerp(sy, ly, 0.8) + 4);
    g.moveTo(sx, sy);
    g.lineTo(lerp(sx, rx, 0.7), lerp(sy, ry, 0.7) + 3);
  }
  g.stroke();
  // nib
  g.fillStyle = "rgba(40,37,28,0.95)";
  g.beginPath();
  g.moveTo(nib[0] - 6, nib[1] - 14);
  g.lineTo(nib[0] + 6, nib[1] - 14);
  g.lineTo(nib[0], nib[1] + 10);
  g.closePath();
  g.fill();
  g.restore();
  // ink drop
  if (drop > 0) {
    g.save();
    g.globalAlpha = drop;
    g.fillStyle = "#1c1a14";
    g.beginPath();
    g.moveTo(dropAt[0], dropAt[1] - 12);
    g.bezierCurveTo(dropAt[0] + 3, dropAt[1] - 4, dropAt[0] + 9, dropAt[1] + 2, dropAt[0], dropAt[1] + 12);
    g.bezierCurveTo(dropAt[0] - 9, dropAt[1] + 2, dropAt[0] - 3, dropAt[1] - 4, dropAt[0], dropAt[1] - 12);
    g.fill();
    g.fillStyle = "rgba(255,245,220,0.5)";
    g.beginPath();
    g.ellipse(dropAt[0] - 2.5, dropAt[1] + 2, 1.2, 2.4, 0, 0, 7);
    g.fill();
    g.restore();
  }
}

// ---------- scene ----------
export function createPinboard(canvas: HTMLCanvasElement, plate: HTMLImageElement) {
  const g = canvas.getContext("2d")!;
  const dustR = rng(21);
  const dust = Array.from({ length: 12 }, () => ({ x: dustR(), y: dustR() * 0.5, p: dustR() * 6.28, s: 0.6 + dustR() * 0.8 }));
  const noise = canvasOf(128, 128);
  {
    const ng = noise.getContext("2d")!, id = ng.createImageData(128, 128), nr = rng(5);
    for (let i = 0; i < id.data.length; i += 4) {
      id.data.fill(128 + (nr() - 0.5) * 70, i, i + 3);
      id.data[i + 3] = 255;
    }
    ng.putImageData(id, 0, 0);
  }
  let w = 1, h = 1, dpr = 1, u = 1, cover = 1, ox = 0, oy = 0;
  let title: ReturnType<typeof buildTitle> | undefined;

  function resize() {
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    dpr = canvasDpr(2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    cover = Math.max(w / LW, h / LH);
    u = Math.min(cover, w / (h > w ? 800 : 1000));
    ox = w / 2;
    oy = h / 2 - (360 - O.y) * u;
    const q = Math.min(2, Math.max(1, Math.ceil(u * dpr)));
    if (!title || title.q !== q) title = buildTitle(q);
  }

  function draw(f: number) {
    if (!title) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingQuality = "high";
    // wall
    g.drawImage(plate, (w - LW * cover) / 2, (h - LH * cover) / 2, LW * cover, LH * cover);

    // everything that rides the pull-back
    const k = u * scaleAt(f);
    g.save();
    g.translate(ox, oy);
    g.scale(k, k);
    g.translate(-O.x, -O.y);


    // Title: the quill writes every letter but the I of GUILD, one at a time. Then it hops into the gap,
    // pushes the letters either side apart, and stands there as the I.
    const IDX = 9, LS = title.letters, IL = LS[IDX];
    const wI = IL.x1 - IL.x0 - 16, iCx = (IL.x0 + IL.x1) / 2, iBase = IL.y1 - 14;
    const wEnd = WRITE0 + (LS.length - 1) * PER, hop = clamp((f - wEnd) / 14), push = smooth((f - wEnd - 8) / 8);
    let tip = null as [number, number] | null;
    for (const [i, l] of LS.entries()) {
      if (i === IDX) continue;
      const dx = i < IDX ? (i > 6 ? (wI / 2) * (1 - push) : 0) : (-wI / 2) * (1 - push); // GUILD closes up around the missing I
      const a = WRITE0 + (i > IDX ? i - 1 : i) * PER, po = clamp((f - a) / PER);
      for (const [layer, p] of [[title.outline, po], [title.fill, clamp((f - a - 2) / PER)]] as const) {
        if (p <= 0) continue;
        const sw = (l.x1 - l.x0) * p, q = title.q;
        g.drawImage(layer, l.x0 * q, l.y0 * q, sw * q, (l.y1 - l.y0) * q, l.x0 + dx, l.y0, sw, l.y1 - l.y0);
      }
      if (po > 0) tip = [dx + l.x0 + (l.x1 - l.x0) * po, l.y1 - 14 - CAP * (0.5 + 0.5 * Math.sin(po * Math.PI * 3))];
    }
    if (f > WRITE0 - 3) {
      const from = tip ?? ([LS[0].x0 + 4, LS[0].y1 - 14] as [number, number]);
      const e = smooth(hop), bounce = Math.abs(Math.sin(hop * Math.PI * 2)) * 36 * (1 - hop * 0.4);
      const at: [number, number] = f > wEnd ? [lerp(from[0], iCx, e), lerp(from[1], iBase, e) - bounce] : from;
      drawQuill(g, smooth((f - WRITE0 + 3) / 3), 0, at, -QLEAN * e, lerp(1, (CAP * 0.96) / QLEN, e), lerp(1, 1.3, e));
    }

    g.restore();

    // dust and grain
    g.fillStyle = "#fff3d8";
    for (const d of dust) {
      g.globalAlpha = 0.45;
      g.beginPath();
      g.arc((d.x + Math.sin(f / 90 + d.p) * 0.01) * w, (d.y + ((f / 2400) * d.s) % 0.05) * h, 1.2 * u + 0.4, 0, 7);
      g.fill();
    }
    g.globalAlpha = 0.07;
    g.globalCompositeOperation = "overlay";
    g.fillStyle = g.createPattern(noise, "repeat")!;
    g.save();
    g.translate(Math.floor(Math.random() * 128), Math.floor(Math.random() * 128));
    g.fillRect(-128, -128, w + 256, h + 256);
    g.restore();
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
  }

  resize();
  return { draw, resize };
}
