import { useRef, useState, type CSSProperties } from "react";
import BeneathReveal from "./BeneathReveal";
import ChapterBlock from "./ChapterBlock";
import Dots from "./Dots";
import Slab from "./Slab";
import type { Story } from "./story";
import TopBar from "./TopBar";
import { useClubScroll } from "./useClubScroll";
import s from "./club-scroll.module.css";

// "Inside the club": a paper card that holds still while the chapters scroll through it, then a dark
// slab slides up with the call to action. All copy comes from the story it is given (content/clubs, content/society).
export default function ClubScroll({ story }: { story: Story }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { go } = useClubScroll(root, setActive);
  return (
    <section ref={root} data-cs="section" data-theme="light" className={s.root} style={{ "--n": story.chapters.length } as CSSProperties} aria-labelledby={`cs-${story.id}`}>
      <div data-cs="frame" className={s.frame}>
        <div data-cs="card" className={s.card}>
          <div className={s.rail} aria-hidden="true">
            <span className={s.ring} />
          </div>
          <div className={s.head}>
            <TopBar label={story.label} current={story.currentPage} joinHref={story.slab.href} />
            <h2 id={`cs-${story.id}`} className={s.eyebrow}>{story.eyebrow}</h2>
          </div>
          {story.chapters.map((c, i) => (
            <ChapterBlock key={c.title} chapter={c} i={i} />
          ))}
          <Dots titles={story.chapters.map((c) => c.title)} active={active} onGo={go} />
          <p data-cs="cue" className={s.cue} aria-hidden="true">Scroll</p>
          <Slab {...story.slab} />
        </div>
        <BeneathReveal target={root} />
      </div>
    </section>
  );
}
