import { Link } from "react-router";
import type { Club } from "@/content/clubs";
import s from "./club-scroll.module.css";

// The dark panel that slides up over the card after chapter 3.
export default function Slab({ heading, cta, href }: Club["slab"]) {
  return (
    <div data-cs="slab" className={s.slab}>
      <h3 className={s.slabHeading}>{heading}</h3>
      <Link to={href} className={`${s.cta} glass glass-light`}>{cta}</Link>
    </div>
  );
}
