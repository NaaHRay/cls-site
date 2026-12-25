import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import ScrollRail from "@/components/ScrollRail";
import Reveal from "@/components/Reveal";
import { CLUBS } from "@/content/clubs";
import { DIARY_PHOTOS, PLACEHOLDER as P, type DiaryPhoto } from "@/content/placeholders";
import { BEAT_NAMES } from "./beats";
import { Cover } from "./Book";
import MarginPen from "./MarginPen";
import { Bookmark, Photo } from "./objects";

// The Club Diary as ordinary stacked sections: the reduced-motion version. The same story, told by the same lines, and the
// same photos: each chapter is a text block beside its pictures, mirrored left and right. The thread runs down the margin.

type Props = {
  n: number; // which chapter (0-based): its anchor id for the rail
  eyebrow: string;
  title: string;
  flip?: boolean; // pictures on the left, text on the right
  feature?: boolean; // burgundy ground
  children: ReactNode; // the text under the title
  visual: ReactNode;
};

function Chapter({ n, eyebrow, title, flip, feature, children, visual }: Props) {
  const text = flip ? "lg:col-start-8 lg:col-span-5" : "lg:col-start-1 lg:col-span-5";
  const book = flip ? "lg:col-start-1 lg:col-span-6" : "lg:col-start-7 lg:col-span-6";
  return (
    <section
      id={`diary-beat-${n}`}
      data-beat-section={n}
      data-theme={feature ? "dark" : undefined}
      aria-labelledby={`about-${n}`}
      className={`${feature ? "bg-ground-feature text-ink-on-feature" : ""} py-10 max-lg:py-9 max-md:py-8`}
    >
      <div className="grid grid-cols-12 gap-x-gutter gap-y-7 items-center px-7 max-md:px-4 max-w-container-max mx-auto">
        <div className={`col-span-12 row-start-1 ${text}`}>
          <Reveal stagger>
            <Reveal.Item>
              <p className={`t-eyebrow ${feature ? "" : "text-rose-text"}`}>{eyebrow}</p>
            </Reveal.Item>
            <Reveal.Item>
              <h2 className="t-h2 mt-4" id={`about-${n}`}>{title}</h2>
            </Reveal.Item>
            <Reveal.Item className="mt-5 max-w-text t-body flex flex-col gap-4 items-start">{children}</Reveal.Item>
          </Reveal>
        </div>
        <div className={`col-span-12 row-start-2 lg:row-start-1 ${book}`}>
          <Reveal className="w-full">{visual}</Reveal>
        </div>
      </div>
    </section>
  );
}

/** The narrator's line, in the story's blue ink. */
const Say = ({ children }: { children: ReactNode }) => <p className="t-sub-sm text-leaf-text">{children}</p>;

function Print({ name, caption, className = "" }: { name: DiaryPhoto; caption?: ReactNode; className?: string }) {
  return (
    <figure className={`bg-ground-raised border border-line p-2 ${className}`}>
      <div className="bg-ground-inset" style={{ aspectRatio: DIARY_PHOTOS[name].ratio }}><Photo name={name} /></div>
      {caption && <figcaption className="t-body-sm text-ink mt-2">{caption}</figcaption>}
    </figure>
  );
}

/** Prints of different shapes, packed in two columns. */
const Cluster = ({ children }: { children: ReactNode }) => <div className="columns-2 gap-4 *:break-inside-avoid *:mb-4">{children}</div>;

