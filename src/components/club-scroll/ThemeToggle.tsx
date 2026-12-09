import s from "./club-scroll.module.css";

export type SectionTheme = "light" | "dark";

// Switches this section's tokens only; the site theme is left alone. The label names the theme it switches to.
export default function ThemeToggle({ theme, onToggle }: { theme: SectionTheme; onToggle: () => void }) {
  const next = theme === "light" ? "dark" : "light";
  return (
    <button type="button" className={s.toggle} aria-label={`Switch this section to the ${next} theme`} onClick={onToggle}>
      {next === "dark" ? "Dark" : "Light"}
    </button>
  );
}
