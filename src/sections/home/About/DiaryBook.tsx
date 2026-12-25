import { memo, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router";
import { useReducedMotion } from "motion/react";
import DragElements from "@/components/fancy/blocks/drag-elements";
import { CLUBS } from "@/content/clubs";
import { PLACEHOLDER as P, type DiaryPhoto } from "@/content/placeholders";
import { CLUBS_AT, FOCUS } from "./beats";
import { Bookmark, Flag, NudgeFrame, Photo, Print, Slip, TornQuote, flagY } from "./objects";
import { Thread, type Pt } from "./Thread";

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

type Fold = "left" | "right"; // the side the spine is on

/** A sheet runs past its page to the hinge, over the spine, so the two sides of an open book meet in the fold. */
const sheet = (fold: Fold): CSSProperties => ({ width: PAGE_W + HALF, height: PAGE_H, marginLeft: fold === "left" ? -HALF : 0 });

/** The paper dipping into the fold. */
function Gutter({ fold, dark }: { fold: Fold; dark: number }) {
  return <span aria-hidden="true" className="absolute inset-y-0 w-[110px] pointer-events-none" style={{ [fold]: 0, background: `linear-gradient(to ${fold}, transparent, rgb(38 22 8 / ${dark * 0.3}) 60%, rgb(38 22 8 / ${dark}))` }} />;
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

/** The page's length of the thread. It lies under the photos and the writing (`over`: on top of them), and stays sharp. */
function Sewn({ fold, over, children }: { fold: Fold; over?: boolean; children: ReactNode }) {
  return (
    <svg aria-hidden="true" className={`diary-thread absolute top-0 overflow-visible pointer-events-none ${over ? "z-10" : ""}`} width={PAGE_W} height={PAGE_H} style={{ left: fold === "left" ? HALF : 0 }}>
      {children}
    </svg>
  );
}

type PageProps = { fold: Fold; thread?: ReactNode; over?: boolean; children?: ReactNode };

/** A page. `focus`: its writing is one depth-of-field group (FOCUS in beats.ts). */
function Paper({ fold, focus, thread, over, children }: PageProps & { focus?: string }) {
  return (
    <div data-theme="light" data-paper="" className="relative isolate overflow-hidden bg-ground text-ink" style={sheet(fold)}>
      {/* the paper's own fibres, under the writing */}
      <span aria-hidden="true" className="diary-fibre absolute inset-0 -z-10 pointer-events-none" />
      <Gutter fold={fold} dark={0.42} />
      {thread && <Sewn fold={fold} over={over}>{thread}</Sewn>}
      {/* phones: a 690-wide text column, inside the 760 the camera shows */}
      <div className="absolute inset-y-0 px-[96px] max-md:px-[155px] py-[88px]" style={{ width: PAGE_W, left: fold === "left" ? HALF : 0 }} {...(focus ? { "data-focus": focus } : {})}>{children}</div>
    </div>
  );
}

/** A page that is one photo, edge to edge. */
function PhotoPage({ fold, name, thread, children }: PageProps & { name: DiaryPhoto }) {
  return (
    <div data-theme="light" data-paper="" className="relative isolate overflow-hidden bg-ground-inset text-ink" style={sheet(fold)}>
      <Photo name={name} />
      <Gutter fold={fold} dark={0.55} />
      <Sewn fold={fold}>{thread}</Sewn>
      <div className="absolute inset-y-0" style={{ width: PAGE_W, left: fold === "left" ? HALF : 0 }}>{children}</div>
    </div>
  );
}

function Header({ label, aside = "" }: { label: string; aside?: string }) {
  return (
    <div className="flex justify-between font-antic-slab text-[22px] max-md:text-[28px] max-md:tracking-[0.08em] tracking-[0.16em] uppercase text-ink-muted">
      <span>{label}</span>
      <span>{aside}</span>
    </div>
  );
}

const body = "font-antic-slab text-[32px] max-md:text-[36px] leading-[1.6]";
const hand = "font-handlee leading-[1.05]";
const numeral = "font-finesse-flair text-rose leading-[0.9]";

/** The narrator: the lines that carry the story from page to page, always in the blue pen. */
function Say({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`${hand} text-leaf-text text-[46px] ${className}`}>{children}</p>;
}

/**
 * A cluster of prints (and what goes with them), placed on the page as a wide screen sees it. Phones see only the middle
 * of a page, so there it is drawn smaller: `top` is where the part of the page from `y` on goes.
 */
function Cluster({ phone, y, top, children }: { phone: boolean; y: number; top: number; children: ReactNode }) {
  const scale = 0.76;
  return (
    <div className="absolute inset-0" style={phone ? { left: 500 - 500 * scale, right: "auto", width: PAGE_W, top: top - y * scale, transform: `scale(${scale})`, transformOrigin: "0 0" } : undefined}>
      {children}
    </div>
  );
}

/** Prints that can be picked up and moved about the page. Not on phones: a photo under the finger would swallow the scroll. */
function Loose({ phone, at, children }: { phone: boolean; at: number; children: [string, ReactNode][] }) {
  if (phone) return <>{children.map(([label, print]) => <div key={label}>{print}</div>)}</>;
  return (
    <DragElements className="absolute! inset-0" dragElastic={0.2} dragMomentum={false} dragConstraints={{ left: -320, right: 320, top: -240, bottom: 240 }}>
      {children.map(([label, print]) => (
        <div key={label} data-drag="" data-at={at}><NudgeFrame label={label}>{print}</NudgeFrame></div>
      ))}
    </DragElements>
  );
}

// ---------- the pages, in order ----------

function FirstPage({ phone }: { phone: boolean }) {
  const f = P.first;
  // it starts with a loop, beside the year
  const pts: Pt[] = phone
    ? [[702, 706], [742, 612], [806, 602], [815, 668], [748, 692], [712, 634], [778, 582], [846, 640], [866, 780], [862, 1040], [900, 1140], [1036, 1140]]
    : [[655, 700], [700, 610], [765, 600], [772, 668], [705, 692], [668, 632], [735, 580], [850, 610], [930, 730], [952, 900], [945, 1060], [985, 1135], [1036, 1140]];
  return (
    <Paper fold="right" focus="first" thread={<Thread id="first" pts={pts} />}>
      <Header label={f.label} aside={f.aside} />
      <Say className="mt-[64px] -rotate-1">{f.say}</Say>
      <h2 className={`${hand} text-[104px] max-md:text-[96px] mt-[22px]`}>{f.title}</h2>
      <p aria-hidden="true" className={`${numeral} text-[260px] mt-[44px]`}>2006</p>
      <p className={`${body} mt-[44px]`}>{f.body}</p>
    </Paper>
  );
}

/** A handwritten list; each line has a bead for the thread to run through. */
function Beads({ items, className = "" }: { items: readonly string[]; className?: string }) {
  return (
    <ul className={`flex flex-col ${className}`}>
      {items.map((t) => (
        <li key={t} className={`${hand} flex items-center gap-[32px]`}>
          <span aria-hidden="true" className="shrink-0 w-[34px] h-[34px] mx-[11px] rounded-pill bg-ground border-[7px] border-rose" />
          {t}
        </li>
      ))}
    </ul>
  );
}

function WhoPage({ phone }: { phone: boolean }) {
  const f = P.first;
  const pts: Pt[] = phone
    ? [[-36, 1140], [90, 1110], [130, 900], [128, 480], [146, 316], [183, 352], [183, 560], [240, 640], [560, 650], [840, 680], [866, 840], [900, 980], [1000, 1000]]
    : [[-36, 1140], [30, 1070], [42, 760], [48, 420], [80, 300], [124, 340], [124, 546], [190, 622], [560, 612], [900, 640], [954, 800], [940, 940], [1000, 1000]];
  return (
    <Paper fold="left" focus="who" thread={<Thread id="who" pts={pts} />}>
      <Header label={f.label} />
      <h3 className={`${hand} text-leaf-text text-[46px] mt-[90px] -rotate-1`}>{f.whoTitle}</h3>
      <Beads items={f.who} className="mt-[42px] gap-[30px] text-[72px]" />
      <p className={`${body} text-ink-muted mt-[92px]`}>{f.why}</p>
      <p className={`${hand} absolute bottom-[150px] right-[70px] max-md:right-[155px] text-leaf-text text-[42px] -rotate-2`}>{f.next}</p>
    </Paper>
  );
}

/** A page that only flashes past while the years riffle. */
function YearPage({ fold, n }: { fold: Fold; n: number }) {
  return (
    <Paper fold={fold} thread={<Thread id={`year${n}`} pts={fold === "right" ? [[0, 1000], [260, 910], [520, 1000], [780, 930], [1036, 900]] : [[-36, 900], [230, 870], [480, 970], [760, 1040], [1000, 1000]]} />}>
      <p aria-hidden="true" className={`${numeral} text-[330px] mt-[260px] text-center opacity-80`}>{P.years.passing[n]}</p>
    </Paper>
  );
}

function MagazinePage({ phone }: { phone: boolean }) {
  const m = P.years.magazine;
  const pts: Pt[] = phone
    ? [[0, 1000], [110, 1010], [240, 1090], [430, 1060], [640, 900], [800, 790], [868, 780], [1036, 800]]
    : [[0, 1000], [44, 1100], [240, 1160], [470, 1120], [700, 960], [900, 790], [985, 780], [1036, 800]];
  return (
    <Paper fold="right" focus="magazine" thread={<Thread id="magazine" pts={pts} />}>
      <p aria-hidden="true" className={`${numeral} text-[220px] max-md:text-[190px]`}>{m.year}</p>
      <h2 className={`${hand} text-[84px] max-md:text-[78px] mt-[20px]`}>{m.title}</h2>
      <p className={`${body} mt-[48px] ${phone ? "" : "max-w-[340px]"}`}>{m.body}</p>
      <Print name="meraki" x={phone ? 440 : 490} y={phone ? 760 : 560} w={phone ? 340 : 420} rot={4} caption={m.caption} />
    </Paper>
  );
}

function FourPage({ phone }: { phone: boolean }) {
  const s = P.years.four;
  const x = phone ? 183 : 124, y = phone ? 849 : 829; // the first bead
  const pts: Pt[] = [[-36, 800], [x - 90, 818], [x - 40, 780], [x, y], [x, y + 170], [x, y + 255], [x + 66, y + 325], [500, y + 350], [phone ? 800 : 860, 1120], [phone ? 880 : 950, 980], [1000, 900]];
  return (
    <Paper fold="left" focus="four" thread={<Thread id="four" pts={pts} />}>
      <p aria-hidden="true" className={`${numeral} text-[220px] max-md:text-[190px]`}>{s.year}</p>
      <h2 className={`${hand} text-[84px] max-md:text-[78px] mt-[20px]`}>{s.title}</h2>
      <p className={`${body} mt-[40px]`}>{s.body}</p>
      <Beads items={CLUBS.map((c) => c.name)} className="absolute top-[800px] max-md:top-[820px] gap-[26px] text-[56px]" />
      <p className={`${hand} absolute right-[70px] top-[850px] w-[270px] max-md:top-auto max-md:bottom-[36px] max-md:right-[155px] max-md:w-auto text-leaf-text text-[40px] -rotate-2`}>{s.note}</p>
    </Paper>
  );
}

function CourtyardLeft({ phone }: { phone: boolean }) {
  return (
    <PhotoPage fold="right" name="courtyard-l" thread={<Thread id="court" pts={[[0, 900], [240, 890], [480, 860], [760, 890], [1036, 860]]} />}>
      <Slip x={phone ? 175 : 90} y={phone ? 940 : 950} w={phone ? 650 : 740} rot={-3}>
        <Say className="max-md:text-[40px]">{P.courtyard.say}</Say>
        <h2 className={`${hand} text-[80px] max-md:text-[70px] mt-[8px]`}>{P.courtyard.title}</h2>
      </Slip>
    </PhotoPage>
  );
}

function CourtyardRight({ phone }: { phone: boolean }) {
  return (
    <PhotoPage fold="left" name="courtyard-r" thread={<Thread id="court2" pts={[[-36, 860], [250, 850], [560, 800], [820, 790], [1000, 760]]} />}>
      <Slip x={phone ? 235 : 330} y={890} w={phone ? 530 : 590} rot={2}>
        <p className={`${hand} text-[44px] text-rose-text`}>{P.courtyard.date}</p>
        <p className="font-antic-slab text-[32px] max-md:text-[36px] leading-[1.45] mt-[10px]">{P.courtyard.body}</p>
      </Slip>
    </PhotoPage>
  );
}

function RoomsLeft({ phone }: { phone: boolean }) {
  const c = P.courtyard;
  const pts: Pt[] = phone
    ? [[0, 760], [130, 770], [320, 830], [540, 950], [740, 1000], [870, 960], [1036, 880]]
    : [[0, 760], [50, 800], [320, 930], [540, 1010], [760, 1070], [940, 1000], [1036, 880]];
  return (
    <Paper fold="right" focus="rooms" thread={<Thread id="rooms" pts={pts} />}>
      <Header label={c.label} />
      <Cluster phone={phone} y={140} top={200}>
        <Print name="quizroom" x={90} y={150} w={630} rot={-2} />
        <Print name="ask" x={520} y={490} w={410} rot={4} />
        <Print name="quiz2" x={90} y={740} w={400} rot={-3} />
        <Say className="absolute left-[100px] top-[575px] w-[400px] max-md:text-[50px]">{c.quiz}</Say>
      </Cluster>
    </Paper>
  );
}

function RoomsRight({ phone }: { phone: boolean }) {
  const pts: Pt[] = phone
    ? [[-36, 880], [60, 740], [160, 672], [420, 672], [560, 740], [860, 980], [1000, 900]]
    : [[-36, 880], [30, 780], [120, 742], [420, 756], [560, 800], [900, 1010], [1000, 900]];
  return (
    <Paper fold="left" focus="rooms2" thread={<Thread id="rooms2" pts={pts} />}>
      <Header label={P.courtyard.label} />
      <Cluster phone={phone} y={140} top={200}>
        <Print name="moot" x={80} y={140} w={840} rot={2} />
        <Print name="argue" x={490} y={680} w={430} rot={-3} />
        <Say className="absolute left-[100px] top-[830px] w-[370px] max-md:text-[50px]">{P.courtyard.debate}</Say>
      </Cluster>
    </Paper>
  );
}

function HandsLeft({ phone }: { phone: boolean }) {
  const h = P.hands;
  return (
    <Paper fold="right" focus="hands" thread={<Thread id="hands" pts={[[0, 900], [60, 780], [240, 742], [470, 700], [760, 740], [940, 690], [1036, 620]]} />}>
      <Header label={h.label} aside={h.year} />
      <h2 className={`${hand} text-[74px] max-md:text-[68px] mt-[44px]`}>{h.title}</h2>
      <Cluster phone={phone} y={350} top={410}>
        <Loose phone={phone} at={FOCUS.hands[0] + FOCUS.hands[1]}>
          {[
            [h.board, <Print name="board" x={80} y={360} w={430} rot={-4} caption={h.board} />],
            ["Hands up", <Print name="raised" x={510} y={390} w={430} rot={3} />],
            [h.auditions, <Print name="auditions" x={270} y={760} w={540} rot={-2} caption={h.auditions} />],
          ]}
        </Loose>
      </Cluster>
    </Paper>
  );
}

function HandsRight({ phone }: { phone: boolean }) {
  const h = P.hands;
  const pts: Pt[] = phone
    ? [[-36, 620], [70, 530], [170, 482], [420, 488], [700, 600], [868, 780], [1000, 980]]
    : [[-36, 620], [80, 575], [420, 580], [760, 720], [955, 880], [1000, 980]];
  return (
    <Paper fold="left" focus="hands2" thread={<Thread id="hands2" pts={pts} />}>
      <Header label={h.label} aside={h.year2} />
      <Cluster phone={phone} y={150} top={150}>
        <Loose phone={phone} at={FOCUS.hands2[0] + FOCUS.hands2[1]}>
          {[
            [h.second, <Print name="second" x={70} y={150} w={580} rot={-3} caption={h.second} />],
            [h.plant, <Print name="plant" x={520} y={410} w={400} rot={4} caption={h.plant} />],
          ]}
        </Loose>
        <p className={`${hand} absolute text-leaf-text text-[62px] pointer-events-none`} style={{ left: 96, top: 640, width: 390 }}>{h.say}</p>
      </Cluster>
      <div className="absolute left-[96px] right-[96px] max-md:inset-x-[155px] bottom-[70px]">
        <p className={`${hand} text-rose-text text-[42px]`}>{h.served.date}</p>
        <p className={`${body} leading-[1.5]! mt-[8px]`}>{h.served.body}</p>
      </div>
    </Paper>
  );
}

function StruckPage({ phone }: { phone: boolean }) {
  const u = P.unapologetic;
  // The snag: the thread crosses the words out, catches in a loop, and pulls away.
  const snag = (x: number): Pt[] => [[x + 40, 318], [340, 306], [590, 326], [700, 348], [768, 300], [716, 238], [660, 288], [722, 350]];
  const pts: Pt[] = phone
    ? [[0, 980], [100, 900], [128, 640], [130, 390], ...snag(110), [820, 352], [866, 480], [864, 960], [1036, 1060]]
    : [[0, 980], [40, 860], [42, 420], ...snag(50), [880, 340], [952, 480], [950, 920], [1036, 1060]];
  return (
    <Paper fold="right" focus="struck" over thread={<Thread id="struck" pts={pts} />}>
      <Header label={u.label} aside={u.aside} />
      <Say className="mt-[56px]">{u.say}</Say>
      <p className={`${hand} text-[110px] text-ink-muted mt-[34px]`}><s className="no-underline">{u.struck}</s></p>
      <h2 className={`${hand} text-[132px] max-md:text-[116px] text-rose-text mt-[10px]`}>{u.title}</h2>
      <p className={`${body} mt-[44px]`}>{u.body}</p>
      <ul className="mt-[40px] flex flex-col gap-[14px]">
        {u.pieces.map((t) => <li key={t} className={`${hand} text-[42px] text-ink`}>{t}</li>)}
      </ul>
      <p className="font-antic-slab text-[26px] max-md:text-[30px] text-ink-muted mt-[16px]">{u.piecesNote}</p>
    </Paper>
  );
}

function QuotePage({ phone }: { phone: boolean }) {
  return (
    <Paper fold="left" focus="quote" thread={<Thread id="quote" pts={[[-36, 1060], [120, 1120], [400, 1070], [700, 1120], [880, 1060], [1000, 1060]]} />}>
      <Header label={P.unapologetic.label} />
      <Say className="mt-[56px]">{P.unapologetic.free}</Say>
      <TornQuote x={phone ? 145 : 130} y={280} w={phone ? 670 : 710} />
    </Paper>
  );
}

function HallLeft({ phone }: { phone: boolean }) {
  const t = P.twenty;
  return (
    <Paper fold="right" focus="hall" thread={<Thread id="hall" pts={[[0, 1060], [36, 960], [30, 760], [120, 640], [500, 680], [900, 640], [985, 590], [1036, 560]]} />}>
      <Header label={t.label} aside={t.date} />
      <h2 className={`${hand} text-[84px] max-md:text-[72px] mt-[44px]`}>{t.title}</h2>
      <Cluster phone={phone} y={370} top={430}>
        <Print name="hall" x={70} y={370} w={860} rot={-1.5} caption={t.caption} />
      </Cluster>
      <p className={`${body} leading-[1.5]! absolute bottom-[90px] left-[96px] right-[96px] max-md:inset-x-[155px]`}>{t.body}</p>
    </Paper>
  );
}

function HallRight({ phone }: { phone: boolean }) {
  const pts: Pt[] = phone
    ? [[-36, 560], [60, 480], [160, 450], [480, 480], [760, 505], [868, 560], [1000, 700]]
    : [[-36, 560], [30, 535], [120, 525], [500, 560], [760, 597], [950, 620], [1000, 700]];
  return (
    <Paper fold="left" focus="hall2" thread={<Thread id="hall2" pts={pts} />}>
      <Header label={P.twenty.label} />
      <Cluster phone={phone} y={130} top={150}>
        <Print name="yarn" x={60} y={135} w={440} rot={-3} />
        <Print name="write" x={570} y={150} w={330} rot={3} />
        <Print name="debate26" x={60} y={540} w={410} rot={2} />
        <Print name="quiz26" x={500} y={615} w={430} rot={-2} />
        <Print name="popcorn" x={90} y={870} w={480} rot={-3} />
        <Say className="absolute left-[610px] top-[980px] w-[330px] text-[42px] max-md:text-[50px]">{P.twenty.rooms}</Say>
      </Cluster>
    </Paper>
  );
}

function AfterPage({ phone }: { phone: boolean }) {
  const t = P.twenty;
  const pts: Pt[] = phone
    ? [[0, 700], [60, 770], [190, 800], [420, 798], [600, 820], [870, 860], [1036, 1000]]
    : [[0, 700], [36, 820], [200, 905], [500, 905], [820, 860], [975, 910], [1036, 1000]];
  return (
    <Paper fold="right" focus="after" thread={<Thread id="after" pts={pts} />}>
      <Header label={t.label} />
      <h2 className={`${hand} text-[84px] max-md:text-[74px] mt-[44px]`}>{t.after}</h2>
      <Cluster phone={phone} y={390} top={400}>
        <Print name="everyone" x={70} y={390} w={860} rot={1} />
        <Print name="aud26" x={490} y={870} w={440} rot={-3} caption={t.auditions} />
        <Say className="absolute left-[96px] top-[965px] w-[370px] max-md:text-[54px]">{t.next}</Say>
      </Cluster>
    </Paper>
  );
}

const VERB_INK = ["text-rose", "text-leaf-text", "text-rose-text", "text-ink"];
const CLUB_FOLD: Fold[] = ["left", "right", "left", "right"];
const CLUB_Y = [[1000, flagY(0)], [flagY(0), 1100], [1100, flagY(2)], [flagY(2), 1040]]; // the thread, in and out: it goes round the leaves through their bookmarks

/** A club, in words only. The thread underlines what it does. */
function ClubPage({ i, phone }: { i: number; phone: boolean }) {
  const fold = CLUB_FOLD[i], c = P.clubs, [from, to] = CLUB_Y[i];
  const under = phone ? 334 : c.verbs[i].length > 8 ? 648 : 440; // below the verb: it takes one line, or two
  const [l, r] = phone ? [134, 864] : [44, 952]; // the margins
  const line: Pt[] = [[l, under + 120], [l + 34, under + 12], [l + 110, under], [400, under + 12], [700, under - 6], [r - 56, under + 40], [r, under + 150]];
  const pts: Pt[] = fold === "left"
    ? [[-36, from], [phone ? 80 : 16, from], [l + 4, from - 150], ...line, [r + (phone ? 30 : 8), to - 90], [1000, to]]
    : [[0, from], [l - 6, from - 70], ...line, [r, to - 160], [1036, to]];
  return (
    <Paper fold={fold} thread={<Thread id={`club${i}`} pts={pts} />}>
      <Header label={c.label} aside={`${i + 1} of 4`} />
      <h3 className={`${hand} text-[230px] max-md:text-[150px] leading-[0.92]! mt-[84px] max-md:mt-[50px] ${VERB_INK[i]}`}>{c.verbs[i]}</h3>
      <div className="absolute left-[96px] max-md:left-[155px] w-[790px] max-md:w-[670px]" style={{ top: under + (phone ? 70 : 84) }}>
        <Say className="text-[56px]! max-md:text-[52px]!">{c.say[i]}</Say>
        <p className="font-antic-slab text-[38px] leading-[1.55] mt-[30px]">{c.about[i]}</p>
        <Bookmark i={i} at={CLUBS_AT[i]} className="text-[60px] max-md:text-[54px] pl-[36px] pr-[66px] py-[20px] mt-[44px]" />
      </div>
    </Paper>
  );
}

function YoursPage({ phone }: { phone: boolean }) {
  const y = P.yours, x = phone ? 230 : 180;
  // The loose end writes along the line where a name goes, and stops.
  const loops = [742, 768, 732, 774].flatMap((top, k): Pt[] => [[x + k * 112, 852], [x + 74 + k * 112, (852 + top) / 2], [x + 46 + k * 112, top], [x + 16 + k * 112, (852 + top) / 2 + 8]]);
  return (
    <Paper
      fold="left"
      focus="yours"
      thread={<Thread id="yours" pts={[[-36, 1040], [phone ? 80 : 26, 1030], [x - 118, 930], [x - 70, 856], ...loops, [x + 448, 850], [x + 520, 812], [x + 580, 838]]} />}
    >
      <Header label={y.label} />
      <h2 className={`${hand} text-[112px] mt-[90px]`}>{y.title}</h2>
      <p className={`${body} text-[36px] max-md:text-[38px] leading-[1.5]! text-ink-muted mt-[30px]`}>{y.body}</p>
      <span aria-hidden="true" className="absolute bg-line-strong w-[640px] h-[2px]" style={{ top: 882 }} />
      <p className={`${hand} absolute text-[34px] text-ink-muted`} style={{ top: 896 }}>{y.sign}</p>
      <Link to="/join" data-at={FOCUS.yours[0] + FOCUS.yours[1]} data-theme="dark" className="absolute bg-ground-feature text-ink-on-feature font-antic-slab text-[38px] no-underline rounded-sm px-[48px] py-[26px]" style={{ top: 990 }}>
        {y.join}
      </Link>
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
            (the last chapter). The strip is a light-theme island so the ink reads; the words are real text from the start. */}
        <div
          data-theme="light"
          className="diary-tape absolute"
          style={{ left: 90, top: 560, width: 840, height: 116, transform: "rotate(-3deg)", filter: "drop-shadow(0 5px 7px rgb(0 0 0 / 0.45))" }}
        >
          <span aria-hidden="true" className="absolute inset-0 bg-ground-inset" style={{ clipPath: TAPE_CLIP }}>
            <span className="diary-fibre absolute inset-0" />
          </span>
          <p className="diary-tagline relative font-caveat font-medium text-[64px] leading-[1.25] text-leaf-text" style={{ padding: "18px 40px" }}>{P.close}</p>
        </div>
        {/* and the thread ties the book shut */}
        <svg aria-hidden="true" className="diary-thread absolute left-0 top-0 pointer-events-none overflow-visible" width={1020} height={1340}>
          <Thread id="tie" w={14} pts={[[-20, 792], [250, 806], [530, 790], [800, 806], [1000, 790]]} />
          <Thread id="bow" w={14} pts={[[450, 890], [490, 846], [530, 790], [430, 716], [330, 730], [370, 806], [530, 790], [690, 806], [735, 730], [630, 716], [530, 790], [575, 846], [625, 886]]} />
        </svg>
        <span className="diary-keep absolute font-handlee text-[44px]" style={{ left: 385, top: 1214, transform: "rotate(-2deg)" }}>
          {P.keepScrolling}
        </span>
      </div>
    </CoverBoard>
  );
}

// ---------- the book ----------

/** `phone`: the pages are set for an upright screen: larger type in a narrower column (classes: max-md), other positions. Memoised: only the cover's typing re-renders it. */
function DiaryBook({ phone, cover }: { phone: boolean; cover: boolean }) {
  // Every page after the cover, left then right. Leaf 0 (the cover) has the first on its back; each leaf after it
  // takes two, front and back; the last one lies under them all.
  const pages: ReactNode[] = [
    <FirstPage phone={phone} />, <WhoPage phone={phone} />,
    <YearPage fold="right" n={0} />, <YearPage fold="left" n={1} />,
    <YearPage fold="right" n={2} />, <YearPage fold="left" n={3} />,
    <MagazinePage phone={phone} />, <FourPage phone={phone} />,
    <CourtyardLeft phone={phone} />, <CourtyardRight phone={phone} />,
    <RoomsLeft phone={phone} />, <RoomsRight phone={phone} />,
    <HandsLeft phone={phone} />, <HandsRight phone={phone} />,
    <StruckPage phone={phone} />, <QuotePage phone={phone} />,
    <HallLeft phone={phone} />, <HallRight phone={phone} />,
    <AfterPage phone={phone} />, <ClubPage i={0} phone={phone} />,
    <ClubPage i={1} phone={phone} />, <ClubPage i={2} phone={phone} />,
    <ClubPage i={3} phone={phone} />, <YoursPage phone={phone} />,
  ];
  const n = pages.length / 2; // leaves
  // The last two leaves have a club on each side, so each carries two bookmarks.
  const side = (page: number, leaf: number, back = false) => <>{pages[page]}{leaf >= n - 2 && [0, 1].map((k) => <Flag key={k} i={(leaf - n + 2) * 2 + k} back={back} />)}</>;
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
      <div aria-hidden="true" className="diary-board absolute bg-ground-deep" style={{ left: RIM + PAGE_W, top: RIM - 8, width: SPINE_W, height: PAGE_H + 16, transform: `translateZ(${-n - 2}px)` }}>
        <span className="diary-leather absolute inset-0 pointer-events-none" />
        {/* four raised bands across the spine, each with a foil line */}
        {[0.1, 0.27, 0.73, 0.9].map((t) => (
          <span key={t} className="diary-band absolute inset-x-0" style={{ top: `calc(${t * 100}% - 11px)` }} />
        ))}
      </div>
      {/* leaves, top of the stack first; spread n = back of one leaf + front of the next */}
      <Leaf index={0} z={n + 1} front={<Cover typed={cover} />} back={<><CoverBoard side="back" /><div className="relative">{pages[0]}</div></>} />
      {Array.from({ length: n - 1 }, (_, k) => k + 1).map((i) => (
        <Leaf key={i} index={i} z={n + 1 - i} front={side(2 * i - 1, i)} back={side(2 * i, i, true)} />
      ))}

      {/* the last right-hand page: under every leaf in depth, but last in the markup so Tab reaches it last */}
      {/* an explicit depth, or Chrome lets this page take clicks meant for links on the leaves above it */}
      <div className="diary-last absolute" style={{ left: HINGE_X + HALF, top: RIM, transform: "translateZ(0.5px)" }}>
        {pages[2 * n - 1]}
      </div>

      {/* The shadow each turning leaf throws on the pages it passes over (right pile first, then the left).
          Planes in book space, one pair per leaf, invisible until its leaf turns (paper.ts, or flip() for a stiff turn). */}
      {Array.from({ length: n }, (_, i) =>
        (["r", "l"] as const).map((side) => (
          <span
            key={`${i}${side}`}
            aria-hidden="true"
            className="diary-cast"
            data-leaf={i}
            data-side={side}
            style={{ left: side === "r" ? HINGE_X : RIM, top: RIM, width: PAGE_W + HALF, height: PAGE_H, transform: `translateZ(${side === "r" ? n + 2 : 1}px)` }}
          />
        )),
      )}
    </div>
  );
}

export default memo(DiaryBook);
