import { Link } from "react-router";
import type { Story } from "./story";
import s from "./club-scroll.module.css";

// What this section is about, numbered and underlined, plus the way in.
export default function TopBar({ label, current, joinHref }: { label: Story["label"]; current?: boolean; joinHref: string }) {
  return (
    <div className={s.bar}>
      <span aria-current={current ? "page" : undefined} className={`${s.tab} ${s.tabOn}`}>
        {label.no && <span className={s.tabNo}>{label.no} </span>}
        {label.text}
      </span>
      <Link to={joinHref} className={s.join}>
        <span className={s.joinText}>Join</span>
        <span className={`${s.joinDot} glass glass-dark`} aria-hidden="true">→</span>
      </Link>
    </div>
  );
}
