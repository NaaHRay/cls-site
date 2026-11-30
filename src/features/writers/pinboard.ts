// The Writers Guild intro: a pencil title on a plaster wall, four notes pinned on. Canvas 2D, driven by
// one frame number f (1..240 of the 24 fps reference clip). Numbers come from reff/look-plan.md.
// Layout is in "local space" (the reference at camera scale 1.0, 1280 x 720); everything that scales with
// the slow pull-back is drawn inside one transform. The wall plate and the shelf stay in screen space.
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
const back = (v: number) => { // ease-out with a small overshoot
  const t = clamp(v) - 1;
  return 1 + 2.2 * t * t * t + 1.2 * t * t;
};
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

// ---------- quill, arrows ----------
const sample = (p0: [number, number], c: [number, number], p1: [number, number], n: number) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]] as [number, number];
  });
const ARROWS = (
  [
    [[405, 150], [478, 118], [550, 185], 183, 191],
    [[848, 138], [775, 130], [745, 200], 185, 193],
    [[852, 560], [795, 575], [722, 505], 186, 193],
  ] as [[number, number], [number, number], [number, number], number, number][]
).map(([a, c, b, f0, f1]) => ({ pts: sample(L(...a), L(...c), L(...b), 28), f0, f1 }));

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

// ---------- notes ----------
const NW = 237, NH = 296; // 180 x 225 on screen at the last frame
type Leg = { f0: number; f1: number; to: [number, number, number]; ease?: (v: number) => number };
type NoteDef = { tone: number; side: -1 | 1; from: [number, number, number]; legs: Leg[]; pin: [number, number][]; final: [number, number, number] };
const fin = (cx: number, cy: number, rot: number): [number, number, number] => [...L(cx, cy), rot] as [number, number, number];
const NOTES: NoteDef[] = [
  { tone: 0.95, side: -1, final: fin(311, 218, -6), from: [330, -230, 35], legs: [{ f0: 99, f1: 121, to: fin(311, 218, -6) }], pin: [[123, 999]] },
  // the first right note lands mid-right at 145, then swings loose and re-pins lower right at 177
  { tone: 0.95, side: 1, final: fin(965, 514, 9), from: [1180, -230, 45], legs: [{ f0: 121, f1: 145, to: [973, 283, 5] }, { f0: 161, f1: 177, to: fin(965, 514, 9) }], pin: [[147, 161], [179, 999]] },
  { tone: 0.94, side: -1, final: fin(312, 517, -8), from: [150, -250, -60], legs: [{ f0: 147, f1: 161, to: fin(312, 517, -8) }], pin: [[163, 999]] },
  { tone: 0.84, side: 1, final: fin(950, 170, -3), from: [1260, -170, 35], legs: [{ f0: 173, f1: 181, to: fin(950, 170, -3) }], pin: [[183, 999]] },
];

function buildNote(q: number, tone: number) {
  const c = canvasOf(NW * q, NH * q);
  const g = c.getContext("2d")!;
  g.scale(q, q);
  const r = rng(3 + Math.round(tone * 100));
  g.beginPath();
  g.moveTo(0, 5);
  for (let x = 0; x <= NW; x += 5) g.lineTo(x, 4 + Math.sin(x * 0.4) * 1.5 + r() * 1.5);
  g.lineTo(NW, NH - 2);
  g.lineTo(0, NH);
  g.closePath();
  const base = (k: number) => `rgb(${Math.round(214 * tone * k)},${Math.round(201 * tone * k)},${Math.round(170 * tone * k)})`;
  const grad = g.createLinearGradient(0, 0, NW, NH);
  grad.addColorStop(0, base(1.04));
  grad.addColorStop(1, base(0.9));
  g.fillStyle = grad;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = "rgba(0,0,0,0.05)";
  g.fillRect(0, 6, NW, 22); // the torn-off binding strip
  g.strokeStyle = "rgba(105,112,130,0.5)";
  g.lineWidth = 1;
  g.beginPath();
  for (let y = 58; y < NH - 4; y += 13.8) {
    g.moveTo(0, y);
    g.lineTo(NW, y);
  }
  g.stroke();
  g.strokeStyle = "rgba(165,100,90,0.6)";
  g.beginPath();
  g.moveTo(36, 0);
  g.lineTo(36, NH);
  g.stroke();
  g.globalCompositeOperation = "destination-out"; // spiral holes show the wall
  for (let x = 14; x < NW - 8; x += 20) {
    g.beginPath();
    g.arc(x, 16, 4.6, 0, 7);
    g.fill();
  }
  g.restore();
  return c;
}

