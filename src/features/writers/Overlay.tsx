// Ordinary DOM over the canvas: headline crossfade, counter, ticks, pager, the CTA and the outro link.
// Fades read --f (focus) and --o (outro), which the scene writes on the stage every frame.
import type { Ref } from "react";
import { Link } from "react-router";
import { CLUBS } from "@/content/clubs";
import { SPREADS } from "./timeline";
import type { Project } from "./art";
import type { Hud } from "./scene";

const pad = (v: number) => String(v).padStart(2, "0");
const next = CLUBS[CLUBS.findIndex((c) => c.slug === "writers-guild") + 1];

type Props = {
  projects: Project[];
  hud: Hud;
  cta: Ref<HTMLAnchorElement>;
  onTick: (i: number) => void;
  step?: { prev: () => void; next: () => void }; // reduced motion only
};

export default function Overlay({ projects, hud, cta, onTick, step }: Props) {
  const book = projects[hud.hero] ?? projects[0];
  return (
    <div className="pointer-events-none absolute inset-0 text-ivory">
      {/* The ending's blank page: fades in once the stack of pages has filled the screen. */}
      <div className="absolute inset-0 bg-ivory" style={{ opacity: "var(--w, 0)" }} aria-hidden />
      {/* Intro headline. A plain fade for now: the name reveal is not decided, so it stays one element. */}
      <div className="absolute bottom-9 left-7 max-w-[36rem] max-md:bottom-10 max-md:left-4 max-md:right-4">
        <div style={{ opacity: "var(--i, 1)" }}>
          <p className="t-caption text-stone/80">{step ? "Use Previous and Next to turn the pages" : "Scroll to fly through · each scroll turns a page"}</p>
        </div>

        <div className="absolute bottom-0 left-0" style={{ opacity: "calc(var(--f, 0) * (1 - var(--o, 0)))" }} aria-live="polite">
          <p className="t-label text-stone">
            {pad(hud.hero + 1)} / {pad(projects.length)}
          </p>
          <p className="t-h1 mt-1">{book.name}</p>
          <div className={`mt-4 flex items-center gap-3 transition-opacity duration-300 ${hud.open ? "opacity-100" : "opacity-0"}`}>
            <span className="flex gap-1" aria-hidden>
              {Array.from({ length: SPREADS }, (_, j) => (
                <span key={j} className={`h-[6px] w-[6px] rounded-pill ${j < hud.spread ? "bg-ivory" : "bg-ivory/30"}`} />
              ))}
            </span>
            <span className="t-caption text-stone">
              Spread {hud.spread} of {SPREADS}
            </span>
          </div>
        </div>
      </div>

      {/* Right-side ticks: one per book, click to fly to it. */}
      <nav aria-label="Books" style={{ opacity: "calc(1 - var(--w, 0))" }} className="pointer-events-auto absolute right-7 top-1/2 -translate-y-1/2 max-md:right-4 max-md:top-6 max-md:translate-y-0">
        <ol className="flex flex-col items-end gap-3">
          {projects.map((p, i) => {
            const on = i === hud.hero && hud.open;
            return (
              <li key={p.slug}>
                <button
                  type="button"
                  onClick={() => onTick(i)}
                  aria-current={on ? "true" : undefined}
                  className="group flex items-center gap-3 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivory"
                >
                  <span className={`t-caption transition-opacity duration-300 max-md:sr-only ${on ? "opacity-100" : "opacity-0 group-hover:opacity-70 group-focus-visible:opacity-70"}`}>{p.name}</span>
                  <span className={`block h-px transition-all duration-300 ${on ? "w-[32px] bg-ivory" : "w-[16px] bg-ivory/40"}`} aria-hidden />
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* CTA: the scene pins it to spread 5's right page and sets data-show. Links to the book's list
          below until the real targets are decided. */}
      <a
        ref={cta}
        href={`#wg-${book.slug}`}
        aria-label={`More from ${book.name}`}
        data-show="false"
        className="t-body-sm pointer-events-auto invisible absolute left-0 top-0 rounded-pill bg-ivory px-5 py-2 text-ink-black opacity-0 transition-opacity duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ivory data-[show=true]:visible data-[show=true]:opacity-100"
      >
        <span className="max-md:hidden">More from {book.name}</span>
        <span className="md:hidden" aria-hidden>More</span>
      </a>

      {next && (
        <Link
          to={`/sub-clubs/${next.slug}`}
          // Ivory over the dark room, ink once the blank page is in.
          style={{ opacity: "var(--o, 0)", color: "color-mix(in srgb, var(--color-ink-black) calc(var(--w, 0) * 100%), var(--color-ivory))" }}
          className={`t-h3 pointer-events-auto absolute bottom-9 left-7 underline-offset-4 hover:underline max-md:bottom-10 max-md:left-4 ${hud.outro ? "visible" : "invisible"}`}
        >
          Next: {next.name} →
        </Link>
      )}

      {step && (
        <div className="pointer-events-auto absolute bottom-8 right-7 flex gap-3 max-md:bottom-6 max-md:right-4">
          {[["Previous", step.prev], ["Next", step.next]].map(([label, fn]) => (
            <button key={label as string} type="button" onClick={fn as () => void} className="t-body-sm rounded-pill border border-ivory/50 px-5 py-2 hover:bg-ivory/10 focus-visible:outline-2 focus-visible:outline-ivory">
              {label as string}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
