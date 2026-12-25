// How a page bends while it turns. The timeline (DiaryStage) only says how far each leaf has turned at the spine;
// this file decides the shape of the sheet, from that angle and from how fast it is moving:
//
//   pick-up   the free edge lifts first, the bottom corner ahead of the top, and the curl runs in to the spine
//   landing   the page comes down from the spine outwards and the edge rolls down last
//   drag      a quick turn makes the edge trail (air); it relaxes when the scroll stops, even mid-turn
//   settle    a page that lands with speed bounces once, very slightly
//
// A sheet is a row of strips, each hinged on the one before. An angle here is measured from the right-hand pile
// (0 = flat on the right, 180 = flat on the left). Every strip stays between the two and never passes the leaf
// turned before it, so no page can cut through a pile or another page (paper.check.mjs tests exactly that).

const RAD = Math.PI / 180;
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

/** A turn is eased (sine.inOut) in the timeline; from the spine's angle, how far along it is, 0..1. */
export const progress = (theta: number) => Math.acos(clamp(1 - theta / 90, -1, 1)) / Math.PI;

/** The angle of each strip, spine to free edge. `drag`: degrees the edge trails by. `bounce`: degrees it is off its pile. */
export function shape(out: number[], theta: number, drag: number, bounce: number, curl: number) {
  const u = progress(theta);
  const lead = curl * Math.sin(2 * Math.PI * u); // + picked up: ahead of the spine. - coming down: behind it
  const from = 0.7 * Math.max(0, 1 - Math.min(u, 1 - u) / 0.3); // the flat part by the spine: most of the sheet at either end
  const n = out.length;
  for (let k = 0; k < n; k++) {
    const s = (k + 0.5) / n;
    const w = s ** 1.8; // stiff by the spine, loose at the edge
    const bend = lead * Math.max(0, (s - from) / (1 - from)) ** 1.2 - drag * w;
    out[k] = clamp(theta + clamp(bend, -85, 85) + (theta > 90 ? -bounce : bounce) * w, 0, 180);
  }
  return out;
}

/** Keeps a leaf behind the one turned before it, by a sliver that closes as they come to rest. */
export function keepBehind(angles: number[], before: number[]) {
  for (let k = 0; k < angles.length; k++) {
    const gap = 3 * Math.sin(before[k] * RAD);
    angles[k] = Math.max(0, Math.min(angles[k], before[k] - gap));
  }
}

/** How dark the sheet is at hinge k, 0..1: its slope away from the lamp overhead, and a valley is darker than a crest. */
export function shade(angles: number[], k: number, back: boolean) {
  const a0 = angles[Math.max(k - 1, 0)], a1 = angles[Math.min(k, angles.length - 1)];
  const a = back ? 180 - (a0 + a1) / 2 : (a0 + a1) / 2; // 0 = this side faces straight up
  const curve = (a1 - a0) * 2 * (back ? -1 : 1);
  return clamp(0.52 * (1 - Math.cos(a * RAD)) ** 0.8 + 0.006 * curve * Math.sin(a * RAD), 0, 0.62);
}

/** One step of a critically damped follow (exact, so it is the same at any frame rate). Returns [value, speed]. */
export function follow(x: number, v: number, to: number, w: number, dt: number): [number, number] {
  const e = Math.exp(-w * dt), d = x - to, t = (v + w * d) * dt;
  return [to + (d + t) * e, (v - w * t) * e];
}

// ---------- the page ----------

const SLANT = 80; // the last hinge leans this many units either way, top to bottom: the bottom corner bends first
const OVER = 240; // things that reach past the page
const DRAG = 0.085; // degrees of trail per degree a second
const MAX_DRAG = 46;

