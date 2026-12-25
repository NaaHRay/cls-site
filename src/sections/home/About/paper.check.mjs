// node --experimental-strip-types src/sections/home/About/paper.check.mjs
import assert from "node:assert/strict";
import { follow, keepBehind, progress, shape } from "./paper.ts";

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const N = 9, ease = (u) => 90 * (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u))));

near(progress(ease(0.3)), 0.3);
// At rest a page is flat on its pile, whatever its curl.
assert.deepEqual(shape(Array(N).fill(0), 0, 0, 0, 60), Array(N).fill(0));
assert.deepEqual(shape(Array(N).fill(0), 180, 0, 0, 60), Array(N).fill(180));
// Picked up by the edge, put down from the spine; and the same shape run backwards, seen from the other side.
const up = shape(Array(N).fill(0), ease(0.15), 0, 0, 55), down = shape(Array(N).fill(0), ease(0.85), 0, 0, 55);
assert.ok(up[N - 1] > up[0] + 20 && down[N - 1] < down[0] - 20);
up.forEach((a, k) => near(a, 180 - down[k]));

// Frame-rate independent: one step of 0.1s is ten of 0.01s.
let [x, v] = [0, 0];
for (let i = 0; i < 10; i++) [x, v] = follow(x, v, 30, 13, 0.01);
const once = follow(0, 0, 30, 13, 0.1);
near(x, once[0]); near(v, once[1]);

// Never through a pile, never through the page before: three year pages in a run, any speed, either way, edges as polylines.
const line = (a) => { let X = 0, Y = 0; return [[0, 0], ...a.map((t) => [(X += Math.cos((t * Math.PI) / 180) / N), (Y += Math.sin((t * Math.PI) / 180) / N)])]; };
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const crosses = (p, q) => {
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) { // the first strips share the hinge
    const [a, b, c, d] = [p[i], p[i + 1], q[j], q[j + 1]];
    if (side(a, b, c) * side(a, b, d) < -1e-9 && side(c, d, a) * side(c, d, b) < -1e-9) return true;
  }
  return false;
};
let tested = 0;
for (let t = -0.05; t < 0.9; t += 0.01) for (const drag of [-46, -20, 0, 20, 46]) {
  let before = null;
  [[0, 0.5], [0.14, 0.5], [0.28, 0.5]].forEach(([at, dur], i) => {
    const theta = ease((t - at) / dur);
    const a = shape(Array(N).fill(0), theta, theta > 0 && theta < 180 ? drag : 0, 0, 52 + [6, -8, 9][i]);
    if (before) keepBehind(a, before);
    assert.ok(a.every((d) => d >= 0 && d <= 180));
    assert.ok(line(a).every(([, y]) => y > -1e-9), "below the pile");
    if (before) { assert.ok(!crosses(line(before), line(a)), `pages cross at ${t.toFixed(2)}, drag ${drag}`); tested++; }
    before = a;
  });
}
console.log(`paper: ok (${tested} pairs)`);
