import { memo, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import DragElements from "@/components/fancy/blocks/drag-elements";
import { PLACEHOLDER as P } from "@/content/placeholders";
import { HangTag, NudgeFrame, Polaroid, SpineCard, Stamp, StatBox, PHONE_TAB_Y, TAB_Y, Tabs, TornStack, near } from "./objects";
import { openPiece } from "./ReadPiece";

// The diary as a real book, in "book units": sized for the camera's closest view (scale 1 = crisp text).
//
// It is built like a bound book. Each LEAF is hinged at the spine and has a front (a right-hand page
// before it turns) and a back (the left-hand page after it turns). The front cover is leaf 0: its front
// is the maroon cover, its back the first left page. Turning a leaf = rotateY 0° to −180° (DiaryStage
// scrubs it). Under all the leaves lies the last right-hand page.
//
// Paper is ivory in both themes: every paper surface is a data-theme="light" island, so all colours on
// it are light-theme tokens and every design-system contrast pair holds, even in the dark room.
export const PAGE_W = 1000;
export const PAGE_H = 1300;
export const SPINE_W = 72;
export const RIM = 20; // the cover boards showing around the pages
export const BOOK_W = RIM * 2 + PAGE_W * 2 + SPINE_W; // 2112
export const BOOK_H = RIM * 2 + PAGE_H; // 1340
export const HINGE_X = RIM + PAGE_W + SPINE_W / 2; // the spine's centre line
const HALF = SPINE_W / 2;

// ---------- pieces ----------

/** A page. `open` lets objects (tabs, the spine card) reach past its edges. */
function Paper({ fold, open, className = "", children }: { fold: "left" | "right"; open?: boolean; className?: string; children?: ReactNode }) {
  return (
    <div
      data-theme="light"
      data-paper=""
      // phones: a 690-wide text column, inside the 760 the camera shows
      className={`relative isolate bg-ground text-ink px-[96px] max-md:px-[155px] py-[88px] ${open ? "" : "overflow-hidden"} ${className}`}
      style={{ width: PAGE_W, height: PAGE_H }}
    >
      {/* the paper's own fibres, under the writing */}
      <span aria-hidden="true" className="diary-fibre absolute inset-0 -z-10 pointer-events-none" />
      {/* the paper's fold beside the spine: a flat darker band */}
      <span aria-hidden="true" className={`absolute inset-y-0 w-[28px] bg-ground-inset ${fold === "right" ? "right-0" : "left-0"}`} />
      {children}
    </div>
  );
}

function Header({ label, aside }: { label: string; aside: string }) {
  return (
    <div className="flex justify-between font-antic-slab text-[22px] max-md:text-[28px] max-md:tracking-[0.08em] tracking-[0.16em] uppercase text-ink-muted">
      <span>{label}</span>
      <span>{aside}</span>
    </div>
  );
}

function Ruled({ bottom = 120, count = 5 }: { bottom?: number; count?: number }) {
  return (
    <div aria-hidden="true" className="absolute left-[96px] right-[96px] max-md:inset-x-[155px] flex flex-col gap-[56px]" style={{ bottom }}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="h-px bg-line block" />
      ))}
    </div>
  );
}

const face = (back: boolean): CSSProperties => ({
  position: "absolute",
  inset: 0,
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
  // A pixel apart in depth, so the face pointing at the viewer is also the one under the pointer
  // (Chrome still hit-tests a hidden back face that sits in the same plane).
  transform: back ? "rotateY(180deg) translateZ(1px)" : "translateZ(1px)",
  pointerEvents: "auto",
  paddingLeft: back ? 0 : HALF,
  paddingRight: back ? HALF : 0,
});

/**
 * One leaf hinged on the spine. GSAP turns the outer div; the inner div lifts the leaf by `z` in the
 * leaf's own space, so once turned the order flips like real paper (the first leaf turned ends at the
 * bottom of the left-hand pile). The static view opens the cover with CSS ([data-diary-static]).
 */
