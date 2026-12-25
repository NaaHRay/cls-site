// node --experimental-strip-types src/components/club-scroll/club-scroll.check.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as E from "./engine.ts";

const L = E.layout(1000, [0, 0, 0]);
assert.deepEqual([L.heights[0], L.tops, L.MAX, L.stops], [1700, [0, 1700, 3400], 5100, [0, 1700, 3400, 5100]]);
assert.equal(E.layout(707, [0]).heights[0], 1202); // round(707 * 1.7)
// Content taller than 1.7 cards stretches the chapter to fit it; shorter content keeps the 1.7 floor.
const Lc = E.layout(1000, [900, 2500, 1800]);
assert.deepEqual([Lc.heights, Lc.tops, Lc.MAX], [[1700, 2500, 1800], [0, 1700, 4200], 6000]);

// Four chapters (the Writers' Guild): the slab moves out to four chapters.
const L4 = E.layout(1000, [0, 0, 0, 0]);
assert.deepEqual([L4.tops, L4.MAX, L4.stops], [[0, 1700, 3400, 5100], 6800, [0, 1700, 3400, 5100, 6800]]);
assert.equal(E.activeIndex(4700, L4), 3);
assert.equal(E.activeIndex(6800, L4), 3);
assert.equal(E.stepTarget(5100, L4, 1), 6800);

assert.equal(E.numeralPin(100, 1700, 200, 136), 0);
assert.equal(E.numeralPin(-500, 1700, 200, 136), 500);
assert.equal(E.numeralPin(-2000, 1700, 200, 136), 1334); // height - numH - numTop - 30

assert.equal(E.blurPx, undefined, "no blur: removed at the user's request");

const centred = 500 - 850; // chapter centre on card centre
assert.equal(E.fadeOpacity(centred, 1700, 1000), 1);
assert.ok(Math.abs(E.fadeOpacity(centred + 1700, 1700, 1000) - 0.25) < 1e-9);
assert.equal(E.fadeOpacity(centred + 5000, 1700, 1000), 0.25);

assert.equal(E.activeIndex(0, L), 0);
assert.equal(E.activeIndex(1299, L), 0);
assert.equal(E.activeIndex(1300, L), 1);
assert.equal(E.activeIndex(5100, L), 2);

assert.equal(E.snapTarget(1700 + 219, L), 1700);
assert.equal(E.snapTarget(1700 + 221, L), null);
assert.equal(E.snapTarget(1700, L), null);
assert.equal(E.snapTarget(4900, L), 5100);

assert.equal(E.stepTarget(0, L, 1), 1700);
assert.equal(E.stepTarget(1800, L, -1), 1700);
assert.equal(E.stepTarget(5100, L, 1), null);
assert.equal(E.stepTarget(0, L, -1), null);
assert.equal(E.stepTarget(2000, L, "first"), 0);
assert.equal(E.stepTarget(0, L, "last"), 5100);
assert.equal(E.stepTarget(5100, L, "last"), null);

assert.ok(Math.abs(E.lerpStep(0, 100, 1 / 60) - 100 * (8 / 60)) < 1e-9);
assert.equal(E.lerpStep(0, 100, 1), 100);

// Body text contrast >= 4.5 in both themes, read from the stylesheet.
const css = readFileSync(new URL("./club-scroll.module.css", import.meta.url), "utf8");
const tok = (block) => Object.fromEntries([...block.matchAll(/--(\w+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
const blocks = [...css.matchAll(/^\.root(?:\[data-theme="dark"\])?\s*\{([^}]*)\}/gm)].map((m) => tok(m[1]));
assert.equal(blocks.length, 2, "two token blocks");
for (const t of blocks) for (const fg of ["ink", "mut", "acc"]) assert.ok(E.contrast(t[fg], t.bg) >= 4.5, `${fg} on bg: ${E.contrast(t[fg], t.bg)}`);
console.log("club-scroll ok");
