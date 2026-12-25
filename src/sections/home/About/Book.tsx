import type { ReactNode } from "react";

// The club diary as flat pieces. Milestone 8 turns these into the leaves of one 3D book;
// here each beat shows its own spread. All page content stays real DOM.

const ORBITS = [
  { cx: 180, cy: 260, rx: 300, ry: 110, rot: -22 },
  { cx: 200, cy: 230, rx: 210, ry: 150, rot: 28 },
];

// The burgundy cover: always dark in both themes, like every burgundy field. Thin orbit lines cross it.
export function Cover({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return (
    <div
      data-theme="dark"
      className={`relative overflow-hidden bg-ground-deep text-ink-on-feature rounded-sm aspect-[4/5] w-full max-w-[360px] flex items-end p-5 ${className}`}
    >
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 360 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g fill="none" stroke="var(--line-feature)" strokeWidth="1" vectorEffect="non-scaling-stroke">
          {ORBITS.map((o, i) => (
            <ellipse key={i} cx={o.cx} cy={o.cy} rx={o.rx} ry={o.ry} transform={`rotate(${o.rot} ${o.cx} ${o.cy})`} />
          ))}
        </g>
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}
