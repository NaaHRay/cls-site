// The engine behind "Inside the club". The page scroll (through Lenis) drives one ScrollTrigger over
// the tall section; its progress becomes a target in virtual px, a lerped `cur` follows it on GSAP's
// ticker, and render() writes transforms straight to the DOM. React only hears about the active dot.
// Nothing here listens to the wheel, so the page is never trapped: past either end the scroll is
// simply the page's again. Skipped under prefers-reduced-motion (useGsap), which leaves the CSS's
// stacked layout.
import { useRef, type RefObject } from "react";
import { useGsap } from "@/lib/gsap";
import { lenis } from "@/lib/smooth";
import { activeIndex, fadeOpacity, layout, lerpStep, numeralPin, snapTarget, stepTarget, type Layout } from "./engine";

/** Keys go to the control that has focus, never to the chapters. */
const OWN_KEYS = "a, button, input, textarea, select, [contenteditable]";
const KEYS: Record<string, 1 | -1 | "first" | "last"> = {
  ArrowDown: 1,
  PageDown: 1,
  " ": 1,
  ArrowUp: -1,
  PageUp: -1,
  Home: "first",
  End: "last",
};
const SNAP_IDLE_MS = 220;
const easeOut = (t: number) => 1 - (1 - t) ** 2; // power2.out

export function useClubScroll(root: RefObject<HTMLElement | null>, onActive: (i: number) => void) {
  const goRef = useRef<(i: number) => void>(undefined);

  useGsap(root, ({ gsap, ScrollTrigger }, section) => {
    const all = (k: string) => [...section.querySelectorAll<HTMLElement>(`[data-cs=${k}]`)];
    const [frame] = all("frame");
    const [card] = all("card");
    const [slab] = all("slab");
    const [cue] = all("cue");
    const slider = all("slider")[0] as HTMLInputElement;
    const chapters = all("chapter");
    const numerals = all("numeral");
    const fades = chapters.map((ch) => [...ch.querySelectorAll<HTMLElement>("[data-fade]")]); // cadence, body2
    let L: Layout = layout(card.clientHeight, chapters.length);
    let numTop = 0;
    let numH = 0;
    let cur = 0;
    let tgt = 0;
    let lastMove = 0;
    let active = -1;
    let touching = false;
    let dragging = false;
    let ticking = false;
    let dead = false;

    const st = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (s) => {
        tgt = s.progress * L.MAX;
        lastMove = performance.now();
      },
    });

    const render = () => {
      chapters.forEach((ch, i) => {
        const rel = L.tops[i] - cur;
        ch.style.transform = `translate3d(0,${rel}px,0)`;
        numerals[i].style.transform = `translate3d(0,${numeralPin(rel, L.HC, numH, numTop)}px,0)`;
        const o = fadeOpacity(rel, L.HC, L.H).toFixed(3);
        for (const f of fades[i]) f.style.opacity = o;
      });
      slab.style.transform = `translate3d(0,${L.MAX - cur}px,0)`;
      if (!dragging) slider.value = String(Math.round((cur / L.MAX) * 1000));
      const a = activeIndex(cur, L);
      if (a !== active) {
        active = a;
        onActive(a);
      }
      if (cur > 4 && cue.style.opacity !== "0") cue.style.opacity = "0";
    };

    const scrollTo = (px: number, duration: number) => {
      const y = st.start + px;
      lastMove = performance.now() + duration * 1000; // no snapping until this glide has landed
      if (lenis) lenis.scrollTo(y, duration ? { duration, easing: easeOut, force: true } : { immediate: true, force: true });
      else window.scrollTo({ top: y, behavior: duration ? "smooth" : "auto" });
    };

    const tick = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs, 100) / 1000 || 1 / 60;
      cur = lerpStep(cur, tgt, dt);
      if (Math.abs(tgt - cur) < 0.05) cur = tgt;
      render();
      // Snap judges the scroll position itself (tgt): cur still trails it for a moment after the scroll stops.
      if (touching || dragging || performance.now() - lastMove < SNAP_IDLE_MS) return;
      const t = snapTarget(tgt, L);
      if (t !== null) scrollTo(t, 0.6);
    };

    const setTicking = (on: boolean) => {
      if (on === ticking) return;
      ticking = on;
      if (on) {
        cur = tgt; // arriving from far away: no sweep through the chapters
        gsap.ticker.add(tick);
      } else gsap.ticker.remove(tick);
    };

    const measure = () => {
      if (dead) return;
      L = layout(card.clientHeight, chapters.length);
      numTop = parseFloat(getComputedStyle(card).getPropertyValue("--head")) || 0;
      numH = numerals[0].offsetHeight;
      chapters.forEach((ch) => (ch.style.height = `${L.HC}px`));
      section.style.height = `${frame.offsetHeight + L.MAX}px`;
      ScrollTrigger.refresh();
      tgt = st.progress * L.MAX;
      cur = tgt;
      render();
    };
    measure();

    const visible = ScrollTrigger.create({
      trigger: section,
      start: "top bottom",
      end: "bottom top",
      onToggle: (s) => setTicking(s.isActive),
    });
    setTicking(visible.isActive);

    const ro = new ResizeObserver(() => measure());
    ro.observe(card);
    document.fonts?.ready.then(measure); // Handlee arriving late changes the numeral height
    gsap.delayedCall(0.65, () => ScrollTrigger.refresh()); // after Layout's 0.6 s rise, as in Stage.tsx

    const onKey = (e: KeyboardEvent) => {
      const dir = KEYS[e.key];
      if (!dir || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const y = st.scroll(); // pinned includes both ends, where st.isActive is false
      if (!((y >= st.start - 1 && y <= st.end + 1) || section.contains(document.activeElement))) return;
      if (e.target instanceof Element && e.target.closest(OWN_KEYS)) return;
      const t = stepTarget(tgt, L, dir);
      if (t === null) return; // nowhere further inside: the key scrolls the page
      e.preventDefault();
      scrollTo(t, 0.6);
    };
    const onSlide = () => scrollTo((Number(slider.value) / 1000) * L.MAX, 0);
    const onDragStart = () => (dragging = true);
    const onDragEnd = () => {
      dragging = false;
      lastMove = performance.now();
    };
    const onTouchStart = () => (touching = true);
    const onTouchEnd = () => {
      touching = false;
      lastMove = performance.now();
    };

    addEventListener("keydown", onKey);
    slider.addEventListener("input", onSlide);
    slider.addEventListener("pointerdown", onDragStart);
    addEventListener("pointerup", onDragEnd);
    section.addEventListener("touchstart", onTouchStart, { passive: true });
    section.addEventListener("touchend", onTouchEnd, { passive: true });
    section.addEventListener("touchcancel", onTouchEnd, { passive: true });

    goRef.current = (i) => scrollTo(L.stops[i], 0.6);

    return () => {
      dead = true;
      goRef.current = undefined;
      setTicking(false);
      ro.disconnect();
      removeEventListener("keydown", onKey);
      slider.removeEventListener("input", onSlide);
      slider.removeEventListener("pointerdown", onDragStart);
      removeEventListener("pointerup", onDragEnd);
      section.removeEventListener("touchstart", onTouchStart);
      section.removeEventListener("touchend", onTouchEnd);
      section.removeEventListener("touchcancel", onTouchEnd);
      section.style.height = "";
    };
  });

  return { go: (i: number) => goRef.current?.(i) };
}
