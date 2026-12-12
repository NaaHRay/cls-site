import { useEffect, useRef, useState } from "react";
import { createImprovHero, type ImprovHero as Engine, type Palette } from "./engine";
import { holdDuringFlight } from "@/components/fly/hold";

// The Order of Improv hero: the letters of the name tossed along a "Yes, and..." chain on a black stage.
// It plays itself, holds with a SCROLL cue, and reels back into the ink colour when the visitor scrolls.
// `showDevControls` adds the reference's Replay, timeline and palette buttons (off in production).
const LABEL = "Order of Improv: the letters O R D E R O F I M P R O V appear one after another, passed along like a Yes, and chain.";

export default function ImprovHero({ palette = 1, showDevControls = false }: { palette?: Palette; showDevControls?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const eng = useRef<Engine | null>(null);
  const [pal, setPal] = useState<Palette>(palette);
  const [t, setT] = useState(0);

  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    let off = false, unhold = () => {};
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Montserrat 800 is drawn on the canvas, so wait for it (2.5 s at most) before the first frame.
    Promise.race([document.fonts.load("800 40px Montserrat"), new Promise((r) => setTimeout(r, 2500))])
      .catch(() => undefined)
      .then(() => {
        if (off) return;
        const e = (eng.current = createImprovHero(c, { palette: pal, reduced, onFrame: showDevControls ? (v) => setT(v) : undefined }));
        unhold = holdDuringFlight(e.pause, e.resume);
        if (import.meta.env.DEV) (window as unknown as { __improv?: unknown }).__improv = { setT: (v: number) => eng.current?.setT(v) };
      });
    return () => {
      off = true;
      unhold();
      eng.current?.destroy();
      eng.current = null;
    };
    // the palette is switched live below, so it is not a dependency
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section aria-label="Order of Improv" style={{ background: "#070707" }}>
      <h1 className="sr-only">Order of Improv</h1>
      <canvas ref={cv} role="img" aria-label={LABEL} style={{ width: "100%", display: "block" }} />
      {showDevControls && (
        <div className="flex items-center gap-3 p-3 text-sm text-white">
          <button type="button" onClick={() => eng.current?.replay()}>Replay</button>
          <input type="range" min={0} max={1000} value={Math.round(t * 1000)} aria-label="Timeline" className="flex-1" onChange={(e) => eng.current?.setT(+e.target.value / 1000)} />
          {([0, 1] as const).map((p) => (
            <button key={p} type="button" aria-pressed={pal === p} onClick={() => { setPal(p); eng.current?.setPalette(p); }}>{p ? "Society" : "Reference"}</button>
          ))}
        </div>
      )}
    </section>
  );
}
