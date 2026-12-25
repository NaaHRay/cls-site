import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { pauseScroll, resumeScroll } from "@/lib/smooth";
import s from "./IntroCurtain.module.css";

// A page's opening screen as a full-screen layer over the whole site, the bar included. The page can't scroll
// while it shows. Once `done`, the first scroll down (wheel, swipe, ArrowDown / PageDown / Space / End) slides it
// up and away and hands the page back at its top; scrolling up from the very top slides it back down. Used by
// the Quizzers' Circuit promo and the Writers' Guild title. Portalled to <body>: the page's enter animation
// transforms <main>, which would pin a fixed layer to it.
export default function IntroCurtain({ done, onShownChange, onCoverChange, className = "", children }: {
  done: boolean;
  /** Told when the curtain has gone (false) and when it starts coming back (true), to pause a loop meanwhile. */
  onShownChange?: (shown: boolean) => void;
  /** Told when the page starts to show from under the curtain (false) and when it is fully covered again (true). */
  onCoverChange?: (covered: boolean) => void;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const doneRef = useRef(done);
  doneRef.current = done;
  const shownRef = useRef(onShownChange);
  shownRef.current = onShownChange;
  const coverRef = useRef(onCoverChange);
  coverRef.current = onCoverChange;

  useEffect(() => {
    const root = ref.current!, html = document.documentElement, prevOverflow = html.style.overflow;
    // topSince: when the page last came to rest at the top. A flick up the page keeps sending wheel events after
    // it arrives there; only a scroll up once it has rested a moment brings the curtain back.
    let locked = false, state: "in" | "moving" | "out" = "in", timer = 0, touchY = 0, topSince = 0;
    const onScroll = () => { if (scrollY > 0) topSince = 0; else if (!topSince) topSince = performance.now(); };
    const lock = () => { if (locked) return; locked = true; html.style.overflow = "hidden"; pauseScroll(); };
    const unlock = () => { if (!locked) return; locked = false; html.style.overflow = prevOverflow; resumeScroll(); };
    const leave = () => {
      if (!doneRef.current || state !== "in") return;
      state = "moving";
      root.dataset.leaving = "";
      coverRef.current?.(false);
      clearTimeout(timer);
      timer = window.setTimeout(() => { root.hidden = true; unlock(); state = "out"; topSince = performance.now(); shownRef.current?.(false); }, 700);
    };
    const back = () => {
      if (state !== "out" || scrollY > 0 || !topSince || performance.now() - topSince < 400) return;
      state = "moving";
      lock();
      root.hidden = false;
      shownRef.current?.(true);
      void root.offsetHeight; // reflow while still raised, so the slide down plays
      delete root.dataset.leaving;
      clearTimeout(timer);
      timer = window.setTimeout(() => { state = "in"; coverRef.current?.(true); }, 700);
    };
    const onWheel = (e: WheelEvent) => { if (e.deltaY > 0) leave(); else if (e.deltaY < 0) back(); };
    const onTouchStart = (e: TouchEvent) => { touchY = e.touches[0].clientY; };
    const onTouchMove = (e: TouchEvent) => { const dy = touchY - e.touches[0].clientY; if (dy > 30) leave(); else if (dy < -30) back(); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " && (e.target as Element).closest?.("button")) return; // Space presses that button
      if (["ArrowDown", "PageDown", " ", "End"].includes(e.key)) leave();
      else if (["ArrowUp", "PageUp", "Home"].includes(e.key)) back();
    };
    lock();
    addEventListener("wheel", onWheel, { passive: true });
    addEventListener("touchstart", onTouchStart, { passive: true });
    addEventListener("touchmove", onTouchMove, { passive: true });
    addEventListener("keydown", onKey);
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      unlock();
      removeEventListener("wheel", onWheel);
      removeEventListener("touchstart", onTouchStart);
      removeEventListener("touchmove", onTouchMove);
      removeEventListener("keydown", onKey);
      removeEventListener("scroll", onScroll);
    };
  }, []);

  return createPortal(<div ref={ref} className={`${s.curtain} ${className}`}>{children}</div>, document.body);
}
