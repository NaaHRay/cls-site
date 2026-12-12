import { Link } from "react-router";
import Button from "@/components/Button";
import type { Club } from "@/content/clubs";

// What a club page says besides the scroll section: the intro, what the club works on, the skills
// members build, the closing line and the way in. All copy is the club's own data.
// `lead` shows the club's identity line first, for pages whose hero has no text of its own (the Writers' pinboard).
export default function ClubInfo({ club, lead }: { club: Club; lead?: boolean }) {
  const p = club.page;
  const external = p.secondary.to.startsWith("http");
  const linkClass = "t-label text-leaf-text underline underline-offset-4";
  return (
    <section aria-label={`About the ${club.name}`} className="px-7 py-8 max-md:px-4 max-md:py-6 grid gap-7 max-w-[1100px]">
      {lead && <p className="t-body-hi max-w-[62ch]">{p.identity}</p>}
      <p className="t-body max-w-[62ch]">{p.intro}</p>
      <div>
        <h2 className="t-h3">{p.areasHeading}</h2>
        <table className="mt-4 w-full border-collapse text-left">
          <caption className="sr-only">{p.areasHeading}</caption>
          <thead className="sr-only">
            <tr><th scope="col">Area</th><th scope="col">What it means</th></tr>
          </thead>
          <tbody>
            {p.areas.map((a) => (
              <tr key={a.area} className="border-t border-line align-top">
                <th scope="row" className="t-body py-3 pr-6 font-normal w-[34%] max-md:block max-md:w-auto max-md:pb-0">{a.area}</th>
                <td className="t-body-sm text-ink-muted py-3 max-md:block max-md:pt-1">{a.what}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="max-w-[62ch]">
        <h2 className="t-h3">Skills members build</h2>
        <p className="t-body mt-3">{p.skills}</p>
      </div>
      <p className="t-body-hi max-w-[62ch]">{p.purpose}</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <Button to="/join" arrow>{club.slab.cta}</Button>
        {external ? (
          <a href={p.secondary.to} target="_blank" rel="noopener noreferrer" className={linkClass}>{p.secondary.label}</a>
        ) : (
          <Link to={p.secondary.to} className={linkClass}>{p.secondary.label}</Link>
        )}
      </div>
    </section>
  );
}
