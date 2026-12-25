import { useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router";
import { CLUBS } from "@/content/clubs";
import { DIARY_PHOTOS, PLACEHOLDER as P, type DiaryPhoto } from "@/content/placeholders";

// Physical things in the diary: photo prints, tape, bookmarks, paper slips and torn sheets.
// All in book units (the camera's close-up = 1:1), all from design-system tokens on the paper's light-theme islands.

// A small seeded random, so hand-made shapes are the same on every visit.
function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** A clip-path that tears one or both vertical edges of a sheet. `steps`: how many bites down its height. */
function tornEdges(seed: number, left = true, right = false, steps = 26) {
  const r = rand(seed);
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) pts.push(`${right ? 100 - r() * 2.4 : 100}% ${(i / steps) * 100}%`);
  for (let i = steps; i >= 0; i--) pts.push(`${left ? r() * 2.4 : 0}% ${(i / steps) * 100}%`);
  return `polygon(${pts.join(",")})`;
}

const at = (x: number, y: number, rot = 0, extra?: CSSProperties): CSSProperties => ({
  position: "absolute",
  left: x,
  top: y,
  transform: rot ? `rotate(${rot}deg)` : undefined,
  ...extra,
});

/** One of the club's photos, filling its box. */
export function Photo({ name, className = "" }: { name: DiaryPhoto; className?: string }) {
  const { full, alt } = DIARY_PHOTOS[name];
  const set = (ext: string) => (full ? [700, 1300] : [420, 840]).map((w) => `/diary/${name}-${w}.${ext} ${w}w`).join(", ");
  const sizes = full ? "(max-width: 767px) 140vw, 45vw" : "(max-width: 767px) 75vw, 25vw";
  return (
    <picture>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      {/* lazy: nothing is fetched until the diary is near. sync: a page never shows up before its photo is decoded */}
      <img src={`/diary/${name}-${full ? 700 : 420}.webp`} srcSet={set("webp")} sizes={sizes} alt={alt} loading="lazy" decoding="sync" draggable={false} className={`block w-full h-full object-cover ${className}`} />
    </picture>
  );
}

/** A strip of tape. On paper it is the paper's inset grey with a hairline edge. */
export function Tape({ x, y, w = 150, rot = -6 }: { x: number; y: number; w?: number; rot?: number }) {
  return <span aria-hidden="true" className="bg-ground-inset border border-line" style={at(x, y, rot, { width: w, height: 44, opacity: 0.92 })} />;
}

/** A photo print, sewn to the page at its two top corners, with a handwritten caption under it. */
export function Print({ name, x, y, w, rot = 0, caption }: { name: DiaryPhoto; x: number; y: number; w: number; rot?: number; caption?: string }) {
  return (
    <figure className="bg-ground-raised border border-line p-[14px]" style={at(x, y, rot, { width: w })}>
      <div className="bg-ground-inset" style={{ aspectRatio: DIARY_PHOTOS[name].ratio }}><Photo name={name} /></div>
      {caption && <figcaption className="font-handlee text-[30px] max-md:text-[42px] leading-[1.15] text-ink mt-[12px]">{caption}</figcaption>}
      {[-8, w - 34].map((sx, k) => (
        <span key={sx} aria-hidden="true" className="bg-rose rounded-pill" style={at(sx, 6, k ? 45 : -45, { width: 42, height: 6 })} />
      ))}
    </figure>
  );
}

// ---------- the bookmarks ----------

/** Each club's, in the fixed order of content/clubs: the ribbon, and the writing on it. */
const RIBBONS = [
  { background: "var(--rose)", color: "var(--on-rose)" },
  { background: "var(--leaf)", color: "var(--on-leaf)" },
  { background: "var(--ground-feature)", color: "var(--ink-on-feature)" },
  { background: "var(--foil)", color: "var(--ink)" },
];

const NOTCH = "polygon(0 0, 100% 0, calc(100% - 20px) 50%, 100% 100%, 0 100%)"; // a cut ribbon end
const FLAG_Y = [640, 775, 910, 1045]; // where each club's bookmark sticks out of the book, top to bottom
const FLAG_H = 110;
const FLAG_W = 184; // how far it sticks out
const TUCK = 44; // how much of it is sewn to the page

/** The middle of a club's bookmark: where the thread goes through it. */
export const flagY = (i: number) => FLAG_Y[i] + FLAG_H / 2;

/**
 * A club's bookmark, sticking out of its leaf: on the right until the leaf turns, then on the left, like the index tabs of
 * a real diary. It goes to the club's page. The name in the page itself (Bookmark) is the same link, so this one stays out
 * of the Tab order.
 */
