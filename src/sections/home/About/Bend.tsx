import type { CSSProperties, ReactNode } from "react";

// A page face cut into vertical strips that hinge on one another, so a turning leaf can bow like paper.
// Strip 0 sits on the spine and never moves; every strip after it is a child of the one before and tips
// a few degrees about their shared edge by var(--bend) (set on the leaf by DiaryStage's timeline: 0 at
// rest, +1 / -1 at the peak of a forward / backward turn). Nested hinges can't open gaps.
//
// This is only a picture of the page. The real face (with its drag, focus and buttons) stays mounted
// beside it, hidden while this shows; this copy is inert and aria-hidden, and is mounted only while its
// leaf is turning, so a page costs nothing at rest.
const N = 8; // strips per face
const ANGLE = 4.5; // degrees each strip tips past the one before it, at full --bend (about 30 in all)
const EXTRA = 240; // how far the last strip's window overhangs, for things that reach past the page (the bookmark tabs)

const hidden = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" } as const;

type Props = {
  children: ReactNode;
  width: number; // the face's width (page + the half spine)
  height: number;
  /** +1: the face's spine is on its left (a front face). -1: on its right (a back face, drawn un-mirrored). */
  dir: 1 | -1;
  /** the half spine the face keeps clear, on the spine side */
  pad: number;
};

export default function BendFace({ children, width, height, dir, pad }: Props) {
  const s = width / N;

  // strip k, counted from the spine; the next one hangs off it
  const strip = (k: number): ReactNode => {
    const last = k === N - 1;
    const x0 = dir > 0 ? k * s : width - (k + 1) * s; // where this strip starts in the face
    const overhang = last ? EXTRA : 0;
    // The free edge is at the right for a front face, the left for a back one. Every window runs 1px past its strip
    // towards the free edge (the next strip lies over it), so no hairline of the room shows through between strips.
    const winLeft = dir > 0 ? 0 : -overhang - 1;
    return (
      <div
        key={k}
        style={{
          position: "absolute",
          top: 0,
          left: k === 0 ? x0 : dir > 0 ? s : -s,
          width: s,
          height,
          transformOrigin: dir > 0 ? "left center" : "right center",
          transformStyle: "preserve-3d",
          transform: k === 0 ? undefined : `rotateY(calc(var(--bend) * ${ANGLE}deg))`,
        }}
      >
        <div style={{ position: "absolute", top: 0, left: winLeft, width: s + overhang + 1, height, overflow: "hidden", ...hidden }}>
          <div
            style={{
              position: "absolute",
              top: 0,
              left: -(x0 + winLeft),
              width,
              height,
              paddingLeft: dir > 0 ? pad : 0,
              paddingRight: dir > 0 ? 0 : pad,
            }}
          >
            {children}
          </div>
          <span className="diary-bendshade" style={{ "--k": k / (N - 1) } as CSSProperties} />
        </div>
        {k < N - 1 && strip(k + 1)}
      </div>
    );
  };

  return (
    <div
      aria-hidden="true"
      inert
      className="diary-bendclone absolute inset-0 pointer-events-none"
      style={{ transformStyle: "preserve-3d" }}
    >
      {strip(0)}
    </div>
  );
}
