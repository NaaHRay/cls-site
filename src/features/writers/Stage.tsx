// A tall section with a sticky stage. One ScrollTrigger turns the scroll into P (0..1) and scene.ts
// draws everything from P. Reduced motion: no tall track, Previous / Next step through the spreads.
import { useEffect, useRef, useState } from "react";
import { holdDuringFlight, landed } from "@/components/fly/hold";
import { useGsap } from "@/lib/gsap";
import { lenis } from "@/lib/smooth";
import { pAt, SPREADS } from "./timeline";
import { createScene, type Hud } from "./scene";
import Overlay from "./Overlay";
import type { Project } from "./art";

const TRACK_VH = 670; // three books + the ending; try 1000 if page turns feel rushed

type Scene = ReturnType<typeof createScene>;
const fontsReady = () =>
  Promise.race([
    Promise.all([document.fonts.load('40px "Handlee"'), document.fonts.load('20px "Antic Slab"')]),
    new Promise((r) => setTimeout(r, 1500)), // never wait longer than this for the page art
  ]).catch(() => undefined);

export default function Stage({ projects, covered, onFail }: { projects: Project[]; covered: boolean; onFail: () => void }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const cta = useRef<HTMLAnchorElement>(null);
  const api = useRef<Scene>(undefined);
  // The scene rests (on its last frame) while the title curtain covers it or a page flight is on screen.
  const rest = useRef({ covered, flying: false, seen: false });
  const applyRest = () => {
    const r = rest.current, s = api.current;
    if (!s) return;
    s.hold(r.covered || r.flying);
    if (r.seen) s.start();
  };
  const [hud, setHud] = useState<Hud>({ hero: 0, spread: 1, open: false, outro: false });
  const [reduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [step, setStep] = useState(0);
  const n = projects.length;
  const steps = n * SPREADS;

  useEffect(() => {
    let dead = false;
    let cleanup = () => {};
    Promise.all([fontsReady(), rest.current.covered && landed()]).then(() => {
      if (dead || !holder.current || !stage.current) return;
      // A fresh canvas per mount: after forceContextLoss() the old one would hand back a dead context.
      const canvas = document.createElement("canvas");
      canvas.className = "absolute inset-0 h-full w-full";
      canvas.setAttribute("aria-hidden", "true");
      holder.current.append(canvas);
      const el = stage.current;
      let last = "";
      let s: Scene;
      try {
        s = createScene(canvas, projects, {
          mobile: matchMedia("(max-width: 768px)").matches,
          still: reduced,
          onHud: setHud,
          onFrame: (f, o, i, w) => {
            const key = `${f.toFixed(3)} ${o.toFixed(3)} ${i.toFixed(3)} ${w.toFixed(3)}`;
            if (key === last) return;
            last = key;
            el.style.setProperty("--f", f.toFixed(3));
            el.style.setProperty("--o", o.toFixed(3));
            el.style.setProperty("--i", i.toFixed(3));
            el.style.setProperty("--w", w.toFixed(3));
          },
          cta: () => cta.current,
        });
      } catch {
        canvas.remove();
        onFail(); // no WebGL: the page shows the plain list instead
        return;
      }
      api.current = s;
      if (reduced) s.jump(pAt(0, 0, n));
      else if (section.current) {
        const r = section.current.getBoundingClientRect(); // start where the scroll already is
        s.jump(-r.top / Math.max(1, r.height - innerHeight));
      }
      if (import.meta.env.DEV) (window as unknown as { setP?: (p: number) => void }).setP = s.jump;
      const io = new IntersectionObserver(([e]) => ((rest.current.seen = e.isIntersecting) ? applyRest() : s.stop()));
      io.observe(el); // no rendering while off-screen
      const unhold = holdDuringFlight(() => ((rest.current.flying = true), s.hold(true)), () => ((rest.current.flying = false), applyRest()));
      const ro = new ResizeObserver(() => s.resize());
      ro.observe(canvas);
      cleanup = () => {
        io.disconnect();
        unhold();
        ro.disconnect();
        s.dispose();
        canvas.remove();
        api.current = undefined;
      };
    });
    return () => {
      dead = true;
      cleanup();
    };
  }, [projects]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    rest.current.covered = covered;
    applyRest();
  }, [covered]);

  useGsap(section, ({ gsap, ScrollTrigger }, el) => {
    ScrollTrigger.create({ trigger: el, start: "top top", end: "bottom bottom", onUpdate: (st) => api.current?.setP(st.progress) });
    gsap.delayedCall(0.65, () => ScrollTrigger.refresh()); // after Layout's 0.6 s rise, or the start is 14px off
  });

  const go = (to: number) => {
    const k = Math.min(steps - 1, Math.max(0, to));
    setStep(k);
    api.current?.jump(pAt(Math.floor(k / SPREADS), k % SPREADS, n));
  };

  const onTick = (i: number) => {
    if (reduced) return go(i * SPREADS);
    const el = section.current;
    if (!el) return;
    const y = scrollY + el.getBoundingClientRect().top + pAt(i, 0, n) * (el.offsetHeight - innerHeight);
    if (lenis) lenis.scrollTo(y, { duration: 1.6 });
    else scrollTo({ top: y, behavior: "smooth" });
  };

  return (
    <section ref={section} aria-label="The Writers' Guild books" style={{ height: reduced ? undefined : `${TRACK_VH}vh` }}>
      <div ref={stage} className="sticky top-0 h-svh min-h-[560px] [@media(max-height:500px)]:min-h-0 overflow-hidden bg-[#2b2724]">
        <div ref={holder} className="absolute inset-0" />
        <Overlay
          projects={projects}
          hud={hud}
          cta={cta}
          onTick={onTick}
          step={reduced ? { prev: () => go(step - 1), next: () => go(step + 1) } : undefined}
        />
      </div>
    </section>
  );
}
