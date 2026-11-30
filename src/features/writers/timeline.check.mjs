// node --experimental-strip-types src/features/writers/timeline.check.mjs
import assert from "node:assert/strict";
import { phase, pAt, outro, ending, trackLength, INTRO, OUTRO } from "./timeline.ts";

const n = 4;
const T = trackLength(n);
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-3, `${msg}: ${a} vs ${b}`);
const P = (s, i) => (s + INTRO + i) / T; // P where book i is at its own clock s
const at = (s, i) => phase(P(s, i), i, n);

// Boundaries from the plan's Scroll maths table, on each book's clock s.
near(at(-0.25, 0).approach, 0, "book 1 still queued at s = -0.25");
near(at(0, 0).approach, 1, "book 1 arrived at s = 0");
near(at(0.12, 0).angle, 1, "book 1 open at s = 0.12");
near(at(0.72, 0).leaves[3], 1, "book 1 last leaf turned at s = 0.72");
assert.equal(at(0.72, 0).spread, 5, "spread 5 at the end of book 1");
near(at(0.75, 0).exit, 0, "book 1 exit starts at s = 0.75");
near(at(1, 0).exit, 1, "book 1 gone at s = 1");
near(at(0, 1).approach, 1, "book 2 arrived as book 1 leaves");
near(at(0, 3).approach, 1, "book 4 arrived");

// The last book never exits; it holds open until s = 1, then closes and drifts back.
for (let p = 0; p <= 1; p += 0.01) assert.equal(phase(p, 3, n).exit, 0, "last book never exits");
near(at(1, 3).angle, 1, "book 4 still open at s = 1");
near(at(1, 3).back, 0, "outro not started at s = 1");
near(at(1 + OUTRO, 3).angle, 0, "book 4 closed at the end of the outro");
near(outro(P(1, 3), n), 0, "outro 0 at its start");
near(outro(P(1 + OUTRO, 3), n), 1, "outro 1 at its end");

// The ending starts once the outro is done and finishes at the bottom of the track.
near(ending(P(1 + OUTRO, 3), n), 0, "ending 0 when the outro ends");
near(ending(1, n), 1, "ending 1 at 100%");

// pAt lands on settled spreads.
for (let i = 0; i < n; i++)
  for (let j = 0; j < 5; j++) assert.equal(phase(pAt(i, j, n), i, n).spread, j + 1, `pAt(${i}, ${j})`);

console.log("timeline ok");
