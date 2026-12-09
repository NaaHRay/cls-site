import { useEffect, useRef, useState, type ReactNode } from "react";
import { createTopDockController, type TopDockOptions } from "./topDockController";

// ThreeUI's Animated Top Dock, Sable style only (the bar's three links). Items near the pointer
// widen, grow and drop on a spring; keyboard focus magnifies the focused item.

export type DockItem = { id: string; label: string; icon: ReactNode };

type AnimatedTopDockProps = Partial<TopDockOptions> & {
  items: readonly DockItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  className?: string;
};

const DEFAULTS: TopDockOptions = {
  proximity: 122,
  spring: 0.19,
  damping: 0.7,
  widthGrowth: 17,
  heightGrowth: 16,
  drop: 3.5,
};

const BRAND_MARK = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect width="24" height="24" rx="4.5" fill="#E8E8E3" />
    <path d="M6 6h8.6L18 9.35v8.15H9.15L6 14.35V6Z" fill="#111" />
    <path d="M9 9h5.15L15 9.85V15H9.85L9 14.15V9Z" fill="#E8E8E3" />
    <path d="M12 9v6M9 12h6" stroke="#111" strokeWidth=".7" />
  </svg>
);

export function AnimatedTopDock({ items, activeId, onSelect, className = "", ...options }: AnimatedTopDockProps) {
  const optionsRef = useRef({ ...DEFAULTS, ...options });
  optionsRef.current = { ...DEFAULTS, ...options };
  const [picked, setPicked] = useState(items[0].id);
  const active = activeId ?? picked;
  const setActive = (id: string) => {
    setPicked(id);
    onSelect?.(id);
  };

  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    /* the getter reads the ref, so the controller is built once and still sees new options */
    return createTopDockController(root, () => optionsRef.current);
  }, []);

  return (
    <div className={`animated-top-dock-component${className ? ` ${className}` : ""}`}>
      <nav ref={rootRef} className="animated-top-dock__nav" aria-label="Main" data-dock-state="idle" data-dock-max="0.00">
        <button className="animated-top-dock__item animated-top-dock__logo" data-dock-item type="button" aria-label="Home" onClick={() => setActive(items[0].id)}>
          {BRAND_MARK}
        </button>
        {items.map((item) => (
          <button key={item.id} className="animated-top-dock__item animated-top-dock__link" data-dock-item type="button" aria-pressed={active === item.id} onClick={() => setActive(item.id)}>
            <span className="animated-top-dock__icon" aria-hidden="true"><svg viewBox="0 0 16 16">{item.icon}</svg></span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
