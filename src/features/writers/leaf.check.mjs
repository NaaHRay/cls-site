// node --experimental-strip-types src/features/writers/leaf.check.mjs
import assert from "node:assert/strict";
import { newLeaf, stepLeaf, SEGS } from "./leaf.ts";

const PI = Math.fround(Math.PI) + 1e-6;
const inside = (l) => l.a.every((a) => a >= 0 && a <= PI);
const run = (l, from, to, secs, fps, each = () => {}) => {
  for (let k = 1; k <= secs * fps; k++) { stepLeaf(l, from + (to - from) * Math.min(1, k / (secs * fps)), 1 / fps); assert.ok(inside(l), "in the pile"); each(l); }
};
for (const [from, to] of [[0, 1], [1, 0]]) {
  const l = newLeaf();
  stepLeaf(l, from, 0);
  let lag = 0;
  run(l, from, to, 0.3, 60, (x) => (lag = Math.max(lag, Math.abs(x.a[0] - x.a[SEGS - 1]))));
  assert.ok(lag > 0.5, `the free edge trails a fast turn: ${lag}`);
  run(l, to, to, 2, 60);
  assert.ok(l.a.every((a) => Math.abs(a - to * Math.PI) < 1e-3), "lies flat once it has landed");
}
// The same turn at 30 and 120 fps ends up in the same place.
const [slow, fast] = [30, 120].map((fps) => { const l = newLeaf(); run(l, 0, 0.6, 0.4, fps); return l; });
assert.ok(slow.a.every((a, i) => Math.abs(a - fast.a[i]) < 0.12), "frame-rate independent");
// A sheet never passes the one above it.
const upper = newLeaf(), lower = newLeaf();
stepLeaf(upper, 0.5, 0);
stepLeaf(lower, 0.9, 0, 0, upper.a);
assert.ok(lower.a.every((a, i) => a <= upper.a[i]));
console.log("leaf ok");
