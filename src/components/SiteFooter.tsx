import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router";
import { CLUB_PAGES } from "@/content/clubs";
import LanyardPass from "./LanyardPass";
import s from "./SiteFooter.module.css";

const INSTAGRAM = "https://www.instagram.com/crescentlitsociety/";
const SOCIETY = "Crescent Literary Society";

// Which name the footer's wordmark spells on this page, or null where there is no footer (the full-screen
// tunnel, and the full-screen Editorial Board and Join pages).
function nameFor(pathname: string): { name: string; lines: string[] } | null {
  if (pathname === "/") return { name: SOCIETY, lines: ["Crescent", "Literary Society"] };
  const slug = pathname.match(/^\/sub-clubs\/([^/]+)/)?.[1] ?? "";
  const club = CLUB_PAGES.find((c) => c.slug === slug);
  if (!club || pathname === "/sub-clubs/quizzers-circuit") return null;
  return { name: club.name, lines: [club.name] };
}

// The elastic wordmark: every line spans the footer's width; the letter under the pointer (along x) stretches
// down, its neighbours less, each on its own spring so it overshoots and settles. Rows far from the pointer
// (in y) stay still. Off for reduced motion.
const PEAK = 0.45, SPREAD = 0.75; // stretch at the pointer; falloff width in ems
const K = 170, DAMP = 11; // spring stiffness and damping (under-damped: a little overshoot)

function Wordmark({ lines }: { lines: string[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current!;
    const rows = [...root.querySelectorAll<HTMLElement>("[data-row]")];
    const els = [...root.querySelectorAll<HTMLElement>("[data-l]")];
    const st = els.map((el) => ({ el, row: rows.indexOf(el.parentElement!), cx: 0, s: 1, v: 0, goal: 1 }));
    let em = 100, rowCy: number[] = [], px = 0, py = 0, on = false, raf = 0, last = 0;

    // One font size for every line, the one that makes the longest line fill the width.
    const fit = () => {
      rows.forEach((r) => (r.style.fontSize = "100px"));
      const widest = Math.max(...rows.map((r) => r.offsetWidth)); // rows are max-content wide
      em = Math.floor((root.clientWidth / widest) * 1000) / 10;
      rows.forEach((r) => (r.style.fontSize = em + "px"));
      st.forEach((l) => (l.cx = l.el.offsetLeft + l.el.offsetWidth / 2));
      rowCy = rows.map((r) => r.offsetTop + r.offsetHeight / 2);
    };

    const goals = () => {
      for (const l of st) {
        const dx = (px - l.cx) / (SPREAD * em), dy = (py - rowCy[l.row]) / (1.1 * em);
        l.goal = on ? 1 + PEAK * Math.exp(-dx * dx - dy * dy * 0.5) : 1;
      }
    };
    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 1 / 30);
      last = t;
      let moving = false;
      for (const l of st) {
        l.v += (K * (l.goal - l.s) - DAMP * l.v) * dt;
        l.s += l.v * dt;
        if (Math.abs(l.goal - l.s) > 1e-3 || Math.abs(l.v) > 1e-3) moving = true;
        else (l.s = l.goal), (l.v = 0);
        l.el.style.transform = l.s === 1 ? "" : `scaleY(${l.s.toFixed(4)})`;
      }
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => { goals(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const footer = root.closest("footer")!;
    const onMove = (e: PointerEvent) => { const r = root.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; on = true; kick(); };
    const onLeave = () => { on = false; kick(); };

    let ro: ResizeObserver | undefined;
    let alive = true;
    const motionOk = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.fonts.load(`100px Anton`).catch(() => {}).finally(() => {
      if (!alive) return;
      fit();
      ro = new ResizeObserver(fit);
      ro.observe(root);
      if (motionOk) { footer.addEventListener("pointermove", onMove); footer.addEventListener("pointerleave", onLeave); }
    });
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      footer.removeEventListener("pointermove", onMove);
      footer.removeEventListener("pointerleave", onLeave);
    };
  }, [lines]);

  return (
    <div ref={ref} className={s.wordmark} aria-hidden="true">
      {lines.map((line) => (
        <div key={line} data-row className={s.row}>
          {[...line.toUpperCase()].map((ch, i) => (
            <span key={i} data-l className={s.letter}>{ch === " " ? "\u00a0" : ch}</span>
          ))}
        </div>
      ))}
    </div>
  );
}

// The foot of Home and of each club page: an ivory "join" band, then the maroon panel with the page's own
// name as an elastic wordmark.
export default function SiteFooter() {
  const { pathname } = useLocation();
  const here = nameFor(pathname);
  if (!here) return null;
  return (
    <footer data-sf={here.name} aria-label={`${here.name}: site footer`} className={s.footer}>
      <div className={s.band} data-home={pathname === "/" || undefined}>
        <div className={s.bandText}>
          <p className={s.big}>Join the society.</p>
          <p className={s.sub}>With Inclusion comes Strength.</p>
        </div>
        <div className={s.bandRow}>
          <Link to="/join" className={s.button}>Join the society</Link>
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className={s.handle}>@crescentlitsociety</a>
          <span className={s.bracket}>[ Open to every department ]</span>
        </div>
        {pathname === "/" && <div className={s.pass}><LanyardPass /></div>}
      </div>

      <div className={s.panel}>
        <Wordmark lines={here.lines} />
      </div>
    </footer>
  );
}