function Leaf({ index, z, front, back }: { index: number; z: number; front: ReactNode; back: ReactNode }) {
  return (
    <div
      data-leaf={index}
      className="diary-leaf absolute"
      // Only the faces take the pointer; the leaf boxes are click-through so a page above never blocks one below.
      style={{ left: HINGE_X, top: RIM, width: PAGE_W + HALF, height: PAGE_H, transformOrigin: "left center", transformStyle: "preserve-3d", pointerEvents: "none" }}
    >
      <div className="absolute inset-0" style={{ transformStyle: "preserve-3d", transform: `translateZ(${z}px)`, pointerEvents: "none" }}>
        {/* while the leaf turns, paper.ts hides the page (the first child) and shows it as bending strips instead */}
        <div className="diary-face" style={face(false)}>
          <div>{front}</div>
          <span aria-hidden="true" className="diary-shade" data-side="front" />
        </div>
        <div className="diary-face" style={face(true)}>
          <div>{back}</div>
          <span aria-hidden="true" className="diary-shade" data-side="back" />
        </div>
      </div>
    </div>
  );
}

// The cover board, bleeding past the page on the three outer edges. The front board also laps LAP over the spine, so
// the pages under it (a little lower in depth) can never slide out past its left edge when the camera tilts.
const LAP = 22;
function CoverBoard({ side, children }: { side: "front" | "back"; children?: ReactNode }) {
  return (
    <div
      className="diary-board absolute bg-ground-deep"
      style={{ top: -RIM, bottom: -RIM, left: side === "front" ? HALF - LAP : -RIM, right: side === "front" ? -RIM : HALF }}
    >
      <span aria-hidden="true" className="diary-leather absolute inset-0 pointer-events-none" />
      {children}
    </div>
  );
}

// ---------- page contents ----------

const body = "font-antic-slab text-[30px] max-md:text-[34px] leading-[1.6]";

function Entry1Left() {
  return (
    <Paper fold="right">
      <Header label={P.entry1.label} aside={P.entry1.aside} />
      <p className="font-handlee text-leaf-text text-[44px] mt-[120px] max-md:mt-[80px] -rotate-2" {...near("title")}>{P.founding.penNote}</p>
      <h2 className="font-handlee text-[104px] max-md:text-[120px] leading-[1.05] mt-[16px] max-w-[760px]" {...near("title")}>{P.founding.title}</h2>
      <div className="flex items-end gap-[40px] mt-[56px] max-md:mt-[40px]" {...near("title")}>
        <span className="font-finesse-flair text-rose text-[260px] leading-[0.9]" aria-hidden="true">
          2006
        </span>
        <span className="font-handlee text-rose-text text-[40px] -rotate-2 mb-[32px]">{P.founding.margin}</span>
      </div>
      <p className={`${body} text-ink mt-[48px] max-w-[700px]`} {...near("body", "mid")}>{P.founding.body}</p>
    </Paper>
  );
}

function Entry1Right({ phone }: { phone: boolean }) {
  return (
    <Paper fold="left">
      <Header label={P.entry1.label} aside="" />
      <p className={`${body} text-ink-muted mt-[160px] max-w-[700px] max-md:text-[40px] max-md:mt-[120px]`} {...(phone ? near("lead") : {})}>{P.founding2.body}</p>
      <Ruled />
    </Paper>
  );
}

// A page that only flashes past while the years turn.
function YearPage({ fold, n }: { fold: "left" | "right"; n: number }) {
  return (
    <Paper fold={fold}>
      <Header label={P.entry2.label} aside={P.entry2.aside} />
      <p aria-hidden="true" className="font-antic-slab text-[64px] text-ink-faint mt-[200px]">{P.evolution.years[n - 1].year}</p>
      <Ruled count={9} bottom={160} />
    </Paper>
  );
}

// Positions of the year rows in book units: the pen line's milestone nodes sit exactly on them.
const YEAR_ROWS_Y = [305, 425, 545, 665];
const PHONE_ROWS_Y = [300, 470, 640, 810];

