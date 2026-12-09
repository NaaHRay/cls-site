import s from "./club-scroll.module.css";

// One dot per chapter on the card's right edge; the active one is burgundy.
export default function Dots({ count, active, onGo }: { count: number; active: number; onGo: (i: number) => void }) {
  return (
    <nav aria-label="Chapters" className={s.dots}>
      {Array.from({ length: count }, (_, i) => (
        <button key={i} type="button" className={s.dot} aria-label={`Go to chapter ${i + 1}`} aria-current={i === active ? "step" : undefined} onClick={() => onGo(i)} />
      ))}
    </nav>
  );
}