// sc > 1: the pin is still in the air, coming at the wall from the viewer
function drawPin(g: CanvasRenderingContext2D, x: number, y: number, side: number, a: number, sc = 1) {
  g.save();
  g.translate(x, y);
  g.scale(1.3 * sc, 1.3 * sc);
  g.translate(-x, -y);
  g.globalAlpha = a;
  g.translate(x + side * 29, y + 13); // shadow, thrown away from the middle of the wall
  g.scale(1, 0.45);
  const sh = g.createRadialGradient(0, 0, 0, 0, 0, 24);
  sh.addColorStop(0, "rgba(42,37,28,0.6)");
  sh.addColorStop(1, "rgba(42,37,28,0)");
  g.fillStyle = sh;
  g.beginPath();
  g.arc(0, 0, 24, 0, 7);
  g.fill();
  g.restore();
  g.save();
  g.translate(x, y);
  g.scale(1.3 * sc, 1.3 * sc);
  g.translate(-x, -y);
  g.globalAlpha = a;
  // A push pin: flat round base, a short neck, a tall cylindrical grip with a rounded top, lit from the upper left.
  const cyl = (x0: number, x1: number) => {
    const c = g.createLinearGradient(x0, 0, x1, 0);
    c.addColorStop(0, "#c3c4bf");
    c.addColorStop(0.35, "#a4a5a0");
    c.addColorStop(1, "#5d5e5a");
    return c;
  };
  g.fillStyle = "#4e4f4b"; // base rim, seen from the side
  g.beginPath();
  g.ellipse(x, y + 3, 22, 8.5, 0, 0, 7);
  g.fill();
  g.fillStyle = cyl(x - 22, x + 22);
  g.fillRect(x - 22, y - 1, 44, 4);
  g.fillStyle = "#a9aaa5"; // base top
  g.beginPath();
  g.ellipse(x, y - 1, 22, 8.5, 0, 0, 7);
  g.fill();
  g.fillStyle = cyl(x - 12, x + 12); // neck
  g.beginPath();
  g.moveTo(x - 13, y - 2);
  g.lineTo(x - 9, y - 18);
  g.lineTo(x + 9, y - 18);
  g.lineTo(x + 13, y - 2);
  g.closePath();
  g.fill();
  g.fillStyle = cyl(x - 11, x + 11); // grip
  g.beginPath();
  g.moveTo(x - 11, y - 16);
  g.lineTo(x - 11, y - 44);
  g.quadraticCurveTo(x - 11, y - 52, x, y - 52);
  g.quadraticCurveTo(x + 11, y - 52, x + 11, y - 44);
  g.lineTo(x + 11, y - 16);
  g.quadraticCurveTo(x, y - 11, x - 11, y - 16);
  g.fill();
  g.fillStyle = "rgba(255,255,248,0.45)"; // highlight down the left of the grip
  g.beginPath();
  g.roundRect(x - 8, y - 48, 3.5, 28, 2);
  g.fill();
  g.fillStyle = "rgba(30,30,26,0.35)"; // contact shadow where the grip meets the neck
  g.beginPath();
  g.ellipse(x, y - 17, 11, 3, 0, 0, Math.PI);
  g.fill();
  g.restore();
}

