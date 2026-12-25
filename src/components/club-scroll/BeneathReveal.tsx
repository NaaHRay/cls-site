import { useEffect, useRef, type RefObject } from "react";
import { createPortal } from "react-dom";

// Port of Framer's "Beneath Reveal" cursor: a liquid window that follows the pointer and shows the page
// inverted beneath it (backdrop-filter), with a short trail and a droplet splash on press.
// It lives only while the pointer is over `target` (the "Inside the club" section), mouse and pen only.
const SIZE = 260; // window diameter, px
const TRAIL_MS = 600;
const TINT = "#0B1030";
const INVERT = "invert(1) hue-rotate(180deg)";

type Pt = { x: number; y: number; t: number; r: number };
type Drop = { x: number; y: number; vx: number; vy: number; t: number; r: number };

const circle = (x: number, y: number, r: number) =>
  `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`;

export default function BeneathReveal({ target }: { target: RefObject<HTMLElement | null> }) {
  const inv = useRef<HTMLDivElement>(null);
  const tint = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = target.current;
    const a = inv.current;
    const b = tint.current;
    if (!el || !a || !b || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const trail: Pt[] = [];
    const drops: Drop[] = [];
    let hx = 0, hy = 0, px = 0, py = 0, inside = false, press = 0, raf = 0, last = 0, moved = 0;

    const paint = (d: string) => {
      a.style.display = b.style.display = d ? "" : "none"; // full-screen blend layers cost on every scroll frame
      const clip = d ? `path('${d}')` : "circle(0px)";
      a.style.clipPath = clip;
      b.style.clipPath = clip;
      const v = d ? INVERT : "none";
      a.style.backdropFilter = v;
      a.style.setProperty("-webkit-backdrop-filter", v);
    };

    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      // Head eases toward the pointer; the trail is its recent path, tapering with age.
      const k = 1 - Math.exp(-dt / 70);
      hx += (px - hx) * k;
      hy += (py - hy) * k;
      // Once the pointer has rested 250 ms the head stops feeding the trail, so the window melts away
      // exactly the way the tail does: its points age and taper out.
      const R = (SIZE / 2) * (1 + press * 0.4);
      if (inside && now - moved < 250) trail.push({ x: hx, y: hy, t: now, r: R });
      while (trail.length && now - trail[0].t > TRAIL_MS) trail.shift();
      if (trail.length > 36) trail.splice(0, trail.length - 36);
      let d = "";
      let pr: Pt | null = null;
      for (const p of trail) {
        const rad = (q: Pt) => q.r * Math.max(0, 1 - (now - q.t) / TRAIL_MS) ** 0.8;
        const r = rad(p);
        if (pr) {
          // Fill the gap with small steps so the path reads as one smooth stroke.
          const pr0 = rad(pr), n = Math.min(24, Math.ceil(Math.hypot(p.x - pr.x, p.y - pr.y) / Math.max(3, Math.max(pr0, r) * 0.18)));
          for (let i = 1; i < n; i++) {
            const f = i / n, rr = pr0 + (r - pr0) * f;
            if (rr > 1) d += circle(pr.x + (p.x - pr.x) * f, pr.y + (p.y - pr.y) * f, rr);
          }
        }
        if (r > 1) d += circle(p.x, p.y, r);
        pr = p;
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const q = drops[i];
        const age = (now - q.t) / 450;
        if (age >= 1) { drops.splice(i, 1); continue; }
        const r = q.r * (1 - age);
        if (r > 0.8) d += circle(q.x + q.vx * age * 50, q.y + q.vy * age * 50, r);
      }
      paint(d);
      raf = d ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const on = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      px = e.clientX; py = e.clientY; moved = performance.now();
      if (on && !inside) { hx = px; hy = py; }
      inside = on;
      wake();
    };
    const leave = () => { inside = false; press = 0; wake(); };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      press = 1; moved = performance.now();
      const now = performance.now();
      for (let i = 0; i < 7; i++) {
        const ang = Math.random() * Math.PI * 2;
        drops.push({ x: e.clientX, y: e.clientY, vx: Math.cos(ang), vy: Math.sin(ang), t: now, r: 8 + Math.random() * 10 });
      }
      wake();
    };
    const up = () => { press = 0; };

    addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", leave);
    el.addEventListener("pointerdown", down);
    addEventListener("pointerup", up);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerdown", down);
      removeEventListener("pointerup", up);
      paint("");
    };
  }, [target]);

  const layer = { position: "fixed", inset: 0, pointerEvents: "none", clipPath: "circle(0px)", display: "none" } as const;
  return createPortal(
    <>
      <div ref={inv} aria-hidden="true" style={{ ...layer, zIndex: 60 }} />
      <div ref={tint} aria-hidden="true" style={{ ...layer, zIndex: 61, background: TINT, mixBlendMode: "lighten" }} />
    </>,
    document.body,
  );
}
