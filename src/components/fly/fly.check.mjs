// node --experimental-strip-types src/components/fly/fly.check.mjs
import assert from "node:assert/strict";
import * as M from "./math.ts";

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≉ ${b}`);
const { A, RAD, TM, HW, TM_PORTRAIT } = M.SHAPE;
const slope = (tm) => { const s = A + tm * RAD, [, y0, z0] = M.curve(s, tm), [, y1, z1] = M.curve(s + 1, tm); return Math.atan2(y1 - y0, -(z1 - z0)); };

assert.deepEqual(M.curve(0.5), [0, 0, -0.5, 0, 1, 0]);
// continuous at both joints
for (const s of [A, A + TM * RAD]) {
  const a = M.curve(s - 1e-7), b = M.curve(s + 1e-7);
  for (let i = 0; i < 6; i++) near(a[i], b[i], 1e-5);
}
// past the arc the strip runs straight at TM (30° when portrait)
near(slope(TM), TM);
near(slope(TM_PORTRAIT), TM_PORTRAIT);

const upx = 1440 / (2 * HW);
near(M.pageToS(1000, 1000, upx), 0.75);
near(M.pageToS(1000 + upx, 1000, upx), -0.25); // later content sits nearer the camera
assert.equal(M.fovFor(16 / 9), 51); assert.equal(M.fovFor(1.4), 59); assert.equal(M.fovFor(1.2), 59); assert.equal(M.fovFor(1), 73); assert.equal(M.fovFor(0.5), 73);
assert.equal(M.tmFor(0.5), TM_PORTRAIT); assert.equal(M.tmFor(16 / 9), TM);
// flat camera maps the viewport 1:1: half-height subtends fov/2 at distance D
const D = M.flatDistance(900, upx, 51);
near(Math.atan((900 / upx / 2) / D) * 2 * 180 / Math.PI, 51);
assert.equal(M.slideSeconds(1), 0.55); near(M.slideSeconds(3), 0.99); assert.equal(M.slideSeconds(9), 2);
near(M.ringRadii()[0], 2.3 * HW * 0.8); assert.equal(M.ringRadii().length, 6);
assert.deepEqual(M.cameraAt(1, D), { pos: [0, 3, 1], target: [0, 0, -2] });
assert.deepEqual(M.cameraAt(0, D), { pos: [0, 0, D], target: [0, 0, 0] });
console.log("fly math ok");