function Entry2Left({ phone }: { phone: boolean }) {
  return (
    <Paper fold="right">
      <Header label={P.entry2.label} aside={P.entry2.aside} />
      <ol>
        {P.evolution.years.map((y, i) => (
          <li key={i} className="absolute left-[96px] right-[96px] max-md:left-[155px] max-md:right-[120px] flex items-baseline" style={{ top: (phone ? PHONE_ROWS_Y : YEAR_ROWS_Y)[i] - RIM - 30 }} {...near("years")}>
            <span className="font-antic-slab text-[36px] max-md:text-[44px] text-rose-text w-[300px] max-md:w-[190px] shrink-0 tabular-nums">{y.year}</span>
            <span className="font-antic-slab text-[30px] max-md:text-[36px] text-ink-muted">{y.what}</span>
          </li>
        ))}
      </ol>
      <span className="absolute left-[420px] top-[780px] max-md:top-[940px] font-handlee text-rose-text text-[40px] max-md:text-[52px] -rotate-2" {...near("years")}>{P.evolution.margin}</span>
    </Paper>
  );
}

function Entry2Right({ phone }: { phone: boolean }) {
  return (
    <Paper fold="left">
      <Header label={P.entry2.label} aside="" />
      <p className={`${body} text-ink-muted mt-[160px] max-w-[400px] max-md:mt-[430px] max-md:max-w-none`} {...near("tag", "mid")}>{P.evolution.body}</p>
      <HangTag x={phone ? 425 : 560} y={phone ? 150 : 300} />
      <span className="absolute left-[520px] top-[820px] font-handlee text-rose-text text-[34px] -rotate-2 max-w-[380px] max-md:left-[155px] max-md:top-[230px] max-md:text-[44px] max-md:leading-[1.2] max-md:max-w-[220px]" {...near("tag")}>{P.evolution.tagAside}</span>
    </Paper>
  );
}

function Entry3Left({ phone }: { phone: boolean }) {
  return (
    <Paper fold="right">
      <Header label={P.entry3.label} aside={P.entry3.aside} />
      <h2 className="font-handlee text-[96px] max-md:text-[120px] leading-[1.05] mt-[100px] max-w-[760px]" {...near("clubs")}>{P.clubs.title}</h2>
      <p className={`${body} text-ink-muted mt-[40px] max-w-[640px] max-md:max-w-none`} {...near("clubs", "mid")}>{P.clubs.body}</p>
      <Stamp x={phone ? 330 : 540} y={phone ? 850 : 780}>{P.clubs.stamp}</Stamp>
    </Paper>
  );
}

function Entry3Right({ phone }: { phone: boolean }) {
  return (
    <Paper fold="left" open className="max-md:pl-[395px]!">
      <Header label={P.entry3.label} aside="" />
      <SpineCard />
      <Tabs phone={phone} />
      {!phone && <Ruled />}
    </Paper>
  );
}

function Entry4Left({ phone }: { phone: boolean }) {
  if (phone) // no dragging: a photo under the finger would swallow the scroll
    return (
      <Paper fold="right">
        <Header label={P.entry4.label} aside={P.entry4.aside} />
        <div data-beat="4"><Polaroid i={0} x={160} y={170} rot={-3} /></div>
        <div data-beat="4"><Polaroid i={1} x={320} y={710} rot={3} /></div>
      </Paper>
    );
  return (
    <Paper fold="right">
      <Header label={P.entry4.label} aside={P.entry4.aside} />
      {/* the polaroids can be picked up and moved around the page */}
      <DragElements className="absolute! inset-0" dragElastic={0.2} dragMomentum={false}>
        <div data-drag="" data-beat="4"><NudgeFrame i={0}><Polaroid i={0} x={100} y={200} rot={-4} /></NudgeFrame></div>
        <div data-drag="" data-beat="4"><NudgeFrame i={1}><Polaroid i={1} x={470} y={560} rot={5} /></NudgeFrame></div>
      </DragElements>
    </Paper>
  );
}

function Entry4Right({ phone }: { phone: boolean }) {
  return (
    <Paper fold="left">
      <Header label={P.entry4.label} aside="" />
      {phone ? (
        <>
          <p className={`${body} text-ink mt-[40px]`} {...near("stats")}>{P.beats[3].body}</p>
          <StatBox i={0} x={155} y={455} w={560} h={240} />
          <StatBox i={1} x={280} y={725} w={560} h={240} />
          <StatBox i={2} x={155} y={995} w={560} h={240} />
        </>
      ) : (
        <>
          <StatBox i={0} x={96} y={220} />
          <StatBox i={1} x={520} y={360} />
          <StatBox i={2} x={230} y={760} w={520} />
        </>
      )}
    </Paper>
  );
}

