import Button from "@/components/Button";
import { PH } from "@/content/placeholders";

const INSTAGRAM = "https://www.instagram.com/crescentlitsociety/";

// Where "Join" leads. The form link, the recruitment dates and the email are not supplied yet, so each
// shows as a bracketed stand-in; nothing here is invented.
export default function Join() {
  return (
    <section className="px-7 py-9 max-md:px-4 max-md:py-7 max-w-[1100px]">
      <h1 className="t-h1">Find your place</h1>
      <p className="t-body-hi mt-5 max-w-[62ch]">Four sub-clubs, one society. Pick the one that sounds like you, or try them all.</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button disabled>Join the society</Button>
        <p className="t-body-sm text-ink-muted">{PH("join form link or email")}</p>
      </div>
      <p className="t-body-sm text-ink-muted mt-4">Open to students of every department. {PH("recruitment dates")}</p>
      <div className="mt-8 border-t border-line pt-5">
        <h2 className="t-h3">Contact</h2>
        <ul className="mt-3 grid gap-2 max-md:gap-0">
          <li className="t-body">
            Instagram:{" "}
            <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="text-leaf-text underline underline-offset-4 max-md:inline-block max-md:py-3">@crescentlitsociety</a>
          </li>
          <li className="t-body">Email: <span className="text-ink-muted">{PH("email address")}</span></li>
        </ul>
      </div>
    </section>
  );
}
