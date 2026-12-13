import { useState } from "react";
import s from "./club-scroll.module.css";

// The chapter menu on the card's right edge: a column of short lines. The one under the pointer stretches, its
// neighbours stretch a little, and its chapter title fades in beside it. The active chapter rests in burgundy.
const REST = 12, NEAR = 30, HOT = 48, HERE = 22; // line widths in px

export default function Dots({ titles, active, onGo }: { titles: string[]; active: number; onGo: (i: number) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  return (
    <nav aria-label="Chapters" className={s.dots} onMouseLeave={() => setHover(null)}>
      {titles.map((title, i) => {
        const d = hover === null ? null : Math.abs(i - hover);
        const w = d === null ? (i === active ? HERE : REST) : d === 0 ? HOT : d === 1 ? NEAR : REST;
        return (
          <button
            key={i}
            type="button"
            className={s.dot}
            style={{ "--w": `${w}px` } as React.CSSProperties}
            data-hot={d === 0 ? "" : undefined}
            aria-label={`Go to chapter ${i + 1}`}
            aria-current={i === active ? "step" : undefined}
            onClick={() => onGo(i)}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
          >
            <span className={s.dotLabel} aria-hidden="true">{title}</span>
            <span className={s.dotLine} aria-hidden="true" />
          </button>
        );
      })}
    </nav>
  );
}
