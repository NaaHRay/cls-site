// /sub-clubs/writers-guild: three books in flight. The same editions also render as plain lists:
// visually hidden for screen readers and search, or as the whole page when WebGL is missing.
import { useState } from "react";
import { PROJECTS } from "./art";
import Intro from "./Intro";
import Stage from "./Stage";
import ClubScroll from "@/components/club-scroll/ClubScroll";
import ProjectCards from "@/components/ProjectCards";
import { clubStory } from "@/components/club-scroll/story";
import { writers } from "@/content/clubs";

export default function WritersGuild() {
  const [gl, setGl] = useState(true);
  const [covered, setCovered] = useState(true); // the title curtain hides the scene: it keeps one frame drawn
  return (
    <>
      <Intro onCoverChange={setCovered} />
      {gl && <Stage projects={PROJECTS} covered={covered} onFail={() => setGl(false)} />}
      <div className={gl ? "sr-only" : "px-7 py-10 max-md:px-4 max-md:py-8"}>
        <div className={gl ? "" : "grid gap-6 md:grid-cols-2"}>
          {PROJECTS.map((p) => (
            <section key={p.slug} id={`wg-${p.slug}`} aria-labelledby={`wg-${p.slug}-h`} className={gl ? "" : "border border-line p-6"} style={gl ? undefined : { borderTop: `6px solid ${p.cover}` }}>
              <h2 id={`wg-${p.slug}-h`} className="t-h3">{p.name}</h2>
              <p className="t-caption text-ink-muted">{p.cadence}</p>
              <ol className="mt-4 flex flex-col gap-4">
                {p.editions.map((e) => (
                  <li key={e.title + e.body}>
                    <p className="t-body">{e.title}</p>
                    <p className="t-caption text-ink-muted">{e.credit}</p>
                    <p className="t-body-sm mt-1 whitespace-pre-line">{e.body}</p>
                    {e.example && <p className="t-body-sm mt-1">Example: {e.example}</p>}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
      <ClubScroll story={clubStory(writers)} />
      <ProjectCards heading="Projects" intro="Stories and essays from the Guild's members, newest first." />
    </>
  );
}