function Entry5Left({ active, phone }: { active: boolean; phone: boolean }) {
  return (
    <Paper fold="right">
      <Header label={P.entry5.label} aside={P.entry5.aside} />
      {phone ? <TornStack x={145} y={210} w={670} active={active} /> : <TornStack x={110} y={230} active={active} />}
    </Paper>
  );
}

function Entry5Right({ phone }: { phone: boolean }) {
  return (
    <Paper fold="left">
      <Header label={P.entry5.label} aside="" />
      {phone && <p className={`${body} text-ink max-md:text-[40px] mt-[120px]`} {...near("more")}>{P.beats[4].body}</p>}
      <button type="button" data-beat="5" onClick={openPiece} className="block font-handlee text-rose-text text-[38px] max-md:text-[48px] mt-[420px] max-md:mt-[70px] max-md:py-[20px] -rotate-2 max-w-[600px] text-left underline underline-offset-8 cursor-pointer" {...near("more")}>
        {P.writing.more}
      </button>
      <Ruled />
    </Paper>
  );
}

// "CLS", typed one letter at a time once the diary has risen. A blinking caret waits before the first
// letter and goes a moment after the last. Letters are decoration (the full name sits right beneath),
// the space is reserved so nothing shifts, and reduced motion shows it finished.
function TypedWord({ text, on }: { text: string; on: boolean }) {
  const still = useReducedMotion();
  const [n, setN] = useState(0);
  const [caret, setCaret] = useState(true);
  const done = n >= text.length;
  useEffect(() => {
    if (still) { setN(text.length); setCaret(false); return; }
    if (!on || done) return;
    const t = setTimeout(() => setN(n + 1), n === 0 ? 260 : 300 + Math.random() * 140);
    return () => clearTimeout(t);
  }, [on, n, done, still, text]);
  useEffect(() => {
    if (!done || still) return;
    const t = setTimeout(() => setCaret(false), 1400);
    return () => clearTimeout(t);
  }, [done, still]);
  return (
    <span aria-hidden="true" className="relative inline-block">
      <span className="invisible">{text}</span>
      <span className="absolute left-0 top-0 whitespace-nowrap">
        {text.slice(0, n)}
        {caret && <span className="diary-caret inline-block w-[12px] h-[0.78em] bg-current ml-[10px] align-baseline" />}
      </span>
    </span>
  );
}

// Hand-torn edges: a polygon walked round a w x h sheet, each point nudged inwards by a different amount, like
// paper pulled apart instead of cut. Seeded, so it looks the same on every visit. (The closing strip uses it.)
function torn(w: number, h: number, seed: number, amp = 6, step = 20) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pts: string[] = [];
  const edge = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number) => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const j = rnd() * amp * (rnd() < 0.15 ? 2.6 : 1.2); // now and then a deeper bite
      pts.push(`${(x0 + (x1 - x0) * t + nx * j).toFixed(1)}px ${(y0 + (y1 - y0) * t + ny * j).toFixed(1)}px`);
    }
  };
  edge(0, 0, w, 0, 0, 1);
  edge(w, 0, w, h, -1, 0);
  edge(w, h, 0, h, 0, -1);
  edge(0, h, 0, 0, 1, 0);
  return `polygon(${pts.join(",")})`;
}

const TAPE_CLIP = torn(840, 116, 5, 4, 18);

// ---------- the cover's gold work ----------
//
// Blind-stamped and foiled like a real hardcover: a thin double rule round the board, broken at each corner
// where a scroll ornament sits. The ornament is drawn once, for the top-left corner, and mirrored into the
// other three. It is symmetrical about the corner's diagonal: one arm, reflected, plus the rosette and bud.
// Everything is in cover units (1020 x 1340, the cover board's own box).
const ORN = 1.4; // the ornament is drawn in a 180-unit box and scaled up to this
const FRAME = { x1: 100, y1: 60, x2: 968, y2: 1284, gap: 176 * ORN, inner: 11 };

