import { useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { QUIZZERS_NAME, QUIZZERS_PATH } from "@/content/quizzers/copy";
import ClubInfo from "@/components/club-scroll/ClubInfo";
import ClubScroll from "@/components/club-scroll/ClubScroll";
import { clubStory } from "@/components/club-scroll/story";
import { quizzers } from "@/content/clubs";
import "./quizzers.css";

// The page a poster opens: hero, what the Circuit is, then "Inside the club"; the site footer follows. Back,
// browser Back and Escape all return to the tunnel, which mounts fresh: camera at the start, title up,
// drift running.
export default function QuizzersAbout() {
  const navigate = useNavigate();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") navigate(QUIZZERS_PATH);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [navigate]);

  return (
    <article className="qz qz-about pb-9 max-md:pb-8">
      <Link to={QUIZZERS_PATH} className="qz-back t-label ml-7 max-md:ml-4">
        ← Back to the posters
      </Link>
      <header className="px-7 pt-8 max-md:px-4 max-md:pt-6">
        <h1 className="qz-about-title">{QUIZZERS_NAME}</h1>
        <p className="t-body-hi mt-4">{quizzers.page.identity}</p>
      </header>
      <ClubInfo club={quizzers} />
      <ClubScroll story={clubStory(quizzers)} />
    </article>
  );
}
