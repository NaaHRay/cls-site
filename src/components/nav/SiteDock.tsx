import { useRef, useState, type FocusEvent, type PointerEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { CLUBS } from "@/content/clubs";
import { AnimatedTopDock, type DockItem } from "@/shaders/animated-top-dock/AnimatedTopDock";
import "@/shaders/threeui.css";
import { NAV_LINKS } from "./links";

// ThreeUI's Sable dock as the bar's three links. Icons are drawn on the dock's own 16-unit grid.
const ICONS: Record<(typeof NAV_LINKS)[number]["to"], DockItem["icon"]> = {
  "/": <path d="M2.5 7.5 8 2.75l5.5 4.75M4 6.75v6.5h8v-6.5M6.75 13.25V9.5h2.5v3.75" />,
  "/sub-clubs": (
    <>
      <circle cx="5.25" cy="5.5" r="2.25" />
      <circle cx="10.75" cy="5.5" r="2.25" />
      <circle cx="8" cy="10.5" r="2.25" />
    </>
  ),
  "/editorial-board": <path d="M3 2.75h6.5a2 2 0 0 1 2 2v8.5H5a2 2 0 0 1-2-2zM5.5 6h3.5M5.5 8.5h3.5" />,
};

const ITEMS: DockItem[] = NAV_LINKS.map((l) => ({ id: l.to, label: l.label.toUpperCase(), icon: ICONS[l.to] }));

// Hover, focus or click the Sub-clubs button and the four clubs drop out beneath it as buttons in the dock's own
// design. Sub-clubs itself goes nowhere: the four clubs are all it offers.
const isSubClubs = (el: EventTarget | null) => !!(el as Element | null)?.closest?.("button.animated-top-dock__link")?.textContent?.includes("SUB-CLUBS");

export default function SiteDock() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const active = NAV_LINKS.find((l) => (l.to === "/" ? pathname === "/" : pathname.startsWith(l.to)))?.to;
  const fly = useRef<HTMLElement>(null);
  const timer = useRef<number>(0);
  const [x, setX] = useState<number | null>(null);
  const keep = () => window.clearTimeout(timer.current);
  const later = () => { keep(); timer.current = window.setTimeout(() => setX(null), 220); };
  const reveal = (e: PointerEvent | FocusEvent) => {
    const el = e.target as Element;
    if (fly.current?.contains(el)) return keep();
    if (!isSubClubs(el)) return later();
    keep();
    const b = el.closest("button")!.getBoundingClientRect(), o = (fly.current?.offsetParent as HTMLElement).getBoundingClientRect();
    setX(b.left + b.width / 2 - o.left);
    // Touch: lifting the finger must not close the list; the next tap outside the dock does.
    if ("pointerType" in e && e.pointerType === "touch") {
      const dock = fly.current!.parentElement!;
      const out = (t: globalThis.PointerEvent) => { if (!dock.contains(t.target as Node)) { setX(null); removeEventListener("pointerdown", out); } };
      addEventListener("pointerdown", out);
    }
  };
  return (
    <div className="contents" onPointerOver={reveal} onPointerLeave={(e) => e.pointerType !== "touch" && later()} onFocus={reveal} onBlur={(e) => !fly.current?.contains(e.relatedTarget as Node) && later()}>
      <AnimatedTopDock className="site-dock" items={ITEMS} activeId={active ?? ""} onSelect={(to) => to !== "/sub-clubs" && navigate(to)} />
      <nav ref={fly} aria-label="Sub-clubs" data-open={x !== null} className="animated-top-dock__nav site-dock-fly" style={x === null ? undefined : { left: x }}>
        {CLUBS.map((c) => (
          <Link key={c.slug} to={`/sub-clubs/${c.slug}`} tabIndex={x === null ? -1 : 0} onClick={() => setX(null)} className={`animated-top-dock__item animated-top-dock__link${pathname.startsWith(`/sub-clubs/${c.slug}`) ? " is-here" : ""}`}>
            <span>{c.name.toUpperCase()}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
