// The page-change flythrough. A router blocker catches every move between the society's pages (dock, menu, links,
// back/forward), snapshots the screen, and lets the route change happen under an opaque canvas: the page curls back
// into a wheel of all the society's pages, the wheel makes three full turns (a fourth if the page is still loading)
// and the target uncurls off it. The wheel is drawn in a worker (engine.ts, driver.ts), so none of the loading shows.
// Animation loops hold still meanwhile (hold.ts), so both snapshots are exactly what is on screen.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { canvasDpr } from "@/lib/device";
import { createPortal, flushSync } from "react-dom";
import { useBlocker, useLocation, useNavigate, type Blocker } from "react-router";
import { resetScroll } from "@/lib/smooth";
import { SECTIONS, flightDistance, sectionIndex } from "@/lib/sections";
import { preload } from "@/pages/routes";
import { firstFrameLoads, setHeld } from "./hold";
import type { Driver } from "./driver";
import type { Out } from "./engine";
import css from "./fly.module.css";

type State = "idle" | "capturing" | "travelling" | "landing";
type Flight = { fi: number; ti: number; oldMain: Element | null; seen: boolean; sent: boolean; frozen: boolean };

const Ctx = createContext(false);
/** True from the click to the landing (Layout skips its page fade then). */
export const useFlying = () => useContext(Ctx);

let can: boolean | undefined;
const canFly = () =>
  (can ??= !matchMedia("(prefers-reduced-motion: reduce)").matches && !!document.createElement("canvas").getContext("webgl2"));

// The snapshot code and the wheel load after the page is up (or at the first flight).
type Kit = typeof import("./capture") & typeof import("./driver");
let kit: Promise<Kit> | undefined;
const loadKit = () => (kit ??= Promise.all([import("./capture"), import("./driver")]).then((m) => Object.assign({}, ...m) as Kit));

// A snapshot holds the page's thread. Where one takes longer than this it costs more than it gives, so from then on
// flights do without: the wheel fades in on the page's skeleton, and out onto the page.
let captureSlowMs = 450;
const KIT_LIMIT_MS = 1500;
const CAPTURE_LIMIT_MS = 1200; // no snapshot by now: do without
let snapshots = true;

