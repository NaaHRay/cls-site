// The page-change flythrough. A router blocker catches every move between the society's pages (dock, menu,
// links, back/forward), snapshots the screen, and lets the route change happen under an opaque canvas: the
// page tilts back into a C-shaped strip (reff/CLS 3D scroll world.html), slides to the target, and flattens
// into it. Animation loops hold still meanwhile (hold.ts), so both snapshots are exactly what is on screen.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { canvasDpr } from "@/lib/device";
import { createPortal, flushSync } from "react-dom";
import { useBlocker, useLocation, useNavigate, type Blocker } from "react-router";
import { loadGsap } from "@/lib/gsap";
import { resetScroll } from "@/lib/smooth";
import { SECTIONS, flightDistance, sectionIndex } from "@/lib/sections";
import { cached, captureScreen, invalidateAll, keepOnly, remember, titleCard } from "./capture";
import { drawChrome } from "./chrome";
import { TIMING, slideSeconds } from "./math";
import { firstFrameLoads, setHeld } from "./hold";
import { createStage, type Stage, type Tile } from "./stage";
import css from "./fly.module.css";

type State = "idle" | "capturing" | "tilting" | "travelling" | "landing";
type Timeline = ReturnType<Awaited<ReturnType<typeof loadGsap>>["gsap"]["timeline"]>;
type Flight = {
  fi: number; ti: number; oldMain: Element | null;
  from: ImageBitmap; owned: ImageBitmap[]; target?: ImageBitmap;
  tl?: Timeline; flatAt: number; seen: boolean; ready: boolean; atPause: boolean; degraded: boolean;
};

const Ctx = createContext(false);
/** True from the click to the landing (Layout skips its page fade then). */
export const useFlying = () => useContext(Ctx);

let can: boolean | undefined;
const canFly = () =>
  (can ??= !matchMedia("(prefers-reduced-motion: reduce)").matches && !!document.createElement("canvas").getContext("webgl2"));
