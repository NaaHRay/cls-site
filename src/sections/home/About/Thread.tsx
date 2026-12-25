// The red thread that runs through the diary. Each page has its own length of it, and the lengths meet: it leaves a page at
// the height where it enters the next, over the fold or round the edge of the leaf. Points are in page units (x 0..1000
// across the page; the fold is 36 further). The scroll draws each length by its id (THREAD in beats.ts).

export type Pt = readonly [number, number];

/** A smooth curve through the points (Catmull-Rom, as Beziers). */
function smooth(p: readonly Pt[]) {
  let d = `M${p[0]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    const at = (j: 0 | 1) => [b[j] + (c[j] - a[j]) / 6, c[j] - (e[j] - b[j]) / 6].map((x) => x.toFixed(1));
    const [x, y] = [at(0), at(1)];
    d += `C${x[0]} ${y[0]} ${x[1]} ${y[1]} ${c}`;
  }
  return d;
}

/** A length of the thread, with its shadow and the light on its round side. `w`: its width. Goes inside an <svg>. */
export function Thread({ id, pts, w = 7 }: { id: string; pts: readonly Pt[]; w?: number }) {
  const d = smooth(pts);
  const line = { "data-ink": id, pathLength: 1, d, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <>
      <path {...line} transform="translate(3 6)" stroke="rgb(38 22 8 / 0.26)" strokeWidth={w * 1.15} />
      <path {...line} stroke="var(--rose)" strokeWidth={w} />
      <path {...line} transform="translate(-1 -1.5)" stroke="rgb(255 255 255 / 0.4)" strokeWidth={w * 0.23} />
    </>
  );
}
