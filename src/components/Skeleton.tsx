import { useState, type CSSProperties } from "react";
import { boxesFor, skeletonHTML } from "@/lib/skeletons";

/**
 * A page's skeleton (lib/skeletons.ts, styles/skeleton.css). It fills its box, and fades away once `gone`.
 * `screen`: the whole viewport. `belowBar`: inside a section that starts under the bar. `late`: shows after a moment.
 */
export default function Skeleton({ path, gone, screen, bar = screen, belowBar, late, z }: { path: string; gone?: boolean; screen?: boolean; bar?: boolean; belowBar?: boolean; late?: boolean; z?: number }) {
  const [{ bg, fg, html, wait }] = useState(() => { // fixed for its life: a flight landing must not restart it
    const { boxes, ...c } = boxesFor(path, matchMedia("(max-width: 767px)").matches, bar);
    return { ...c, html: skeletonHTML(boxes), wait: late };
  });
  return (
    <div
      aria-hidden="true"
      className="skel"
      data-gone={gone ? "" : undefined}
      data-screen={screen ? "" : undefined}
      data-below-bar={belowBar ? "" : undefined}
      data-late={wait ? "" : undefined}
      style={{ "--sk-bg": bg, "--sk-fg": fg, zIndex: z } as CSSProperties}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
