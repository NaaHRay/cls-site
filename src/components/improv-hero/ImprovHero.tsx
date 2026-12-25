import { useEffect, useRef, useState } from "react";
import { createImprovHero, type ImprovHero as Engine } from "./engine";
import { firstFrameNeeds, holdDuringFlight } from "@/components/fly/hold";
import Skeleton from "@/components/Skeleton";
import css from "./improv-hero.module.css";

// The Order of Improv hero: the letters of the name tossed along a "Yes, and..." chain on a black stage.
// It plays itself, holds with a SCROLL cue, and reels back into the ink colour when the visitor scrolls.
const LABEL = "Order of Improv: the letters O R D E R O F I M P R O V appear one after another, passed along like a Yes, and chain.";

export default function ImprovHero() {
  const cv = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    let off = false, unhold = () => {}, eng: Engine | undefined;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Montserrat 800 is drawn on the canvas, so wait for it (2.5 s at most) before the first frame.
    firstFrameNeeds(Promise.race([document.fonts.load("800 40px Montserrat"), new Promise((r) => setTimeout(r, 2500))])
      .catch(() => undefined)
      .then(() => {
        if (off) return;
        const e = (eng = createImprovHero(c, reduced));
        unhold = holdDuringFlight(e.pause, e.resume);
        if (import.meta.env.DEV) (window as unknown as { __improv?: unknown }).__improv = { setT: e.setT };
        setReady(true);
      }));
    return () => {
      off = true;
      unhold();
      eng?.destroy();
    };
  }, []);

  return (
    <section aria-label="Order of Improv" className={css.hero}>
      <h1 className="sr-only">Order of Improv</h1>
      <canvas ref={cv} role="img" aria-label={LABEL} className={css.stage} />
      <Skeleton path="/sub-clubs/order-of-improv" belowBar gone={ready} />
    </section>
  );
}