// One arm, running along the top edge from the rosette out to the frame's rule. Every leaf grows from the stem.
const ARM_LINES = [
  "M 92 54 C 112 38 130 52 148 36 C 160 26 166 10 176 0", // the stem, ending in the frame's rule
  "M 106 46 C 100 62 110 76 124 72 C 136 68 134 54 124 56", // a tendril off the stem, curling into itself
  "M 148 36 C 156 44 156 54 150 60", // a short tail with a bud on it
];
const ARM_LEAVES = [
  "M 116 44 C 120 56 136 62 148 56 C 144 46 130 40 116 44 Z", // hangs below the stem
  "M 138 40 C 136 26 148 14 162 14 C 164 28 154 40 138 40 Z", // stands above it
  "M 160 22 C 168 8 182 2 196 4 C 190 16 176 24 160 22 Z", // the last one, crossing the frame
  "M 150 60 C 146 66 150 74 158 72 C 160 66 156 60 150 60 Z", // the bud
];

function Ornament({ paint }: { paint: string }) {
  const arm = (
    <>
      {ARM_LINES.map((d) => <path key={d} d={d} fill="none" />)}
      {ARM_LEAVES.map((d) => <path key={d} d={d} fill={paint} />)}
    </>
  );
  return (
    <g stroke={paint} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      {arm}
      <g transform="matrix(0 1 1 0 0 0)">{arm}</g>
      {[0, -45, -90].map((a) => <ellipse key={a} cx="66" cy="27" rx="6" ry="11" fill={paint} stroke="none" transform={`rotate(${a} 66 66)`} />)}
      {/* the rosette where the arms meet */}
      <g fill="none">
        <circle cx="66" cy="66" r="26" />
        <circle cx="66" cy="66" r="15" strokeWidth="2" />
        <path d="M 66 66 c 2 -3 7 -2 7 3 c 0 6 -9 8 -12 2 c -2 -5 1 -9 6 -10" strokeWidth="1.8" />
      </g>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <circle key={a} cx={66 + 20.5 * Math.cos((a * Math.PI) / 180)} cy={66 + 20.5 * Math.sin((a * Math.PI) / 180)} r="1.9" fill={paint} stroke="none" />
      ))}
    </g>
  );
}

function Rules({ paint, w }: { paint: string; w: number }) {
  const { x1, y1, x2, y2, gap, inner } = FRAME;
  const line = (ax: number, ay: number, bx: number, by: number) => `M ${ax} ${ay} L ${bx} ${by}`;
  const box = (o: number) => [
    line(x1 + gap, y1 + o, x2 - gap, y1 + o), // top
    line(x1 + gap, y2 - o, x2 - gap, y2 - o), // bottom
    line(x1 + o, y1 + gap, x1 + o, y2 - gap), // left
    line(x2 - o, y1 + gap, x2 - o, y2 - gap), // right
  ];
  return (
    <>
      <path d={box(0).join(" ")} stroke={paint} strokeWidth={w} fill="none" />
      <path d={box(inner).join(" ")} stroke={paint} strokeWidth={w * 0.5} fill="none" />
    </>
  );
}

function CoverGold() {
  const { x1, y1, x2, y2 } = FRAME;
  const corners = [
    `translate(${x1} ${y1})`,
    `translate(${x2} ${y1}) scale(-1 1)`,
    `translate(${x1} ${y2}) scale(1 -1)`,
    `translate(${x2} ${y2}) scale(-1 -1)`,
  ];
  const art = (paint: string) => (
    <>
      <Rules paint={paint} w={3} />
      {corners.map((t) => <g key={t} transform={t}><g transform={`scale(${ORN})`}><Ornament paint={paint} /></g></g>)}
    </>
  );
  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1020 1340" aria-hidden="true">
      <defs>
        {/* brass foil: light catches it from the top left */}
        <linearGradient id="cls-foil" gradientUnits="userSpaceOnUse" x1="100" y1="60" x2="968" y2="1284">
          <stop offset="0" stopColor="#E2C073" />
          <stop offset="0.35" stopColor="#B98F42" />
          <stop offset="0.6" stopColor="#D8B466" />
          <stop offset="1" stopColor="#9C7634" />
        </linearGradient>
      </defs>
      {/* stamped in: a dark edge a hair below and right of the foil */}
      <g transform="translate(1.6 1.8)">{art("rgb(0 0 0 / 0.55)")}</g>
      {art("url(#cls-foil)")}
    </svg>
  );
}

