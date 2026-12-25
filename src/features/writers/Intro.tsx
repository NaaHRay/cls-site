// The first screen of /sub-clubs/writers-guild: the pencil title on the wall (pinboard.ts), played
// once on load at 24 fps, then held, on a full-screen IntroCurtain: no scrolling until it has played, then
// a scroll down slides it away onto the book flight, and scrolling up from the top brings it back.
// Reduced motion: the finished frame, no playback.
import { useEffect, useRef, useState } from "react";
import IntroCurtain from "@/components/IntroCurtain";
import { firstFrameNeeds, holdDuringFlight } from "@/components/fly/hold";
import Skeleton from "@/components/Skeleton";
import { createPinboard, FPS, FRAMES } from "./pinboard";

const fontsReady = () =>
  Promise.race([document.fonts.load('700 100px "Barlow Semi Condensed"'), new Promise((r) => setTimeout(r, 1500))]).catch(() => undefined);

export default function Intro({ onCoverChange }: { onCoverChange: (covered: boolean) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let dead = false;
    let cleanup = () => {};
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const plate = new Image();
    plate.src = "/writers/wall.webp";
    firstFrameNeeds(Promise.all([plate.decode().catch(() => undefined), fontsReady()]).then(() => {
      const canvas = ref.current;
      if (dead || !canvas) return;
      const board = createPinboard(canvas, plate);
      let f = reduced ? FRAMES : 1, raf = 0, t0 = 0, held = false, seen = false;
      const finish = () => {
        f = FRAMES;
        board.draw(f);
        setDone(true);
      };
      const tick = (now: number) => {
        f = Math.min(FRAMES, 1 + ((now - t0) / 1000) * FPS);
        board.draw(f);
        if (f >= FRAMES) return finish();
        raf = held ? 0 : requestAnimationFrame(tick); // held: stay on this frame; play() picks up from it
      };
      const play = () => {
        if (raf || f >= FRAMES || held) return;
        t0 = performance.now() - ((f - 1) / FPS) * 1000;
        raf = requestAnimationFrame(tick);
      };
      board.draw(f);
      setReady(true);
      if (reduced) setDone(true);
      // dev only: pin the clip to one frame for screenshots
      if (import.meta.env.DEV) (window as unknown as { __pb?: (n: number) => void }).__pb = (n) => ((cancelAnimationFrame(raf), (raf = 0), (f = n)), board.draw(n));
      // Off screen: stop, and leave the finished frame so coming back never shows a half-drawn title.
      const io = new IntersectionObserver(([e]) => {
        if ((seen = e.isIntersecting)) return play();
        cancelAnimationFrame(raf);
        raf = 0;
        if (f < FRAMES) finish();
      });
      io.observe(canvas);
      const ro = new ResizeObserver(() => {
        board.resize();
        board.draw(f);
      });
      ro.observe(canvas);
      const unhold = holdDuringFlight(() => void (held = true), () => ((held = false), seen && play()));
      cleanup = () => {
        unhold();
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
      };
    }));
    return () => {
      dead = true;
      cleanup();
    };
  }, []);

  return (
    <IntroCurtain done={done} onCoverChange={onCoverChange}>
    <section aria-label="Writers' Guild" className="relative h-full overflow-hidden bg-[#26231c]">
      <h1 className="sr-only">Writers' Guild</h1>
      <canvas ref={ref} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <Skeleton path="/sub-clubs/writers-guild" gone={ready} />
      <p className={`t-caption pointer-events-none absolute bottom-[48px] left-1/2 -translate-x-1/2 text-ink-black/60 transition-opacity duration-700 max-md:bottom-10 ${done ? "opacity-100" : "opacity-0"}`}>
        Scroll to fly through
      </p>
    </section>
    </IntroCurtain>
  );
}