// ---------- shelf ----------
function drawShelf(g: CanvasRenderingContext2D, w: number, h: number, u: number, slide: number, sx: (x: number) => number) {
  const off = (1 - slide) * 40 * u, top = h - 34 * u + off;
  const cs = g.createLinearGradient(0, top - 14 * u, 0, top);
  cs.addColorStop(0, "rgba(40,34,24,0)");
  cs.addColorStop(1, "rgba(40,34,24,0.28)");
  g.fillStyle = cs;
  g.fillRect(0, top - 14 * u, w, 14 * u);
  const tg = g.createLinearGradient(0, top, 0, top + 16 * u);
  tg.addColorStop(0, "#d5c4a4");
  tg.addColorStop(1, "#d1bd9d");
  g.fillStyle = tg;
  g.fillRect(0, top, w, 16 * u);
  const fg = g.createLinearGradient(0, top + 16 * u, 0, top + 40 * u);
  fg.addColorStop(0, "#8d795b");
  fg.addColorStop(1, "#968264");
  g.fillStyle = fg;
  g.fillRect(0, top + 16 * u, w, 40 * u);
  // pencil shavings, resting on the back of the shelf top
  for (const [x, wd, ht] of [[365, 50, 24], [420, 56, 30], [485, 35, 15]]) {
    const x0 = sx(x), x1 = sx(x + wd), y0 = top + 3 * u, hh = ht * u;
    g.fillStyle = "rgba(40,30,18,0.35)";
    g.beginPath();
    g.ellipse((x0 + x1) / 2, y0 + 2 * u, (x1 - x0) / 2, 3 * u, 0, 0, 7);
    g.fill();
    const gr = g.createLinearGradient(0, y0 - hh, 0, y0);
    gr.addColorStop(0, "#e2ccaf");
    gr.addColorStop(1, "#d1ae8a");
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2, y0 - hh * 1.7, x1, y0 - hh * 0.2);
    g.quadraticCurveTo((x0 + x1) / 2, y0 - hh * 0.35, x0, y0);
    g.fill();
    g.fillStyle = "#684d2d";
    g.beginPath();
    g.moveTo(x0 + (x1 - x0) * 0.2, y0);
    g.quadraticCurveTo((x0 + x1) / 2, y0 - hh * 0.5, x1 - (x1 - x0) * 0.15, y0 - hh * 0.25);
    g.quadraticCurveTo((x0 + x1) / 2, y0 - hh * 0.2, x0 + (x1 - x0) * 0.2, y0);
    g.fill();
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
  let notes: HTMLCanvasElement[] = [];
  let noteQ = 0;

  function resize() {
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    cover = Math.max(w / LW, h / LH);
    u = Math.min(cover, w / (h > w ? 800 : 1000));
    ox = w / 2;
    oy = h / 2 - (360 - O.y) * u;
    const q = Math.min(2, Math.max(1, Math.ceil(u * dpr)));
    if (!title || title.q !== q) title = buildTitle(q);
    if (noteQ !== q) {
      notes = NOTES.map((n) => buildNote(q, n.tone));
      noteQ = q;
    }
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

    // notes: pins, thread and arrows ride along
    const pins: Record<number, [number, number, number]> = {};
    NOTES.forEach((n, i) => {
      if (f < n.legs[0].f0) return;
      let [x, y, rot] = n.from, t = 1, moving = false, last = n.from, u0 = 0;
      for (const leg of n.legs) {
        if (f >= leg.f0) {
          u0 = clamp((f - leg.f0) / (leg.f1 - leg.f0));
          const e = (leg.ease ?? (i === 1 && leg.f0 === 161 ? smooth : back))(u0);
          [x, y, rot] = [lerp(last[0], leg.to[0], e), lerp(last[1], leg.to[1], e), lerp(last[2], leg.to[2], e)];
          moving = u0 < 1;
          t = u0;
        }
        last = leg.to;
      }
      const flutter = moving ? Math.sin(f * 0.9 + i) * 4 * (1 - t) : 0;
      // the pin arrives a beat after the note lands: it rushes in from the viewer and stabs in over 4 frames
      const stab = n.pin.reduce((a, [on, off]) => (f >= on && f < off ? clamp((f - on) / 4) : a), 0);
      const pinA = clamp(stab * 2.5), pinS = 1 + 1.8 * (1 - stab * stab);
      const air = moving ? 1 - t : 0;
      const sh = k * dpr;
      g.save();
      g.translate(x, y);
      g.rotate(rad(rot + flutter));
      g.scale(1 - (moving ? 0.16 * Math.sin(Math.PI * t) * Math.abs(Math.sin(f * 0.8 + i)) : 0), 1);
      g.shadowColor = `rgba(30,26,18,${0.62 - 0.2 * air})`;
      g.shadowBlur = (16 + 30 * air) * sh;
      g.shadowOffsetX = n.side * (24 + 70 * air) * sh;
      g.shadowOffsetY = (12 + 40 * air) * sh;
      g.drawImage(notes[i], -NW / 2, -NH / 2, NW, NH);
      g.restore();
      if (pinA > 0) {
        const px = x - Math.sin(rad(rot)) * (-NH / 2 + 62), py = y + Math.cos(rad(rot)) * (-NH / 2 + 62);
        drawPin(g, px, py, n.side, pinA, pinS);
        pins[i] = [px, py, pinA];
      }
    });

    // thread between the two left pins
    if (f > 180 && pins[0] && pins[2]) {
      const a = pins[0], b = pins[2], pts = sample([a[0], a[1]], [(a[0] + b[0]) / 2 - 16, (a[1] + b[1]) / 2], [b[0], b[1]], 24);
      const n = Math.floor(smooth((f - 181) / 12) * 24);
      g.strokeStyle = "rgba(42,37,28,0.3)";
      g.lineWidth = 3.4;
      g.beginPath();
      pts.slice(0, n + 1).forEach(([x, y], i) => (i ? g.lineTo(x - 3, y + 3) : g.moveTo(x - 3, y + 3)));
      g.stroke();
      g.strokeStyle = "#b5ab93";
      g.lineWidth = 2.6;
      g.beginPath();
      pts.slice(0, n + 1).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    }

    // arrows
    g.strokeStyle = "rgba(58,54,42,0.92)";
    g.lineWidth = 3.2;
    g.lineCap = "round";
    for (const a of ARROWS) {
      const p = clamp((f - a.f0) / (a.f1 - a.f0));
      if (p <= 0) continue;
      const m = Math.max(1, Math.floor(p * (a.pts.length - 1)));
      g.beginPath();
      a.pts.slice(0, m + 1).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
      if (p > 0.85) {
        const [tx, ty] = a.pts[a.pts.length - 1], [px, py] = a.pts[a.pts.length - 4];
        const ang = Math.atan2(ty - py, tx - px);
        g.beginPath();
        for (const s of [-1, 1]) {
          g.moveTo(tx, ty);
          g.lineTo(tx - 18 * Math.cos(ang + s * rad(28)), ty - 18 * Math.sin(ang + s * rad(28)));
        }
        g.stroke();
      }
    }
    g.restore();

    // shelf (screen space, riding on the bottom edge)
    const slide = smooth((f - 145) / 32);
    if (slide > 0) drawShelf(g, w, h, u, slide, (x) => ox + (x - O.x) * u);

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