export function Flag({ i, back }: { i: number; back?: boolean }) {
  const two = CLUBS[i].name.replace(/^(\S+(?: of)?) /, "$1\n");
  return (
    <Link
      to={`/sub-clubs/${CLUBS[i].slug}`}
      tabIndex={-1}
      aria-hidden="true"
      data-theme="light"
      className="diary-flag absolute flex items-center font-handlee text-[32px] leading-[1.05] whitespace-pre-line no-underline max-md:hidden"
      data-back={back ? "" : undefined}
      style={{
        [back ? "right" : "left"]: 1036 - TUCK, // the leaf is 1036 wide, spine to edge
        top: FLAG_Y[i],
        width: FLAG_W + TUCK,
        height: FLAG_H,
        ...RIBBONS[i],
        clipPath: NOTCH,
        scale: back ? "-1 1" : undefined,
        pointerEvents: "auto",
      }}
    >
      {/* the cover reaches 20 past the page: the name starts beyond it */}
      <span className="block w-full" style={back ? { paddingLeft: 30, scale: "-1 1" } : { paddingLeft: TUCK + 28 }}>{two}</span>
    </Link>
  );
}

/** The same bookmark lying in the page, with the club's name on it. */
export function Bookmark({ i, at: when, className = "", style }: { i: number; at?: number; className?: string; style?: CSSProperties }) {
  return (
    <Link
      to={`/sub-clubs/${CLUBS[i].slug}`}
      data-at={when}
      className={`inline-block font-handlee leading-[1.1] no-underline whitespace-nowrap ${className}`}
      style={{ ...RIBBONS[i], clipPath: NOTCH, ...style }}
    >
      {CLUBS[i].name}
    </Link>
  );
}

/** A slip of paper laid on the full-page photo, with writing on it. */
export function Slip({ x, y, w, rot = -2, children }: { x: number; y: number; w: number; rot?: number; children: ReactNode }) {
  return (
    <div style={at(x, y, rot, { width: w, filter: "drop-shadow(0 6px 8px rgb(0 0 0 / 0.45))" })}>
      <div className="relative bg-ground px-[44px] max-md:px-[34px] py-[26px] text-ink" style={{ clipPath: tornEdges(w, true, true, 9) }}>
        <span aria-hidden="true" className="diary-fibre absolute inset-0" />
        <div className="relative">{children}</div>
      </div>
    </div>
  );
}

/** Three torn sheets, stacked; the top one carries a line from Unapologetic. */
export function TornQuote({ x, y, w }: { x: number; y: number; w: number }) {
  const u = P.unapologetic;
  const sheet = "absolute inset-0 bg-ground-raised border border-line";
  return (
    <div style={at(x, y, 0, { width: w, height: 700 })}>
      <div className={sheet} style={{ transform: "translate(34px, 30px) rotate(3deg)", clipPath: tornEdges(3, true, true) }} />
      <div className={sheet} style={{ transform: "translate(16px, 14px) rotate(-2deg)", clipPath: tornEdges(5, true, false) }} />
      <blockquote className={`${sheet} px-[64px] max-md:px-[52px] flex flex-col justify-center`} style={{ clipPath: tornEdges(9, true, false) }}>
        <p className="font-handlee text-[58px] max-md:text-[60px] leading-[1.35]">
          {u.quoteBefore}{" "}
          <span className="text-rose-text">{u.quoteMark}</span>{" "}
          {u.quoteAfter}
        </p>
        <footer className="font-parisienne text-[52px] text-rose-text mt-[48px] text-right">{u.quoteBy}</footer>
      </blockquote>
      <Tape x={w / 2 - 85} y={-24} w={170} rot={2} />
    </div>
  );
}

/**
 * Makes a draggable print reachable from the keyboard: Tab focuses it, Shift+Arrow nudges it (plain arrows still step
 * between chapters). A separate offset, so it works alongside the mouse drag above it.
 */
export function NudgeFrame({ label, children }: { label: string; children: ReactNode }) {
  const [d, setD] = useState({ x: 0, y: 0 });
  return (
    <div
      tabIndex={0}
      role="group"
      aria-label={`${label}. Hold Shift and use the arrow keys to move this photo.`}
      className="outline-offset-[6px]"
      style={{ translate: `${d.x}px ${d.y}px` }}
      onKeyDown={(e) => {
        if (!e.shiftKey || !e.key.startsWith("Arrow")) return;
        e.preventDefault();
        e.stopPropagation();
        const step = 40;
        setD((p) => ({
          x: Math.max(-320, Math.min(320, p.x + (e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0))),
          y: Math.max(-240, Math.min(240, p.y + (e.key === "ArrowDown" ? step : e.key === "ArrowUp" ? -step : 0))),
        }));
      }}
    >
      {children}
    </div>
  );
}
