// node --experimental-strip-types src/content/society.check.mjs
import assert from "node:assert/strict";
import { SCENES, RECAP_2025, YEAR_2026, NEXT, PAST_EVENTS } from "./society.ts";

assert.deepEqual(SCENES.map((s) => s.title), ["2025", "Four rooms", "On stage", "In print", "2026", "Next"]);
assert.equal(RECAP_2025.length, 10);
assert.equal(YEAR_2026.length, 5);
assert.equal(NEXT.length, 5);
assert.equal(PAST_EVENTS.length, 3);
for (const item of [...RECAP_2025, ...YEAR_2026]) assert.ok(item.when.trim() && item.title.trim() && item.text.trim(), `recap item: ${JSON.stringify(item)}`);
assert.equal(RECAP_2025[0].title, "NaPoWriMo'25");
assert.equal(PAST_EVENTS[0].where, "CIDC Seminar Hall");
// Missing pieces are bracketed stand-ins, never invented.
for (const e of PAST_EVENTS) assert.equal(e.photo, null, `${e.title}: no photo yet`);
assert.match(NEXT[4], /^\[.+\]$/, "last Next item is a placeholder");
for (const s of SCENES) assert.ok(s.body.trim() && s.highlights.trim(), s.title);
assert.ok(!JSON.stringify([SCENES, RECAP_2025, YEAR_2026, NEXT, PAST_EVENTS]).includes("!"), "no exclamation marks");
console.log("society ok");
