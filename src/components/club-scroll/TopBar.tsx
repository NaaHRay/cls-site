import { Link } from "react-router";
import { CLUB_PAGES, type Club } from "@/content/clubs";
import s from "./club-scroll.module.css";

// The club this page belongs to, numbered and underlined, plus the way in.
export default function TopBar({ current, joinHref }: { current: Club["slug"]; joinHref: string }) {
  const i = CLUB_PAGES.findIndex((c) => c.slug === current);
  return (
    <div className={s.bar}>
      <span aria-current="page" className={`${s.tab} ${s.tabOn}`}>
        <span className={s.tabNo}>0{i + 1} </span>
        {CLUB_PAGES[i].navLabel}
      </span>
      <Link to={joinHref} className={s.join}>
        <span className={s.joinText}>Join</span>
        <span className={s.joinDot} aria-hidden="true">→</span>
      </Link>
    </div>
  );
}
