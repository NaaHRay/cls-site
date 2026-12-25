import { useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import ScrollRail from "@/components/ScrollRail";
import { PLACEHOLDER as P } from "@/content/placeholders";
import { lowPower } from "@/lib/device";
import { useGsap } from "@/lib/gsap";
import { lenis } from "@/lib/smooth";
import { BEATS, BEAT_NAMES, FOCUS, LENGTH, PHONE as PHONE_TIMES, SETTLE, beatAt } from "./beats";
import Cursor from "./Cursor";
import { createPaper } from "./paper";
import DiaryBook, { BOOK_H, BOOK_W, HINGE_X, PAGE_H, PAGE_W, RIM, SPINE_W } from "./DiaryBook";
import ReadPiece from "./ReadPiece";
import TopBar, { type TopBarHandle } from "./TopBar";

// The Club Diary: six beats on scroll. A dim room, one book, a camera that moves over it, a pen line
// that draws itself across each spread, a top bar with progress; the book closes at the end and the
// pen writes the closing line on the cover.
//
// Mechanism: a tall section with a native sticky stage (no GSAP pin spacer, no scroll lock); one GSAP
// timeline, scrubbed by ScrollTrigger with a smoothed scrub, drives everything. The scroll itself is
// never taken over.
//
// Depth of field: the scroll is the only thing that moves focus. Every `data-focus` group in the book sits
// soft and dim, resolves while the camera dollies to it and softens when the camera leaves (FOCUS, beats.ts).
//
// Phones run the same scene (`phone`): the book is set in larger type (DiaryBook), the camera frames one page
// at a time across the full screen, and the costly parts are cut (no blur, and a turning page bends in fewer strips).
//
// Layers, back to front: room (ground) > lens (blur on entry, perspective) > camera > book (+ pen lines)
// > veil (a fixed vignette and lamp) > hint, top bar.

const BAR_AT = 1.6; // when the top bar arrives

// The static pose (before GSAP loads): the whole open book, gently tilted.
const STATIC = { rotateX: 22, rotateZ: -3, fill: 0.74 };
const PHONE = { rotateX: 0, rotateZ: 0, fill: 0.94 };

const FAINT = 0.3; // phones: how strong a group's ink is before its stop
const VIEW = 760; // phones: how much of a page (in book units) spans the screen; its text column is 690

export default function DiaryStage({ phone = false }: { phone?: boolean }) {
  const T = phone ? PHONE_TIMES : { BEATS, SETTLE, FOCUS, LENGTH };
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<TopBarHandle>(null);
  const [pose, setPose] = useState({ ...STATIC, scale: 0.5, zoom: 1 });
  const [coverOn, setCoverOn] = useState(false); // the diary has risen: "CLS" may type itself, once
  const [writing, setWriting] = useState(false); // beat 5 on screen: the member line may type itself
  const [beat, setBeat] = useState(0); // the beat on screen (the rail's current stop)
  const time = useRef(0); // where the timeline is, in screens

  // Scroll the page to timeline time t (the scroll is the only clock; the scene is never animated directly).
  const scrollToTime = (t: number) => {
    const el = root.current!;
    const top = el.getBoundingClientRect().top + window.scrollY + (t / T.LENGTH) * (el.offsetHeight - window.innerHeight);
    if (lenis) lenis.scrollTo(top, { duration: 1.6 });
    else window.scrollTo({ top, behavior: "smooth" });
  };
  // Keyboard: Left/Right arrows step between beats while focus is inside the diary (Up/Down keep
  // scrolling the page, Shift+arrows nudge a focused photo). The rail's buttons do the same by click or Enter.
  const jump = (i: number) => scrollToTime(T.SETTLE[Math.max(0, Math.min(T.SETTLE.length - 1, i))]);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") { e.preventDefault(); jump(beat + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); jump(beat - 1); }
  };
  // Focus follows the content: tabbing to a tab, a photo or the torn page brings its beat on screen.
  const onFocus = (e: FocusEvent) => {
    const f = T.FOCUS[(e.target as Element).closest("[data-focus]")?.getAttribute("data-focus") ?? ""];
    if (f) { // a soft group: bring it into focus, unless it already is
      if (time.current < f[0] + f[1] - 0.05 || time.current > f[2]) scrollToTime(f[0] + f[1]);
      return;
    }
    const n = Number((e.target as Element).closest("[data-beat]")?.getAttribute("data-beat"));
    if (n >= 1 && n - 1 !== beat) jump(n - 1);
  };
  // Beat 1: clicking the closed cover opens the diary early.
  const onStageClick = (e: MouseEvent) => {
    if ((e.target as Element).closest("[data-cover]") && time.current < 1.4) scrollToTime(phone ? T.SETTLE[0] : 1.7);
  };

  // Static pose: fit the whole book in the room.
  useLayoutEffect(() => {
    const fit = () => {
      const r = stage.current!.getBoundingClientRect();
      const p = phone ? PHONE : STATIC;
      // Phones lay the book out at its reading size (CSS zoom) instead of scaling a big one down: the browser keeps a
      // bitmap per page at layout size, so this is a quarter of the memory, and the text is exactly 1:1 when read.
      const zoom = phone ? r.width / VIEW : 1;
      setPose({ ...p, zoom, scale: Math.min((r.width * p.fill) / BOOK_W, (r.height * p.fill) / BOOK_H) / zoom });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage.current!);
    return () => ro.disconnect();
  }, [phone]);

  useGsap(root, ({ gsap }, el) => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const st = stage.current!;
      el.removeAttribute("data-diary-static");
      const cam = el.querySelector<HTMLElement>(".diary-camera")!;
      const lens = el.querySelector<HTMLElement>(".diary-lens")!;
      const leaves = gsap.utils.toArray<HTMLElement>(".diary-leaf", el);
      const pen = (id: string) => el.querySelector<SVGGElement>(`.pen-${id}`)!;

      // Camera poses. A pose puts book point (bx, by) at the centre of the room at scale s.
      // Values are functions so they recompute on resize (invalidateOnRefresh).
      const vw = () => st.clientWidth;
      const vh = () => lens.clientHeight;
      const fit = () => Math.min((vw() * 0.74) / BOOK_W, (vh() * 0.74) / BOOK_H);
      const half = () => Math.min((vw() * 0.5) / PAGE_W, (vh() * 0.8) / PAGE_H); // one page fills the view
      const close = () => Math.min(1, vw() / 1150); // the close-up: scale 1 = crisp text
      const k = (f: () => number, m: number) => () => f() * m;
      const pose = (bx: number, by: number | (() => number), s: () => number, rx: number, rz: number, dx: () => number = () => 0, dy: () => number = () => 0) => ({
        x: () => (BOOK_W / 2 - bx) * s() + dx(),
        y: () => (BOOK_H / 2 - (typeof by === "number" ? by : by())) * s() + dy(),
        scale: phone ? () => (s() * VIEW) / vw() : s, // phones: the book is already laid out at vw / VIEW (its zoom)
        rotationX: rx,
        rotation: rz,
      });
      const rightPageX = HINGE_X + SPINE_W / 2 + PAGE_W / 2;
      const leftPageX = RIM + PAGE_W / 2;
      const back = pose(HINGE_X, BOOK_H / 2, k(fit, 1.12), 8, -1); // pulled back to watch a page turn

      // Pen lines start hidden and undrawn.
      gsap.set(".pen", { opacity: 0 });
      gsap.set(".pen-node", { scale: 0, transformOrigin: "50% 50%" });
      el.querySelectorAll<SVGPathElement>(".pen-path").forEach((p) => {
        const len = p.getTotalLength();
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });
      gsap.set(".diary-tape", { opacity: 0 });
      gsap.set(".diary-spine-card", { opacity: 0 }); // tucked in only while beat 3 is on screen
      gsap.set(".diary-tagline", { clipPath: "inset(0 100% 0 0)" });
      gsap.set(".diary-keep", { opacity: 0 });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.2, // the scene glides after the scroll instead of jumping with it
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const t = self.progress * T.LENGTH;
            time.current = t;
            st.toggleAttribute("data-entering", t < 0.9); // the lens blurs the scene: the veil skips its own blur
            setBeat(beatAt(t, T.BEATS));
            if (t > 0.5) setCoverOn(true);
            setWriting(t > T.BEATS[4] + 0.4 && t < T.BEATS[5]);
            bar.current?.set(beatAt(t, T.BEATS), self.progress, t > BAR_AT);
          },
        },
      });

      // Draw a pen line from `at` for `dur`: the stroke runs, the head rides its tip, the nodes pop in turn.
      const draw = (id: string, at: number, dur: number) => {
        const g = pen(id);
        const path = g.querySelector<SVGPathElement>(".pen-path")!;
        const nodes = g.querySelectorAll(".pen-node");
        tl.set(g, { opacity: 1 }, at)
          .to(path, { strokeDashoffset: 0, duration: dur }, at)
          .to(g.querySelector(".pen-head"), { motionPath: { path, align: path, alignOrigin: [0.5, 0.5] }, duration: dur }, at);
        if (nodes.length) tl.to(nodes, { scale: 1, duration: 0.05, stagger: dur / (nodes.length + 1), ease: "back.out(3)" }, at + dur / (nodes.length + 1));
      };
      // Fade a spread's line as its page turns away (and bring it back when scrolling up).
      const fade = (id: string, at: number) => tl.to(pen(id), { opacity: 0, duration: 0.2 }, at);
      // One leaf turning (to -180 = onto the left pile, to 0 = back onto the right). Paper isn't a plank:
      // it eases in and out, lifts off the stack on the way, darkens towards its free edge
      // (.diary-shade) and throws a shadow on the page it passes over (.diary-cast), right pile first on a
      // forward turn, left first on the way back. All of it rides the one scrubbed timeline.
      // Paper leaves (1 up; the cover is a board) also bend, with their own light and shadows: see paper.ts, which
      // reads this turn's angle every frame. Weak machines keep the stiff turn.
      const turns: [number, number, number][] = [];
      const cleanups: (() => void)[] = [];
      const flip = (i: number, to: number, at: number, dur: number, bends = i > 0 && !lowPower) => {
        const leaf = leaves[i];
        const shade = leaf.querySelectorAll(".diary-shade");
        const cast = (side: string) => el.querySelector(`.diary-cast[data-leaf="${i}"][data-side="${side}"]`)!;
        const [first, second] = to < 0 ? [cast("r"), cast("l")] : [cast("l"), cast("r")];
        const h = dur / 2;
        tl.to(leaf, { rotationY: to, duration: dur, ease: "sine.inOut" }, at)
          .to(leaf, { z: 18, duration: h, ease: "sine.out" }, at) // straight up off the pile: a tilt would cut through the pages below
          .to(leaf, { z: 0, duration: h, ease: "sine.in" }, at + h);
        if (bends) { turns.push([i, at, at + dur]); return; }
        tl.to(shade, { opacity: 1, duration: h, ease: "sine.out" }, at)
          .to(shade, { opacity: 0, duration: h, ease: "sine.in" }, at + h)
          .to(first, { opacity: 1, duration: dur * 0.3, ease: "sine.out" }, at)
          .to(first, { opacity: 0, duration: dur * 0.25, ease: "sine.in" }, at + dur * 0.3)
          .to(second, { opacity: 1, duration: dur * 0.25, ease: "sine.out" }, at + dur * 0.4)
          .to(second, { opacity: 0, duration: dur * 0.35, ease: "sine.in" }, at + dur * 0.65);
      };
      const turn = (i: number, at: number) => flip(i, -180, at, 0.55);

      tl.fromTo(leaves, { rotationY: 0 }, { rotationY: 0, duration: 0.01 }, 0);

      // Depth of field. A group is soft (blur by tier, dimmed) until its stop: it resolves, then drops the filter
      // (a blur(0) filter still costs a pass), and softens again when the camera leaves. The CSS in components.css
      // gives the page clones (paper.ts) the same soft look, so a turning page doesn't pop sharp.
      const BLUR = lowPower ? { near: 1.5, mid: 2.5 } : { near: 3, mid: 5 }; // weak machines: half the radius, half the cost
      const soft = (_: number, g: Element) => `blur(${BLUR[(g.getAttribute("data-tier") as keyof typeof BLUR) ?? "near"]}px) brightness(0.82)`;
      const sharp = "blur(0px) brightness(1)";
      const groups = (id: string) => el.querySelectorAll(`[data-focus="${id}"]`);
      gsap.set(el.querySelectorAll("[data-focus]"), phone ? { opacity: FAINT } : { filter: soft });
      Object.entries(T.FOCUS).forEach(([id, [from, dur, away, awayDur]]) => {
        const g = groups(id);
        if (phone) { // no blur: the ink comes up and goes faint again
          tl.to(g, { opacity: 1, duration: dur }, from).to(g, { opacity: FAINT, duration: awayDur }, away);
          return;
        }
        tl.to(g, { filter: sharp, duration: dur, ease: "power2.out" }, from)
          .set(g, { filter: "none" }, from + dur)
          .set(g, { filter: sharp }, away)
          .to(g, { filter: soft, duration: awayDur, ease: "power2.in" }, away);
      });

      if (phone) {
        // One page fills the screen. shot() frames the book from y0 to y1 at reading size (smaller only if the screen is
        // too short for it); on a tall screen, where the whole page fits, it stays centred on the page.
        const [L, R] = [leftPageX, rightPageX];
        const shot = (bx: number, y0: number, y1: number, rx = 2, rz = 0) => {
          const s = () => Math.min(vw() / VIEW, vh() / (y1 - y0));
          const by = () => {
            const h = vh() / s() / 2, mid = BOOK_H / 2;
            return Math.max(Math.min(h, mid), Math.min(Math.max(BOOK_H - h, mid), (y0 + y1) / 2));
          };
          return pose(bx, by, s, rx, rz);
        };
        st.toggleAttribute("data-entering", true); // the hint is up from the first frame
        const go = (to: ReturnType<typeof shot>, at: number, dur = 0.45) => tl.to(cam, { ...to, duration: dur, ease: "sine.inOut" }, at);
        const wide = pose(HINGE_X, BOOK_H / 2, () => Math.min(vw() / 1500, vh() / 1500), 10, -2); // pulled back to watch a turn
        const cover = () => Math.min((vw() * 0.9) / 1042, (vh() * 0.86) / BOOK_H);
        const [, b2, b3, b4, b5, b6] = T.BEATS;

        // 1: the closed book rises, opens; the title, the story, then across to the right-hand page
        tl.fromTo(
          cam,
          pose(R, BOOK_H / 2, k(cover, 0.7), 50, -12, () => vw() * 0.12, () => vh() * 0.62),
          { ...pose(R, BOOK_H / 2, cover, 10, -3), duration: 0.85, ease: "power2.out" },
          0,
        );
        flip(0, -180, 0.95, 0.65);
        go(shot(L, 60, 850), 1.05, 0.7);
        draw("a", 1.5, 1);
        go(shot(L, 480, 1200), 2.1, 0.4);
        go(shot(R, 60, 900), 2.9);
        // 2: the years turn; the rows, then the hanging tag
        fade("a", b2);
        go(wide, b2, 0.35);
        [1, 2, 3].forEach((i, n) => flip(i, -180, b2 + 0.1 + n * 0.12, 0.5));
        go(shot(L, 60, 1000), b2 + 0.6, 0.5);
        draw("b", b2 + 0.75, 1.4);
        go(shot(R, 60, 1000), b2 + 1.5);
        // 3: the society, then the four bookmarks at the page's edge
        fade("b", b3);
        go(wide, b3, 0.3);
        turn(4, b3 + 0.1);
        go(shot(L, 60, 1000), b3 + 0.45);
        go(shot(R + 200, 100, 1200), b3 + 1.3);
        draw("c", b3 + 1.45, 0.7);
        // 4: down the photos, across, down the counts
        fade("c", b4);
        go(wide, b4, 0.3);
        turn(5, b4 + 0.1);
        go(shot(L, 60, 700), b4 + 0.45);
        draw("d", b4 + 0.7, 1.6);
        go(shot(L, 640, 1260), b4 + 1.1, 0.4);
        go(shot(R, 60, 800), b4 + 1.7);
        go(shot(R, 420, 1240), b4 + 2.35, 0.35);
        // 5: the torn page, then the note beside it
        fade("d", b5);
        go(wide, b5, 0.3);
        turn(6, b5 + 0.1);
        go(shot(L, 100, 1080), b5 + 0.45);
        draw("e", b5 + 0.7, 1.2);
        go(shot(R, 100, 900), b5 + 1.4);
        // 6: every leaf turns back and the pen writes the closing line on the cover
        fade("e", b6);
        [...leaves.keys()].reverse().forEach((i, n) => flip(i, 0, b6 + 0.05 + n * 0.05, 0.34, false));
        go(pose(R, BOOK_H / 2, cover, 8, -3) as ReturnType<typeof shot>, b6 + 0.05, 0.6);
        tl.to(".diary-tape", { opacity: 1, duration: 0.1 }, b6 + 0.6);
        draw("f", b6 + 0.6, 0.6);
        tl.to(".diary-tagline", { clipPath: "inset(0 0% 0 0)", duration: 0.5 }, b6 + 0.65).to(".diary-keep", { opacity: 1, duration: 0.12 }, b6 + 1.15);
      } else {
      // Beat 1 — Founding. The closed book rises from the bottom right, tilted and out of focus.
      tl.fromTo(
        cam,
        pose(rightPageX, BOOK_H / 2, k(fit, 0.8), 55, -9, () => vw() * 0.28, () => vh() * 0.5),
        { ...pose(rightPageX, BOOK_H / 2, half, 16, -3), duration: 1, ease: "power2.out" },
        0,
      ).fromTo(lens, { filter: `blur(${lowPower ? 5 : 10}px)` }, { filter: "blur(0px)", duration: 0.9 }, 0)
        // blur(0px) still costs a render pass over the whole scene: drop the filter once sharp
        .set(lens, { filter: "none" }, 0.9);
      // the cover opens while the camera pulls back to the whole spread; then in to the title and down
      flip(0, -180, 1, 0.6);
      tl.to(cam, { ...pose(HINGE_X, BOOK_H / 2, fit, 10, -2), duration: 0.5 }, 1)
        .to(cam, { ...pose(leftPageX - 40, 420, close, 4, -1), duration: 0.7 }, 1.5)
        .to(cam, { ...pose(leftPageX, 900, close, 3, 0), duration: 0.6 }, 2.2);
      draw("a", 1.6, 1.2);

      // Beat 2 — Evolution. Pull back, the years turn, the line runs through them to the hanging tag.
      const b2 = BEATS[1];
      tl.to(cam, { ...back, duration: 0.8 }, b2 - 0.1);
      fade("a", b2);
      // the years flick over in a loose, overlapping run
      [1, 2, 3].forEach((i, k) => flip(i, -180, b2 + 0.05 + k * 0.14, 0.5));
      tl.to(cam, { ...pose(560, 560, k(close, 0.85), 3, 0), duration: 0.6 }, b2 + 0.7).to(
        cam,
        { ...pose(1760, 560, k(close, 0.85), 3, -1), duration: 0.6 },
        b2 + 1.3,
      );
      draw("b", b2 + 0.7, 1.2);

      // Beat 3 — The four clubs. Turn; the camera finds the card in the spine, then the bookmark tabs.
      const b3 = BEATS[2];
      tl.to(cam, { ...back, duration: 0.4 }, b3);
      fade("b", b3 + 0.05);
      turn(4, b3 + 0.12); // the camera pulls back first, then the page goes
      tl.to(cam, { ...pose(HINGE_X + 120, 400, k(close, 0.95), 4, 0), duration: 0.45 }, b3 + 0.45).to(
        cam,
        { ...pose(1880, 600, k(close, 0.8), 4, -1), duration: 0.5 },
        b3 + 0.95,
      );
      draw("c", b3 + 0.5, 0.95);
      tl.to(".diary-spine-card", { opacity: 1, duration: 0.1 }, b3 + 0.1);

      // Beat 4 — Events. Turn; polaroids on the left, three stat boxes on the right.
      const b4 = BEATS[3];
      tl.to(cam, { ...back, duration: 0.4 }, b4);
      fade("c", b4 + 0.05);
      turn(5, b4 + 0.12);
      tl.to(cam, { ...pose(500, 640, k(close, 0.85), 3, 1), duration: 0.5 }, b4 + 0.45).to(
        cam,
        { ...pose(1600, 640, k(close, 0.8), 3, -1), duration: 0.5 },
        b4 + 1.0,
      );
      draw("d", b4 + 0.5, 1.0);
      tl.to(".diary-spine-card", { opacity: 0, duration: 0.05 }, b4 + 0.1); // its page is turning away

      // Beat 5 — Member writing. Turn; the torn pages, then the right-hand page.
      const b5 = BEATS[4];
      tl.to(cam, { ...back, duration: 0.4 }, b5);
      fade("d", b5 + 0.05);
      turn(6, b5 + 0.12);
      tl.to(cam, { ...pose(500, 640, k(close, 0.9), 3, 0), duration: 0.5 }, b5 + 0.45).to(
        cam,
        { ...pose(1500, 600, k(close, 0.85), 3, 0), duration: 0.45 },
        b5 + 0.95,
      );
      draw("e", b5 + 0.5, 0.85);

      // Beat 6 — Close. Every leaf turns back, the cover shuts, and the pen writes the closing line on it.
      const b6 = BEATS[5];
      fade("e", b6);
      [...leaves.keys()].reverse().forEach((i, k) => flip(i, 0, b6 + 0.05 + k * 0.05, 0.34, false)); // flat: a bending page is many copies of itself, and here all turn at once
      tl.to(cam, { ...pose(rightPageX, BOOK_H / 2 + 20, half, 12, -3), duration: 0.6 }, b6 + 0.05);
      tl.to(".diary-tape", { opacity: 1, duration: 0.1 }, b6 + 0.6);
      draw("f", b6 + 0.65, 0.75);
      tl.to(".diary-tagline", { clipPath: "inset(0 0% 0 0)", duration: 0.6 }, b6 + 0.7).to(".diary-keep", { opacity: 1, duration: 0.15 }, b6 + 1.25);

      }

      // The timeline's length was set by the stickers' drift tween (LENGTH); keep it, so scroll progress maps to
      // the same screens as BEATS and SETTLE.
      tl.set({}, {}, T.LENGTH);

      // The bending pages, once a frame after the timeline has moved the leaves. They have their own momentum, so they
      // may still be settling when the scroll has stopped; a page near its turn gets its strips cut beforehand.
      if (turns.length) {
        const paper = createPaper(el, (leaf) => Math.abs(gsap.getProperty(leaf, "rotationY") as number), phone ? 4 : 8);
        const step = (_: number, ms: number) => {
          const now = tl.time();
          paper.step(ms / 1000, (i) => turns.some(([leaf, from, to]) => leaf === i && now > from - 0.6 && now < to + 0.25));
        };
        gsap.ticker.add(step);
        cleanups.push(() => { gsap.ticker.remove(step); paper.destroy(); });
      }

      return () => {
        el.setAttribute("data-diary-static", "");
        cleanups.forEach((f) => f());
      };
    });
  });

  return (
    <section
      id="about"
      ref={root}
      data-diary-static=""
      aria-label="About the club: the club diary"
      className="relative h-[1180svh] max-md:h-[1640svh] motion-reduce:h-auto"
    >
      <div ref={stage} onClick={onStageClick} onKeyDown={onKeyDown} onFocus={onFocus} className="sticky top-0 h-[100svh] min-h-[560px] max-md:h-[100lvh] max-md:min-h-0 overflow-hidden bg-ground">
        {/* phones: the stage is as tall as the screen ever gets, so nothing shows under it when the address bar slides
            away; the scene is centred in the part that is always visible (svh), so it never moves with the bar */}
        <div className="diary-lens absolute inset-0 max-md:bottom-auto max-md:h-[100svh] flex items-center justify-center" style={{ perspective: 2200 }}>
          <div
            className="diary-camera will-change-transform"
            style={{
              transformStyle: "preserve-3d",
              transform: `scale(${pose.scale}) rotateX(${pose.rotateX}deg) rotateZ(${pose.rotateZ}deg)`,
            }}
          >
            <div style={{ transformStyle: "preserve-3d", zoom: pose.zoom }}>
              <DiaryBook phone={phone} writing={writing} cover={coverOn} />
            </div>
          </div>
        </div>

        <div aria-hidden="true" className="diary-veil absolute inset-0 pointer-events-none" />

        <TopBar ref={bar} />
        <Cursor />
        <ScrollRail names={BEAT_NAMES} current={beat} onJump={jump} label="Diary beats" className="absolute right-[10px] top-1/2 -translate-y-1/2 z-[20] bg-ground border border-line rounded-sm py-[6px] pl-[6px] max-md:sr-only" />
        <p className="diary-hint absolute top-[64px] left-1/2 -translate-x-1/2 z-[10] t-label text-ink border border-line-strong bg-ground rounded-pill px-5 py-2 whitespace-nowrap max-md:text-[14px]! max-md:tracking-[0.03em]! max-md:px-4">
          {P.scrollHint}
        </p>
      </div>
      <ReadPiece />
    </section>
  );
}