export default function StackedDiary() {
  const [beat, setBeat] = useState(0);
  // Which chapter is on screen: the last one whose top has passed the middle of the screen.
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>("#about [data-beat-section]")];
    const io = new IntersectionObserver(
      () => {
        let cur = 0;
        els.forEach((el, i) => { if (el.getBoundingClientRect().top < window.innerHeight * 0.55) cur = i; });
        setBeat(cur);
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  const jump = (i: number) => document.getElementById(`diary-beat-${i}`)?.scrollIntoView({ behavior: "auto", block: "start" });
  const { first, years, clubs, courtyard, hands, unapologetic: u, twenty, yours } = P;

  return (
    <div id="about" className="relative">
      <MarginPen draw="full" />
      {/* the rail: a zero-height sticky strip, so it stays on screen while the diary scrolls past */}
      <div className="sticky top-[40svh] h-0 z-[20] flex justify-end pr-[6px] pointer-events-none">
        <div data-theme={beat === 0 ? "dark" : undefined} className="pointer-events-auto h-fit">
          <ScrollRail names={BEAT_NAMES} current={beat} onJump={jump} label="Diary chapters" tone={beat === 0 ? "feature" : "room"} />
        </div>
      </div>

      <Chapter
        n={0}
        feature
        eyebrow={`${first.label}, ${first.aside}`}
        title={first.title}
        visual={
          <div className="flex justify-center lg:justify-end">
            <Cover>
              <span className="t-numeral-year text-[112px]! leading-none block" aria-hidden="true">2006</span>
            </Cover>
          </div>
        }
      >
        <p>{first.say}</p>
        <p>{first.body}</p>
        <p>{first.whoTitle} {first.who.join(", ").toLowerCase()}. {first.why}</p>
      </Chapter>

      <Chapter n={1} flip eyebrow={`${years.magazine.year}, ${years.four.year}`} title={years.magazine.title} visual={<Print name="meraki" caption={years.magazine.caption} className="max-w-[340px] mx-auto -rotate-2" />}>
        <p>{years.magazine.year}. {years.magazine.body}</p>
        <Say>{years.four.title}</Say>
        <p>{years.four.year}. {years.four.body} {CLUBS.map((c) => c.name).join(", ")}.</p>
      </Chapter>

      <Chapter
        n={2}
        eyebrow={`${courtyard.label}, ${courtyard.date}`}
        title={`${courtyard.say} ${courtyard.title}`}
        visual={
          <>
            <div className="grid grid-cols-2 aspect-[20/13] bg-ground-inset mb-4"><Photo name="courtyard-l" /><Photo name="courtyard-r" /></div>
            <Cluster>
              <Print name="quizroom" /><Print name="ask" /><Print name="quiz2" /><Print name="moot" /><Print name="argue" />
            </Cluster>
          </>
        }
      >
        <p>{courtyard.body}</p>
        <Say>{courtyard.quiz} {courtyard.debate}</Say>
      </Chapter>

      <Chapter
        n={3}
        flip
        eyebrow={`${hands.label}, ${hands.year} and ${hands.year2}`}
        title={hands.title}
        visual={
          <Cluster>
            <Print name="board" caption={hands.board} />
            <Print name="raised" />
            <Print name="auditions" caption={hands.auditions} />
            <Print name="second" caption={hands.second} />
            <Print name="plant" caption={hands.plant} />
          </Cluster>
        }
      >
        <Say>{hands.say}</Say>
        <p>{hands.served.date}. {hands.served.body}</p>
      </Chapter>

      <Chapter
        n={4}
        eyebrow={u.aside}
        title={u.title}
        visual={
          <blockquote className="bg-ground-raised border border-line rounded-sm p-6 max-w-text">
            <p className="t-h3">{u.quoteBefore} <mark className="bg-transparent text-rose-text">{u.quoteMark}</mark> {u.quoteAfter}</p>
            <footer className="t-signature text-rose-text text-right mt-5">{u.quoteBy}</footer>
          </blockquote>
        }
      >
        <Say>{u.say}</Say>
        <p>{u.body}</p>
        <p>{u.pieces.join(", ")}: {u.piecesNote}.</p>
        <Say>{u.free}</Say>
      </Chapter>

      <Chapter
        n={5}
        flip
        eyebrow={`${twenty.label}, ${twenty.date}`}
        title={twenty.title}
        visual={
          <>
            <Print name="hall" caption={twenty.caption} className="mb-4" />
            <Cluster>
              <Print name="yarn" /><Print name="debate26" /><Print name="popcorn" /><Print name="write" /><Print name="quiz26" />
            </Cluster>
            <Print name="everyone" className="mb-4" />
            <Print name="aud26" caption={twenty.auditions} className="w-1/2" />
          </>
        }
      >
        <p>{twenty.body}</p>
        <Say>{twenty.rooms}</Say>
        <Say>{twenty.after}.</Say>
        <p>{twenty.next}</p>
      </Chapter>

      {/* the four clubs, in words only */}
      <section id="diary-beat-6" data-beat-section={6} aria-label={clubs.label} className="py-10 max-lg:py-9 max-md:py-8 px-7 max-md:px-4 max-w-container-max mx-auto">
        <ul className="grid grid-cols-2 max-md:grid-cols-1 gap-x-gutter gap-y-9">
          {CLUBS.map((c, i) => (
            <li key={c.slug} className="flex flex-col gap-4 items-start max-w-text">
              <h2 className="t-h2">{clubs.verbs[i]}</h2>
              <Say>{clubs.say[i]}</Say>
              <p className="t-body">{clubs.about[i]}</p>
              <span data-theme="light"><Bookmark i={i} className="text-[24px] pl-4 pr-8 py-3" /></span>
            </li>
          ))}
        </ul>
      </section>

      <Chapter
        n={7}
        flip
        eyebrow={yours.label}
        title={yours.title}
        visual={
          <div aria-hidden="true" className="flex flex-col gap-6 py-6">
            {[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-px bg-line-strong block" />)}
          </div>
        }
      >
        <p>{yours.body}</p>
        <Link to="/join" className="t-label text-ink border-[1.5px] border-line-strong px-4 py-3 no-underline">{yours.join}</Link>
      </Chapter>

      <section id="diary-beat-8" data-beat-section={8} className="py-10 max-lg:py-9 max-md:py-8 px-7 max-md:px-4" aria-label={P.close}>
        <div className="max-w-container-wide mx-auto lg:pl-[16.66%]">
          <Reveal>
            <p className="t-write-en">{P.close}</p>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
