import { useRef, useState, type CSSProperties } from "react";
import type { Club } from "@/content/clubs";
import ChapterBlock from "./ChapterBlock";
import Dots from "./Dots";
import Slab from "./Slab";
import ThemeToggle, { type SectionTheme } from "./ThemeToggle";
import TopBar from "./TopBar";
import { useClubScroll } from "./useClubScroll";
import s from "./club-scroll.module.css";

// "Inside the club": a paper card that holds still while three chapters scroll through it, then a dark
// slab slides up with the call to action. All copy comes from content/clubs.
export default function ClubScroll({ club }: { club: Club }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [theme, setTheme] = useState<SectionTheme>("light");
  const { go } = useClubScroll(root, setActive);
  return (
    <section ref={root} data-cs="section" data-theme={theme} className={s.root} style={{ "--n": club.chapters.length } as CSSProperties} aria-labelledby={`cs-${club.slug}`}>
      <div data-cs="frame" className={s.frame}>
        <div data-cs="card" className={s.card}>
          <div className={s.rail} aria-hidden="true">
            <span className={s.ring} />
          </div>
          <div className={s.head}>
            <TopBar current={club.slug} joinHref={club.slab.href} />
            <h2 id={`cs-${club.slug}`} className={s.eyebrow}>{club.eyebrow}</h2>
          </div>
          {club.chapters.map((c, i) => (
            <ChapterBlock key={c.title} chapter={c} i={i} />
          ))}
          <Dots count={club.chapters.length} active={active} onGo={go} />
          <p data-cs="cue" className={s.cue} aria-hidden="true">Scroll</p>
          <Slab {...club.slab} />
          <div className={s.controls}>
            <input data-cs="slider" className={s.slider} type="range" min={0} max={1000} defaultValue={0} aria-label="Section progress" />
            <ThemeToggle theme={theme} onToggle={() => setTheme(theme === "light" ? "dark" : "light")} />
          </div>
        </div>
      </div>
    </section>
  );
}
