import { Link, useLocation } from "react-router";
import { CLUB_PAGES } from "@/content/clubs";
import { PH } from "@/content/placeholders";
import { NAV_LINKS } from "@/components/nav/links";
import s from "./SiteFooter.module.css";

const INSTAGRAM = "https://www.instagram.com/crescentlitsociety/";
const SOCIETY = "Crescent Literary Society";

// Widths of each wordmark line in Playfair Display 700 at 100px, measured in the browser. They set the
// font size so every wordmark fills the same width; textLength keeps that width if the font falls back.
const WIDTH: Record<string, number> = {
  Crescent: 408,
  "Literary Society": 731,
  "Writers' Guild": 647,
  "Quizzers' Circuit": 777,
  "House of Debaters": 846,
  "Order of Improv": 759,
};

// The giant name along the foot of the footer, as SVG so it scales with the footer's width.
function Wordmark({ lines }: { lines: string[] }) {
  const w = (l: string) => WIDTH[l] ?? l.length * 55;
  const fs = 1000 / Math.max(...lines.map(w)) * 100; // font size (in viewBox units) that fits the widest line
  const lh = fs * 0.98;
  const height = lh * lines.length + fs * 0.28;
  return (
    <svg className={s.wordmark} viewBox={`0 0 1000 ${height.toFixed(1)}`} aria-hidden="true" focusable="false">
      {lines.map((l, i) => (
        <text key={l} x={1000} y={fs * 0.8 + i * lh} textAnchor="end" fontSize={fs} textLength={(w(l) * fs) / 100} lengthAdjust="spacingAndGlyphs">
          {l}
        </text>
      ))}
    </svg>
  );
}

// Which name the footer carries on this page, or null where there is no footer (the full-screen tunnel and
// pages that don't have one yet).
function nameFor(pathname: string): { name: string; lines: string[] } | null {
  if (pathname === "/") return { name: SOCIETY, lines: ["Crescent", "Literary Society"] };
  const slug = pathname.match(/^\/sub-clubs\/([^/]+)\/(.+)$/)?.[1] ?? (pathname.match(/^\/sub-clubs\/([^/]+)$/)?.[1] ?? "");
  const club = CLUB_PAGES.find((c) => c.slug === slug);
  // The Quizzers' main page is a fixed full-screen tunnel with nothing below it.
  if (!club || pathname === "/sub-clubs/quizzers-circuit") return null;
  return { name: club.name, lines: [club.name] };
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

// The foot of Home and of each club page: society line, links, contact, and the page's own name large.
export default function SiteFooter() {
  const { pathname } = useLocation();
  const here = nameFor(pathname);
  if (!here) return null;
  return (
    <footer data-sf={here.name} aria-label={`${here.name}: site footer`} className={s.footer}>
      <div className={s.top}>
        <div className={s.about}>
          <p className={s.tagline}>With Inclusion comes Strength.</p>
          <p className={s.fine}>
            &copy; 2026 {SOCIETY}. B.S. Abdur Rahman Crescent Institute of Science and Technology, Vandalur, Chennai.
          </p>
        </div>
        <nav aria-label="Footer: pages" className={s.col}>
          <h2 className={s.head}>Navigation</h2>
          <ul>
            {NAV_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Footer: sub-clubs" className={s.col}>
          <h2 className={s.head}>Sub-clubs</h2>
          <ul>
            {CLUB_PAGES.map((c) => (
              <li key={c.slug}>
                <Link to={`/sub-clubs/${c.slug}`}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className={s.col}>
          <h2 className={s.head}>Get in touch</h2>
          <ul>
            <li>
              <Link to="/join">Join the society</Link>
            </li>
            <li className={s.stand}>Email: {PH("email address")}</li>
          </ul>
          <h2 className={`${s.head} ${s.follow}`}>Follow us</h2>
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className={`${s.icon} glass glass-light`} aria-label="Instagram @crescentlitsociety">
            <InstagramIcon />
          </a>
        </div>
      </div>
      <Wordmark lines={here.lines} />
    </footer>
  );
}