function Cover({ typed }: { typed: boolean }) {
  return (
    <CoverBoard side="front">
      <div data-theme="dark" data-cover="" className="absolute inset-0 flex flex-col items-center justify-end text-ink-on-feature" style={{ padding: "96px 100px 150px", left: LAP }}>
        {/* A hardcover, after the reference in /reff: pebbled red leather, the ribbed strip and groove beside the
            spine, a gold double rule with scroll corners; the lettering is stamped in the same foil. */}
        <span aria-hidden="true" className="diary-ribs" />
        <span aria-hidden="true" className="diary-groove" />
        <CoverGold />
        <span className="diary-foil absolute font-antic-slab text-[210px] leading-none tracking-[0.1em] text-center" style={{ left: 100, width: 868, top: 300 }}>
          <TypedWord text="CLS" on={typed} />
        </span>
        <span className="diary-foil relative font-antic-slab text-[26px] max-md:text-[42px] tracking-[0.16em] max-md:tracking-[0.06em] max-md:whitespace-nowrap uppercase mb-[24px]">Crescent Literary Society</span>
        <span className="diary-foil relative font-finesse-flair text-[220px] leading-[0.9]" aria-hidden="true">2006</span>
        {/* The closing line: a torn strip of paper laid across the cover, written by the pen as the book closes
            (beat 6). The strip is a light-theme island so the ink reads; the words are real text from the start. */}
        <div
          data-theme="light"
          className="diary-tape absolute"
          style={{ left: 90, top: 560, width: 840, height: 116, transform: "rotate(-3deg)", filter: "drop-shadow(0 5px 7px rgb(0 0 0 / 0.45))" }}
        >
          <span aria-hidden="true" className="absolute inset-0 bg-ground-inset" style={{ clipPath: TAPE_CLIP }}>
            <span className="diary-fibre absolute inset-0" />
          </span>
          <p className="diary-tagline relative font-caveat font-medium text-[64px] leading-[1.25] text-leaf-text" style={{ padding: "18px 40px" }}>With Inclusion comes Strength</p>
        </div>
        <span className="diary-keep absolute font-handlee text-[44px]" style={{ left: 385, top: 1214, transform: "rotate(-2deg)" }}>
          {P.keepScrolling}
        </span>
      </div>
    </CoverBoard>
  );
}

// ---------- the pen line (book space, above the pages) ----------

// Hand-authored paths in book units, one per spread; each node is a dot the pen leaves at a milestone.
//  a — spread 1: from the pen note, around the word "literary", down the page towards the spine
//  b — spread 2: through the year rows, across the spine, around the hanging tag
//  c — spread 3: from the card in the spine, past each bookmark tab, down to the stamp
//  d — spread 4: from the polaroids, across the spine, through the three stat boxes
//  e — spread 5: around the torn page and out to the right-hand page
//  f — the closed cover: a loop around the taped closing line
const PENS = [
  {
    id: "a",
    d:
      "M 352 300 C 392 296, 424 302, 442 316 C 588 336, 588 450, 402 464 C 222 478, 172 416, 214 360 " +
      "C 254 312, 442 308, 544 342 C 664 384, 702 520, 640 620 C 560 760, 180 720, 140 900 C 110 1040, 500 1100, 980 1060",
    nodes: [] as number[][],
  },
  {
    id: "b",
    d:
      "M 80 240 C 200 220, 330 250, 330 305 C 330 360, 250 380, 330 425 C 410 470, 250 500, 330 545 " +
      "C 410 590, 250 620, 330 665 C 420 760, 700 820, 1000 700 C 1200 600, 1400 380, 1620 330 " +
      "C 1700 300, 2040 300, 2010 520 C 1990 760, 1700 780, 1640 640 C 1600 560, 1700 470, 1760 470",
    nodes: [...YEAR_ROWS_Y.map((y) => [330, y]), [1620, 330]],
  },
  {
    id: "c",
    d:
      "M 1240 430 C 1400 520, 1700 300, 2000 325 C 2090 345, 1930 485, 2000 505 C 2090 525, 1930 665, 2000 685 " +
      "C 2090 705, 1930 845, 2000 865 C 2060 950, 1800 1120, 1450 1060 C 1200 1020, 900 1100, 700 900",
    nodes: TAB_Y.map((y) => [2000, y + RIM + 75]), // each tab's middle
  },
  {
    id: "d",
    d:
      "M 360 760 C 420 860, 380 960, 480 1000 C 700 1080, 950 900, 1000 700 C 1060 480, 1200 330, 1388 300 " +
      "C 1560 280, 1700 420, 1812 450 C 1960 490, 2000 700, 1800 730 C 1600 760, 1560 820, 1582 860",
    nodes: [
      [1388, 300],
      [1812, 450],
      [1582, 860],
    ],
  },
  {
    id: "e",
    d:
      "M 90 300 C 300 180, 760 200, 880 420 C 960 560, 840 700, 600 700 C 360 700, 260 860, 420 980 " +
      "C 560 1080, 900 1120, 1060 1000 C 1250 860, 1450 520, 1700 520",
    nodes: [[1700, 520]],
  },
  {
    id: "f",
    d: "M 2010 560 C 2150 650, 1990 790, 1600 800 C 1180 810, 1010 720, 1110 590 C 1200 470, 1560 440, 1850 480 C 2040 505, 2110 580, 2040 650",
    nodes: [] as number[][],
  },
];

