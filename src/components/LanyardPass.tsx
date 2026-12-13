import { useEffect, useRef } from "react";
import { PH } from "@/content/placeholders";
import s from "./LanyardPass.module.css";

const INSTAGRAM = "https://www.instagram.com/crescentlitsociety/";

// A society pass on a lanyard, hanging from the top of its stage. The strap is a verlet rope; the card is a
// stiff two-point body (clip and foot) on its end, so it swings, twists in 3D with its sideways speed, and
// can be grabbed, thrown and left to settle. The card is plain HTML, so its email and Instagram links work.
// It drops in from the left the first time it scrolls into view. Reduced motion: it just hangs.
const SEGS = 6, GRAV = 2200, AIR = 0.985, ITERS = 14;

export default function LanyardPass() {
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const strapRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const stage = stageRef.current!, card = cardRef.current!, strap = strapRef.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, ax = 0, seg = 0, ch = 0;
    // points 0..SEGS are the strap (0 is the fixed anchor, SEGS the clip); the last is the card's foot
    let p: { x: number; y: number; ox: number; oy: number }[] = [];
    const hang = (dx: number) => {
      W = stage.clientWidth;
      ax = W / 2;
      seg = (stage.clientHeight - card.offsetHeight - 40) / SEGS;
      ch = card.offsetHeight;
      p = Array.from({ length: SEGS + 2 }, (_, i) => {
        const y = i <= SEGS ? i * seg : SEGS * seg + ch, x = ax + dx * Math.min(i, SEGS) / SEGS;
        return { x, y, ox: x, oy: y };
      });
    };

    let drag: { f: number; x: number; y: number; moved: boolean; sx: number; sy: number } | null = null;
    const step = (dt: number) => {
      for (let i = 1; i < p.length; i++) {
        const q = p[i], vx = (q.x - q.ox) * AIR, vy = (q.y - q.oy) * AIR;
        q.ox = q.x; q.oy = q.y;
        q.x += vx; q.y += vy + GRAV * dt * dt;
      }
      for (let k = 0; k < ITERS; k++) {
        if (drag) { // pull the grabbed point of the card towards the pointer
          const a = p[SEGS], b = p[SEGS + 1];
          const gx = a.x + (b.x - a.x) * drag.f, gy = a.y + (b.y - a.y) * drag.f;
          const dx = (drag.x - gx) * 0.5, dy = (drag.y - gy) * 0.5;
          a.x += dx * (1 - drag.f); a.y += dy * (1 - drag.f); b.x += dx * drag.f; b.y += dy * drag.f;
        }
        for (let i = 0; i < p.length - 1; i++) {
          const a = p[i], b = p[i + 1], L = i < SEGS ? seg : ch;
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, e = (d - L) / d;
          if (i < SEGS && d < L) continue; // a strap can go slack, not stiff
          if (i === 0) { b.x -= dx * e; b.y -= dy * e; }
          else { a.x += dx * e * 0.5; a.y += dy * e * 0.5; b.x -= dx * e * 0.5; b.y -= dy * e * 0.5; }
        }
        p[0].x = ax; p[0].y = 0;
      }
    };

    const draw = () => {
      const a = p[SEGS], b = p[SEGS + 1];
      const ang = Math.atan2(b.x - a.x, b.y - a.y); // 0 when hanging straight
      const vx = b.x - b.ox, tilt = Math.max(-55, Math.min(55, vx * 2.2));
      card.style.transform = `translate(${a.x - card.offsetWidth / 2}px, ${a.y}px) rotate(${-ang}rad) rotateY(${tilt}deg)`;
      card.style.setProperty("--shine", `${50 + tilt * 0.9}%`);
      let d = `M${p[0].x},${p[0].y - 20}`;
      for (let i = 0; i <= SEGS; i++) {
        const q = p[i], n = p[Math.min(i + 1, SEGS)];
        d += i === SEGS ? ` L${q.x},${q.y}` : ` Q${q.x},${q.y} ${(q.x + n.x) / 2},${(q.y + n.y) / 2}`;
      }
      strap.setAttribute("d", d);
    };

    let raf = 0, last = 0, visible = false, rest = 0;
    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 1 / 30);
      last = t;
      step(dt);
      draw();
      const moving = drag || p.some((q) => Math.abs(q.x - q.ox) + Math.abs(q.y - q.oy) > 0.02);
      rest = moving ? 0 : rest + 1;
      raf = visible && rest < 30 ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { rest = 0; if (!raf && !still) { last = performance.now(); raf = requestAnimationFrame(tick); } };

    hang(0);
    draw();
    if (still) return;

    let dropped = false;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !dropped) { dropped = true; hang(-Math.min(W * 0.45, 260)); }
      if (visible) wake();
    });
    io.observe(stage);
    const ro = new ResizeObserver(() => { hang(0); draw(); wake(); });
    ro.observe(stage);

    const local = (e: PointerEvent) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const { x, y } = local(e), a = p[SEGS], b = p[SEGS + 1];
      const bx = b.x - a.x, by = b.y - a.y;
      const f = Math.max(0, Math.min(1, ((x - a.x) * bx + (y - a.y) * by) / (bx * bx + by * by)));
      drag = { f, x, y, moved: false, sx: e.clientX, sy: e.clientY };
      card.dataset.grab = "";
      wake();
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      Object.assign(drag, local(e));
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
      wake();
    };
    let blockUntil = 0;
    const block = (ev: MouseEvent) => { if (performance.now() < blockUntil) { ev.preventDefault(); ev.stopPropagation(); } };
    const up = () => {
      if (!drag) return;
      // a drag that moved is not a click on the links inside the card
      if (drag.moved) blockUntil = performance.now() + 250;
      drag = null;
      delete card.dataset.grab;
      wake();
    };
    // no pointer capture: it would retarget the click away from the card's links
    card.addEventListener("pointerdown", down);
    card.addEventListener("click", block, true);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      card.removeEventListener("pointerdown", down);
      card.removeEventListener("click", block, true);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <div ref={stageRef} className={s.stage}>
      <svg className={s.strapSvg} aria-hidden="true">
        <path ref={strapRef} className={s.strap} />
      </svg>
      <div ref={cardRef} className={s.card}>
        <span className={s.clip} aria-hidden="true" />
        <div className={s.face}>
          <div className={s.head}>
            <span className={s.stamp} aria-hidden="true">C</span>
            <span className={s.org}>Crescent<br />Literary Society</span>
          </div>
          <p className={s.title}>Get in touch</p>
          <dl className={s.details}>
            <dt>Email</dt>
            <dd>{PH("email address")}</dd>
            <dt>Find us</dt>
            <dd>B.S. Abdur Rahman Crescent Institute, Vandalur, Chennai</dd>
          </dl>
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className={s.insta}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
            </svg>
            Follow @crescentlitsociety
          </a>
          <div className={s.foot} aria-hidden="true">
            <span className={s.bars} />
            <span>CLS · Est. 2006</span>
          </div>
        </div>
      </div>
    </div>
  );
}
