// node --experimental-strip-types src/components/fly/fly.check.mjs
import assert from "node:assert/strict";
import * as M from "./math.ts";

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≉ ${b}`);
const N = 7, T = M.TIMING;

for (let from = 0; from < N; from++) for (let to = 0; to < N; to++) for (const extra of [0, 1]) {
  if (from === to) continue;
  const p = M.planFlight(from, to, N, extra), where = `${from}→${to}+${extra}`;
  assert.ok(p.turns > 3 + extra && p.turns < 4 + extra, `${where}: three full turns and part of a fourth`);
  assert.ok(p.brakeAt > T.spinAt + T.up, `${where}: reaches full speed`);
  assert.ok(p.restAt < 3.6, `${where}: ${p.restAt}s`);
  near(M.spin(p, 0).pos, from);
  near(M.wrap(M.spin(p, p.restAt).pos - to, N), 0); // comes to rest on the target
  // no jumps and never backwards
  for (let t = 0, last = from; t < p.restAt + 0.1; t += 0.005) {
    const { pos, speed } = M.spin(p, t), step = (pos - last) * p.dir;
    assert.ok(step >= -1e-9 && step <= M.topSpeed(N) * 0.005 + 1e-9, `${where}: jump at ${t.toFixed(3)}`);
    assert.ok(speed >= 0 && speed <= M.topSpeed(N) + 1e-9);
    last = pos;
  }
}
// the extra turn is decided at the brake, so up to there both plans are the same
{ const a = M.planFlight(1, 4, N), b = M.planFlight(1, 4, N, 1); near(M.spin(a, a.brakeAt).pos, M.spin(b, a.brakeAt).pos); near(b.restAt - a.restAt, T.turn); }

near(M.wrap(6, 7), -1); near(M.wrap(-22, 7), -1); near(M.wrap(3, 7), 3);
assert.equal(M.morphAt(0, Infinity), 0); assert.equal(M.morphAt(1, Infinity), 1); assert.equal(M.morphAt(3 + T.flat, 3), 0);

for (const [w, h] of [[1440, 900], [390, 844], [2560, 1300], [1024, 768]]) {
  const v = M.viewFor(w, h, N);
  // the strip closes: both ends of it meet at the back
  const [a, b] = [M.bend(3.5 * v.H, 1 / v.R), M.bend(-3.5 * v.H, 1 / v.R)];
  near(a[0], b[0]); near(a[1], -2 * v.R); near(b[1], -2 * v.R);
  assert.deepEqual(M.bend(0.7, 0), [-0.7, 0]);
  // flat, a page is the screen to the pixel, whatever the yaw
  const cam = M.camera(v, 0, 0.5);
  for (const [x, y, px, py] of [[-M.HW, v.H / 2, 0, 0], [M.HW, -v.H / 2, w, h], [0, 0, w / 2, h / 2]]) { const q = M.project(cam, v, x, y, 0); near(q[0], px, 1e-3); near(q[1], py, 1e-3); }
  // closed, the whole wheel is on screen (its sides may pass the edges of an upright one)
  const c = M.camera(v, 1, 0);
  for (const s of [-1.75, 1.75]) { const q = M.project(c, v, 0, ...M.bend(s * v.H, 1 / v.R)); assert.ok(q[1] > 0 && q[1] < h, `${w}x${h}: ${q}`); }
}
console.log("fly math ok");
