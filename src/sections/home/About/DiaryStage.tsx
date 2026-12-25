import { useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import ScrollRail from "@/components/ScrollRail";
import { PLACEHOLDER as P } from "@/content/placeholders";
import { lowPower } from "@/lib/device";
import { useGsap } from "@/lib/gsap";
import { lenis } from "@/lib/smooth";
import { BEATS, BEAT_NAMES, FOCUS, LENGTH, SETTLE, THREAD, beatAt } from "./beats";
import Cursor from "./Cursor";
import { createPaper } from "./paper";
import DiaryBook, { BOOK_H, BOOK_W, HINGE_X, PAGE_H, PAGE_W, RIM, SPINE_W } from "./DiaryBook";
import TopBar, { type TopBarHandle } from "./TopBar";

// The Club Diary: twenty years of the club in nine chapters, on scroll. A dim room, one book, a camera that moves over
// it, a red thread that the scroll pays out from page to page, a top bar with progress. How a page turns tells the story as much as what is on it:
// beats.ts has the score.
//
// Mechanism: a tall section with a native sticky stage (no GSAP pin spacer, no scroll lock); one GSAP
// timeline, scrubbed by ScrollTrigger with a smoothed scrub, drives everything. The scroll itself is
// never taken over.
//
// Depth of field: the scroll is the only thing that moves focus. Every page of writing (`data-focus`) sits soft and
// dim, resolves while the camera dollies to it and softens when the camera leaves (FOCUS, beats.ts).
//
// Phones run the same score (`phone`): the book is set in larger type (DiaryBook), the camera frames one page
// at a time across the full screen, and the costly parts are cut (no blur, and a turning page bends in fewer strips).
//
// Layers, back to front: room (ground) > lens (blur on entry, perspective) > camera > book
// > veil (a fixed vignette and lamp) > hint, top bar.

const BAR_AT = 1.6; // when the top bar arrives

// The static pose (before GSAP loads): the whole open book, gently tilted.
const STATIC = { rotateX: 22, rotateZ: -3, fill: 0.74 };
const PHONE = { rotateX: 0, rotateZ: 0, fill: 0.94 };

const FAINT = 0.3; // phones: how strong a page's ink is before its stop
const VIEW = 760; // phones: how much of a page (in book units) spans the screen; its text column is 690
const WARM = 0.004; // too faint to see, but drawn
const LEAD = 0.6; // how long before and after a turn (on the timeline) its pages are kept ready

export default function DiaryStage({ phone = false }: { phone?: boolean }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<TopBarHandle>(null);
  const [pose, setPose] = useState({ ...STATIC, scale: 0.5, zoom: 1 });
  const [coverOn, setCoverOn] = useState(false); // the diary has risen: "CLS" may type itself, once
  const [beat, setBeat] = useState(0); // the chapter on screen (the rail's current stop)
  const time = useRef(0); // where the timeline is, in screens

  // Scroll the page to timeline time t (the scroll is the only clock; the scene is never animated directly).
  const scrollToTime = (t: number) => {
    const el = root.current!;
    const top = el.getBoundingClientRect().top + window.scrollY + (t / LENGTH) * (el.offsetHeight - window.innerHeight);
    if (lenis) lenis.scrollTo(top, { duration: 1.6 });
    else window.scrollTo({ top, behavior: "smooth" });
  };
  // Keyboard: Left/Right arrows step between chapters while focus is inside the diary (Up/Down keep
  // scrolling the page, Shift+arrows nudge a focused photo). The rail's buttons do the same by click or Enter.
  const jump = (i: number) => scrollToTime(SETTLE[Math.max(0, Math.min(SETTLE.length - 1, i))]);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") { e.preventDefault(); jump(beat + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); jump(beat - 1); }
  };
  // Focus follows the content: tabbing to a link or a photo brings its page on screen (`data-at`: when it lies open).
  const onFocus = (e: FocusEvent) => {
    const at = Number((e.target as Element).closest("[data-at]")?.getAttribute("data-at"));
    if (at && Math.abs(time.current - at) > 0.25) scrollToTime(at);
  };
  // Clicking the closed cover opens the diary early.
  const onStageClick = (e: MouseEvent) => {
    if ((e.target as Element).closest("[data-cover]") && time.current < 1.4) scrollToTime(SETTLE[0]);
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

      // ---------- the camera ----------
      // A pose puts book point (bx, by) at the centre of the room at scale s.
      // Values are functions so they recompute on resize (invalidateOnRefresh).
      const vw = () => st.clientWidth;
      const vh = () => lens.clientHeight;
      const pose = (bx: number | (() => number), by: number, s: () => number, rx: number, rz: number, dx: () => number = () => 0, dy: () => number = () => 0) => ({
        x: () => (BOOK_W / 2 - (typeof bx === "number" ? bx : bx())) * s() + dx(),
        y: () => (BOOK_H / 2 - by) * s() + dy(),
        scale: phone ? () => (s() * VIEW) / vw() : s, // phones: the book is already laid out at vw / VIEW (its zoom)
        rotationX: rx,
        rotation: rz,
      });
      type Pose = ReturnType<typeof pose>;
      const X = { L: RIM + PAGE_W / 2, R: HINGE_X + SPINE_W / 2 + PAGE_W / 2 };
      const mid = BOOK_H / 2;
      const fit = () => Math.min((vw() * 0.74) / BOOK_W, (vh() * 0.74) / BOOK_H);
      const cover = phone ? () => Math.min((vw() * 0.9) / 1042, (vh() * 0.86) / BOOK_H) : () => Math.min((vw() * 0.5) / PAGE_W, (vh() * 0.8) / PAGE_H);
      // Pulled back to watch a page turn.
      const wide = (m = 1.12, rx = 8, rz = -1) => (phone ? pose(HINGE_X, mid, () => Math.min(vw() / 1500, vh() / 1500), rx, rz) : pose(HINGE_X, mid, () => fit() * m, rx, rz));
      // The whole open book, as close as it can come with its bookmarks clear of the chapter rail.
      const table = (rz: number) => pose(HINGE_X, mid, () => Math.min(fit() * 1.24, (vw() - 130) / 2500), 5, rz, () => -38);
      // Reading a page. Phones: the page's text column spans the screen (smaller only if the screen is too short for it).
      // Wide screens: the page from margin to margin under the top bar, a little to its side of the middle, with as much
      // of the other page as fits.
      const read = (side: "L" | "R", rz = 0) => {
        if (phone) return pose(X[side], mid, () => Math.min(vw() / VIEW, vh() / 1200), 2, 0);
        const s = () => Math.min(0.86, vw() / 1340, (vh() - 48) / 1190);
        const off = () => Math.max(260, BOOK_W / 2 + 230 - vw() / s() / 2); // room for the bookmarks past the edge
        return pose(() => HINGE_X + (side === "L" ? -off() : off()), mid, s, 3, rz, () => 0, () => 24);
      };
      // A photo page fills the room: both halves on a wide screen, one at a time on a phone.
      const bleed = (side: "L" | "R", m = 1) =>
        phone ? pose(X[side], mid, () => Math.max(vh() / PAGE_H, vw() / VIEW) * m, 0, 0) : pose(HINGE_X, mid, () => Math.max(vw() / (BOOK_W - 2 * RIM), vh() / PAGE_H) * m, 0, 0);

      gsap.set("[data-ink]", { strokeDashoffset: 1.02, autoRound: false }); // undrawn
      gsap.set(".diary-tape, .diary-keep", { opacity: WARM });
      gsap.set(".diary-tagline", { clipPath: "inset(0 94% 0 0)" });
      st.toggleAttribute("data-entering", true); // phones: the hint is up from the first frame

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.2, // the scene glides after the scroll instead of jumping with it
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const t = self.progress * LENGTH;
            time.current = t;
            st.toggleAttribute("data-entering", t < 0.9);
            setBeat(beatAt(t));
            if (t > 0.5) setCoverOn(true);
            bar.current?.set(beatAt(t), self.progress, t > BAR_AT);
          },
        },
      });
      const go = (to: Pose, at: number, dur = 0.45, ease = "sine.inOut") => tl.to(cam, { ...to, duration: dur, ease }, at);

      // ---------- the pages ----------
      // One leaf turning (to -180 = onto the left pile, to 0 = back onto the right). Paper isn't a plank:
      // it eases in and out, lifts off the stack on the way, darkens towards its free edge
      // (.diary-shade) and throws a shadow on the page it passes over (.diary-cast), right pile first on a
      // forward turn, left first on the way back. All of it rides the one scrubbed timeline.
      // Paper leaves (1 up; the cover is a board) also bend, with their own light and shadows: see paper.ts, which
      // reads this turn's angle every frame. Weak machines keep the stiff turn.
      type Turn = [leaf: number, from: number, to: number];
      // The first page is bent once, out of sight under the closed cover: the graphics card compiles what a bent page needs
      // then, not in the middle of the first turn. The same goes for the tape and the closing line (WARM).
      const bending: Turn[] = [[1, 0, 0]];
      const moves: Turn[] = [[1, 0, 0]];
      const flip = (i: number, to: number, at: number, dur: number, stiff = i === 0 || lowPower) => {
        const leaf = leaves[i];
        const h = dur / 2;
        moves.push([i, at, at + dur]);
        tl.to(leaf, { rotationY: to, duration: dur, ease: "sine.inOut" }, at)
          .to(leaf, { z: 18, duration: h, ease: "sine.out" }, at) // straight up off the pile: a tilt would cut through the pages below
          .to(leaf, { z: 0, duration: h, ease: "sine.in" }, at + h);
        if (!stiff) { bending.push([i, at, at + dur]); return; }
        const shade = leaf.querySelectorAll(".diary-shade");
        const cast = (side: string) => el.querySelector(`.diary-cast[data-leaf="${i}"][data-side="${side}"]`)!;
        const [first, second] = to < 0 ? [cast("r"), cast("l")] : [cast("l"), cast("r")];
        tl.to(shade, { opacity: 1, duration: h, ease: "sine.out" }, at)
          .to(shade, { opacity: 0, duration: h, ease: "sine.in" }, at + h)
          .to(first, { opacity: 1, duration: dur * 0.3, ease: "sine.out" }, at)
          .to(first, { opacity: 0, duration: dur * 0.25, ease: "sine.in" }, at + dur * 0.3)
          .to(second, { opacity: 1, duration: dur * 0.25, ease: "sine.out" }, at + dur * 0.4)
          .to(second, { opacity: 0, duration: dur * 0.35, ease: "sine.in" }, at + dur * 0.65);
      };
      // A page picked up and let go again: it rises to `to` degrees and holds there, or falls back.
      const lift = (i: number, to: number, at: number, dur: number) => {
        tl.to(leaves[i], { rotationY: -to, duration: dur, ease: to > 20 ? "sine.out" : "sine.in" }, at);
        if (!lowPower) bending.push([i, at, at + dur]);
        moves.push([i, at, at + dur]);
      };
      // A handful of leaves going back together, as one block: only the pages at its two ends are ever seen.
      const handful = (from: number, to: number, at: number, dur: number) => {
        flip(from, 0, at, dur, true);
        for (let i = from + 1; i <= to; i++) tl.to(leaves[i], { rotationY: 0, duration: dur, ease: "sine.inOut" }, at);
      };

      tl.fromTo(leaves, { rotationY: 0 }, { rotationY: 0, duration: 0.01 }, 0);

      // Depth of field. A page is soft (blurred, dimmed) until its stop: it resolves, then drops the filter
      // (a blur(0) filter still costs a pass), and softens again when the camera leaves. The CSS in components.css
      // gives the page copies (paper.ts) the same soft look, so a turning page doesn't pop sharp.
      const soft = `blur(${lowPower ? 1.5 : 3}px) brightness(0.82)`; // weak machines: half the radius, half the cost
      const sharp = "blur(0px) brightness(1)";
      gsap.set(el.querySelectorAll("[data-focus]"), phone ? { opacity: FAINT } : { filter: soft });
      Object.entries(FOCUS).forEach(([id, [from, dur, away, awayDur]]) => {
        const g = el.querySelectorAll(`[data-focus="${id}"]`);
        if (phone) { // no blur: the ink comes up and goes faint again
          tl.to(g, { opacity: 1, duration: dur }, from).to(g, { opacity: FAINT, duration: awayDur }, away);
          return;
        }
        tl.to(g, { filter: sharp, duration: dur, ease: "power2.out" }, from)
          .set(g, { filter: "none" }, from + dur)
          .set(g, { filter: sharp }, away)
          .to(g, { filter: soft, duration: awayDur, ease: "power2.in" }, away);
      });

      // The thread, paid out by the scroll at an even pace. Its length is counted from 0 to 1, and GSAP rounds pixel values to
      // whole ones unless told not to: then a page's thread would be all there or not there at all.
      Object.entries(THREAD).forEach(([id, [from, to]]) => tl.to(`[data-ink="${id}"]`, { strokeDashoffset: 0, duration: to - from, autoRound: false }, from));

      // ---------- the score ----------
      const [, b2, b3, b4, b5, b6, b7, b8, b9] = BEATS;

      // 1 First page. The closed book rises from the bottom right, tilted and out of focus, and opens on 2006.
      tl.fromTo(
        cam,
        phone ? pose(X.R, mid, () => cover() * 0.7, 50, -12, () => vw() * 0.12, () => vh() * 0.62) : pose(X.R, mid, () => fit() * 0.8, 55, -9, () => vw() * 0.28, () => vh() * 0.5),
        { ...pose(X.R, mid, cover, phone ? 10 : 16, -3), duration: 0.95, ease: "power2.out" },
        0,
      );
      if (!phone)
        tl.fromTo(lens, { filter: `blur(${lowPower ? 5 : 10}px)` }, { filter: "blur(0px)", duration: 0.9 }, 0)
          // blur(0px) still costs a render pass over the whole scene: drop the filter once sharp
          .set(lens, { filter: "none" }, 0.9);
      flip(0, -180, 1, 0.6);
      go(phone ? read("L") : wide(1, 10, -2), 1.05, 0.5);
      go(read("L", -0.6), 1.55, 0.5);
      go(read("R", 0.4), 2.8);

      // 2 Years turning. A riffle, each leaf quicker than the last; it falls open at 2018.
      go(wide(), b2, 0.35);
      flip(1, -180, b2 + 0.1, 0.55);
      flip(2, -180, b2 + 0.38, 0.46);
      flip(3, -180, b2 + 0.6, 0.42);
      go(read("L", -0.5), b2 + 0.95);
      go(read("R", 0.5), b2 + 2.2);

      // 3 The courtyard. Down to the height of the table for one slow, heavy turn; then up, until the crowd fills the room.
      go(phone ? wide(1, 34, -4) : wide(1.3, 46, -5), b3, 0.5);
      flip(4, -180, b3 + 0.2, 1.05);
      go(bleed("L"), b3 + 0.75, 0.75);
      go(bleed("R", 1.06), phone ? b3 + 1.65 : b3 + 1.5, phone ? 0.5 : 0.85, phone ? "sine.inOut" : "none");
      // and into the rooms
      go(wide(), b3 + 2.6, 0.35);
      flip(5, -180, b3 + 2.72, 0.5);
      go(read("L", 0.5), b3 + 3.05);
      go(read("R", -0.5), b3 + 4.45);

      // 4 New hands. An ordinary turn.
      go(wide(), b4, 0.35);
      flip(6, -180, b4 + 0.12, 0.55);
      go(read("L", 0.6), b4 + 0.5);
      go(read("R", -0.4), b4 + 1.6);

      // 5 Unapologetic. The page lifts and falls back, lifts higher and hesitates, then goes. The thread snags on "Sorry", crosses it out, and pulls free.
      go(wide(1.2, 12, 0.6), b5, 0.4);
      lift(7, 36, b5 + 0.1, 0.28);
      lift(7, 3, b5 + 0.4, 0.22);
      lift(7, 64, b5 + 0.66, 0.34);
      flip(7, -180, b5 + 1.06, 0.5);
      go(read("L", -0.5), b5 + 1.35);
      go(read("R", 0.5), b5 + 2.7);

      // 6 Twenty years. The hall, what went on in its rooms, then everyone, and the ones who came after.
      go(phone ? wide(1, 14, 2) : wide(1.12, 20, 2), b6, 0.35);
      flip(8, -180, b6 + 0.1, 0.5);
      go(read("L", -0.5), b6 + 0.45);
      go(read("R", 0.4), b6 + 1.5);
      go(wide(), b6 + 2.45, 0.35);
      flip(9, -180, b6 + 2.53, 0.5);
      go(read("L", -0.5), b6 + 2.85);

      // 7 Four clubs. The camera holds still over the table; a page of words each, by its bookmark. (Phones go from page to page.)
      go(phone ? read("R") : table(1), b7);
      flip(10, -180, b7 + 1.1, 0.5);
      go(phone ? read("L") : table(-1), b7 + 1.2, 0.4);
      if (phone) go(read("R"), b7 + 2.1, 0.35);
      flip(11, -180, b7 + 2.9, 0.5);
      go(phone ? read("L") : table(1), b7 + 3, 0.4);

      // 8 Your page. Nothing turns: there is nothing after it yet.
      go(read("R", 0.3), b8);

      // 9 Close. Twenty years go back in handfuls, the cover shuts, the thread ties it, and the pen writes the closing line.
      handful(8, 11, b9 + 0.05, 0.5);
      handful(4, 7, b9 + 0.17, 0.5);
      handful(1, 3, b9 + 0.29, 0.5);
      flip(0, 0, b9 + 0.42, 0.55);
      go(pose(X.R, mid + 20, cover, phone ? 8 : 12, -3), b9 + 0.05, 0.85);
      tl.to(".diary-tape", { opacity: 1, duration: 0.1 }, b9 + 0.98);
      tl.to(".diary-tagline", { clipPath: "inset(0 0% 0 0)", duration: 0.55 }, b9 + 1.15).to(".diary-keep", { opacity: 1, duration: 0.12 }, b9 + 1.75);

      tl.set({}, {}, LENGTH); // so scroll progress maps to the same times as BEATS and SETTLE

      // ---------- once a frame, after the timeline has moved the leaves ----------
      const near = (turns: Turn[], now: number, hit: (leaf: number) => boolean) => turns.some(([leaf, from, to]) => hit(leaf) && now > from - LEAD && now < to + LEAD);

      // The browser keeps a full-size bitmap for every page it might draw, and here are two dozen of them. Only pages
      // that can be seen, or are about to be, stay in (opacity 0, not hidden: Tab still finds the links on the others).
      // Opening s lies between leaf s and leaf s + 1: the back of one, the front of the other. The cover (leaf 0) always stays:
      // its board shows round every page.
      const angle = (leaf: HTMLElement) => Math.abs(gsap.getProperty(leaf, "rotationY") as number);
      const faces = leaves.map((l) => [...l.firstElementChild!.children] as HTMLElement[]);
      const last = el.querySelector<HTMLElement>(".diary-last")!;
      const shown: (boolean | undefined)[] = [];
      // (Only the sheet goes: a club's bookmark sticks out of the pile whether or not its page can be seen.)
      const put = (page: HTMLElement, on: boolean) => { page.querySelector<HTMLElement>("[data-paper]")!.style.opacity = on ? "" : "0"; page.style.pointerEvents = on ? "auto" : "none"; };
      const sift = (now: number) => {
        const a = [...leaves.map(angle), 0];
        for (let s = 0; s < leaves.length; s++) {
          const on = a[s] - a[s + 1] > 0.01 || near(moves, now, (leaf) => leaf === s || leaf === s + 1);
          if (shown[s] === on) continue;
          shown[s] = on;
          if (s > 0) put(faces[s][1], on);
          put(faces[s + 1]?.[0] ?? last, on);
        }
      };
      // The bending pages have their own momentum, so they may still be settling when the scroll has stopped; a page near
      // its turn gets its strips cut beforehand.
      const paper = lowPower ? null : createPaper(el, angle, phone ? 4 : 8);
      const step = (_: number, ms: number) => {
        const now = tl.time();
        sift(now);
        paper?.step(ms / 1000, (i) => near(bending, now, (leaf) => leaf === i));
      };
      gsap.ticker.add(step);

      return () => {
        gsap.ticker.remove(step);
        paper?.destroy();
        [...faces.flat().slice(1), last].forEach((f) => put(f, true)); // all but the cover: that is never put away
        el.setAttribute("data-diary-static", "");
      };
    });
  });

  return (
    <section
      id="about"
      ref={root}
      data-diary-static=""
      aria-label="About the club: the club diary"
      className="relative h-[2330svh] motion-reduce:h-auto"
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
              <DiaryBook phone={phone} cover={coverOn} />
            </div>
          </div>
        </div>

        <div aria-hidden="true" className="diary-veil absolute inset-0 pointer-events-none" />

        <TopBar ref={bar} />
        <Cursor />
        <ScrollRail names={BEAT_NAMES} current={beat} onJump={jump} label="Diary chapters" className="absolute right-[10px] top-1/2 -translate-y-1/2 z-[20] bg-ground border border-line rounded-sm py-[6px] pl-[6px] max-md:sr-only" />
        <p className="diary-hint absolute top-[64px] left-1/2 -translate-x-1/2 z-[10] t-label text-ink border border-line-strong bg-ground rounded-pill px-5 py-2 whitespace-nowrap max-md:text-[14px]! max-md:tracking-[0.03em]! max-md:px-4">
          {P.scrollHint}
        </p>
      </div>
    </section>
  );
}