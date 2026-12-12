import type { CSSProperties } from "react";
import type { Chapter } from "@/content/clubs";
import s from "./club-scroll.module.css";

// One chapter. Its first screen holds the numeral (sticky while the chapter is on screen), title and
// cadence, the main paragraph, how it works, what has run so far, and what you get. The muted paragraph
// sits at the chapter's foot, where the scroll arrives last.
export default function ChapterBlock({ chapter: c, i }: { chapter: Chapter; i: number }) {
  const n = String(i + 1).padStart(2, "0");
  return (
    <article data-cs="chapter" data-i={i} className={s.chapter} style={{ "--i": i } as CSSProperties} aria-labelledby={`cs-ch-${n}`}>
      <div data-cs="numeral" className={s.numeral}>{n}</div>
      <div data-cs="cols" className={s.cols}>
        <div className={s.head1}>
          <h3 id={`cs-ch-${n}`} className={s.title}>{c.title}</h3>
          <p data-fade className={s.cadence}>{c.cadence}</p>
        </div>
        <p data-cs="body" className={s.body}>{c.body}</p>
        <div className={s.how}>
          <h4 className={s.label}>How it works</h4>
          <ol className={s.steps}>
            {c.steps.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </div>
        <div className={s.seen}>
          <h4 className={s.label}>{c.seen.label}</h4>
          <ul className={s.chips}>
            {c.seen.items.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        <div data-cs="feature" className={s.feature}>
          <p className={s.label}>You get</p>
          <p className={s.you}>{c.youGet}</p>
          <p className={s.format}>{c.format}</p>
        </div>
        <div className={s.story}>
          <h4 className={s.label}>The full picture</h4>
          {c.story.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </div>
        <div className={s.tips}>
          <h4 className={s.label}>How to take part</h4>
          <ol>
            {c.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </div>
        <p data-fade className={s.body2}>{c.body2}</p>
      </div>
    </article>
  );
}
