import type { CSSProperties } from "react";
import type { Chapter } from "@/content/clubs";
import s from "./club-scroll.module.css";

// One chapter, three columns: the numeral (sticky while the chapter is on screen), title and cadence,
// then the body with its muted second paragraph pushed to the chapter's foot.
export default function ChapterBlock({ chapter: c, i }: { chapter: Chapter; i: number }) {
  const n = String(i + 1).padStart(2, "0");
  return (
    <article data-cs="chapter" data-i={i} className={s.chapter} style={{ "--i": i } as CSSProperties} aria-labelledby={`cs-ch-${n}`}>
      <div data-cs="numeral" className={s.numeral}>{n}</div>
      <div className={s.cols}>
        <div>
          <h3 id={`cs-ch-${n}`} className={s.title}>{c.title}</h3>
          {c.cadence && <p data-fade className={s.cadence}>{c.cadence}</p>}
        </div>
        <div className={s.colC}>
          <p className={s.body}>{c.body}</p>
          {(c.body2 || c.format || c.youGet) && (
            <div className={s.foot}>
              {c.body2 && <p data-fade className={s.body2}>{c.body2}</p>}
              {(c.format || c.youGet) && (
                <dl className={s.meta}>
                  {c.format && (
                    <>
                      <dt>Format</dt>
                      <dd>{c.format}</dd>
                    </>
                  )}
                  {c.youGet && (
                    <>
                      <dt>You get</dt>
                      <dd>{c.youGet}</dd>
                    </>
                  )}
                </dl>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