// The same six lines for the phone's page layout.
const PHONE_PENS: typeof PENS = [
  {
    id: "a",
    d: "M 425 268 C 560 268, 652 310, 648 372 C 642 440, 520 456, 420 450 C 300 444, 262 400, 280 356 C 300 312, 420 304, 540 308 C 760 316, 880 420, 850 540 C 838 590, 800 610, 740 640",
    nodes: [],
  },
  {
    id: "b",
    d:
      "M 165 210 C 260 200, 320 240, 320 300 C 320 360, 260 410, 320 470 C 380 530, 260 580, 320 640 C 380 700, 260 750, 320 810 " +
      "C 340 900, 360 940, 420 975 C 600 1120, 900 1090, 1150 1010 C 1400 940, 1700 1000, 1890 940",
    nodes: PHONE_ROWS_Y.map((y) => [320, y]),
  },
  {
    id: "c",
    d: "M 1440 170 C 1380 220, 1450 250, 1450 290 C 1450 360, 1400 450, 1450 535 C 1490 610, 1400 700, 1450 780 C 1490 860, 1400 940, 1450 1025 C 1480 1130, 1620 1200, 1850 1180",
    nodes: PHONE_TAB_Y.map((y) => [1450, y + RIM + 100]), // each tab's middle
  },
  {
    id: "d",
    d: "M 740 470 C 860 500, 840 620, 700 690 C 480 760, 200 760, 220 900 C 240 1060, 280 1250, 560 1270 C 900 1290, 1150 1180, 1200 1130",
    nodes: [],
  },
  {
    id: "e",
    d: "M 200 180 C 400 120, 840 140, 850 420 C 860 700, 780 900, 600 1010 C 560 1100, 900 1120, 1200 1000 C 1400 900, 1700 860, 1740 760",
    nodes: [[1740, 760]],
  },
  PENS[5],
];
function PenLine({ phone }: { phone: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none overflow-visible"
      width={BOOK_W}
      height={BOOK_H}
      viewBox={`0 0 ${BOOK_W} ${BOOK_H}`}
      style={{ transform: "translateZ(20px)" }}
    >
      {(phone ? PHONE_PENS : PENS).map((p) => (
        <g key={p.id} className={`pen pen-${p.id}`} opacity="0">
          <path className="pen-path" d={p.d} fill="none" stroke="var(--leaf)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {p.nodes.map(([x, y], i) => (
            <circle key={i} className="pen-node" cx={x} cy={y} r="9" fill="var(--leaf)" />
          ))}
          <circle className="pen-head" r="11" fill="var(--leaf)" />
        </g>
      ))}
    </svg>
  );
}

// ---------- the book ----------