type Strip = { box: HTMLElement; axis: string; dusk: HTMLElement[] };
type Leaf = {
  el: HTMLElement;
  z: number; // its height in the pile
  curl: number;
  faces: HTMLElement[];
  casts: HTMLElement[];
  strips: Strip[][]; // [front, back], built just before they are needed
  bent: boolean[]; // [front, back]: a side that faces away is laid straight and then left alone
  roots: HTMLElement[];
  pens: [real: SVGElement, copies: SVGElement[]][]; // the lines of the thread on its two sides
  angles: number[];
  last: number;
  drag: number;
  dragV: number;
  hit: number; // the bounce: how hard it landed (degrees), and when
  age: number;
  on: boolean;
};

/** Cuts a copy of a page's face into strips. The copy is inert: the real face waits, hidden, underneath. */
function cut(face: HTMLElement, back: boolean, n: number): [HTMLElement, Strip[]] {
  const page = face.firstElementChild as HTMLElement;
  const w = 1036, h = 1300; // PAGE_W + half the spine, PAGE_H
  const pad = 36;
  const root = document.createElement("div");
  root.className = "diary-paper";
  root.inert = true;
  root.setAttribute("aria-hidden", "true");
  const copy = page.cloneNode(true) as HTMLElement;
  copy.style.visibility = "";
  copy.querySelectorAll<HTMLElement>("[id]").forEach((e) => e.removeAttribute("id"));
  copy.querySelectorAll("img").forEach((e) => { e.loading = "eager"; }); // the page has fetched it: a lazy copy would come up empty for a frame
  copy.querySelectorAll<HTMLElement>("[data-focus]").forEach((e) => { e.style.filter = e.style.opacity = ""; e.removeAttribute("data-focus"); e.dataset.soft = ""; });
  Object.assign(copy.style, { position: "absolute", top: "0", width: `${w}px`, height: `${h}px`, [back ? "paddingRight" : "paddingLeft"]: `${pad}px`, boxSizing: "border-box" });

  const lean = (k: number) => (k === 0 || k === n ? 0 : (SLANT * k) / n);
  // hinge k, as x at the top and at the bottom, measured from the spine
  const line = (k: number): [number, number] => (k === n ? [w + OVER, w + OVER] : [(w * k) / n + lean(k), (w * k) / n - lean(k)]);
  const X = (x: number) => (back ? w - x : x);
  const strips: Strip[] = [];
  let into = root;
  for (let k = 0; k < n; k++) {
    const [t0, b0] = line(k), [t1, b1] = line(k + 1);
    const box = document.createElement("div");
    box.className = "diary-strip";
    box.style.transformOrigin = `${X((t0 + b0) / 2)}px 50%`;
    const left = Math.min(X(t0), X(b0), X(t1), X(b1)) - 2, width = Math.max(X(t0), X(b0), X(t1), X(b1)) + 2 - left;
    // The slanted cut is on a child, so it is painted into the layer. On the layer itself, Chrome would keep a mask as big
    // as the strip for each one, run out of graphics memory and leave pieces of the book out of a frame.
    const make = (cls: string, end0: number, end1: number) => {
      const e = document.createElement("div"), inner = document.createElement("div");
      e.className = cls;
      inner.className = "diary-cut";
      const pts = [[t0, 0], [end0, 0], [end1, h], [b0, h]].map(([x, y]) => `${(X(x) - left).toFixed(1)}px ${y}px`);
      Object.assign(e.style, { left: `${left}px`, width: `${width}px` });
      inner.style.clipPath = `polygon(${pts.join(",")})`;
      e.append(inner);
      box.append(e);
      return e;
    };
    const o = k < n - 1 ? 1.5 : 0; // each strip runs a hair under the next, so no light shows between them
    const win = make("diary-window", t1 + o, b1 + o);
    const part = k === n - 1 ? copy : (copy.cloneNode(true) as HTMLElement);
    part.style.left = `${-left}px`;
    win.firstElementChild!.append(part);
    // The strip's shade runs evenly from what it is at one hinge to what it is at the next, so the sheet looks round,
    // not faceted: two ramps, one dark at each hinge, each with its own opacity.
    const e0 = Math.min(t1, w), e1 = Math.min(b1, w);
    const from = X((t0 + b0) / 2) - left, to = X((e0 + e1) / 2) - left;
    const dusk = [[from, to], [to, from]].map(([a, b]) => {
      const e = make("diary-dusk", e0, e1);
      (e.firstElementChild as HTMLElement).style.backgroundImage = `linear-gradient(${b > a ? "to right" : "to left"}, rgb(38 22 8) ${a < b ? a : width - a}px, transparent ${a < b ? b : width - b}px)`;
      return e;
    });
    strips.push({ box, axis: `${((back ? -1 : 1) * (t0 - b0) * -1 / h).toFixed(4)},1,0`, dusk });
    into.append(box);
    into = box;
  }
  return [root, strips];
}

