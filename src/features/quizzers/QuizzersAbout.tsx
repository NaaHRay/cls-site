import { useEffect } from "react";
import { useNavigate } from "react-router";
import { QUIZZERS_NAME, QUIZZERS_PATH } from "@/content/quizzers/copy";
import ClubScroll from "@/components/club-scroll/ClubScroll";
import { clubStory } from "@/components/club-scroll/story";
import { quizzers } from "@/content/clubs";
import QuizzersPromo from "./QuizzersPromo";
import "./quizzers.css";

// The page a poster opens: hero, what the Circuit is, then "Inside the club". Back,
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
    <article className="qz qz-about pb-9 max-md:pb-0">
      <header>
        <h1 className="sr-only">{QUIZZERS_NAME}</h1>
        <QuizzersPromo />
      </header>
      <ClubScroll story={clubStory(quizzers)} />
    </article>
  );
}
