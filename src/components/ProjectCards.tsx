import { useRef } from "react";
import { useInView, useReducedMotion } from "motion/react";
import StackingCards, { StackingCardItem } from "@/components/ui/stacking-cards";
import Button from "@/components/Button";
import { projects } from "@/content/projects";

const COLOURS = ["bg-maroon", "bg-leaf-navy", "bg-charcoal", "bg-maroon-deep"];

// The guild's projects as cards that stack up while the page scrolls. `limit` keeps the newest few (Home).
// Reduced motion: the same cards, one under another.
export default function ProjectCards({ heading, intro, limit, more }: { heading: string; intro: string; limit?: number; more?: { label: string; to: string } }) {
  const still = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  // Pictures get their src a screen early, not loading="lazy": the flythrough's capture (components/fly/capture.ts)
  // waits for every <img> on the page, and a lazy one far below the screen never finishes.
  const near = useInView(ref, { once: true, margin: "100% 0px" });
  const cards = projects.slice(0, limit);
  const n = cards.length;
  if (!n) return null;
  return (
    <section ref={ref} data-projects aria-labelledby="projects-h" className="relative bg-ground text-ink pt-9 pb-9">
      <div className="w-11/12 max-w-wide mx-auto">
        <h2 id="projects-h" className="t-h1">{heading}</h2>
        <p className="t-lead text-ink-muted mt-3 max-w-text">{intro}</p>
      </div>
      {/* the shrink and the offset are shared out, so a long list still fits the screen */}
      <StackingCards totalCards={n} scaleMultiplier={still ? 0 : Math.min(0.03, 0.2 / n)} className="relative">
        {cards.map((p, i) => (
          <StackingCardItem key={p.title + p.credit} index={i} topPosition={still ? "0%" : `${10 + i * Math.min(3, 12 / n)}%`} className="h-[100svh] motion-reduce:static motion-reduce:h-auto motion-reduce:pt-6">
            <article data-theme="dark" className={`${COLOURS[i % COLOURS.length]} relative mx-auto flex w-11/12 max-w-wide h-[76%] motion-reduce:h-auto flex-col-reverse justify-end md:flex-row md:items-center gap-5 md:gap-7 rounded-lg p-5 md:p-7 overflow-hidden`}>
              <div className="md:flex-1 min-h-0">
                <p className="t-eyebrow">{p.kind}</p>
                <h3 className="t-h3 mt-3">{p.title}</h3>
                <p className="t-caption mt-2">by {p.credit}</p>
                <p className="t-body-sm mt-4 whitespace-pre-line line-clamp-6 md:line-clamp-[8]">{p.summary}</p>
                {p.link && (
                  <a href={p.link} className="t-label text-ink inline-block mt-4 py-2" aria-label={`Read more: ${p.title}`}>Read more</a>
                )}
              </div>
              {p.image && <img src={near ? p.image : undefined} alt="" decoding="async" className="w-full md:w-1/2 h-[34%] md:h-full motion-reduce:h-auto motion-reduce:aspect-video shrink-0 rounded-md object-cover" />}
            </article>
          </StackingCardItem>
        ))}
      </StackingCards>
      {more && (
        <div className="w-11/12 max-w-wide mx-auto mt-6">
          <Button to={more.to} variant="secondary" arrow>{more.label}</Button>
        </div>
      )}
    </section>
  );
}