/** `writing`: beat 5 is on screen, so the member line may type itself. Memoised: only that flag re-renders it. */
/** `phone`: the pages are set for an upright screen: larger type in a narrower column (classes: max-md), other positions. */
function DiaryBook({ phone, writing, cover }: { phone: boolean; writing: boolean; cover: boolean }) {
  return (
    <div className="relative" style={{ width: BOOK_W, height: BOOK_H, transformStyle: "preserve-3d" }}>
      {/* back cover under the right-hand page stack, and the spine */}
      <div className="diary-board absolute bg-ground-deep" style={{ left: HINGE_X, top: 0, width: PAGE_W + HALF + RIM, height: BOOK_H }}>
        <span aria-hidden="true" className="diary-leather absolute inset-0 pointer-events-none" />
      </div>
      {/* the thickness of the page block: two edges showing past the top page, on the right and underneath */}
      {[10, 5].map((o) => (
        <div key={o} data-theme="light" aria-hidden="true" className="absolute bg-ground-inset border border-line" style={{ left: HINGE_X + HALF, top: RIM + o, width: PAGE_W + o, height: PAGE_H }} />
      ))}
      {/* the ribbon bookmark, hanging out below the pages; behind the boards, so only its tail shows */}
      <div aria-hidden="true" className="diary-ribbon absolute" style={{ left: HINGE_X + 190, top: BOOK_H - RIM - 20, width: 46, height: 250, transform: "translateZ(-2px)" }} />
      <div aria-hidden="true" className="diary-board absolute bg-ground-deep" style={{ left: RIM + PAGE_W, top: RIM - 8, width: SPINE_W, height: PAGE_H + 16 }}>
        <span className="diary-leather absolute inset-0 pointer-events-none" />
        {/* four raised bands across the spine, each with a foil line */}
        {[0.1, 0.27, 0.73, 0.9].map((t) => (
          <span key={t} className="diary-band absolute inset-x-0" style={{ top: `calc(${t * 100}% - 11px)` }} />
        ))}
      </div>
      {/* leaves, top of the stack first; spread n = back of one leaf + front of the next */}
      <Leaf index={0} z={8} front={<Cover typed={cover} />} back={<><CoverBoard side="back" /><div className="relative"><Entry1Left /></div></>} />
      <Leaf index={1} z={7} front={<Entry1Right phone={phone} />} back={<YearPage fold="right" n={1} />} />
      <Leaf index={2} z={6} front={<YearPage fold="left" n={2} />} back={<YearPage fold="right" n={3} />} />
      <Leaf index={3} z={5} front={<YearPage fold="left" n={4} />} back={<Entry2Left phone={phone} />} />
      <Leaf index={4} z={4} front={<Entry2Right phone={phone} />} back={<Entry3Left phone={phone} />} />
      <Leaf index={5} z={3} front={<Entry3Right phone={phone} />} back={<Entry4Left phone={phone} />} />
      <Leaf index={6} z={2} front={<Entry4Right phone={phone} />} back={<Entry5Left phone={phone} active={writing} />} />

      {/* the last right-hand page: under every leaf in depth (it sits at z 0), but last in the markup so Tab
          reaches it after the earlier beats' controls */}
      {/* phones: an explicit depth, or Chrome lets this page take taps meant for the tabs on the leaf above it */}
      <div className="absolute" style={{ left: HINGE_X + HALF, top: RIM, transform: phone ? "translateZ(0.5px)" : undefined }}>
        <Entry5Right phone={phone} />
      </div>

      {/* The shadow each turning leaf throws on the pages it passes over (right pile first, then the left).
          Planes in book space, one pair per leaf, invisible until its leaf turns (paper.ts, or flip() for a stiff turn). */}
      {Array.from({ length: 7 }, (_, i) =>
        (["r", "l"] as const).map((side) => (
          <span
            key={`${i}${side}`}
            aria-hidden="true"
            className="diary-cast"
            data-leaf={i}
            data-side={side}
            style={{ left: side === "r" ? HINGE_X + HALF : RIM, top: RIM, width: PAGE_W, height: PAGE_H, transform: `translateZ(${side === "r" ? 10 : 1}px)` }}
          />
        )),
      )}
      <PenLine phone={phone} />
    </div>
  );
}

export default memo(DiaryBook);