const after = (ms: number) => new Promise<undefined>((r) => setTimeout(() => r(undefined), ms));
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
// Dev-only trace of a flight's steps, read by scripts/fly.e2e.mjs.
const trace = (msg: string) => { if (import.meta.env.DEV) ((window as unknown as { __flyLog?: string[] }).__flyLog ??= []).push(`${Math.round(performance.now())} ${msg}`); };
const SCROLL_KEYS = new Set([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End"]);

// While flying: no scrolling of any kind, and Lenis is told to stay out (stopping Lenis would hide the scrollbar
// and reflow the page being snapshotted under the cover).
function block(e: Event) {
  if (e instanceof KeyboardEvent && !SCROLL_KEYS.has(e.key)) return;
  (e as Event & { lenisStopPropagation?: boolean }).lenisStopPropagation = true;
  if (e.cancelable) e.preventDefault();
  e.stopPropagation();
}
const BLOCKED = ["wheel", "touchmove", "keydown"] as const;
const blockInput = (on: boolean) =>
  BLOCKED.forEach((t) => (on ? addEventListener : removeEventListener)(t, block, { capture: true, passive: false } as AddEventListenerOptions));

export default function FlythroughProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [flying, setFlying] = useState(false);
  const st = useRef<State>("idle");
  const pending = useRef<string | null>(null);
  const flight = useRef<Flight | null>(null);
  const stage = useRef<Stage | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const bg = useRef<HTMLCanvasElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const freeze = useRef<"start" | "end" | null>(null);
  const resized = useRef(false);
  const idleTimer = useRef(0);

  const blocker = useBlocker(
    useCallback(({ currentLocation: a, nextLocation: b }: { currentLocation: { pathname: string }; nextLocation: { pathname: string; search: string; hash: string } }) => {
      if (a.pathname === b.pathname) return false;
      if (st.current !== "idle") {
        pending.current = b.pathname + b.search + b.hash; // last one wins; flies once this flight lands
        return true;
      }
      return canFly() && flightDistance(a.pathname, b.pathname) !== null;
    }, []),
  );
  const blockerRef = useRef<Blocker>(blocker);
  blockerRef.current = blocker;
  const proceed = () => { const b = blockerRef.current; if (b.state === "blocked") b.proceed(); };

  // A snapshot of wherever the user is, taken when the page has settled, so the next flight can start at once.
  const scheduleIdleCapture = useCallback(() => {
    clearTimeout(idleTimer.current);
    if (!canFly()) return;
    idleTimer.current = window.setTimeout(() => {
      const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200));
      idle(async () => {
        const i = sectionIndex(window.location.pathname);
        if (i < 0 || st.current !== "idle") return;
        const b = await captureScreen().catch(() => undefined);
        if (!b) return;
        if (st.current !== "idle" || sectionIndex(window.location.pathname) !== i) return b.close();
        remember(SECTIONS[i].id, b);
      });
    }, 2500); // ponytail: each capture holds the main thread ~300 ms; move it off-thread if that's felt
  }, []);

  function draw(p: { morph: number; scroll: number }) {
    const s = stage.current!;
    s.frame(p.scroll, p.morph);
    drawChrome(bg.current!.getContext("2d")!, s.view, canvasDpr(2), p.scroll, p.morph, SECTIONS);
    const on = Math.max(0, Math.min(SECTIONS.length - 1, Math.round(p.scroll / s.view.h)));
    list.current!.style.opacity = String(p.morph);
    hud.current!.style.transform = `translateY(${(1 - p.morph) * 100}%)`; // rises with the tilt, sinks with the flatten
    [...list.current!.children].forEach((li, i) => ((li as HTMLElement).dataset.on = String(i === on)));
  }

  // A flight that can't start (no snapshot in time, no WebGL context) leaves no trace: the move just happens.
  function abort() {
    const f = flight.current;
    flight.current = null;
    f?.tl?.kill();
    f?.from.close();
    f?.owned.forEach((b) => b.close());
    wrap.current!.dataset.on = "false";
    blockInput(false);
    st.current = "idle";
    setHeld(false);
    flushSync(() => setFlying(false));
    proceed();
    const next = pending.current;
    pending.current = null;
    if (next) navigate(next);
  }

  async function fly(fromPath: string, toPath: string) {
    try {
      await start(fromPath, toPath);
    } catch (e) {
      console.warn("flythrough off:", e);
      can = false; // the next moves just happen
      abort();
    }
  }

  async function start(fromPath: string, toPath: string) {
    const fi = sectionIndex(fromPath), ti = sectionIndex(toPath);
    st.current = "capturing";
    flushSync(() => setFlying(true)); // inert now; the old page will also leave without its fade
    setHeld(true); // and its loops freeze, so the snapshot below is the screen

    // The screen as it is now: always live (an older snapshot of a moving page jumps back in time on the swap).
    // Past the limit, no flight.
    const live = captureScreen().catch(() => undefined);
    const from = await Promise.race([live, after(TIMING.captureFailMs)]);
    if (!from) {
      live.then((b) => b?.close());
      return abort();
    }

    const f: Flight = {
      fi, ti, from, oldMain: document.getElementById("main"), owned: [],
      flatAt: 0, seen: false, ready: false, atPause: false, degraded: false,
    };
    flight.current = f;
    const tiles: Tile[] = [];
    const lo = Math.max(0, Math.min(fi, ti) - 1), hi = Math.min(SECTIONS.length - 1, Math.max(fi, ti) + 1);
    for (let i = lo; i <= hi; i++) {
      let b = i === fi ? from : cached(SECTIONS[i].id);
      if (!b) f.owned.push((b = await titleCard(SECTIONS[i])));
      tiles.push({ index: i, bitmap: b });
    }

    const { gsap } = await loadGsap();
    if (!stage.current) {
      const c = document.createElement("canvas");
      wrap.current!.insertBefore(c, list.current); // void canvas, strip, then the list and HUD on top
      stage.current = createStage(c);
    }
    const s = stage.current;
    s.setTiles(tiles);
    const VH = s.view.h, dpr = canvasDpr(2);
    bg.current!.width = Math.round(innerWidth * dpr);
    bg.current!.height = Math.round(innerHeight * dpr);
    const p = { morph: 0, scroll: fi * VH };
    draw(p);
    wrap.current!.style.opacity = "";
    wrap.current!.dataset.on = "true";
    blockInput(true);
    st.current = "tilting";
    proceed(); // the target mounts under the cover, held

    const { tilt, flatten, overlap } = TIMING, slide = slideSeconds(Math.abs(ti - fi));
    const label = SECTIONS[ti].label.toUpperCase();
    f.flatAt = tilt - overlap + slide - overlap;
    let last = performance.now(), slow = 0, low = false;
    const tl = (f.tl = gsap.timeline({
      paused: true,
      onUpdate: () => {
        const now = performance.now();
        slow = now - last > 25 ? slow + 1 : 0;
        last = now;
        if (slow >= 10 && !low) (s.setLowPower(), (low = true));
        draw(p);
      },
      onComplete: () => land(f),
    }));
    hud.current!.textContent = "LOCATING…";
    tl.to(p, { morph: 1, duration: tilt, ease: "power3.inOut" }, 0);
    tl.call(() => { st.current = "travelling"; hud.current!.textContent = `TARGET: ${label}`; }, [], tilt - overlap);
    tl.to(p, { scroll: ti * VH, duration: slide, ease: "power2.inOut" }, tilt - overlap);
    // Flatten only onto the real target: wait here for its snapshot, at most 400 ms, then land on what we have.
    tl.addPause(f.flatAt, () => {
      trace(`pause reached ready=${f.ready}`);
      f.atPause = true;
      if (f.ready) return void requestAnimationFrame(() => tl.resume()); // already in: a one-frame hold
      setTimeout(() => {
        trace(`pause timer ready=${f.ready} current=${flight.current === f}`);
        if (flight.current === f && !f.ready) (f.degraded = true), tl.resume();
      }, 400);
    });
    tl.call(() => void (st.current = "landing"), [], f.flatAt);
    tl.to(p, { morph: 0, duration: flatten, ease: "power3.inOut" }, f.flatAt);
    if (freeze.current === "end") tl.addPause(tl.duration() - 1 / 120);
    if (freeze.current !== "start") tl.play();
  }

  async function captureTarget(f: Flight) {
    // The old page leaves first (instantly while flying); wait for the new one, at the top, fonts and images in.
    for (let i = 0; i < 120 && (f.oldMain?.isConnected || !document.getElementById("main")); i++) await nextFrame();
    resetScroll();
    await document.fonts.ready;
    const imgs = [...document.querySelectorAll<HTMLImageElement>("#main img")].filter((im) => im.getBoundingClientRect().top < innerHeight);
    // Loads a page registered (hold.ts) get longer: a late snapshot only means the flatten's pause fades instead.
    await Promise.all([
      Promise.race([Promise.all(imgs.map((im) => im.decode().catch(() => {}))), after(600)]),
      Promise.race([firstFrameLoads(), after(1200)]),
    ]);
    await nextFrame();
    await nextFrame();
    trace("target capture start");
    const b = await captureScreen().catch(() => undefined);
    trace(`target capture done ok=${!!b} degraded=${f.degraded}`);
    if (flight.current !== f || f.degraded) return b?.close();
    if (!b) return; // the pause's timer lands it on the stand-in
    f.target = b;
    stage.current?.setBitmap(f.ti, b);
    f.ready = true;
    if (f.atPause) f.tl?.resume(); // otherwise the pause sees `ready` when it arrives
  }

  function land(f: Flight) {
    trace(`complete degraded=${f.degraded}`);
    const finish = () => {
      const w = wrap.current!;
      w.dataset.on = "false";
      w.style.transition = w.style.opacity = "";
      stage.current?.setTiles([]);
      blockInput(false);
      flushSync(() => setFlying(false));
      setHeld(false); // the target's loops start from the frame the flight landed on
      dispatchEvent(new CustomEvent("fly:landed", { detail: { id: SECTIONS[f.ti].id } }));
      remember(SECTIONS[f.fi].id, f.from);
      if (f.target) remember(SECTIONS[f.ti].id, f.target);
      f.owned.forEach((b) => b.close());
      if (resized.current) (invalidateAll(), (resized.current = false));
      else keepOnly([f.ti - 1, f.ti, f.ti + 1].filter((i) => SECTIONS[i]).map((i) => SECTIONS[i].id));
      flight.current = null;
      st.current = "idle";
      const next = pending.current;
      pending.current = null;
      if (next) navigate(next);
      else scheduleIdleCapture();
    };
    if (!f.degraded) return finish();
    const w = wrap.current!;
    w.style.transition = "opacity .15s";
    w.style.opacity = "0";
    setTimeout(finish, 150);
  }

  // A blocked navigation: start a flight, or (mid-flight) drop it; it is already queued as `pending`.
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (st.current !== "idle") return blocker.reset();
    const from = location.pathname, to = blocker.location.pathname;
    queueMicrotask(() => fly(from, to)); // out of the effect: fly() flushes renders
  }, [blocker.state]); // eslint-disable-line react-hooks/exhaustive-deps

  // The target page has arrived: snapshot it. Any other arrival: snapshot it later, at rest.
  useEffect(() => {
    const f = flight.current;
    if (f && !f.seen && sectionIndex(location.pathname) === f.ti) {
      f.seen = true;
      captureTarget(f);
    } else if (!f) scheduleIdleCapture();
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // PageDown at the very bottom / PageUp at the very top goes to the next / previous page. Arrows never do.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== "PageDown" && e.key !== "PageUp") || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;
      const down = e.key === "PageDown";
      const atEdge = down ? scrollY + innerHeight >= document.documentElement.scrollHeight - 2 : scrollY <= 2;
      // After every other listener has had it: a scene that used the key (ClubScroll) marks it handled.
      setTimeout(() => {
        if (!atEdge || e.defaultPrevented || st.current !== "idle") return;
        const i = sectionIndex(window.location.pathname), j = i + (down ? 1 : -1);
        if (i >= 0 && SECTIONS[j]) navigate(SECTIONS[j].path);
      });
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [navigate]);

  // New size: old snapshots no longer fit. Mid-flight, wait until it lands.
  useEffect(() => {
    let t = 0;
    const onResize = () => {
      clearTimeout(t);
      t = window.setTimeout(() => {
        if (st.current !== "idle") return void (resized.current = true);
        invalidateAll();
        scheduleIdleCapture();
      }, 400);
    };
    addEventListener("resize", onResize);
    return () => (clearTimeout(t), removeEventListener("resize", onResize));
  }, [scheduleIdleCapture]);

  // Teardown (and StrictMode's test unmount): kill the flight, free the GPU and the snapshots.
  useEffect(
    () => () => {
      clearTimeout(idleTimer.current);
      flight.current?.tl?.kill();
      flight.current = null;
      blockInput(false);
      setHeld(false);
      const c = stage.current;
      stage.current = null;
      if (c) (c.dispose(), wrap.current?.querySelector("canvas:not([data-bg])")?.remove());
    },
    [],
  );

  // Hooks for scripts/fly.e2e.mjs.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __fly: object }).__fly = {
      state: () => st.current,
      freeze: (at: "start" | "end") => void (freeze.current = at),
      release: () => {
        freeze.current = null;
        const tl = flight.current?.tl;
        if (tl) (tl.paused() ? tl.resume() : tl.play());
      },
      textures: () => stage.current?.textures() ?? 0,
      hold: setHeld, // freeze the page's loops as a click would, for a reference screenshot
      debug: () => {
        const f = flight.current;
        return f && { progress: f.tl?.progress(), paused: f.tl?.paused(), time: f.tl?.time(), flatAt: f.flatAt, ready: f.ready, atPause: f.atPause, degraded: f.degraded, seen: f.seen };
      },
    };
  }, []);

  return (
    <Ctx.Provider value={flying}>
      <div className="contents" inert={flying}>
        {children}
      </div>
      {createPortal(
        <div ref={wrap} className={css.stage} data-fly="stage" data-on="false" aria-hidden="true">
          <canvas ref={bg} data-bg="" />
          <ol ref={list} className={css.list} data-fly="list">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <i />
                {s.label}
              </li>
            ))}
          </ol>
          <div ref={hud} className={css.hud} data-fly="hud" />
        </div>,
        document.body,
      )}
    </Ctx.Provider>
  );
}