const after = (ms: number) => new Promise<undefined>((r) => setTimeout(() => r(undefined), ms));
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
// Dev-only trace of a flight's steps, read by scripts/fly.e2e.mjs.
const trace = (msg: string) => { if (import.meta.env.DEV || "__flyLog" in window) ((window as unknown as { __flyLog?: string[] }).__flyLog ??= []).push(`${Math.round(performance.now())} ${msg}`); };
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
  const driver = useRef<Promise<Driver> | null>(null);
  const live = useRef<Driver | null>(null);
  const drawn = useRef<() => void>(() => {});
  const wrap = useRef<HTMLDivElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const freeze = useRef<"start" | "end" | null>(null);
  const textures = useRef(0);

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

  const say = (text: string) => { hud.current!.textContent = text; hud.current!.dataset.on = String(!!text); };
  const mark = (i: number) => [...list.current!.children].forEach((li, k) => ((li as HTMLElement).dataset.on = String(k === i)));

  const getDriver = () =>
    (driver.current ??= loadKit()
      .then((k) => k.createDriver(wrap.current!, hear))
      .then((d) => (live.current = d)));

  // What the wheel tells the page.
  function hear(m: Out) {
    const f = flight.current;
    trace(m.type);
    if (m.type === "drawn") return drawn.current();
    if (m.type === "failed") {
      console.warn("flythrough off:", m.why);
      can = false; // the next moves just happen
      return abort();
    }
    if (!f) return;
    if (m.type === "flat") {
      st.current = "landing";
      hud.current!.dataset.on = list.current!.dataset.on = "false";
    } else if (m.type === "frozen") f.frozen = true;
    else if (m.type === "done") {
      textures.current = m.textures;
      trace(`wheel ${m.fps} fps, worst frame ${m.worst} ms`);
      land(f, m.picture);
    }
  }

  // A flight that can't start (no WebGL context, say) leaves no trace: the move just happens.
  function abort() {
    if (st.current === "idle") return;
    live.current?.send({ type: "stop" });
    done();
    proceed();
    follow();
  }

  // The site as it was before the flight: nothing over it, nothing held.
  function done() {
    flight.current = null;
    const w = wrap.current!;
    w.dataset.on = "false";
    w.style.transition = w.style.opacity = "";
    list.current!.dataset.on = "false";
    hud.current!.dataset.on = "false";
    blockInput(false);
    flushSync(() => setFlying(false));
    setHeld(false);
    st.current = "idle";
  }

  // A move asked for mid-flight goes now.
  function follow() {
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
    // Answer the click at once: the bar rises (a CSS transition, so the snapshot can't hold it up), and the page's
    // code is asked for now, not when the route changes.
    say("LOCATING…");
    preload(toPath);
    flushSync(() => setFlying(true)); // inert now; the old page will also leave without its fade
    setHeld(true); // and its loops freeze, so the snapshot below is the screen
    await nextFrame();

    // Its code not here yet (a click straight after a slow first load): move now, on the page's skeleton.
    const tools = await Promise.race([Promise.all([loadKit(), getDriver()]), after(KIT_LIMIT_MS)]);
    if (st.current !== "capturing") return;
    if (!tools) return abort();
    const [{ captureScreen }, d] = tools;
    const css = getComputedStyle(document.documentElement), v = (n: string) => css.getPropertyValue(n).trim();
    d.send({ type: "begin", from: fi, to: ti, w: innerWidth, h: innerHeight, dpr: canvasDpr(2), ground: v("--ground"), ink: v("--ink") });

    // The screen as it is now: always live (an older snapshot of a moving page jumps back in time on the swap).
    let bitmap: ImageBitmap | null = null;
    if (snapshots) {
      const t0 = performance.now();
      const shot = captureScreen().catch(() => null);
      bitmap = (await Promise.race([shot, after(CAPTURE_LIMIT_MS)])) ?? null;
      if (!bitmap) shot.then((b) => b?.close());
      const took = performance.now() - t0;
      trace(`snapshot ${Math.round(took)} ms`);
      if (took > captureSlowMs) snapshots = false;
    }
    const seamless = !!bitmap;
    const first = new Promise<void>((r) => (drawn.current = r));
    d.send({ type: "picture", index: fi, bitmap });
    await Promise.race([first, after(3000).then(() => { throw new Error("nothing drawn"); })]);
    if (st.current !== "capturing") return;

    const f: Flight = { fi, ti, oldMain: document.getElementById("main"), seen: false, sent: false, frozen: false };
    flight.current = f;
    const w = wrap.current!;
    if (!seamless) {
      w.style.opacity = "0";
      w.style.transition = "opacity .2s";
    }
    w.dataset.on = "true";
    blockInput(true);
    mark(fi);
    // On the screen before the route changes: mounting the page can hold this thread for a second, but by then the
    // wheel no longer needs it.
    await nextFrame();
    if (!seamless) w.style.opacity = "1";
    await nextFrame();
    if (!seamless) await after(200);
    if (flight.current !== f) return;
    w.style.transition = "";
    st.current = "travelling";
    say(`TARGET: ${SECTIONS[ti].label.toUpperCase()}`);
    mark(ti);
    list.current!.dataset.on = "true";
    if (freeze.current !== "start") d.send({ type: "go", freezeEnd: freeze.current === "end" });
    await nextFrame();
    proceed(); // the target mounts under the cover, held
  }

  async function captureTarget(f: Flight) {
    // The old page leaves first (instantly while flying); wait for the new one, at the top, fonts and images in.
    for (let i = 0; i < 120 && (f.oldMain?.isConnected || !document.getElementById("main")); i++) await nextFrame();
    resetScroll();
    await document.fonts.ready;
    const imgs = [...document.querySelectorAll<HTMLImageElement>("#main img")].filter((im) => im.getBoundingClientRect().top < innerHeight);
    // Loads a page registered (hold.ts) get longer: the wheel turns on until they are in, or lands on the skeleton.
    await Promise.all([
      Promise.race([Promise.all(imgs.map((im) => im.decode().catch(() => {}))), after(600)]),
      Promise.race([firstFrameLoads(), after(2500)]),
    ]);
    await nextFrame();
    await nextFrame();
    trace("target capture start");
    const b = snapshots && st.current === "travelling" ? await (await loadKit()).captureScreen().catch(() => null) : null;
    trace(`target capture done ok=${!!b}`);
    if (flight.current !== f) return b?.close();
    f.sent = true;
    live.current?.send({ type: "target", bitmap: b });
  }

  function land(f: Flight, picture: boolean) {
    const finish = () => {
      if (flight.current !== f) return;
      done(); // the target's loops start from the frame the flight landed on
      dispatchEvent(new CustomEvent("fly:landed", { detail: { id: SECTIONS[f.ti].id } }));
      follow();
    };
    if (picture) return finish();
    // It landed on a skeleton: that gives way to the page.
    const w = wrap.current!;
    w.style.transition = "opacity .3s";
    w.style.opacity = "0";
    setTimeout(finish, 300);
  }

  // A blocked navigation: start a flight, or (mid-flight) drop it; it is already queued as `pending`.
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (st.current !== "idle") return blocker.reset();
    const from = location.pathname, to = blocker.location.pathname;
    queueMicrotask(() => fly(from, to)); // out of the effect: fly() flushes renders
  }, [blocker.state]); // eslint-disable-line react-hooks/exhaustive-deps

  // The target page has arrived: snapshot it.
  useEffect(() => {
    const f = flight.current;
    if (f && !f.seen && sectionIndex(location.pathname) === f.ti) {
      f.seen = true;
      captureTarget(f);
    }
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

  // Fetch the flight code once the first page has settled, so the first flight starts at once.
  useEffect(() => {
    if (!canFly()) return;
    const t = setTimeout(() => (window.requestIdleCallback ?? setTimeout)(() => void getDriver().catch(() => {})), 2500);
    return () => clearTimeout(t);
  }, []);

  // Teardown (and StrictMode's test unmount): stop the wheel and free it.
  useEffect(
    () => () => {
      flight.current = null;
      blockInput(false);
      setHeld(false);
      driver.current?.then((d) => d.dispose(), () => {});
      driver.current = live.current = null;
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
        const at = freeze.current;
        freeze.current = null;
        live.current?.send(at === "start" ? { type: "go" } : { type: "release" });
      },
      textures: () => textures.current,
      worker: () => live.current?.worker,
      snapshots: (on: boolean) => ((snapshots = on), void (captureSlowMs = Infinity)), // and they stay so, however slow
      hold: setHeld, // freeze the page's loops as a click would, for a reference screenshot
      debug: () => flight.current && { ...flight.current, oldMain: undefined },
    };
  }, []);

  return (
    <Ctx.Provider value={flying}>
      <div className="contents" inert={flying}>
        {children}
      </div>
      {createPortal(
        <div ref={wrap} className={css.stage} data-fly="stage" data-on="false" aria-hidden="true">
          <ol ref={list} className={css.list} data-fly="list" data-on="false">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <i />
                {s.label}
              </li>
            ))}
          </ol>
        </div>,
        document.body,
      )}
      {createPortal(<div ref={hud} className={css.hud} data-fly="hud" data-on="false" aria-hidden="true" />, document.body)}
    </Ctx.Provider>
  );
}
