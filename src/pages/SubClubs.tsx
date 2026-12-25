import { Link } from "react-router";
import { CLUBS } from "@/content/clubs";
import { PLACEHOLDER as P } from "@/content/placeholders";

// Where Home's "Meet the clubs" leads: the four clubs, each a link to its page.
export default function SubClubs() {
  return (
    <section className="px-7 py-9 max-md:px-4 max-md:py-7 max-w-[1100px]">
      <h1 className="t-h1">Sub-clubs</h1>
      <ul className="mt-7 grid gap-4 md:grid-cols-2">
        {CLUBS.map((c, i) => (
          <li key={c.slug}>
            <Link to={`/sub-clubs/${c.slug}`} className="block h-full border-[1.5px] border-line-strong px-5 py-5 text-ink no-underline transition-colors hover:border-ink">
              <span className="t-h3 block">{c.name}</span>
              <span className="t-body-sm text-ink-muted block mt-2">{P.clubs.lines[i]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