/**
 * Runs the paper. Call `step` once per frame: it reads each leaf's angle, and touches
 * only transforms and opacity of leaves that are moving (nothing at all when every page is at rest).
 */
export function createPaper(book: HTMLElement, angle: (leaf: HTMLElement) => number, n: number) {
  const els = [...book.querySelectorAll<HTMLElement>(".diary-leaf")];
  const board = els[0];
  const leaves: Leaf[] = els.slice(1).map((el, i) => ({
    el,
    z: els.length - i, // as in DiaryBook
    curl: 52 + [6, -8, 9, 0, 4, -3][i % 6], // no two sheets curl quite alike: the years fan out
    faces: [...(el.firstElementChild as HTMLElement).children] as HTMLElement[],
    casts: ["r", "l"].map((s) => book.querySelector<HTMLElement>(`.diary-cast[data-leaf="${i + 1}"][data-side="${s}"]`)!),
    strips: [],
    pens: [],
    bent: [false, false],
    roots: [],
    angles: Array(n).fill(0),
    last: angle(el),
    drag: 0,
    dragV: 0,
    hit: 0,
    age: 0,
    on: false,
  }));
  const boardAngles: number[] = Array(n).fill(180);

  // At rest the strips lie flat under the real page, so the browser has painted every one before it has to move. The
  // side facing away ("away") has to be drawn for that too; its real page stays hidden, or its tabs would stick out.
  const lay = (l: Leaf) => l.faces.forEach((f, side) => {
    if (l.strips[side]) f.dataset.warm = (side === 1) === (l.last < 90) ? "away" : "up";
  });
  const build = (l: Leaf) => {
    const f = l.strips.length;
    const [root, strips] = cut(l.faces[f], f === 1, n);
    l.faces[f].append(root);
    l.roots.push(root);
    l.strips.push(strips);
    const copies = [...root.querySelectorAll<SVGElement>("[data-ink]")];
    const real = [...l.faces[f].firstElementChild!.querySelectorAll<SVGElement>("[data-ink]")];
    real.forEach((e, k) => l.pens.push([e, copies.filter((_, c) => c % real.length === k)]));
    lay(l);
  };
  const drop = (l: Leaf) => { l.faces.forEach((f) => f.removeAttribute("data-warm")); l.roots.forEach((r) => r.remove()); l.roots = []; l.strips = []; l.pens = []; };
  const straighten = (l: Leaf, f: number) => {
    l.bent[f] = false;
    l.strips[f]?.forEach((s) => { s.box.style.transform = ""; s.dusk.forEach((d) => { d.style.opacity = ""; }); });
  };
  // The thread goes on growing while its page bends: the copies follow the real one.
  const ink = (l: Leaf) => l.pens.forEach(([real, copies]) => {
    const now = real.style.strokeDashoffset;
    if (copies[0].style.strokeDashoffset !== now) copies.forEach((c) => { c.style.strokeDashoffset = now; });
  });
  const show = (l: Leaf, on: boolean) => {
    l.on = on;
    l.faces.forEach((f) => f.toggleAttribute("data-bending", on));
    if (on) return;
    l.casts.forEach((c) => { c.style.opacity = "0"; c.style.transform = ""; });
    straighten(l, 0);
    straighten(l, 1);
    lay(l);
  };

  const draw = (l: Leaf) => {
    const low = Math.min(...l.angles), top = Math.max(...l.angles);
    [low < 95, top > 85].forEach((seen, f) => { if (seen) l.bent[f] = true; else if (l.bent[f]) straighten(l, f); });
    let x = 0, y = 0, right = 0, left = 0, high = 0;
    for (let k = 0; k < n; k++) {
      const turn = l.angles[k] - (k ? l.angles[k - 1] : l.last);
      const front = l.angles[k] < 100, rear = l.angles[k] > 80;
      l.strips.forEach((side, f) => {
        if (!l.bent[f]) return;
        side[k].box.style.transform = `rotate3d(${side[k].axis},${(-turn).toFixed(2)}deg)`;
        if (f ? rear : front) side[k].dusk.forEach((d, e) => { d.style.opacity = shade(l.angles, k + e, f === 1).toFixed(3); });
      });
      x += Math.cos(l.angles[k] * RAD) / n;
      y += Math.sin(l.angles[k] * RAD) / n;
      right = Math.max(right, x); left = Math.max(left, -x); high = Math.max(high, y);
    }
    // The shadow on the pile below: it reaches as far as the sheet does, and further, wider and fainter the higher the sheet is.
    const soft = clamp(high / 0.15, 0, 1) * (1 - 0.5 * high);
    [right, left].forEach((reach, side) => {
      const c = l.casts[side];
      const r = Math.min(1, reach + 0.3 * high);
      c.style.transform = `translateZ(${side ? -l.z + 0.5 : l.z + 0.5}px) scaleX(${r.toFixed(3)})`;
      c.style.opacity = (soft * clamp(reach / 0.15 + 0.35, 0, 1)).toFixed(3);
    });
  };

  return {
    step(dt: number, soon: (leaf: number) => boolean) {
      dt = Math.min(dt, 0.1);
      let budget = 1; // faces cut per frame, ahead of time
      const lid = angle(board);
      boardAngles.fill(lid);
      let before = boardAngles;
      leaves.forEach((l, i) => {
        const now = angle(l.el);
        const speed = dt > 0 ? (now - l.last) / dt : 0;
        const ours = soon(i + 1); // the book closing is a stiff turn: every leaf goes at once, and flip() lights those
        const moving = ours && now > 0.01 && now < 179.99;
        if (!l.on && !moving && !l.drag) {
          l.last = now;
          if (ours) { if (l.strips.length < 2 && budget-- > 0) build(l); }
          else if (l.strips.length) drop(l);
          return;
        }
        if (l.last !== now && !moving) { l.hit = Math.min(9, Math.abs(l.drag) * 0.22); l.age = 0; } // it just landed
        l.last = now;
        l.age += dt;
        [l.drag, l.dragV] = follow(l.drag, l.dragV, clamp(speed * DRAG, -MAX_DRAG, MAX_DRAG), 13, dt);
        const bounce = moving ? 0 : l.hit * Math.exp(-6 * l.age) * Math.abs(Math.sin(12 * l.age));
        const resting = !moving && Math.abs(l.drag) < 0.3 && (l.age > 0.7 || l.hit < 0.3);
        if (resting || !ours) {
          l.drag = l.dragV = l.hit = 0;
          if (l.on) show(l, false);
          return;
        }
        while (l.strips.length < 2) build(l);
        if (!l.on) show(l, true);
        ink(l);
        shape(l.angles, now, l.drag, bounce, l.curl);
        if (before !== boardAngles || lid < 179) keepBehind(l.angles, before);
        before = l.angles;
        draw(l);
      });
    },
    destroy() {
      leaves.forEach((l) => { if (l.on) show(l, false); drop(l); });
    },
  };
}
